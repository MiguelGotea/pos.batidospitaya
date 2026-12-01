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

    const grupos = {};
    tipos.forEach(t => {
        const cat = t.categoria_merma || 'Otras';
        if (!grupos[cat]) grupos[cat] = [];
        grupos[cat].push(t);
    });

    let html = '';
    Object.keys(grupos).forEach(cat => {
        html += `<div class="mb-3">
            <div class="d-flex align-items-center gap-2 mb-2 pb-1 border-bottom">
                ${badgeCategoriaGuia(cat)}
                <small class="text-muted">(${grupos[cat].length} ${grupos[cat].length === 1 ? 'tipo' : 'tipos'})</small>
            </div>
            <div class="row g-2">`;

        grupos[cat].forEach(t => {
            const cobroBadge = t.es_cobro == 1
                ? '<span class="badge-cobro ms-0"><i class="bi bi-exclamation-triangle-fill me-1"></i>Aplica cobro</span>'
                : '<span class="badge bg-light text-secondary border" style="font-size:.68rem; border-radius:20px;">Sin cobro</span>';
            const aprobBadge = t.necesita_aprobacion == 1
                ? '<span class="badge-merma administrativa" style="font-size:.68rem;">Requiere aprobación</span>'
                : '<span class="badge-merma calidad" style="font-size:.68rem;">Registro directo</span>';

            html += `<div class="col-md-6">
                <div class="p-2 border rounded-3 h-100 bg-white">
                    <div class="fw-bold text-dark mb-1" style="font-size:.9rem;">${escGuia(t.nombre)}</div>
                    <p class="text-muted mb-2" style="font-size:.8rem; line-height:1.35;">${escGuia(t.descripcion || 'Sin descripción.')}</p>
                    <div class="d-flex flex-wrap gap-1">${cobroBadge}${aprobBadge}</div>
                </div>
            </div>`;
        });

        html += `</div></div>`;
    });

    body.html(html);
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
