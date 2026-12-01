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
    <title>Nueva Factura de Compra — POS</title>
    <meta name="description" content="Registro de nueva factura de compra">
    <link rel="icon" href="../../assets/img/icon12.png" type="image/png">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css">
    <link rel="stylesheet" href="../../core/assets/css/global_tools.css?v=<?php echo time(); ?>">
    <link rel="stylesheet" href="css/facturas.css?v=<?php echo time(); ?>">
</head>
<body>
    <?= renderPOSSidebar('compras') ?>

    <div class="pos-main-container">
        <?= renderPOSHeader('Nueva Factura de Compra') ?>

        <div class="pos-content pos-content-fluid">

            <!-- Caja 1: Datos de la Factura -->
            <div class="card-factura mb-3">
                <div class="card-header-factura">
                    <i class="bi bi-receipt"></i> Datos de la Factura
                </div>
                <div class="card-body-factura">
                    <form class="form-cabecera" onsubmit="return false;">
                        <div class="row g-3">

                            <div class="col-sm-6">
                                <label class="form-label" for="numeroFactura">N° de Factura</label>
                                <input type="text" id="numeroFactura" class="form-control"
                                       placeholder="Ej: FAC-001234" maxlength="80" autocomplete="off">
                            </div>

                            <div class="col-sm-6">
                                <label class="form-label" for="fecha">Fecha de Factura</label>
                                <input type="date" id="fecha" class="form-control">
                            </div>

                            <div class="col-sm-6">
                                <label class="form-label" for="idProveedor">Proveedor</label>
                                <select id="idProveedor" class="form-select">
                                    <option value="">— Seleccionar proveedor —</option>
                                </select>
                            </div>

                            <div class="col-sm-6">
                                <label class="form-label" for="origenCompra">Origen</label>
                                <select id="origenCompra" class="form-select">
                                    <option value="CAJA">CAJA</option>
                                    <option value="CENTRAL">CENTRAL</option>
                                </select>
                            </div>

                            <div class="col-sm-12">
                                <label class="form-label" for="notas">Notas (opcional)</label>
                                <textarea id="notas" class="form-control" rows="2"
                                          placeholder="Observaciones de la factura…" maxlength="500"></textarea>
                            </div>

                        </div>
                    </form>
                </div>
            </div>

            <!-- Caja 2: Buscar y Agregar Producto -->
            <div class="card-factura card-buscador mb-3">
                <div class="card-body-factura">
                    <form class="form-cabecera" onsubmit="return false;">
                        <div class="row g-2 align-items-end">
                            <div class="col-lg-5 col-md-6 position-relative">
                                <label class="form-label" for="input-busqueda-producto">Producto</label>
                                <input type="text" id="input-busqueda-producto" class="form-control"
                                       placeholder="Escriba para buscar producto..." autocomplete="off">
                                <div id="dropdown-productos" class="dropdown-menu w-100 shadow-sm"
                                     style="max-height: 250px; overflow-y: auto; display: none; z-index: 1050;"></div>
                            </div>

                            <div class="col-lg-2 col-md-3">
                                <label class="form-label" for="input-cantidad-factura">Cantidad</label>
                                <input type="number" id="input-cantidad-factura" class="form-control"
                                       placeholder="Cantidad" min="0.01" step="0.01">
                            </div>

                            <div class="col-lg-3 col-md-3">
                                <label class="form-label" for="input-costo-iva">Costo c/IVA (C$)</label>
                                <input type="number" id="input-costo-iva" class="form-control"
                                       placeholder="0.00" min="0" step="0.01">
                            </div>

                            <div class="col-lg-2 col-md-12">
                                <button type="button" id="btnAgregarProducto" class="btn-agregar-prod w-100 justify-content-center" style="height: 38px;">
                                    <i class="bi bi-plus-lg"></i> Agregar
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Caja 3: Detalle de Productos -->
            <div class="card-factura w-100">
                <div class="card-header-factura">
                    <i class="bi bi-list-ul"></i> Detalle de Productos
                </div>
                <div class="card-body-factura p-0">
                    <div class="table-responsive">
                        <table class="tabla-detalle-factura w-100">
                            <thead>
                                <tr>
                                    <th style="width:36px;">#</th>
                                    <th>Producto</th>
                                    <th style="width:110px;" class="text-center">Cantidad</th>
                                    <th style="width:130px;" class="text-center">Costo c/IVA (C$)</th>
                                    <th style="width:120px;" class="text-end">Subtotal</th>
                                    <th style="width:50px;"></th>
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

                <!-- Total -->
                <div class="total-factura-bar">
                    <span class="total-factura-label">Total Factura:</span>
                    <span class="total-factura-monto" id="totalFactura">C$ 0.00</span>
                </div>
            </div>

            <!-- Botón Foto Evidencia + Guardar Factura abajo del formulario -->
            <div class="d-flex justify-content-end align-items-center gap-2 mt-3 flex-wrap">
                <button type="button" id="btnFotosEvidencia" class="voucher-btn voucher-btn-empty" onclick="abrirModalFotoFactura()">
                    <i class="bi bi-camera"></i>
                    <span id="btnFotosEvidenciaTexto">Foto de Factura (Obligatorio)</span>
                    <span class="badge bg-secondary ms-1" id="badgeFotosCount">0</span>
                </button>
                <button id="btnGuardar" class="btn-guardar-factura" onclick="guardarFactura()">
                    <i class="bi bi-floppy me-1"></i>Guardar Factura
                </button>
            </div>

        </div>
    </div>

    <!-- Modal: Foto de Evidencia de Factura -->
    <div class="modal fade" id="modalFotoFactura" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content border-0 shadow-lg" style="border-radius:16px; overflow:hidden;">

                <div class="modal-header border-0 py-3 px-4" style="background:#0E544C; color:#fff;">
                    <div class="d-flex align-items-center">
                        <div class="bg-white bg-opacity-25 rounded-circle p-2 me-3 d-flex align-items-center justify-content-center" style="width:40px;height:40px;">
                            <i class="fas fa-camera fs-4"></i>
                        </div>
                        <div>
                            <h5 class="modal-title fw-bold mb-0">Evidencia de Factura</h5>
                            <div class="small mb-0 opacity-75 mt-1">Adjunta al menos 1 foto del documento físico</div>
                        </div>
                    </div>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>

                <div class="modal-body p-4 bg-light">
                    <div class="voucher-upload-zone mb-3">
                        <div class="d-flex align-items-center justify-content-center gap-3 flex-wrap">
                            <button type="button" class="btn-modern btn-modern-primary" onclick="abrirCamaraFactura()">
                                <i class="fas fa-camera me-2"></i> Tomar Foto
                            </button>
                            <label class="btn-modern btn-modern-secondary mb-0" style="cursor:pointer;">
                                <i class="fas fa-upload me-2"></i> Subir Archivo
                                <input type="file" id="inputFotoFacturaFile" accept="image/*" multiple style="display:none;" onchange="procesarArchivoFotoFactura(this)">
                            </label>
                        </div>
                        <div class="upload-label">JPG, PNG o WEBP · Obligatorio al menos 1 foto (máx. 10 MB c/u)</div>
                    </div>

                    <div class="mb-1" style="font-size:.78rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.06em;">
                        <i class="bi bi-images me-1"></i>Fotos Adjuntas
                    </div>
                    <div id="fotosFacturaGallery"></div>
                </div>

                <div class="modal-footer border-0 px-4 py-3 bg-light">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Listo</button>
                </div>

            </div>
        </div>
    </div>

    <!-- Modal: Cámara -->
    <div class="modal fade" id="modalCamaraFactura" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius:20px !important; overflow:hidden;">

                <div class="modal-header bg-dark text-white border-0 py-2 px-3">
                    <h6 class="modal-title mb-0"><i class="fas fa-camera me-2"></i>Capturar Factura</h6>
                    <div class="d-flex align-items-center gap-2">
                        <span id="fcamFocusStatus" class="badge bg-secondary" style="font-size:.65rem;">AUTO</span>
                        <button type="button" class="btn-close btn-close-white" onclick="cerrarCamaraFactura()"></button>
                    </div>
                </div>

                <div id="facturaCameraViewport" style="min-height:320px;">
                    <video id="facturaVideo" autoplay playsinline muted></video>
                    <div id="facturaCamGrid"></div>
                    <div id="facturaFocusRing"></div>
                    <div id="facturaFocusToast">Toca para enfocar</div>
                    <canvas id="facturaCanvas" style="display:none;"></canvas>
                </div>

                <div class="vcam-controls">
                    <div class="d-flex align-items-center justify-content-between mt-3">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 text-white border-secondary" onclick="cerrarCamaraFactura()">
                            <i class="fas fa-times me-1"></i>Cancelar
                        </button>
                        <button type="button" class="btn-vcam-capture" onclick="capturarFotoFactura()" title="Tomar foto">
                            <i class="fas fa-circle" style="color:#e74c3c;"></i>
                        </button>
                        <button type="button" id="btnFcamTorch" class="btn-vcam-torch" onclick="toggleLinternaFactura()" title="Linterna" style="display:none;">
                            <i class="fas fa-bolt"></i>
                        </button>
                        <div id="btnFcamTorchPlaceholder" style="width:42px;"></div>
                    </div>
                </div>

            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.7.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="js/facturas_nueva.js?v=<?php echo time(); ?>"></script>
</body>
</html>
