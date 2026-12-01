<!-- Modal Guía de Mermas -->
<div class="modal fade" id="modalGuiaMermas" tabindex="-1" aria-labelledby="modalGuiaMermasLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content border-0" style="border-radius:12px; overflow:hidden;">
            <div class="modal-detalle-header">
                <h5 class="modal-title" id="modalGuiaMermasLabel">
                    <i class="bi bi-journal-text me-2"></i>Guía de Clasificación de Mermas
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Cerrar" style="margin-left:auto;"></button>
            </div>
            <div class="modal-body p-3" id="guiaMermasBody">
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2"></div>Cargando guía…
                </div>
            </div>
            <div class="modal-footer border-top bg-light py-2">
                <small class="text-muted me-auto">
                    <i class="bi bi-info-circle me-1"></i>Seleccione el tipo de incidencia que mejor describa el motivo de la merma.
                </small>
                <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<script>
let guiaMermasCache = null;

function badgeCategoriaGuia(cat) {
    if (!cat) return '<span class="badge-merma default">General</span>';
    const c = cat.toLowerCase();
    let cls = 'default';
    if (c.includes('operativa')) cls = 'operativa';
    else if (c.includes('natural') || c.includes('vida')) cls = 'natural';
    else if (c.includes('administrativa')) cls = 'administrativa';
    else if (c.includes('falla') || c.includes('equipo')) cls = 'equipo';
    else if (c.includes('calidad') || c.includes('proveedor')) cls = 'calidad';
    return `<span class="badge-merma ${cls}">${escGuia(cat)}</span>`;
}

function escGuia(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderizarGuiaMermas(tipos) {
    const body = $('#guiaMermasBody');
    if (!tipos || !tipos.length) {
        body.html('<p class="text-center text-muted py-4 mb-0">No hay tipos de incidencia activos registrados.</p>');
        return;
    }

    let rows = '';
    tipos.forEach(t => {
        const cobroBadge = t.es_cobro == 1
            ? '<span class="badge-cobro ms-0"><i class="bi bi-exclamation-triangle-fill me-1"></i>Sí</span>'
            : '<span class="badge bg-light text-secondary border" style="font-size:.72rem; border-radius:20px;">No</span>';
        const aprobBadge = t.necesita_aprobacion == 1
            ? '<span class="badge-merma administrativa" style="font-size:.72rem;">Requiere</span>'
            : '<span class="badge-merma calidad" style="font-size:.72rem;">Directo</span>';

        rows += `<tr>
            <td style="white-space:nowrap;">${badgeCategoriaGuia(t.categoria_merma)}</td>
            <td class="fw-bold text-dark" style="white-space:nowrap;">${escGuia(t.nombre)}</td>
            <td class="text-muted" style="font-size:.82rem;">${escGuia(t.descripcion || 'Sin descripción.')}</td>
            <td class="text-center" style="white-space:nowrap;">${cobroBadge}</td>
            <td class="text-center" style="white-space:nowrap;">${aprobBadge}</td>
        </tr>`;
    });

    body.html(`
        <div class="table-responsive">
            <table class="table table-hover table-sm align-middle mb-0 tabla-modal-detalle">
                <thead>
                    <tr>
                        <th>Categoría</th>
                        <th>Tipo de Incidencia</th>
                        <th>Descripción / Cuándo aplica</th>
                        <th class="text-center">Cobro</th>
                        <th class="text-center">Aprobación</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `);
}

function abrirGuiaMermas() {
    const modalEl = document.getElementById('modalGuiaMermas');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();

    if (guiaMermasCache) {
        renderizarGuiaMermas(guiaMermasCache);
        return;
    }

    $.get('ajax/mermas_get_tipos.php', function (res) {
        if (res && res.success) {
            guiaMermasCache = res.tipos || [];
            renderizarGuiaMermas(guiaMermasCache);
        } else {
            $('#guiaMermasBody').html('<p class="text-center text-danger py-4 mb-0">Error al cargar la guía de mermas.</p>');
        }
    }, 'json').fail(function () {
        $('#guiaMermasBody').html('<p class="text-center text-danger py-4 mb-0">Error de conexión al cargar la guía.</p>');
    });
}
</script>
