<?php
// mermas_get_productos.php
require_once '../../../core/auth/auth_pos.php';
posRequiereColaboradorAjax();
require_once '../../../core/database/conexion.php';
header('Content-Type: application/json');

try {
    $q = trim($_GET['q'] ?? '');

    $sql = "
        SELECT pp.id, pp.Nombre, COALESCE(NULLIF(pp.presentacion, ''), pu.nombre) AS presentacion
        FROM producto_presentacion pp
        LEFT JOIN unidad_producto pu ON pp.id_unidad_producto = pu.id
    ";
    $params = [];

    if ($q !== '') {
        $sql .= " WHERE (pp.Nombre LIKE :q1 OR pp.presentacion LIKE :q2)";
        $params[':q1'] = '%' . $q . '%';
        $params[':q2'] = '%' . $q . '%';
    }

    $sql .= " ORDER BY pp.Nombre LIMIT 50";

    $stmt = $conn->prepare($sql);
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->execute();

    echo json_encode(['success' => true, 'productos' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>