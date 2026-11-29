// MC-CARTAS-1 (Luciano 29-11): cartas y notificaciones del SII con LO QUE DICEN (texto que lee Cartapra, sin el pie estándar ni correos).
// SII-PET (29-11): «Tus trámites con el SII» CONSOLIDADO. Arriba lo VIGENTE: peticiones administrativas (una sola vez, con su línea de tiempo
// Recibida → Admitida → Cerrada), solicitudes de antecedentes con su fecha límite, y cartas/notificaciones abiertas con su texto.
// Abajo un «Historial» plegado (lo cerrado por el SII o ya gestionado por Contadoor). Solo lectura; todo escapado con html``.
import { html, fecha } from './util.js';
import { I } from './iconos.js';
import { sub, vacio } from './vistas-comunes.js';

const TIPO = { peticion: 'Petición administrativa', solicitud: 'El SII pide antecedentes', carta: 'Carta del SII', notificacion: 'Notificación del SII' };
const ESTADO = { recibida: ['Recibida por el SII', 'c-pend'], admitida: ['En revisión del SII', 'c-pend'], requiere_antecedentes: ['Requiere antecedentes', 'c-venc'],
  cerrada: ['Cerrada por el SII', 'c-ok'], abierta: ['Tu analista la está revisando', 'c-rev'] };
const PASO = { recibida: 'Recibida', admitida: 'Admitida', antecedentes: 'Requiere antecedentes', cerrada: 'Cerrada' };
const CIERRE = { cerrada_sii: 'Cerrada por el SII', atendida: 'Gestionada por Contadoor', antigua: 'Sin movimiento', sin_fecha: 'Sin fecha' };

function hoyCL() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch { return new Date().toISOString().slice(0, 10); } }
function diasHasta(iso) { const a = Date.parse(hoyCL() + 'T00:00:00Z'), b = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z'); return Number.isNaN(a) || Number.isNaN(b) ? null : Math.round((b - a) / 864e5); }
function venceTxt(iso) { const n = diasHasta(iso); if (n === null) return ''; return n < 0 ? `venció hace ${-n} día${n === -1 ? '' : 's'}` : n === 0 ? 'vence HOY' : `vence en ${n} día${n === 1 ? '' : 's'}`; }

function linea(t) {
  if (t.tipo !== 'peticion' && t.tipo !== 'solicitud') return '';
  const hechos = new Set(t.pasos.map((p) => p.paso).filter(Boolean));
  const orden = t.tipo === 'solicitud' ? ['antecedentes', 'cerrada'] : ['recibida', 'admitida', 'cerrada'];
  const act = t.estado === 'cerrada' ? 'cerrada' : t.estado === 'requiere_antecedentes' ? 'antecedentes' : t.estado;
  return html`<ol class="linea-sii" aria-label="Avance del trámite">${orden.map((p) => {
    const cls = p === act ? (p === 'cerrada' ? 'act ok' : p === 'antecedentes' ? 'act urg' : 'act') : hechos.has(p) ? 'hecho' : '';
    return html`<li class="${cls}">${hechos.has(p) || p === act ? I.check : ''}${PASO[p]}</li>`;
  })}</ol>`;
}

function tramite(t, abierta) {
  const est = ESTADO[t.estado] || ESTADO.abierta, grupo = t.tipo === 'peticion' || t.tipo === 'solicitud';
  const titulo = t.tramite || t.titulo;
  const urgente = t.estado === 'requiere_antecedentes';
  return html`<details class="card carta-sii${urgente ? ' urg' : ''}"${abierta ? ' open' : ''}><summary class="an-cab"><span class="t"><b>${titulo}</b>
      <span class="xs bloque">${TIPO[t.tipo] || 'Carta del SII'}${t.numero ? ' · N° ' + t.numero : ''}${!grupo && t.fecha ? ' · ' + fecha(t.fecha, { anio: true }) : ''}</span></span>
      <span class="chips-der">${t.nueva ? html`<span class="chip c-rev">Nueva</span>` : ''}<span class="chip ${est[1]}">${est[0]}</span></span></summary>
    <div class="an-det">
      ${urgente ? html`<div class="aviso-sii urg">${t.fechaLimite ? html`<b>Hay que responder antes del ${fecha(t.fechaLimite, { anio: true })}</b> (${venceTxt(t.fechaLimite)}).` : html`<b>El SII pide corregir o agregar antecedentes.</b>`}
        Tu analista te contactará si necesita algún documento tuyo.</div>` : ''}
      ${linea(t)}
      ${grupo ? html`<div class="sm datos-sii">
        ${t.fechaIngreso ? html`<span>Ingresada el <b>${fecha(t.fechaIngreso, { anio: true })}</b></span>` : ''}
        ${t.estado === 'admitida' && t.plazoSii ? html`<span>El SII tiene <b>${t.plazoSii}</b> para responder${t.plazoSiiFecha ? html` (≈ ${fecha(t.plazoSiiFecha, { anio: true })})` : ''}</span>` : ''}
      </div>` : ''}
      ${t.resultado ? html`<div class="aviso-sii ok"><b>Resultado:</b> ${t.resultado}</div>` : ''}
      ${!grupo && t.plazo ? html`<div class="sm"><b>Plazo para responder:</b> ${t.plazo}</div>` : ''}
      ${t.pasos.map((p) => html`${grupo ? html`<h4 class="paso-sii">${PASO[p.paso] || p.titulo}${p.fecha ? ' · ' + fecha(p.fecha, { anio: true }) : ''}</h4>` : ''}
        ${p.texto ? html`<p class="carta-texto sm">${p.texto}</p>` : html`<div class="sm">No pudimos leer el texto de esta carta. Pídenos el detalle y te lo enviamos.</div>`}`)}
      <div class="xs mt8">${t.estado === 'cerrada' ? 'Si tienes dudas sobre el resultado, escríbenos: te explicamos qué significa.' : 'Tu analista ya la está revisando. Si tienes dudas, escríbenos: te explicamos qué significa y qué hay que hacer.'}</div>
    </div></details>`;
}

function historial(h) {
  return html`<div class="li hist-sii"><div class="t"><b>${h.tramite || h.titulo}</b>
    <span class="xs">${TIPO[h.tipo] || 'Carta del SII'}${h.numero ? ' · N° ' + h.numero : ''}${h.fecha ? ' · ' + fecha(h.fecha, { anio: true }) : ''}</span>
    ${h.resultado ? html`<span class="xs">Resultado: ${h.resultado}</span>` : ''}</div>
    <span class="chip ${h.cierre === 'cerrada_sii' ? 'c-ok' : h.cierre === 'atendida' ? 'c-conc' : 'c-gris'}">${CIERRE[h.cierre] || 'Cerrada'}</span></div>`;
}

/** Pantalla «Tus trámites con el SII». cs = normalizarCartasSii(...) | 'cargando' | 'error' | null (no publicada). */
export function vCartas(ctx, cs) {
  let cuerpo;
  if (cs === 'cargando' || cs === undefined) cuerpo = html`<div class="card"><div class="sm">Cargando tus trámites con el SII…</div></div>`;
  else if (!cs || cs === 'error' || cs.estado !== 'ok') cuerpo = vacio(I.documento, 'No pudimos cargar tus trámites con el SII', 'Vuelve a intentarlo en unos minutos. Si sigue igual, escríbenos.');
  else {
    const v = cs.vigentes || [], hs = cs.historial || [];
    const vig = v.length
      ? html`<div class="sm mb8">Lo que está abierto hoy con el SII: tus peticiones con su avance y las cartas o notificaciones que estamos revisando. Toca una para leerla.</div>
        ${v.map((t, i) => tramite(t, i === 0 && (t.estado === 'requiere_antecedentes' || t.nueva)))}`
      : vacio(I.check, 'Estás al día con el SII', 'No tienes peticiones abiertas ni cartas o notificaciones pendientes.');
    const his = hs.length
      ? html`<details class="card hist"><summary class="an-cab"><span class="t"><b>Historial</b><span class="xs bloque">${hs.length} trámite${hs.length === 1 ? '' : 's'} o carta${hs.length === 1 ? '' : 's'} ya cerrados (12 meses)</span></span></summary>
        <div class="an-det">${hs.map(historial)}</div></details>` : '';
    cuerpo = html`${vig}${his}`;
  }
  return html`${sub('Tus trámites con el SII', { volver: 'inicio' })}<div class="sec">${cuerpo}</div>`;
}
