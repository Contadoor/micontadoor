// MC-PAGOS-1 (Luciano 28-11): «Estado de tus pagos». Lo que Contadoor paga por el cliente (IVA, cotizaciones, otros), EN VIVO desde Gestoor
// (mc.mis_pagos): si esperamos sus fondos, si ya los conciliamos, si estamos pagando o si ya quedó pagado. Solo lectura; todo escapado con html``.
import { html, clp, fecha, mesDe } from './util.js';

export const ESTADO_PAGO = {
  esperando_fondos: ['c-pend', 'Esperando tu transferencia'],
  fondos_parciales: ['c-pend', 'Recibimos una parte'],
  en_revision: ['c-gris', 'En revisión'],
  fondos_recibidos: ['c-conc', 'Recibimos tus fondos'],
  por_pagar: ['c-pend', 'Por pagar'],
  pagando: ['c-conc', 'Pagando'],
  pagado: ['c-ok', 'Pagado ✓'],
};

/** Tarjeta del Inicio: solo si hay pagos en los últimos meses. p = normalizarPagos(...) | {estado:'error'} | null. */
export function tarjetaPagos(p) {
  if (!p || p.estado !== 'ok' || !p.lista.length) return '';
  const abiertos = p.lista.filter((x) => x.estado !== 'pagado').length;
  return html`<div class="card pagos-card"><div class="hd"><h3>Estado de tus pagos</h3><span class="chip ${abiertos ? 'c-pend' : 'c-ok'}">${abiertos ? (abiertos === 1 ? '1 en curso' : abiertos + ' en curso') : 'Todo pagado'}</span></div>
    ${p.lista.slice(0, 6).map((x) => { const [k, t] = ESTADO_PAGO[x.estado];
      return html`<div class="fila"><div class="t"><b>${x.concepto}</b><span class="xs">${mesDe(x.periodo)}${x.pagadoEl ? ' · pagado el ' + fecha(x.pagadoEl) : ''}</span></div><div class="v"><b>${clp(x.monto)}</b><span class="chip ${k}">${t}</span></div></div>`; })}
    <div class="xs mt8">Se actualiza solo: te avisamos cuando recibimos tus fondos y cuando queda pagado.</div></div>`;
}
