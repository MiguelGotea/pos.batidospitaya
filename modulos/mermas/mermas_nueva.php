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

                            <div class="col-lg-2 col-md-12 d-flex gap-2">
                                <button type="button" id="btnFotosPendiente" class="btn-foto-linea empty justify-content-center" style="height: 38px;" onclick="abrirModalFotos(-1)" title="Adjuntar fotos a esta línea">
                                    <i class="bi bi-camera"></i> <span id="badgeFotosPendiente">0</span>
                                </button>
                                <button type="button" id="btnAgregarProducto" class="btn-agregar-prod flex-grow-1 justify-content-center" style="height: 38px;">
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
                                    <th class="text-center" style="width:130px;">Evidencia</th>
                                    <th style="width:70px;"></th>
                                </tr>
                            </thead>
                            <tbody id="tablaDetalleBody">
                                <tr>
                                    <td colspan="7" class="empty-detalle">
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

    <!-- Modal Evidencias Fotográficas por Línea -->
    <div class="modal fade" id="modalFotosMerma" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content border-0 shadow-lg" style="border-radius:16px; overflow:hidden;">
                <div class="modal-header border-0 py-3 px-4" style="background:#0E544C; color:#fff;">
                    <div class="d-flex align-items-center">
                        <div class="bg-white bg-opacity-25 rounded-circle p-2 me-3 d-flex align-items-center justify-content-center" style="width:40px;height:40px;">
                            <i class="fas fa-camera fs-5"></i>
                        </div>
                        <div>
                            <h5 class="modal-title fw-bold mb-0">Evidencia Fotográfica</h5>
                            <div id="fotoMermaInfo" class="small mb-0 opacity-75 mt-1"></div>
                        </div>
                    </div>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4 bg-light">
                    <div class="merma-upload-zone mb-3">
                        <div class="d-flex align-items-center justify-content-center gap-3 flex-wrap">
                            <button type="button" class="btn-modern btn-modern-primary" onclick="abrirCamaraMerma()">
                                <i class="fas fa-camera me-1"></i> Tomar Foto
                            </button>
                            <label class="btn-modern btn-modern-secondary mb-0" style="cursor:pointer;">
                                <i class="fas fa-upload me-1"></i> Subir Archivo
                                <input type="file" id="inputMermaFotoFile" accept="image/*" multiple style="display:none;" onchange="procesarArchivoMermaFoto(this)">
                            </label>
                        </div>
                        <div class="merma-upload-label">JPG, PNG o WEBP · Mínimo 1 foto obligatoria por línea</div>
                    </div>
                    <div class="mb-1" style="font-size:.78rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.06em;">
                        <i class="bi bi-images me-1"></i>Fotos Adjuntas
                    </div>
                    <div id="mermaFotosGallery"></div>
                </div>
                <div class="modal-footer border-0 bg-white py-2 px-4">
                    <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Listo</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Cámara -->
    <div class="modal fade" id="modalCamaraMerma" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius:20px !important; overflow:hidden;">
                <div class="modal-header bg-dark text-white border-0 py-2 px-3">
                    <h6 class="modal-title mb-0"><i class="fas fa-camera me-2"></i>Capturar Evidencia</h6>
                    <div class="d-flex align-items-center gap-2">
                        <span id="mcamFocusStatus" class="badge bg-secondary" style="font-size:.65rem;">AUTO</span>
                        <button type="button" class="btn-close btn-close-white" onclick="cerrarCamaraMerma()"></button>
                    </div>
                </div>
                <div id="mermaCameraViewport" style="min-height:320px;">
                    <video id="mermaVideo" autoplay playsinline muted></video>
                    <div id="mermaCamGrid"></div>
                    <div id="mermaFocusRing"></div>
                    <div id="mermaFocusToast">Toca para enfocar</div>
                    <canvas id="mermaCanvas" style="display:none;"></canvas>
                </div>
                <div class="mcam-controls">
                    <div class="d-flex align-items-center justify-content-between mt-3">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 text-white border-secondary" onclick="cerrarCamaraMerma()">
                            <i class="fas fa-times me-1"></i>Cancelar
                        </button>
                        <button type="button" class="btn-mcam-capture" onclick="capturarFotoMerma()" title="Tomar foto">
                            <i class="fas fa-circle" style="color:#e74c3c;"></i>
                        </button>
                        <button type="button" id="btnMcamTorch" class="btn-mcam-torch" onclick="toggleLinternaMerma()" title="Linterna" style="display:none;">
                            <i class="fas fa-bolt"></i>
                        </button>
                        <div id="btnMcamTorchPlaceholder" style="width:42px;"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.7.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="js/mermas_nueva.js?v=<?php echo time(); ?>"></script>
</body>
</html>
