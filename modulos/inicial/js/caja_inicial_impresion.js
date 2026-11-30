/* ============================================================
   caja_inicial_impresion.js — Ticket térmico 80mm de Caja Inicial
   POS Batidos Pitaya

   Usa plantillaBase() de pos_impresion_termica.js (cargado antes).
   Todo CSS es inline → funciona con _imprimirHtml/_imprimirEnPaginaPrincipal.

   Expone: window.renderizarTicketCajaInicial(datos) → string HTML
   ============================================================ */

'use strict';

(function (window) {

    /* ── Helpers ──────────────────────────────────────────────── */
    const fmtNIO = n => 'C$ ' + parseFloat(n || 0).toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtUSD = n => '$ ' + parseFloat(n || 0).toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    function parseLocalDT(str) {
        if (!str) return null;
        if (str instanceof Date) return isNaN(str.getTime()) ? null : str;
        str = String(str).trim();
        if (!str || str === '0000-00-00' || str === '0000-00-00 00:00:00') return null;
        const m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
        if (m) {
            return new Date(
                parseInt(m[1], 10),
                parseInt(m[2], 10) - 1,
                parseInt(m[3], 10),
                m[4] !== undefined ? parseInt(m[4], 10) : 0,
                m[5] !== undefined ? parseInt(m[5], 10) : 0,
                m[6] !== undefined ? parseInt(m[6], 10) : 0
            );
        }
        const d = new Date(str.replace(' ', 'T'));
        return isNaN(d.getTime()) ? null : d;
    }

    function fmtFecha(dt) {
        if (!dt) return '—';
        if (typeof window.formatoFechaPOS === 'function') return window.formatoFechaPOS(dt);
        const d = parseLocalDT(dt);
        if (!d) return dt;
        const dia = String(d.getDate()).padStart(2, '0');
        const mes = MESES[d.getMonth()] || '';
        const anio = String(d.getFullYear()).slice(-2);
        return `${dia}-${mes}-${anio}`;
    }

    function fmtDT(dt) {
        if (!dt) return '—';
        if (typeof window.formatoFechaHoraPOS === 'function') return window.formatoFechaHoraPOS(dt);
        const d = parseLocalDT(dt);
        if (!d) return dt;
        let horas = d.getHours();
        const min = String(d.getMinutes()).padStart(2, '0');
        const ampm = horas >= 12 ? 'pm' : 'am';
        horas = horas % 12 || 12;
        return `${fmtFecha(d)} ${String(horas).padStart(2, '0')}:${min} ${ampm}`;
    }

    const sep = () => '<hr style="border:none;border-top:1px dashed #000;margin:3px 0;">';
    const sep2 = () => '<hr style="border:none;border-top:2px solid #000;margin:5px 0;">';
    const titulo = t => `<div style="font-weight:bold;font-size:9pt;margin:4px 0 2px;">${t}</div>`;

    /* ── Render principal ─────────────────────────────────────── */
    function renderizarTicketCajaInicial(datos) {
        const d = datos || {};
        const detalles = d.detalles || [];
        const tc = parseFloat(d.tipo_cambio_usado || 36.6);
        const totalNIO = parseFloat(d.total_cordobas || 0);
        const totalUSD = parseFloat(d.total_dolares || 0);
        const totalUSDenNIO = parseFloat(d.total_dolares_en_cordobas || (totalUSD * tc));
        const totalGlobal = parseFloat(d.total_efectivo_global || (totalNIO + totalUSDenNIO));

        const nioRows = detalles.filter(r => r.moneda === 'NIO');
        const usdRows = detalles.filter(r => r.moneda === 'USD');

        let body = '';

        /* ── Cabecera ── */
        body += `
<div style="text-align:center;margin-bottom:4px;">
  <img src="/assets/img/logo_pitaya.png" style="max-width:50mm;display:block;margin:0 auto 3px;" alt="Pitaya">
  <div style="font-size:11pt;font-weight:bold;letter-spacing:0.5mm;">CAJA INICIAL</div>
  <div style="font-size:9pt;">${d.sucursal || ''}</div>
</div>
${sep2()}
<table style="width:100%;font-size:8.5pt;border-collapse:collapse;">
  ${d.caja_inicial_id ? `<tr><td><b>Registro</b></td><td style="text-align:right;">#${d.caja_inicial_id}</td></tr>` : ''}
  <tr><td><b>Fecha</b></td><td style="text-align:right;">${fmtFecha(d.fecha)}</td></tr>
  <tr><td><b>Cajero</b></td><td style="text-align:right;">${d.cajero || ''}</td></tr>
  <tr><td><b>Tipo de Cambio</b></td><td style="text-align:right;">C$ ${tc.toFixed(2)}</td></tr>
</table>
${sep2()}`;

        /* ── Conteo por denominación (todas las denominaciones y cantidades) ── */
        body += titulo('CONTEO DE EFECTIVO');

        body += `<div style="font-size:8pt;font-weight:bold;margin:3px 0 2px;">Córdobas (NIO)</div>`;
        body += `<table style="width:100%;font-size:7.8pt;border-collapse:collapse;">
  <tr>
    <th style="text-align:left;border-bottom:1px solid #000;padding-bottom:1mm;">Denominación</th>
    <th style="text-align:center;border-bottom:1px solid #000;padding-bottom:1mm;">Cant.</th>
    <th style="text-align:right;border-bottom:1px solid #000;padding-bottom:1mm;">Total</th>
  </tr>`;
        nioRows.forEach(r => {
            const denom = parseFloat(r.denominacion);
            const denomStr = denom < 1 ? denom.toFixed(2) : denom.toFixed(2).replace('.00', '');
            const cant = parseInt(r.cantidad, 10) || 0;
            body += `<tr>
  <td>C$ ${denomStr}</td>
  <td style="text-align:center;">${cant}</td>
  <td style="text-align:right;">${fmtNIO(r.total)}</td>
</tr>`;
        });
        body += `<tr style="border-top:1px solid #000;font-weight:bold;">
  <td colspan="2">Total Córdobas</td>
  <td style="text-align:right;">${fmtNIO(totalNIO)}</td>
</tr></table>`;

        body += `<div style="font-size:8pt;font-weight:bold;margin:5px 0 2px;">Dólares (USD)</div>`;
        body += `<table style="width:100%;font-size:7.8pt;border-collapse:collapse;">
  <tr>
    <th style="text-align:left;border-bottom:1px solid #000;padding-bottom:1mm;">Denominación</th>
    <th style="text-align:center;border-bottom:1px solid #000;padding-bottom:1mm;">Cant.</th>
    <th style="text-align:right;border-bottom:1px solid #000;padding-bottom:1mm;">Total</th>
  </tr>`;
        usdRows.forEach(r => {
            const denom = parseFloat(r.denominacion).toFixed(2).replace('.00', '');
            const cant = parseInt(r.cantidad, 10) || 0;
            body += `<tr>
  <td>$ ${denom}</td>
  <td style="text-align:center;">${cant}</td>
  <td style="text-align:right;">${fmtUSD(r.total)}</td>
</tr>`;
        });
        body += `<tr style="border-top:1px solid #000;font-weight:bold;">
  <td colspan="2">Total Dólares</td>
  <td style="text-align:right;">${fmtUSD(totalUSD)}</td>
</tr>
<tr style="font-weight:bold;">
  <td colspan="2">Dólares en Córdobas</td>
  <td style="text-align:right;">${fmtNIO(totalUSDenNIO)}</td>
</tr></table>`;

        /* ── Total global ── */
        body += `
${sep()}
<table style="width:100%;font-size:9.5pt;font-weight:bold;border-collapse:collapse;margin:2px 0;">
  <tr>
    <td>TOTAL CAJA INICIAL</td>
    <td style="text-align:right;">${fmtNIO(totalGlobal)}</td>
  </tr>
</table>`;

        /* ── Firma ── */
        body += `
${sep2()}
<div style="font-size:7.5pt;margin-top:3mm;">Generado: ${fmtDT(d.generado_en || new Date())}</div>
<div style="margin-top:10mm;font-size:8pt;">Firma cajero: ____________________</div>
<div style="margin-top:2mm;font-size:8pt;">Nombre: ${d.cajero || ''}</div>
<div style="margin-bottom:5mm;"></div>`;

        return (typeof plantillaBase === 'function')
            ? plantillaBase(body)
            : _fallbackHtml(body);
    }

    function _fallbackHtml(body) {
        return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<style>
@media print { @page { size:80mm auto; margin:0mm 1mm; } html,body { width:78mm; } }
body { font-family: Arial, sans-serif; font-size: 9pt; margin:0; padding:0; }
.ticket-wrapper { width:78mm; margin:0 auto; padding:0 1mm; }
</style></head><body><div class="ticket-wrapper">${body}</div></body></html>`;
    }

    window.renderizarTicketCajaInicial = renderizarTicketCajaInicial;

})(window);
