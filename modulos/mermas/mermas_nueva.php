<?php
require_once '../../core/auth/auth_pos.php';
posRequiereColaborador();
require_once $_SERVER['DOCUMENT_ROOT'] . '/core/layout/pos_sidebar.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/core/layout/pos_header.php';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nueva Merma — POS</title>
    <meta name="description" content="Registro de nueva merma de tienda">
    <link rel="icon" href="/core/assets/img/icon12.png" type="image/png">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css">
    <link rel="stylesheet" href="/core/assets/css/global_tools.css?v=<?php echo time(); ?>">
    <link rel="stylesheet" href="css/mermas.css?v=<?php echo time(); ?>">
</head>
<body>
    <?= renderPOSSidebar('mermas') ?>

    <div class="pos-main-container">
        <?= renderPOSHeader('Nueva Merma') ?>

        <div class="pos-content pos-content-fluid">

            <!-- Caja 1: Buscar y Agregar Producto -->
            <div class="card-merma card-buscador mb-3">
                <div class="card-body-merma">
                    <form class="form-cabecera" onsubmit="return false;">
                        <div class="row g-2 align-items-end">
                            <div class="col-lg-3 col-md-6 position-relative">
                                <label class="form-label" for="input-busqueda-producto">Producto</label>
                                <input type="text" id="input-busqueda-producto" class="form-control"
                                       placeholder="Escriba para buscar producto..." autocomplete="off">
                                <div id="dropdown-productos" class="dropdown-menu w-100 shadow-sm"
                                     style="max-height: 250px; overflow-y: auto; display: none; z-index: 1050;"></div>
                            </div>

                            <div class="col-lg-2 col-md-6">
                                <label class="form-label" for="input-cantidad-merma">Cantidad</label>
                                <input type="number" id="input-cantidad-merma" class="form-control"
                                       placeholder="Cantidad" min="0.01" step="0.01">
                            </div>

                            <div class="col-lg-3 col-md-6">
                                <label class="form-label" for="idTipoIncidencia">Tipo de Incidencia</label>
                                <select id="idTipoIncidencia" class="form-select">
                                    <option value="">— Seleccionar tipo —</option>
                                </select>
                            </div>

                            <div class="col-lg-2 col-md-6">
                                <label class="form-label" for="observacion">Observación <span style="font-weight:400;color:#94a3b8;">(opcional)</span></label>
                                <input type="text" id="observacion" class="form-control"
                                       placeholder="Observación…" maxlength="500">
                            </div>

                            <div class="col-lg-2 col-md-12">
                                <button type="button" id="btnAgregarProducto" class="btn-agregar-prod w-100 justify-content-center" style="height: 38px;">
                                    <i class="bi bi-plus-lg"></i> Agregar
                                </button>
                            </div>
                        </div>
                        <div id="infoTipo" class="merma-tipo-info mt-2" style="display:none;"></div>
                    </form>
                </div>
            </div>

            <!-- Caja 2: Productos con Merma -->
            <div class="card-merma w-100">
                <div class="card-header-merma">
                    <i class="bi bi-list-ul"></i> Productos con Merma
                </div>
                <div class="card-body-merma p-0">
                    <div class="table-responsive">
                        <table class="tabla-detalle-merma w-100">
                            <thead>
                                <tr>
                                    <th style="width:45px;">#</th>
                                    <th>Producto</th>
                                    <th style="width:120px;">Cantidad</th>
                                    <th>Tipo de Incidencia</th>
                                    <th>Observación</th>
                                    <th style="width:70px;"></th>
                                </tr>
                            </thead>
                            <tbody id="tablaDetalleBody">
                                <tr>
                                    <td colspan="6" class="empty-detalle">
                                        <i class="bi bi-box-seam me-1"></i>Busque y agregue productos arriba.
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Botón Guardar Merma abajo del formulario -->
            <div class="d-flex justify-content-end align-items-center gap-2 mt-3">
                <button type="button" class="btn-guia-merma" onclick="abrirGuiaMermas()">
                    <i class="bi bi-journal-text"></i> Guía de Mermas
                </button>
                <button id="btnGuardar" class="btn-guardar-merma" onclick="guardarMerma()">
                    <i class="bi bi-floppy me-1"></i>Guardar Merma
                </button>
            </div>

        </div>
    </div>

    <?php include __DIR__ . '/includes/modal_guia_mermas.php'; ?>

    <script src="https://code.jquery.com/jquery-3.7.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="js/mermas_nueva.js?v=<?php echo time(); ?>"></script>
</body>
</html>
