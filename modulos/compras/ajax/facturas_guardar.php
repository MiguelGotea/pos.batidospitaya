<?php
// facturas_guardar.php
require_once '../../../core/auth/auth_pos.php';
posRequiereColaboradorAjax();
require_once '../../../core/database/conexion.php';
header('Content-Type: application/json');

try {
    if (!isset($_SESSION['pos_colaborador_id'])) {
        throw new Exception('No autorizado');
    }

    // Soportar multipart/form-data (con fotos obligatorias)
    if (!empty($_POST)) {
        $numeroFactura = trim($_POST['numero_factura'] ?? '');
        $fecha         = trim($_POST['fecha'] ?? '');
        $idProveedor   = (int)($_POST['id_proveedor'] ?? 0);
        $notas         = trim($_POST['notas'] ?? '');
        $detalle       = json_decode($_POST['detalle'] ?? '[]', true);
    } else {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            throw new Exception('Datos inválidos.');
        }
        $numeroFactura = trim($input['numero_factura'] ?? '');
        $fecha         = trim($input['fecha'] ?? '');
        $idProveedor   = (int)($input['id_proveedor'] ?? 0);
        $notas         = trim($input['notas'] ?? '');
        $detalle       = $input['detalle'] ?? [];
    }

    $registradoPor = (int)$_SESSION['pos_colaborador_id'];

    // Validaciones básicas
    if ($numeroFactura === '') throw new Exception('El número de factura es requerido.');
    if ($fecha === '')         throw new Exception('La fecha es requerida.');
    if ($idProveedor <= 0)    throw new Exception('Debe seleccionar un proveedor.');
    if (empty($detalle))      throw new Exception('Debe agregar al menos un producto.');

    // Validar fotos de evidencia obligatorias
    if (empty($_FILES['fotos']) || empty($_FILES['fotos']['name'])) {
        throw new Exception('Debe adjuntar al menos una foto de evidencia de la factura.');
    }

    $fotosValidas = [];
    $nombres = is_array($_FILES['fotos']['name']) ? $_FILES['fotos']['name'] : [$_FILES['fotos']['name']];
    $tmps    = is_array($_FILES['fotos']['tmp_name']) ? $_FILES['fotos']['tmp_name'] : [$_FILES['fotos']['tmp_name']];
    $errors  = is_array($_FILES['fotos']['error']) ? $_FILES['fotos']['error'] : [$_FILES['fotos']['error']];
    $sizes   = is_array($_FILES['fotos']['size']) ? $_FILES['fotos']['size'] : [$_FILES['fotos']['size']];

    $mimesPermitidos = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    foreach ($nombres as $i => $nombreOrig) {
        if ($errors[$i] !== UPLOAD_ERR_OK) {
            throw new Exception('Error al recibir una de las fotos de evidencia.');
        }
        if ($sizes[$i] > 10 * 1024 * 1024) {
            throw new Exception('Una de las fotos supera el límite de 10 MB.');
        }
        $mime = mime_content_type($tmps[$i]);
        if (!in_array($mime, $mimesPermitidos, true)) {
            throw new Exception('Formato de imagen no válido. Usa JPG, PNG o WEBP.');
        }
        $ext = strtolower(pathinfo(basename($nombreOrig), PATHINFO_EXTENSION) ?: 'jpg');
        $fotosValidas[] = [
            'tmp'  => $tmps[$i],
            'orig' => basename($nombreOrig),
            'mime' => $mime,
            'ext'  => $ext,
        ];
    }

    if (empty($fotosValidas)) {
        throw new Exception('Debe adjuntar al menos una foto de evidencia de la factura.');
    }

    // Verificar que el número de factura no esté duplicado
    $stmtDup = $conn->prepare("SELECT id FROM pos_facturas WHERE numero_factura = :nf LIMIT 1");
    $stmtDup->execute([':nf' => $numeroFactura]);
    if ($stmtDup->fetch()) {
        throw new Exception("El número de factura \"$numeroFactura\" ya está registrado.");
    }

    // Calcular total
    $totalFactura = 0;
    foreach ($detalle as $item) {
        $cantidad     = floatval($item['cantidad']     ?? 0);
        $costoConIva  = floatval($item['costo_con_iva'] ?? 0);
        if ($cantidad <= 0)   throw new Exception('Todas las cantidades deben ser mayores a 0.');
        if ($costoConIva < 0) throw new Exception('El costo con IVA no puede ser negativo.');
        $totalFactura += $cantidad * $costoConIva;
    }

    $conn->beginTransaction();

    // Insertar cabecera
    $sqlCab = "INSERT INTO pos_facturas
                   (numero_factura, fecha, id_proveedor, total_factura, estado, notas, registrado_por, fecha_hora_regsys)
               VALUES
                   (:nf, :fecha, :prov, :total, 'activa', :notas, :reg, NOW())";
    $stmtCab = $conn->prepare($sqlCab);
    $stmtCab->execute([
        ':nf'    => $numeroFactura,
        ':fecha' => $fecha,
        ':prov'  => $idProveedor,
        ':total' => round($totalFactura, 2),
        ':notas' => $notas !== '' ? $notas : null,
        ':reg'   => $registradoPor,
    ]);
    $idFactura = (int)$conn->lastInsertId();

    // Insertar líneas de detalle
    $sqlDet = "INSERT INTO pos_facturas_detalle
                   (id_factura, id_presentacion, cantidad, costo_total_iva, costo_unitario)
               VALUES
                   (:fac, :pres, :qty, :civa, :cunit)";
    $stmtDet = $conn->prepare($sqlDet);

    foreach ($detalle as $item) {
        $cantidad    = floatval($item['cantidad']     ?? 0);
        $costoConIva = floatval($item['costo_con_iva'] ?? 0);
        $idPres      = (int)($item['id_presentacion'] ?? 0);
        if ($idPres <= 0) throw new Exception('Presentación de producto inválida.');

        // costo_unitario = costo sin IVA = costo_con_iva / 1.15  (IVA 15%)
        $costoUnitario = $costoConIva > 0 ? round($costoConIva / 1.15, 4) : 0;

        $stmtDet->execute([
            ':fac'   => $idFactura,
            ':pres'  => $idPres,
            ':qty'   => $cantidad,
            ':civa'  => round($costoConIva, 4),
            ':cunit' => $costoUnitario,
        ]);
    }

    // Guardar fotos físicas y registrarlas en pos_facturas_fotos
    $uploadDir = __DIR__ . '/../uploads/facturas/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $archivosMovidos = [];
    $sqlFoto = "INSERT INTO pos_facturas_fotos
                    (id_factura, foto_path, nombre_original, mime_type, subido_por)
                VALUES
                    (:fac, :path, :orig, :mime, :uid)";
    $stmtFoto = $conn->prepare($sqlFoto);

    foreach ($fotosValidas as $f) {
        $nombreSeguro = 'factura_' . $idFactura . '_' . bin2hex(random_bytes(8)) . '.' . $f['ext'];
        $rutaFisica   = $uploadDir . $nombreSeguro;
        $rutaRelativa = 'uploads/facturas/' . $nombreSeguro;

        if (!move_uploaded_file($f['tmp'], $rutaFisica)) {
            throw new Exception('Error al guardar la foto de evidencia en el servidor.');
        }
        $archivosMovidos[] = $rutaFisica;

        $stmtFoto->execute([
            ':fac'  => $idFactura,
            ':path' => $rutaRelativa,
            ':orig' => $f['orig'],
            ':mime' => $f['mime'],
            ':uid'  => $registradoPor,
        ]);
    }

    $conn->commit();

    echo json_encode([
        'success'    => true,
        'id_factura' => $idFactura,
        'message'    => 'Factura guardada correctamente.',
    ]);

} catch (Exception $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }
    if (!empty($archivosMovidos)) {
        foreach ($archivosMovidos as $ruta) {
            if (is_file($ruta)) @unlink($ruta);
        }
    }
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
    ]);
}
?>
