import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizarCartasSii, normalizarAvisos } from '../js/datos.js';
import { vCartas } from '../js/vistas-cartas.js';
import { demo } from '../js/demo.js';

test('Trámites SII: demo Río → vigentes consolidados (antecedentes primero, peticiones con línea de tiempo) + historial', () => {
  const cs = normalizarCartasSii(demo.cartas(demo.refs.rio));
  assert.equal(cs.estado, 'ok'); assert.equal(cs.vigentes.length, 4); assert.equal(cs.historial.length, 2); assert.equal(cs.lista.length, 2);
  assert.equal(cs.vigentes[0].estado, 'requiere_antecedentes');
  const v = String(vCartas({}, cs));
  assert.ok(v.includes('Tus trámites con el SII'));
  assert.ok(v.includes('Hay que responder antes del') && v.includes('vence en 4 días'), 'antecedentes con fecha límite y cuenta regresiva');
  assert.ok(v.includes('certificado de dominio') && v.includes(' open'), 'lo urgente se abre solo, con su texto');
  assert.ok(v.includes('linea-sii') && v.includes('Recibida') && v.includes('Admitida') && v.includes('Cerrada'), 'línea de tiempo');
  assert.ok(v.includes('El SII tiene <b>2 meses</b> para responder'), 'plazo del SII en la petición admitida');
  assert.ok(v.includes('Resultado:</b> Se autorizan los folios solicitados.'), 'resultado de la cerrada');
  assert.ok(v.includes('Historial') && v.includes('Gestionada por Contadoor') && v.includes('Cerrada por el SII'), 'historial plegado con su cierre');
  assert.equal((v.match(/<details class="card hist"/g) || []).length, 1); assert.ok(!/<details class="card hist" open/.test(v), 'historial plegado');
});
test('Trámites SII: vacío, error, cargando y sin texto', () => {
  assert.ok(String(vCartas({}, normalizarCartasSii({ ok: true, cartas: [], vigentes: [], historial: [] }))).includes('Estás al día con el SII'));
  assert.ok(String(vCartas({}, normalizarCartasSii({ ok: true, cartas: [] }))).includes('Estás al día con el SII'), 'backend anterior sin cartas');
  assert.ok(String(vCartas({}, normalizarCartasSii(null))).includes('No pudimos cargar'));
  assert.ok(String(vCartas({}, 'cargando')).includes('Cargando'));
  const cs = normalizarCartasSii({ ok: true, cartas: [{ id: '1', titulo: 'Respuesta', texto: 'corto' }] });
  assert.ok(String(vCartas({}, cs)).includes('No pudimos leer el texto'), 'backend anterior: cada carta como ítem, sin texto legible');
});
test('Trámites SII: backend anterior (solo «cartas») sigue funcionando', () => {
  const cs = normalizarCartasSii({ ok: true, cartas: [{ id: '7', categoria: 'notificacion', titulo: 'Notificación de giro', fecha: '2026-11-01', texto: 'Texto de una notificación de giro de prueba del SII.' }] });
  assert.equal(cs.vigentes.length, 1); assert.equal(cs.vigentes[0].tipo, 'notificacion'); assert.equal(cs.historial.length, 0);
  const v = String(vCartas({}, cs));
  assert.ok(v.includes('Notificación de giro') && v.includes('Texto de una notificación'));
});
test('Trámites SII: fail-closed y escapado', () => {
  assert.equal(normalizarCartasSii({ ok: true, cartas: [], vigentes: 'x' }).estado, 'error', 'vigentes que no es lista → error');
  assert.equal(normalizarCartasSii({ ok: true, vigentes: [] }).estado, 'error', 'sin «cartas» → error (contrato)');
  const cs = normalizarCartasSii({ ok: true, cartas: [{ id: 'x<1', titulo: 'a' }, { id: '7', titulo: '<script>x</script>', texto: '<img src=x onerror=alert(1)> texto largo de la carta del SII' }],
    vigentes: [{ tipo: 'inventado', clave: '1', titulo: 'x' }, { tipo: 'carta', clave: 'a b', titulo: 'x' }, { tipo: 'carta', clave: '9', titulo: '' },
      { tipo: 'peticion', clave: '12345678901', titulo: '<script>p</script>', tramite: '<img src=y onerror=alert(2)>', numero: '<b>1</b>', estado: 'raro', resultado: '<i>r</i>',
        pasos: [{ paso: 'hackeado', texto: '<svg onload=alert(3)> texto largo largo largo de la carta' }, 'x'] }],
    historial: [{ tipo: 'carta', clave: '5', titulo: '<u>h</u>', cierre: 'raro' }, { tipo: 'x', clave: '6', titulo: 'h' }] });
  assert.equal(cs.lista.length, 1); assert.equal(cs.vigentes.length, 1, 'tipo desconocido, clave inválida o sin título no se muestra'); assert.equal(cs.historial.length, 1);
  assert.equal(cs.vigentes[0].numero, null, 'número que no es número → no se muestra'); assert.equal(cs.vigentes[0].estado, 'recibida', 'estado desconocido → recibida');
  assert.equal(cs.vigentes[0].pasos.length, 1); assert.equal(cs.vigentes[0].pasos[0].paso, null); assert.equal(cs.historial[0].cierre, 'antigua');
  const v = String(vCartas({}, cs));
  assert.ok(!v.includes('<script>') && !v.includes('<img') && !v.includes('<svg onload') && !v.includes('<i>r') && !v.includes('<u>h'));
});
test('Aviso carta_sii: se acepta y lleva a «cartas»', () => {
  const n = normalizarAvisos({ ok: true, avisos: [{ id: 9, evento: 'carta_sii', titulo: 'Te llegó una carta del SII 📩', texto: 'Carta: Respuesta al contribuyente.', ruta: 'cartas' }] }, { verMiCuenta: false });
  assert.equal(n.avisos.length, 1); assert.equal(n.avisos[0].ruta, 'cartas');
});
test('sw: versión nueva y la vista de trámites en el esqueleto', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const v = sw.match(/const VERSION = 'mc-v1\.0\.0-(\d+)';/); assert.ok(v && Number(v[1]) >= 21, 'versión ≥ 21 (no se fija la exacta: cada paquete la sube)'); assert.ok(sw.includes("'/js/vistas-cartas.js'"));
});
