/* ============================================================
   mermas_nueva.js — Formulario Nueva Merma POS
   ============================================================ */

let lineasDetalle = [];   // { id_presentacion, nombre, presentacion, cantidad, id_tipo_incidencia, tipo_nombre, tipo_cobro, observacion, fotos: [{file, previewUrl, nombre}] }
let fotosPendientesLinea = [];
let lineaFotoActiva = -1; // -1 = Caja 1 pendiente, >= 0 = índice en lineasDetalle
let busquedaTimer = null;

// Variables cámara
let _modalFotosMerma = null;
let _modalCamaraMerma = null;
let _mcamStream = null;
let _mcamTrack = null;
let _mcamTorchOn = false;
let _mcamToastTimer = null;

$(document).ready(function () {
    cargarTipos();

    $('#btnAgregarProducto').on('click', agregarProducto);

    // Autocomplete de productos (replica estructura de detalle_despacho.js)
    $('#input-busqueda-producto').on('input', function () {
        clearTimeout(busquedaTimer);
        const q = $(this).val().trim();

        $(this).removeData('selected-id').removeData('selected-presentacion');

        if (q.length >= 1) {
            busquedaTimer = setTimeout(() => {
                $.ajax({
                    url: 'ajax/mermas_get_productos.php',
                    data: { q: q },
                    dataType: 'json',
                    success: function (res) {
                        let html = '';
                        if (!res.success) {
                            html = '<span class="dropdown-item text-danger">Error al cargar productos.</span>';
                        } else if (res.productos && res.productos.length > 0) {
                            res.productos.forEach(p => {
                                const pres = p.presentacion ? ` <small class="text-muted">(${escH(p.presentacion)})</small>` : '';
                                html += `<a class="dropdown-item option-producto" href="#"
                                            data-id="${p.id}"
                                            data-nombre="${escH(p.Nombre)}"
                                            data-presentacion="${escH(p.presentacion || '')}">${escH(p.Nombre)}${pres}</a>`;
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
        $('#input-busqueda-producto')
            .val(nombre)
            .data('selected-id', id)
            .data('selected-presentacion', presentacion);
        $('#dropdown-productos').hide();
        $('#input-cantidad-merma').focus();
    });

    $(document).on('click', function (e) {
        if (!$(e.target).closest('#input-busqueda-producto, #dropdown-productos').length) {
            $('#dropdown-productos').hide();
        }
    });

    $('#idTipoIncidencia').on('change', function () {
        mostrarInfoTipo($(this).find(':selected'));
    });
});

/* ---- Tipos de incidencia ---- */
function cargarTipos() {
    $.get('ajax/mermas_get_tipos.php', function (res) {
        if (!res.success) return;
        const sel = $('#idTipoIncidencia');
        sel.find('option:not(:first)').remove();
        res.tipos.forEach(t => {
            const cobro = t.es_cobro == 1 ? ' ⚠ Cobro' : '';
            sel.append(`<option value="${t.id}"
                data-nombre="${escH(t.nombre)}"
                data-categoria="${escH(t.categoria_merma)}"
                data-descripcion="${escH(t.descripcion || '')}"
                data-cobro="${t.es_cobro}"
                data-aprobacion="${t.necesita_aprobacion}"
                >${escH(t.nombre)}${cobro}</option>`);
        });
    }, 'json');
}

function mostrarInfoTipo(opt) {
    const info = $('#infoTipo');
    if (!opt.val()) { info.hide(); return; }
    const desc = opt.data('descripcion') || '';
    const cat = opt.data('categoria') || '';
    const cobro = opt.data('cobro') == 1;
    const aprov = opt.data('aprobacion') == 1;

    let html = `<strong>${escH(cat)}</strong>`;
    if (desc) html += ` — ${escH(desc)}`;
    if (cobro) html += ' &nbsp;<span class="badge-cobro">Cobro</span>';
    if (aprov) html += ' &nbsp;<span style="font-size:.7rem;color:#6b21a8;">Requiere aprobación</span>';

    info.removeClass('es-cobro').toggleClass('es-cobro', cobro);
    info.html(html).show();
}

/* ---- Agregar línea ---- */
function agregarProducto() {
    const inputProd = $('#input-busqueda-producto');
    const id = parseInt(inputProd.data('selected-id'), 10);
    const nombre = inputProd.val().trim();
    const presentacion = inputProd.data('selected-presentacion') || '';

    const cantidad = parseFloat($('#input-cantidad-merma').val());
    const selTipo = $('#idTipoIncidencia');
    const idTipo = parseInt(selTipo.val(), 10);
    const optTipo = selTipo.find(':selected');
    const tipoNombre = optTipo.data('nombre') || optTipo.text().trim();
    const tipoCobro = optTipo.data('cobro') == 1;
    const observacion = $('#observacion').val().trim();

    if (!id) {
        Swal.fire('Atención', 'Seleccione un producto del listado.', 'warning');
        return;
    }
    if (!cantidad || cantidad <= 0) {
        Swal.fire('Atención', 'Coloque una cantidad válida mayor a 0.', 'warning');
        return;
    }
    if (!idTipo) {
        Swal.fire('Atención', 'Debe seleccionar un tipo de incidencia.', 'warning');
        return;
    }

    const existe = lineasDetalle.findIndex(l =>
        l.id_presentacion === id &&
        l.id_tipo_incidencia === idTipo &&
        l.observacion === observacion
    );
    if (existe >= 0) {
        lineasDetalle[existe].cantidad = parseFloat((lineasDetalle[existe].cantidad + cantidad).toFixed(2));
        if (fotosPendientesLinea.length > 0) {
            lineasDetalle[existe].fotos.push(...fotosPendientesLinea);
        }
    } else {
        lineasDetalle.push({
            id_presentacion: id,
            nombre: nombre,
            presentacion: presentacion,
            cantidad: cantidad,
            id_tipo_incidencia: idTipo,
            tipo_nombre: tipoNombre,
            tipo_cobro: tipoCobro,
            observacion: observacion,
            fotos: [...fotosPendientesLinea]
        });
    }

    fotosPendientesLinea = [];
    actualizarBadgeFotoPendiente();

    inputProd.val('').removeData('selected-id').removeData('selected-presentacion');
    $('#input-cantidad-merma').val('');
    $('#idTipoIncidencia').val('');
    $('#infoTipo').hide();
    $('#observacion').val('');
    inputProd.focus();

    renderizarDetalle();
}

/* ---- Render tabla detalle ---- */
function renderizarDetalle() {
    const tbody = $('#tablaDetalleBody');
    tbody.empty();
    if (!lineasDetalle.length) {
        tbody.html('<tr><td colspan="7" class="empty-detalle"><i class="bi bi-box-seam me-1"></i>Busque y agregue productos arriba.</td></tr>');
        return;
    }
    lineasDetalle.forEach((l, idx) => {
        const badgeCobro = l.tipo_cobro ? '<span class="badge-cobro">Cobro</span>' : '';
        const obsHtml = l.observacion ? escH(l.observacion) : '<span class="text-muted">—</span>';
        const numFotos = l.fotos ? l.fotos.length : 0;
        const fotoCls = numFotos > 0 ? 'ok' : 'empty';
        const fotoIcon = numFotos > 0 ? 'bi-check-circle-fill' : 'bi-camera';
        const fotoTxt = numFotos > 0 ? `${numFotos} ${numFotos === 1 ? 'foto' : 'fotos'}` : '0 fotos';

        tbody.append(`
            <tr id="fila-${idx}">
                <td>${idx + 1}</td>
                <td>
                    <strong>${escH(l.nombre)}</strong>
                </td>
                <td style="width:120px;">
                    <input type="number" id="qty-${idx}" class="input-tabla"
                           min="0.01" step="0.01" value="${l.cantidad}"
                           oninput="actualizarCantidad(${idx}, this.value)">
                </td>
                <td>
                    <span>${escH(l.tipo_nombre)}</span>${badgeCobro}
                </td>
                <td>${obsHtml}</td>
                <td class="text-center">
                    <button type="button" class="btn-foto-linea ${fotoCls}" onclick="abrirModalFotos(${idx})">
                        <i class="bi ${fotoIcon}"></i> ${fotoTxt}
                    </button>
                </td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-danger" onclick="eliminarLinea(${idx})" title="Quitar">
                        <i class="bi bi-trash3"></i>
                    </button>
                </td>
            </tr>`);
    });
}

function actualizarCantidad(idx, val) {
    if (idx < 0 || idx >= lineasDetalle.length) return;
    lineasDetalle[idx].cantidad = parseFloat(val) || 0;
}

function eliminarLinea(idx) {
    const linea = lineasDetalle[idx];
    if (linea && linea.fotos) {
        linea.fotos.forEach(f => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
    }
    lineasDetalle.splice(idx, 1);
    renderizarDetalle();
}

/* ---- Guardar ---- */
function guardarMerma() {
    if (!lineasDetalle.length) { Swal.fire('Atención', 'Debe agregar al menos un producto.', 'warning'); return; }

    const hayCantidadInvalida = lineasDetalle.some(l => l.cantidad <= 0);
    if (hayCantidadInvalida) { Swal.fire('Atención', 'Todas las cantidades deben ser mayores a 0.', 'warning'); return; }

    const hayTipoInvalido = lineasDetalle.some(l => !l.id_tipo_incidencia);
    if (hayTipoInvalido) { Swal.fire('Atención', 'Todas las líneas deben tener un tipo de incidencia.', 'warning'); return; }

    const idxSinFoto = lineasDetalle.findIndex(l => !l.fotos || l.fotos.length < 1);
    if (idxSinFoto >= 0) {
        const l = lineasDetalle[idxSinFoto];
        Swal.fire({
            icon: 'warning',
            title: 'Evidencia obligatoria',
            text: `La línea #${idxSinFoto + 1} (${l.nombre}) requiere al menos 1 foto de evidencia.`,
            confirmButtonColor: '#0E544C'
        }).then(() => abrirModalFotos(idxSinFoto));
        return;
    }

    const formData = new FormData();
    formData.append('lineas', JSON.stringify(lineasDetalle.map(l => ({
        id_producto_presentacion: l.id_presentacion,
        cantidad: l.cantidad,
        id_tipo_incidencia: l.id_tipo_incidencia,
        observacion: l.observacion
    }))));

    lineasDetalle.forEach((l, idx) => {
        l.fotos.forEach(f => {
            formData.append(`fotos_linea_${idx}[]`, f.file);
        });
    });

    const btn = $('#btnGuardar');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Guardando…');

    $.ajax({
        url: 'ajax/mermas_guardar.php',
        method: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        dataType: 'json',
        success: function (res) {
            if (res.success) {
                Swal.fire({
                    icon: 'success',
                    title: '¡Merma registrada!',
                    text: res.message,
                    confirmButtonColor: '#0E544C',
                }).then(() => { window.location.href = 'mermas_historial.php'; });
            } else {
                Swal.fire('Error', res.message || 'No se pudo guardar.', 'error');
                btn.prop('disabled', false).html('<i class="bi bi-floppy me-1"></i>Guardar Merma');
            }
        },
        error: function () {
            Swal.fire('Error', 'Error de conexión al guardar.', 'error');
            btn.prop('disabled', false).html('<i class="bi bi-floppy me-1"></i>Guardar Merma');
        }
    });
}

/* ================================================================
   EVIDENCIA FOTOGRÁFICA POR LÍNEA (Referencia Aligeramiento)
   ================================================================ */
function getFotosTargetArray(idx) {
    if (idx === -1) return fotosPendientesLinea;
    return (lineasDetalle[idx] && lineasDetalle[idx].fotos) ? lineasDetalle[idx].fotos : [];
}

function actualizarBadgeFotoPendiente() {
    const count = fotosPendientesLinea.length;
    const btn = $('#btnFotosPendiente');
    btn.removeClass('empty ok').addClass(count > 0 ? 'ok' : 'empty');
    $('#badgeFotosPendiente').text(count);
}

function abrirModalFotos(idx) {
    lineaFotoActiva = idx;
    if (!_modalFotosMerma) {
        _modalFotosMerma = new bootstrap.Modal(document.getElementById('modalFotosMerma'));
    }

    let sub = 'Nueva línea por agregar';
    if (idx === -1) {
        const prodNom = $('#input-busqueda-producto').val().trim();
        if (prodNom) sub = prodNom;
    } else if (lineasDetalle[idx]) {
        sub = `Línea #${idx + 1} · ${lineasDetalle[idx].nombre}`;
    }
    $('#fotoMermaInfo').text(sub);

    renderizarGaleriaFotos();
    _modalFotosMerma.show();
}

function renderizarGaleriaFotos() {
    const fotos = getFotosTargetArray(lineaFotoActiva);
    const gallery = $('#mermaFotosGallery');

    if (!fotos.length) {
        gallery.html(`
            <div class="merma-fotos-empty">
                <i class="bi bi-camera"></i>
                <div>Aún no hay fotos adjuntas.<br><small>Toma una foto o sube un archivo (mínimo 1 obligatoria).</small></div>
            </div>
        `);
        return;
    }

    let html = '<div class="merma-fotos-gallery">';
    fotos.forEach((f, i) => {
        html += `
            <div class="merma-foto-card">
                <img src="${f.previewUrl}" class="merma-foto-card-img" alt="Evidencia ${i + 1}" onclick="verFotoAmpliada('${f.previewUrl}')">
                <div class="merma-foto-card-footer">
                    <small class="text-muted text-truncate" style="max-width:75px;">Foto ${i + 1}</small>
                    <button type="button" class="btn-delete-foto" onclick="eliminarFotoLinea(${i})">
                        <i class="bi bi-trash3"></i> Quitar
                    </button>
                </div>
            </div>`;
    });
    html += '</div>';
    gallery.html(html);
}

function verFotoAmpliada(url) {
    Swal.fire({
        imageUrl: url,
        imageAlt: 'Evidencia fotográfica',
        showConfirmButton: false,
        showCloseButton: true,
        width: 'auto',
        padding: '0.5rem'
    });
}

function eliminarFotoLinea(fotoIdx) {
    const fotos = getFotosTargetArray(lineaFotoActiva);
    if (!fotos[fotoIdx]) return;
    if (fotos[fotoIdx].previewUrl) URL.revokeObjectURL(fotos[fotoIdx].previewUrl);
    fotos.splice(fotoIdx, 1);

    renderizarGaleriaFotos();
    if (lineaFotoActiva === -1) actualizarBadgeFotoPendiente();
    else renderizarDetalle();
}

function redimensionarYComprimirImagen(file, maxDimension = 1600, calidad = 0.80) {
    return new Promise(function (resolve) {
        if (!file || !file.type || !file.type.startsWith('image/')) return resolve(file);
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                try {
                    let w = img.naturalWidth || img.width;
                    let h = img.naturalHeight || img.height;
                    if (w <= maxDimension && h <= maxDimension && file.size < 800 * 1024) return resolve(file);
                    if (w > maxDimension || h > maxDimension) {
                        if (w > h) { h = Math.round(h * maxDimension / w); w = maxDimension; }
                        else { w = Math.round(w * maxDimension / h); h = maxDimension; }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w; canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    canvas.toBlob(function (blob) {
                        if (!blob) return resolve(file);
                        const name = (file.name ? file.name.replace(/\.[^/.]+$/, '') : 'evidencia') + '.jpg';
                        resolve(new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }));
                    }, 'image/jpeg', calidad);
                } catch (err) { resolve(file); }
            };
            img.onerror = function () { resolve(file); };
            img.src = e.target.result;
        };
        reader.onerror = function () { resolve(file); };
        reader.readAsDataURL(file);
    });
}

async function procesarArchivoMermaFoto(input) {
    if (!input.files || !input.files.length) return;
    const files = Array.from(input.files);
    input.value = '';

    for (const file of files) {
        if (!file.type || !file.type.startsWith('image/')) continue;
        let archivoFinal = file;
        try { archivoFinal = await redimensionarYComprimirImagen(file, 1600, 0.80); } catch (e) {}
        agregarFotoAlTarget(archivoFinal);
    }
}

function agregarFotoAlTarget(file) {
    const fotos = getFotosTargetArray(lineaFotoActiva);
    const previewUrl = URL.createObjectURL(file);
    fotos.push({ file, previewUrl, nombre: file.name });

    renderizarGaleriaFotos();
    if (lineaFotoActiva === -1) actualizarBadgeFotoPendiente();
    else renderizarDetalle();
}

/* ---- Cámara ---- */
function abrirCamaraMerma() {
    if (!_modalCamaraMerma) {
        _modalCamaraMerma = new bootstrap.Modal(document.getElementById('modalCamaraMerma'));
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        Swal.fire('Cámara', 'Tu navegador no soporta acceso directo a la cámara. Usa "Subir Archivo".', 'info');
        return;
    }

    navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, focusMode: { ideal: 'continuous' } }
    }).then(function (s) {
        _mcamStream = s;
        _mcamTrack = s.getVideoTracks()[0];
        document.getElementById('mermaVideo').srcObject = _mcamStream;
        _modalCamaraMerma.show();
        document.getElementById('mermaVideo').onloadedmetadata = function () { inicializarCamaraMerma(); };
        document.getElementById('mermaCameraViewport').addEventListener('click', enfocarMerma);
    }).catch(function () {
        Swal.fire('Cámara', 'No se pudo acceder a la cámara. Verifica los permisos del navegador.', 'error');
    });
}

function inicializarCamaraMerma() {
    if (!_mcamTrack) return;
    const caps = _mcamTrack.getCapabilities ? _mcamTrack.getCapabilities() : {};
    if (caps.torch) {
        document.getElementById('btnMcamTorch').style.display = 'flex';
        document.getElementById('btnMcamTorchPlaceholder').style.display = 'none';
    }
    if (caps.focusMode && caps.focusMode.includes('continuous')) {
        _mcamTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
        document.getElementById('mcamFocusStatus').textContent = 'CONTINUO';
        document.getElementById('mcamFocusStatus').className = 'badge bg-success';
    }
    mostrarFocusToastMerma('Toca la pantalla para enfocar', 2000);
}

function enfocarMerma(e) {
    const viewport = document.getElementById('mermaCameraViewport');
    const ring = document.getElementById('mermaFocusRing');
    const rect = viewport.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    ring.classList.remove('active', 'locked');
    void ring.offsetWidth;
    ring.classList.add('active');

    document.getElementById('mcamFocusStatus').textContent = 'ENFOCANDO...';
    document.getElementById('mcamFocusStatus').className = 'badge bg-warning text-dark';

    if (_mcamTrack) {
        _mcamTrack.applyConstraints({ advanced: [{ pointsOfInterest: [{ x: x / rect.width, y: y / rect.height }], focusMode: 'single-shot' }] })
            .then(function () {
                ring.classList.add('locked');
                document.getElementById('mcamFocusStatus').textContent = 'ENFOCADO';
                document.getElementById('mcamFocusStatus').className = 'badge bg-success';
                mostrarFocusToastMerma('✓ Enfocado', 1500);
            }).catch(function () {
                ring.classList.add('locked');
                document.getElementById('mcamFocusStatus').textContent = 'AUTO';
                document.getElementById('mcamFocusStatus').className = 'badge bg-secondary';
            });
    }
    setTimeout(function () { ring.classList.remove('active', 'locked'); }, 2500);
}

function mostrarFocusToastMerma(msg, dur) {
    const toast = document.getElementById('mermaFocusToast');
    if (_mcamToastTimer) clearTimeout(_mcamToastTimer);
    toast.textContent = msg; toast.style.opacity = '1';
    _mcamToastTimer = setTimeout(function () { toast.style.opacity = '0'; }, dur || 1500);
}

function toggleLinternaMerma() {
    if (!_mcamTrack) return;
    _mcamTorchOn = !_mcamTorchOn;
    _mcamTrack.applyConstraints({ advanced: [{ torch: _mcamTorchOn }] })
        .then(function () { document.getElementById('btnMcamTorch').classList.toggle('on', _mcamTorchOn); })
        .catch(function () { _mcamTorchOn = false; Swal.fire('Linterna', 'Este dispositivo no soporta linterna.', 'info'); });
}

function cerrarCamaraMerma() {
    if (_mcamTorchOn && _mcamTrack) {
        _mcamTrack.applyConstraints({ advanced: [{ torch: false }] }).catch(function () {});
        _mcamTorchOn = false;
    }
    if (_mcamStream) {
        _mcamStream.getTracks().forEach(t => t.stop());
        _mcamStream = null; _mcamTrack = null;
    }
    const vp = document.getElementById('mermaCameraViewport');
    if (vp) { const vp2 = vp.cloneNode(true); vp.parentNode.replaceChild(vp2, vp); }
    if (_modalCamaraMerma) _modalCamaraMerma.hide();

    const torch = document.getElementById('btnMcamTorch');
    if (torch) torch.style.display = 'none';
    const ph = document.getElementById('btnMcamTorchPlaceholder');
    if (ph) ph.style.display = 'block';
    const st = document.getElementById('mcamFocusStatus');
    if (st) { st.textContent = 'AUTO'; st.className = 'badge bg-secondary'; }
    const ring = document.getElementById('mermaFocusRing');
    if (ring) ring.className = '';
}

function capturarFotoMerma() {
    const video = document.getElementById('mermaVideo');
    const canvas = document.getElementById('mermaCanvas');
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth || video.clientWidth;
    canvas.height = video.videoHeight || video.clientHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(function (blob) {
        if (!blob) return;
        const file = new File([blob], `merma_evidencia_${Date.now()}.jpg`, { type: 'image/jpeg' });
        cerrarCamaraMerma();
        agregarFotoAlTarget(file);
    }, 'image/jpeg', 0.85);
}

/* ---- Helpers ---- */
function escH(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
