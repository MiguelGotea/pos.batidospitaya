/* ============================================================
   aligeramiento_impresion.js — Ticket térmico 80mm de Aligeramiento
   POS Batidos Pitaya

   Usa plantillaBase() de pos_impresion_termica.js (cargado antes).
   Todo CSS es inline → funciona con _imprimirHtml/_imprimirEnPaginaPrincipal.
   Sin logo, con campo de firma.

   Expone: window.renderizarTicketAligeramiento(datos) → string HTML
   ============================================================ */

'use strict';

(function (window) {

    /* ── Helpers ──────────────────────────────────────────────── */
    const fmtNIO = n => 'C$ ' + parseFloat(n || 0).toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtNum = n => parseFloat(n || 0).toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtInt = n => Math.round(parseFloat(n || 0)).toLocaleString('es-NI', { maximumFractionDigits: 0 });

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

    function escHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    const sep = () => '<hr style="border:none;border-top:1px dashed #000;margin:3px 0;">';
    const sep2 = () => '<hr style="border:none;border-top:2px solid #000;margin:5px 0;">';

    /* ── Render principal ─────────────────────────────────────── */
    function renderizarTicketAligeramiento(datos) {
        const d = datos || {};
        const detalles = d.detalles || [];
        const tc = parseFloat(d.tipo_cambio_usado || 36.6);
        const totalNIO = parseFloat(d.total_cordobas || 0);
        const totalUSD = parseFloat(d.total_dolares || 0);
        const totalUSDenNIO = parseFloat(d.total_dolares_en_cordobas || (totalUSD * tc));
        const totalGlobal = parseFloat(d.total_global || (totalNIO + totalUSDenNIO));

        const nioRows = detalles.filter(r => r.moneda === 'NIO');
        const usdRows = detalles.filter(r => r.moneda === 'USD');

        let body = '';

        /* ── Cabecera (sin logo) ── */
        const subtitulo = d.aligeramiento_id ? `${escHtml(d.sucursal || '')} · #${d.aligeramiento_id}` : escHtml(d.sucursal || '');
        body += `
<div style="text-align:center;margin-bottom:2px;">
  <div style="font-size:10pt;font-weight:bold;letter-spacing:0.4mm;">ALIGERAMIENTO DE CAJA</div>
  <div style="font-size:8pt;">${subtitulo}</div>
</div>
${sep2()}
<table style="width:100%;font-size:7.5pt;border-collapse:collapse;line-height:1.25;">
  <tr><td><b>Fecha</b></td><td style="text-align:right;">${fmtFecha(d.fecha)}</td></tr>
  <tr><td><b>Colaborador</b></td><td style="text-align:right;">${escHtml(d.colaborador || '')}</td></tr>
  <tr><td><b>Tipo de Cambio</b></td><td style="text-align:right;">C$ ${tc.toFixed(2)}</td></tr>
</table>`;

        if (d.observacion) {
            body += `
<div style="font-size:7.2pt;margin-top:2px;line-height:1.25;">
  <b>Obs:</b> ${escHtml(d.observacion)}
</div>`;
        }

        body += `${sep2()}`;

        /* ── Conteo por denominación: Córdobas (izq) y Dólares (der) ── */
        let tablaNIO = `
<div style="font-size:6.8pt;font-weight:bold;text-align:center;border-bottom:1px solid #000;padding-bottom:0.5mm;margin-bottom:1mm;">CÓRDOBAS (NIO)</div>
<table style="width:100%;font-size:6pt;line-height:1.18;border-collapse:collapse;font-variant-numeric:tabular-nums;">
  <tr>
    <th style="text-align:left;border-bottom:1px solid #000;padding:0.35mm 0;">Den.</th>
    <th style="text-align:center;border-bottom:1px solid #000;padding:0.35mm 0;">Cant</th>
    <th style="text-align:right;border-bottom:1px solid #000;padding:0.35mm 0;">Total</th>
  </tr>`;
        nioRows.forEach(r => {
            const denom = parseFloat(r.denominacion);
            const denomStr = denom < 1 ? denom.toFixed(2) : denom.toFixed(2).replace('.00', '');
            const cant = parseInt(r.cantidad, 10) || 0;
            tablaNIO += `<tr>
  <td style="padding:0.35mm 0;white-space:nowrap;">${denomStr}</td>
  <td style="text-align:center;padding:0.35mm 0;">${cant}</td>
  <td style="text-align:right;padding:0.35mm 0;white-space:nowrap;">${fmtInt(r.total)}</td>
</tr>`;
        });
        tablaNIO += `<tr style="border-top:1px solid #000;font-weight:bold;">
  <td colspan="2" style="padding-top:0.6mm;">Total NIO</td>
  <td style="text-align:right;padding-top:0.6mm;white-space:nowrap;">${fmtNum(totalNIO)}</td>
</tr></table>`;

        let tablaUSD = `
<div style="font-size:6.8pt;font-weight:bold;text-align:center;border-bottom:1px solid #000;padding-bottom:0.5mm;margin-bottom:1mm;">DÓLARES (USD)</div>
<table style="width:100%;font-size:6pt;line-height:1.18;border-collapse:collapse;font-variant-numeric:tabular-nums;">
  <tr>
    <th style="text-align:left;border-bottom:1px solid #000;padding:0.35mm 0;">Den.</th>
    <th style="text-align:center;border-bottom:1px solid #000;padding:0.35mm 0;">Cant</th>
    <th style="text-align:right;border-bottom:1px solid #000;padding:0.35mm 0;">Total</th>
  </tr>`;
        usdRows.forEach(r => {
            const denom = parseFloat(r.denominacion).toFixed(2).replace('.00', '');
            const cant = parseInt(r.cantidad, 10) || 0;
            tablaUSD += `<tr>
  <td style="padding:0.35mm 0;white-space:nowrap;">${denom}</td>
  <td style="text-align:center;padding:0.35mm 0;">${cant}</td>
  <td style="text-align:right;padding:0.35mm 0;white-space:nowrap;">${fmtInt(r.total)}</td>
</tr>`;
        });
        tablaUSD += `<tr style="border-top:1px solid #000;font-weight:bold;">
  <td colspan="2" style="padding-top:0.6mm;">Total USD</td>
  <td style="text-align:right;padding-top:0.6mm;white-space:nowrap;">${fmtNum(totalUSD)}</td>
</tr>
<tr style="font-weight:bold;">
  <td colspan="2" style="padding-top:0.4mm;">En C$</td>
  <td style="text-align:right;padding-top:0.4mm;white-space:nowrap;">${fmtNum(totalUSDenNIO)}</td>
</tr></table>`;

        body += `
<div style="display:flex;gap:1.5mm;align-items:flex-start;width:100%;max-width:70mm;box-sizing:border-box;">
  <div style="flex:1;min-width:0;">${tablaNIO}</div>
  <div style="flex:1;min-width:0;border-left:1px dashed #000;padding-left:1.5mm;">${tablaUSD}</div>
</div>`;

        /* ── Total global ── */
        body += `
${sep()}
<table style="width:100%;font-size:8.8pt;font-weight:bold;border-collapse:collapse;margin:1.5px 0;">
  <tr>
    <td>TOTAL ALIGERAMIENTO</td>
    <td style="text-align:right;">${fmtNIO(totalGlobal)}</td>
  </tr>
</table>`;

        /* ── Firma ── */
        body += `
${sep2()}
<div style="font-size:7pt;margin-top:2mm;">Generado: ${fmtDT(d.generado_en || new Date())}</div>
<div style="margin-top:7mm;font-size:7.5pt;">Firma: ________________________</div>
<div style="margin-top:1.5mm;font-size:7.5pt;">Nombre: ${escHtml(d.colaborador || '')}</div>
<div style="margin-bottom:3mm;"></div>`;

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

    window.renderizarTicketAligeramiento = renderizarTicketAligeramiento;

})(window);
