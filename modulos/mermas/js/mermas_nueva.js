/* ============================================================
   mermas_nueva.js — Formulario Nueva Merma POS
   ============================================================ */

let lineasDetalle = [];   // { id_presentacion, nombre, presentacion, cantidad, id_tipo_incidencia, tipo_nombre, tipo_cobro, observacion }
let busquedaTimer = null;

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
    } else {
        lineasDetalle.push({
            id_presentacion: id,
            nombre: nombre,
            presentacion: presentacion,
            cantidad: cantidad,
            id_tipo_incidencia: idTipo,
            tipo_nombre: tipoNombre,
            tipo_cobro: tipoCobro,
            observacion: observacion
        });
    }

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
        tbody.html('<tr><td colspan="6" class="empty-detalle"><i class="bi bi-box-seam me-1"></i>Busque y agregue productos arriba.</td></tr>');
        return;
    }
    lineasDetalle.forEach((l, idx) => {
        const badgeCobro = l.tipo_cobro ? '<span class="badge-cobro">Cobro</span>' : '';
        const obsHtml = l.observacion ? escH(l.observacion) : '<span class="text-muted">—</span>';
        tbody.append(`
            <tr id="fila-${idx}">
                <td>${idx + 1}</td>
                <td>
                    <strong>${escH(l.nombre)}</strong>
                    ${l.presentacion ? `<small class="d-block text-muted">${escH(l.presentacion)}</small>` : ''}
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

    const payload = {
        lineas: lineasDetalle.map(l => ({
            id_producto_presentacion: l.id_presentacion,
            cantidad: l.cantidad,
            id_tipo_incidencia: l.id_tipo_incidencia,
            observacion: l.observacion
        }))
    };

    const btn = $('#btnGuardar');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Guardando…');

    $.ajax({
        url: 'ajax/mermas_guardar.php',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(payload),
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

/* ---- Helpers ---- */
function escH(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
