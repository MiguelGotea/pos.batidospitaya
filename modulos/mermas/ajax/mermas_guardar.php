<?php
// mermas_guardar.php
require_once '../../../core/auth/auth_pos.php';
posRequiereColaboradorAjax();
require_once '../../../core/database/conexion.php';
header('Content-Type: application/json');

$archivosMovidos = [];

try {
    if (!isset($_SESSION['pos_colaborador_id'])) throw new Exception('No autorizado.');

    // Soporta FormData ($_POST['lineas'] + $_FILES) o JSON
    if (isset($_POST['lineas'])) {
        $lineas = json_decode($_POST['lineas'], true);
        $idTipoGlobal = (int)($_POST['id_tipo_incidencia'] ?? 0);
        $obsGlobal    = trim($_POST['observacion'] ?? '');
    } else {
        $input = json_decode(file_get_contents('php://input'), true);
        $lineas = $input['lineas'] ?? null;
        $idTipoGlobal = (int)($input['id_tipo_incidencia'] ?? 0);
        $obsGlobal    = trim($input['observacion'] ?? '');
    }

    if (!is_array($lineas) || empty($lineas)) {
        throw new Exception('Debe agregar al menos un producto.');
    }

    $codSucursal = trim($_SESSION['pos_store_sucursal'] ?? '');
    $idOperario  = (int)$_SESSION['pos_colaborador_id'];

    if ($codSucursal === '') throw new Exception('No se pudo determinar la sucursal de la sesión.');

    $stmtTipo = $conn->prepare("SELECT id FROM mermas_tipos_incidencia WHERE id = :id AND activo = 1 LIMIT 1");
    $tiposValidos = [];
    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    // Validar líneas y evidencias obligatorias
    $lineasProcesadas = [];
    foreach ($lineas as $i => $linea) {
        $idPres   = (int)($linea['id_producto_presentacion'] ?? 0);
        $cantidad = floatval($linea['cantidad'] ?? 0);
        $idTipo   = (int)($linea['id_tipo_incidencia'] ?? $idTipoGlobal);
        $obs      = trim($linea['observacion'] ?? $obsGlobal);

        if ($idPres <= 0)   throw new Exception("Línea " . ($i+1) . ": presentación de producto inválida.");
        if ($cantidad <= 0) throw new Exception("Línea " . ($i+1) . ": la cantidad debe ser mayor a 0.");
        if ($idTipo <= 0)   throw new Exception("Línea " . ($i+1) . ": debe seleccionar un tipo de incidencia.");

        if (!isset($tiposValidos[$idTipo])) {
            $stmtTipo->execute([':id' => $idTipo]);
            if (!$stmtTipo->fetch()) {
                throw new Exception("Línea " . ($i+1) . ": el tipo de incidencia seleccionado no es válido.");
            }
            $tiposValidos[$idTipo] = true;
        }

        // Validar mínimo 1 foto por línea
        $fileKey = "fotos_linea_{$i}";
        if (!isset($_FILES[$fileKey]) || !is_array($_FILES[$fileKey]['name'])) {
            throw new Exception("Línea " . ($i+1) . ": debe adjuntar al menos 1 foto de evidencia.");
        }

        $fotosLinea = [];
        $totalFiles = count($_FILES[$fileKey]['name']);
        for ($f = 0; $f < $totalFiles; $f++) {
            $err = $_FILES[$fileKey]['error'][$f];
            if ($err === UPLOAD_ERR_NO_FILE) continue;
            if ($err !== UPLOAD_ERR_OK) {
                throw new Exception("Línea " . ($i+1) . ": error al recibir la imagen #" . ($f+1) . " (código $err).");
            }
            $origName = $_FILES[$fileKey]['name'][$f];
            $tmpName  = $_FILES[$fileKey]['tmp_name'][$f];
            $size     = (int)$_FILES[$fileKey]['size'][$f];
            $ext      = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
            if (!in_array($ext, $allowedExt, true)) {
                throw new Exception("Línea " . ($i+1) . ": formato de imagen no permitido ($ext). Use JPG, PNG o WEBP.");
            }
            $fotosLinea[] = [
                'origName' => $origName,
                'tmpName'  => $tmpName,
                'size'     => $size,
                'ext'      => $ext,
            ];
        }

        if (empty($fotosLinea)) {
            throw new Exception("Línea " . ($i+1) . ": debe adjuntar al menos 1 foto de evidencia.");
        }

        $lineasProcesadas[] = [
            'id_producto_presentacion' => $idPres,
            'cantidad'                 => $cantidad,
            'id_tipo_incidencia'       => $idTipo,
            'observacion'              => $obs !== '' ? $obs : null,
            'fotos'                    => $fotosLinea,
        ];
    }

    // Preparar directorio de destino
    $sucSafe   = preg_replace('/[^a-zA-Z0-9_-]/', '_', $codSucursal);
    $mes       = date('Ym');
    $relDir    = "uploads/evidencias/{$sucSafe}/{$mes}/";
    $uploadDir = __DIR__ . '/../' . $relDir;
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true)) {
        throw new Exception('No se pudo crear la carpeta de evidencias en el servidor.');
    }

    $sql = "INSERT INTO mermas_productos
                (id_producto_presentacion, cantidad, id_tipo_incidencia,
                 cod_sucursal, fotos_evidencia, observacion,
                 estado, id_operario_registro)
            VALUES
                (:pres, :qty, :tipo,
                 :suc, '', :obs,
                 'creado', :op)";
    $stmt = $conn->prepare($sql);

    $stmtUpdFotos = $conn->prepare("UPDATE mermas_productos SET fotos_evidencia = :fotos WHERE id = :id");
    $stmtFoto = $conn->prepare("
        INSERT INTO mermas_fotos_evidencia
            (id_merma, cod_sucursal, foto_path, nombre_original, tamano_bytes, subido_por)
        VALUES
            (:id_merma, :suc, :path, :orig, :size, :op)
    ");

    $insertados = 0;
    $conn->beginTransaction();

    foreach ($lineasProcesadas as $idx => $linea) {
        $stmt->execute([
            ':pres' => $linea['id_producto_presentacion'],
            ':qty'  => $linea['cantidad'],
            ':tipo' => $linea['id_tipo_incidencia'],
            ':suc'  => $codSucursal,
            ':obs'  => $linea['observacion'],
            ':op'   => $idOperario,
        ]);
        $idMerma = (int)$conn->lastInsertId();

        $rutasGuardadas = [];
        foreach ($linea['fotos'] as $fIdx => $foto) {
            $filename   = time() . '_m' . $idMerma . '_f' . $fIdx . '_' . substr(uniqid(), -5) . '.' . $foto['ext'];
            $targetPath = $uploadDir . $filename;
            $relPath    = $relDir . $filename;

            if (!move_uploaded_file($foto['tmpName'], $targetPath)) {
                throw new Exception("No se pudo guardar la evidencia fotográfica de la línea " . ($idx + 1) . ".");
            }
            $archivosMovidos[] = $targetPath;
            $rutasGuardadas[]  = $relPath;

            $stmtFoto->execute([
                ':id_merma' => $idMerma,
                ':suc'      => $codSucursal,
                ':path'     => $relPath,
                ':orig'     => $foto['origName'],
                ':size'     => $foto['size'],
                ':op'       => $idOperario,
            ]);
        }

        $stmtUpdFotos->execute([
            ':fotos' => json_encode($rutasGuardadas, JSON_UNESCAPED_SLASHES),
            ':id'    => $idMerma,
        ]);

        $insertados++;
    }

    $conn->commit();

    $msg = $insertados === 1
        ? '1 producto registrado como merma correctamente.'
        : "$insertados productos registrados como merma correctamente.";

    echo json_encode(['success' => true, 'message' => $msg, 'insertados' => $insertados]);

} catch (Exception $e) {
    if ($conn->inTransaction()) $conn->rollBack();
    foreach ($archivosMovidos as $absPath) {
        if (is_file($absPath)) @unlink($absPath);
    }
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
