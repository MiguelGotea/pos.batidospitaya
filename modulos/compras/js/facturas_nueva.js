/* ============================================================
   facturas_nueva.js — Formulario Nueva Factura de Compra
   ============================================================ */

let lineasDetalle = [];   // { id_presentacion, nombre, presentacion, cantidad, costo_con_iva }
let fotosEvidencia = [];  // { file, previewUrl }
let busquedaTimer = null;

let _modalFotoFactura = null;
let _modalCamaraFactura = null;
let _fcamStream = null;
let _fcamTrack = null;
let _fcamTorchOn = false;
let _fcamToastTimer = null;

$(document).ready(function () {
    // Fecha de hoy por defecto
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm   = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd   = String(hoy.getDate()).padStart(2, '0');
    $('#fecha').val(`${yyyy}-${mm}-${dd}`);

    cargarProveedores();

    $('#btnAgregarProducto').on('click', agregarProducto);

    // Autocomplete de productos (estandarizado con mermas_nueva.js)
    $('#input-busqueda-producto').on('input', function () {
        clearTimeout(busquedaTimer);
        const q = $(this).val().trim();

        $(this).removeData('selected-id').removeData('selected-presentacion').removeData('selected-costo-ref');

        if (q.length >= 1) {
            busquedaTimer = setTimeout(() => {
                $.ajax({
                    url: 'ajax/facturas_get_productos.php',
                    data: { q: q },
                    dataType: 'json',
                    success: function (res) {
                        let html = '';
                        if (!res.success) {
                            html = '<span class="dropdown-item text-danger">Error al cargar productos.</span>';
                        } else if (res.productos && res.productos.length > 0) {
                            res.productos.forEach(p => {
                                const pres = p.presentacion ? ` <small class="text-muted">(${escH(p.presentacion)})</small>` : '';
                                const costoRef = parseFloat(p.costo_unitario_ref || 0);
                                html += `<a class="dropdown-item option-producto" href="#"
                                            data-id="${p.id}"
                                            data-nombre="${escH(p.nombre_presentacion)}"
                                            data-presentacion="${escH(p.presentacion || '')}"
                                            data-costo-ref="${costoRef}">${escH(p.nombre_presentacion)}${pres}</a>`;
                            });
                        } else {
                            html = '<span class="dropdown-item text-muted">No se encontraron productos</span>';
                        }
                        $('#dropdown-productos').html(html).show();
                    },
                    error: function () {
                        $('#dropdown-productos').html('<span class="dropdown-item text-danger">Error al cargar productos.</span>').show();
                    }
                });
            }, 250);
        } else {
            $('#dropdown-productos').hide();
        }
    });

    $(document).on('click', '.option-producto', function (e) {
        e.preventDefault();
        const id = $(this).data('id');
        const nombre = $(this).data('nombre');
        const presentacion = $(this).data('presentacion') || '';
        const costoRef = parseFloat($(this).data('costo-ref') || 0);
        const costoIva = costoRef > 0 ? parseFloat((costoRef * 1.15).toFixed(2)) : 0;

        $('#input-busqueda-producto')
            .val(nombre)
            .data('selected-id', id)
            .data('selected-presentacion', presentacion)
            .data('selected-costo-ref', costoRef);
        $('#input-costo-iva').val(costoIva > 0 ? costoIva : '');
        $('#dropdown-productos').hide();
        $('#input-cantidad-factura').focus();
    });

    $(document).on('click', function (e) {
        if (!$(e.target).closest('#input-busqueda-producto, #dropdown-productos').length) {
            $('#dropdown-productos').hide();
        }
    });
});

/* ---- Proveedores ---- */
function cargarProveedores() {
    $.get('ajax/facturas_get_proveedores.php', function (res) {
        if (!res.success) return;
        const sel = $('#idProveedor');
        sel.find('option:not(:first)').remove();
        res.data.forEach(p => {
            const ruc = p.ruc_nit ? ` (${escH(p.ruc_nit)})` : '';
            sel.append(`<option value="${p.id}">${escH(p.nombre)}${ruc}</option>`);
        });
    }, 'json');
}

/* ---- Agregar línea al detalle ---- */
function agregarProducto() {
    const inputProd = $('#input-busqueda-producto');
    const id = parseInt(inputProd.data('selected-id'), 10);
    const nombre = inputProd.val().trim();
    const presentacion = inputProd.data('selected-presentacion') || '';
    const cantidad = parseFloat($('#input-cantidad-factura').val());
    const costoVal = $('#input-costo-iva').val();
    const costoIva = costoVal === '' ? 0 : parseFloat(costoVal);

    if (!id) {
        Swal.fire('Atención', 'Seleccione un producto del listado.', 'warning');
        return;
    }
    if (!cantidad || cantidad <= 0) {
        Swal.fire('Atención', 'Coloque una cantidad válida mayor a 0.', 'warning');
        return;
    }
    if (isNaN(costoIva) || costoIva < 0) {
        Swal.fire('Atención', 'Coloque un costo c/IVA válido.', 'warning');
        return;
    }

    const existe = lineasDetalle.findIndex(l => l.id_presentacion === id);
    if (existe >= 0) {
        lineasDetalle[existe].cantidad = parseFloat((lineasDetalle[existe].cantidad + cantidad).toFixed(2));
        lineasDetalle[existe].costo_con_iva = costoIva;
    } else {
        lineasDetalle.push({
            id_presentacion: id,
            nombre,
            presentacion,
            cantidad,
            costo_con_iva: costoIva
        });
    }

    inputProd.val('')
        .removeData('selected-id')
        .removeData('selected-presentacion')
        .removeData('selected-costo-ref');
    $('#input-cantidad-factura').val('');
    $('#input-costo-iva').val('');
    inputProd.focus();

    renderizarDetalle();
}

/* ---- Render tabla detalle ---- */
function renderizarDetalle() {
    const tbody = $('#tablaDetalleBody');
    tbody.empty();

    if (lineasDetalle.length === 0) {
        tbody.html('<tr><td colspan="6" class="empty-detalle"><i class="bi bi-box-seam me-1"></i>Busque y agregue productos arriba.</td></tr>');
        actualizarTotal();
        return;
    }

    lineasDetalle.forEach((l, idx) => {
        const subtotal = (l.cantidad * l.costo_con_iva).toFixed(2);
        tbody.append(`
            <tr id="fila-${l.id_presentacion}">
                <td>${idx + 1}</td>
                <td>
                    <strong>${escH(l.nombre)}</strong>
                    ${l.presentacion ? `<small class="d-block text-muted">${escH(l.presentacion)}</small>` : ''}
                </td>
                <td style="width:110px;">
                    <input type="number" id="qty-${l.id_presentacion}" class="input-tabla" min="0.01" step="0.01"
                           value="${l.cantidad}"
                           oninput="actualizarCantidad(${l.id_presentacion}, this.value)">
                </td>
                <td style="width:130px;">
                    <input type="number" id="civa-${l.id_presentacion}" class="input-tabla" min="0" step="0.01"
                           value="${l.costo_con_iva}"
                           oninput="actualizarCosto(${l.id_presentacion}, this.value)">
                </td>
                <td class="costo-unitario-cell" id="subtotal-${l.id_presentacion}">C$ ${parseFloat(subtotal).toLocaleString('es-NI', { minimumFractionDigits: 2 })}</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarLinea(${l.id_presentacion})" title="Quitar">
                        <i class="bi bi-trash3"></i>
                    </button>
                </td>
            </tr>`);
    });

    actualizarTotal();
}

function actualizarCantidad(id, val) {
    const idx = lineasDetalle.findIndex(l => l.id_presentacion === id);
    if (idx < 0) return;
    lineasDetalle[idx].cantidad = parseFloat(val) || 0;
    const sub = (lineasDetalle[idx].cantidad * lineasDetalle[idx].costo_con_iva).toFixed(2);
    $(`#subtotal-${id}`).text('C$ ' + parseFloat(sub).toLocaleString('es-NI', { minimumFractionDigits: 2 }));
    actualizarTotal();
}

function actualizarCosto(id, val) {
    const idx = lineasDetalle.findIndex(l => l.id_presentacion === id);
    if (idx < 0) return;
    lineasDetalle[idx].costo_con_iva = parseFloat(val) || 0;
    const sub = (lineasDetalle[idx].cantidad * lineasDetalle[idx].costo_con_iva).toFixed(2);
    $(`#subtotal-${id}`).text('C$ ' + parseFloat(sub).toLocaleString('es-NI', { minimumFractionDigits: 2 }));
    actualizarTotal();
}

function eliminarLinea(id) {
    lineasDetalle = lineasDetalle.filter(l => l.id_presentacion !== id);
    renderizarDetalle();
}

function actualizarTotal() {
    const total = lineasDetalle.reduce((acc, l) => acc + (l.cantidad * l.costo_con_iva), 0);
    $('#totalFactura').text('C$ ' + total.toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
}

/* ---- Fotos de evidencia ---- */
function abrirModalFotoFactura() {
    if (!_modalFotoFactura) {
        _modalFotoFactura = new bootstrap.Modal(document.getElementById('modalFotoFactura'));
    }
    renderFotosEvidencia();
    _modalFotoFactura.show();
}

function procesarArchivoFotoFactura(input) {
    if (!input.files || !input.files.length) return;
    Array.from(input.files).forEach(file => agregarFotoEvidencia(file));
    input.value = '';
}

function agregarFotoEvidencia(file) {
    if (!file || !file.type.startsWith('image/')) {
        Swal.fire('Archivo inválido', 'Solo se permiten imágenes (JPG, PNG, WEBP).', 'warning');
        return;
    }
    if (file.size > 10 * 1024 * 1024) {
        Swal.fire('Archivo muy grande', 'Cada foto debe pesar máximo 10 MB.', 'warning');
        return;
    }
    const previewUrl = URL.createObjectURL(file);
    fotosEvidencia.push({ file, previewUrl });
    renderFotosEvidencia();
    actualizarBotonFotos();
}

function eliminarFotoEvidencia(idx) {
    if (idx < 0 || idx >= fotosEvidencia.length) return;
    URL.revokeObjectURL(fotosEvidencia[idx].previewUrl);
    fotosEvidencia.splice(idx, 1);
    renderFotosEvidencia();
    actualizarBotonFotos();
}

function actualizarBotonFotos() {
    const count = fotosEvidencia.length;
    const btn = $('#btnFotosEvidencia');
    const badge = $('#badgeFotosCount');
    const txt = $('#btnFotosEvidenciaTexto');
    badge.text(count);
    if (count > 0) {
        btn.removeClass('voucher-btn-empty').addClass('voucher-btn-ok');
        badge.removeClass('bg-secondary').addClass('bg-success');
        txt.text('Foto de Factura');
    } else {
        btn.removeClass('voucher-btn-ok').addClass('voucher-btn-empty');
        badge.removeClass('bg-success').addClass('bg-secondary');
        txt.text('Foto de Factura (Obligatorio)');
    }
}

function renderFotosEvidencia() {
    const gallery = $('#fotosFacturaGallery');
    if (fotosEvidencia.length === 0) {
        gallery.html(`
            <div class="vouchers-empty">
                <i class="bi bi-camera"></i>
                <div>Aún no has adjuntado fotos de la factura.</div>
            </div>`);
        return;
    }

    let html = '<div class="vouchers-gallery">';
    fotosEvidencia.forEach((f, idx) => {
        html += `
            <div class="voucher-card">
                <img src="${f.previewUrl}" class="voucher-card-img" alt="Evidencia ${idx + 1}"
                     onclick="window.open('${f.previewUrl}', '_blank')">
                <div class="voucher-card-footer">
                    <span class="small text-muted text-truncate">Foto ${idx + 1}</span>
                    <button type="button" class="btn-delete-voucher" onclick="eliminarFotoEvidencia(${idx})">
                        <i class="bi bi-trash3"></i> Quitar
                    </button>
                </div>
            </div>`;
    });
    html += '</div>';
    gallery.html(html);
}

/* ---- Cámara (referencia aligeramiento) ---- */
function abrirCamaraFactura() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        Swal.fire('Cámara', 'Tu navegador no soporta acceso directo a cámara. Usa "Subir Archivo".', 'info');
        return;
    }
    if (!_modalCamaraFactura) {
        _modalCamaraFactura = new bootstrap.Modal(document.getElementById('modalCamaraFactura'));
    }

    navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 }, focusMode: { ideal: 'continuous' } }
    }).then(function (s) {
        _fcamStream = s;
        _fcamTrack  = s.getVideoTracks()[0];
        document.getElementById('facturaVideo').srcObject = _fcamStream;
        _modalCamaraFactura.show();

        document.getElementById('facturaVideo').onloadedmetadata = function () { inicializarCamaraFactura(); };
        document.getElementById('facturaCameraViewport').addEventListener('click', enfocarFactura);
    }).catch(function () {
        Swal.fire('Cámara', 'No se pudo acceder a la cámara. Verifica los permisos del navegador.', 'error');
    });
}

function inicializarCamaraFactura() {
    if (!_fcamTrack) return;
    const caps = _fcamTrack.getCapabilities ? _fcamTrack.getCapabilities() : {};
    if (caps.torch) {
        document.getElementById('btnFcamTorch').style.display = 'flex';
        document.getElementById('btnFcamTorchPlaceholder').style.display = 'none';
    }
    if (caps.focusMode && caps.focusMode.includes('continuous')) {
        _fcamTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function(){});
        document.getElementById('fcamFocusStatus').textContent = 'CONTINUO';
        document.getElementById('fcamFocusStatus').className   = 'badge bg-success';
    }
    mostrarFocusToastFactura('Toca la pantalla para enfocar', 2000);
}

function enfocarFactura(e) {
    const viewport = document.getElementById('facturaCameraViewport');
    const ring     = document.getElementById('facturaFocusRing');
    const rect     = viewport.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    ring.classList.remove('active', 'locked');
    void ring.offsetWidth;
    ring.classList.add('active');

    document.getElementById('fcamFocusStatus').textContent = 'ENFOCANDO...';
    document.getElementById('fcamFocusStatus').className   = 'badge bg-warning text-dark';

    if (_fcamTrack) {
        const xR = x / rect.width;
        const yR = y / rect.height;
        _fcamTrack.applyConstraints({ advanced: [{ pointsOfInterest: [{ x: xR, y: yR }], focusMode: 'single-shot' }] })
            .then(function () {
                ring.classList.add('locked');
                document.getElementById('fcamFocusStatus').textContent = 'ENFOCADO';
                document.getElementById('fcamFocusStatus').className   = 'badge bg-success';
                mostrarFocusToastFactura('✓ Enfocado', 1500);
                setTimeout(function () {
                    if (_fcamTrack) _fcamTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function(){});
                    document.getElementById('fcamFocusStatus').textContent = 'CONTINUO';
                }, 2000);
            }).catch(function () {
                ring.classList.add('locked');
                mostrarFocusToastFactura('Enfoque ajustado', 1200);
                document.getElementById('fcamFocusStatus').textContent = 'AUTO';
                document.getElementById('fcamFocusStatus').className   = 'badge bg-secondary';
            });
    }
    setTimeout(function () { ring.classList.remove('active', 'locked'); }, 2500);
}

function mostrarFocusToastFactura(msg, dur) {
    const toast = document.getElementById('facturaFocusToast');
    if (_fcamToastTimer) clearTimeout(_fcamToastTimer);
    toast.textContent = msg; toast.style.opacity = '1';
    _fcamToastTimer = setTimeout(function () { toast.style.opacity = '0'; }, dur || 1500);
}

function toggleLinternaFactura() {
    if (!_fcamTrack) return;
    _fcamTorchOn = !_fcamTorchOn;
    _fcamTrack.applyConstraints({ advanced: [{ torch: _fcamTorchOn }] })
        .then(function () { document.getElementById('btnFcamTorch').classList.toggle('on', _fcamTorchOn); })
        .catch(function () { _fcamTorchOn = false; Swal.fire('Linterna', 'Este dispositivo no soporta linterna.', 'info'); });
}

function cerrarCamaraFactura() {
    if (_fcamTorchOn && _fcamTrack) {
        _fcamTrack.applyConstraints({ advanced: [{ torch: false }] }).catch(function(){});
        _fcamTorchOn = false;
    }
    if (_fcamStream) {
        _fcamStream.getTracks().forEach(t => t.stop());
        _fcamStream = null; _fcamTrack = null;
    }
    const vp = document.getElementById('facturaCameraViewport');
    if (vp) { const vp2 = vp.cloneNode(true); vp.parentNode.replaceChild(vp2, vp); }
    if (_modalCamaraFactura) _modalCamaraFactura.hide();

    const torch = document.getElementById('btnFcamTorch');
    if (torch) torch.style.display = 'none';
    const ph = document.getElementById('btnFcamTorchPlaceholder');
    if (ph) ph.style.display = 'block';
    const st = document.getElementById('fcamFocusStatus');
    if (st) { st.textContent = 'AUTO'; st.className = 'badge bg-secondary'; }
    const ring = document.getElementById('facturaFocusRing');
    if (ring) ring.className = '';
}

function capturarFotoFactura() {
    const video  = document.getElementById('facturaVideo');
    const canvas = document.getElementById('facturaCanvas');
    const ctx    = canvas.getContext('2d');

    canvas.width  = video.videoWidth  || video.clientWidth;
    canvas.height = video.videoHeight || video.clientHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(function (blob) {
        const file = new File([blob], `factura_${Date.now()}.jpg`, { type: 'image/jpeg' });
        cerrarCamaraFactura();
        agregarFotoEvidencia(file);
    }, 'image/jpeg', 0.85);
}

/* ---- Guardar ---- */
function guardarFactura() {
    const nf   = $('#numeroFactura').val().trim();
    const fecha = $('#fecha').val().trim();
    const prov  = parseInt($('#idProveedor').val(), 10);
    const notas = $('#notas').val().trim();

    if (!nf)        { Swal.fire('Atención', 'El número de factura es requerido.', 'warning'); return; }
    if (!fecha)     { Swal.fire('Atención', 'La fecha es requerida.', 'warning'); return; }
    if (!prov)      { Swal.fire('Atención', 'Debe seleccionar un proveedor.', 'warning'); return; }
    if (lineasDetalle.length === 0) { Swal.fire('Atención', 'Debe agregar al menos un producto.', 'warning'); return; }

    const hayInvalido = lineasDetalle.some(l => l.cantidad <= 0 || l.costo_con_iva < 0);
    if (hayInvalido) { Swal.fire('Atención', 'Revise las cantidades y costos — no pueden ser negativos o cero.', 'warning'); return; }

    if (fotosEvidencia.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Foto obligatoria',
            text: 'Debe adjuntar al menos una foto de evidencia de la factura para poder guardarla.',
            confirmButtonColor: '#0E544C',
        }).then(() => {
            abrirModalFotoFactura();
        });
        return;
    }

    const formData = new FormData();
    formData.append('numero_factura', nf);
    formData.append('fecha', fecha);
    formData.append('id_proveedor', prov);
    formData.append('notas', notas);
    formData.append('detalle', JSON.stringify(lineasDetalle.map(l => ({
        id_presentacion: l.id_presentacion,
        cantidad: l.cantidad,
        costo_con_iva: l.costo_con_iva,
    }))));
    fotosEvidencia.forEach(f => {
        formData.append('fotos[]', f.file);
    });

    const btnGuardar = $('#btnGuardar');
    btnGuardar.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Guardando…');

    $.ajax({
        url: 'ajax/facturas_guardar.php',
        method: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        dataType: 'json',
        success: function (res) {
            if (res.success) {
                Swal.fire({
                    icon: 'success',
                    title: '¡Factura guardada!',
                    text: res.message,
                    confirmButtonColor: '#0E544C',
                }).then(() => {
                    window.location.href = 'facturas_historial.php';
                });
            } else {
                Swal.fire('Error', res.message || 'No se pudo guardar.', 'error');
                btnGuardar.prop('disabled', false).html('<i class="bi bi-floppy me-1"></i>Guardar Factura');
            }
        },
        error: function () {
            Swal.fire('Error', 'Error de conexión al guardar.', 'error');
            btnGuardar.prop('disabled', false).html('<i class="bi bi-floppy me-1"></i>Guardar Factura');
        }
    });
}

/* ---- Helpers ---- */
function escH(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escHJs(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'\\"');
}
