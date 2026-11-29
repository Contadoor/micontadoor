// MC-CARTAS-1 (Luciano 29-11): «Tus cartas del SII». Cartas y notificaciones de los últimos 12 meses con LO QUE DICEN (texto que lee
// Cartapra del SII, sin el pie estándar ni correos). Solo lectura; todo escapado con html`` y el texto en un <p> con saltos de línea (CSS).
import { html, fecha } from './util.js';
import { I } from './iconos.js';
import { sub, vacio } from './vistas-comunes.js';

function carta(c, abierta) {
  const tipo = c.categoria === 'notificacion' ? 'Notificación del SII' : 'Carta del SII';
  return html`<details class="card carta-sii"${abierta ? ' open' : ''}><summary class="an-cab"><span class="t"><b>${c.titulo}</b>
      <span class="xs bloque">${tipo}${c.fecha ? ' · ' + fecha(c.fecha, { anio: true }) : ''}${c.medio ? ' · ' + c.medio : ''}</span></span>
      ${c.nueva ? html`<span class="chip c-rev">Nueva</span>` : ''}</summary>
    <div class="an-det">
      ${c.plazo ? html`<div class="sm"><b>Plazo para responder:</b> ${c.plazo}</div>` : ''}
      ${c.texto ? html`<p class="carta-texto sm">${c.texto}</p>` : html`<div class="sm">No pudimos leer el texto de esta carta. Pídenos el detalle y te lo enviamos.</div>`}
      <span class="chip c-rev mt8">Tu analista ya la está revisando</span>
      <div class="xs mt8">Si tienes dudas sobre esta carta, escríbenos: te explicamos qué significa y qué hay que hacer.</div>
    </div></details>`;
}

/** Pantalla «Tus cartas del SII». cs = normalizarCartasSii(...) | 'cargando' | 'error' | null (no publicada). */
export function vCartas(ctx, cs) {
  let cuerpo;
  if (cs === 'cargando' || cs === undefined) cuerpo = html`<div class="card"><div class="sm">Cargando tus cartas…</div></div>`;
  else if (!cs || cs === 'error' || cs.estado !== 'ok') cuerpo = vacio(I.documento, 'No pudimos cargar tus cartas', 'Vuelve a intentarlo en unos minutos. Si sigue igual, escríbenos.');
  else if (!cs.lista.length) cuerpo = vacio(I.check, 'No tienes cartas del SII', 'En los últimos 12 meses el SII no te ha enviado cartas ni notificaciones.');
  else cuerpo = html`<div class="sm mb8">Lo que dice cada carta o notificación que te envió el SII en los últimos 12 meses. Toca una para leerla.</div>
    ${cs.lista.map((c, i) => carta(c, i === 0 && c.nueva))}`;
  return html`${sub('Tus cartas del SII', { volver: 'inicio' })}<div class="sec">${cuerpo}</div>`;
}
