import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarCartasSii, normalizarAvisos } from '../js/datos.js';
import { vCartas } from '../js/vistas-cartas.js';
import { demo } from '../js/demo.js';

test('Cartas: demo Río → lista con texto, plazo y «Nueva»', () => {
  const cs = normalizarCartasSii(demo.cartas(demo.refs.rio));
  assert.equal(cs.estado, 'ok'); assert.equal(cs.lista.length, 2);
  const v = String(vCartas({}, cs));
  assert.ok(v.includes('Tus cartas del SII') && v.includes('Plazo para responder') && v.includes('certificado de dominio') && v.includes('Nueva') && v.includes(' open'));
});
test('Cartas: vacío, error, cargando y sin texto', () => {
  assert.ok(String(vCartas({}, normalizarCartasSii({ ok: true, cartas: [] }))).includes('No tienes cartas'));
  assert.ok(String(vCartas({}, normalizarCartasSii(null))).includes('No pudimos cargar'));
  assert.ok(String(vCartas({}, 'cargando')).includes('Cargando'));
  const cs = normalizarCartasSii({ ok: true, cartas: [{ id: '1', titulo: 'Respuesta', texto: 'corto' }] });
  assert.ok(String(vCartas({}, cs)).includes('No pudimos leer el texto'));
});
test('Cartas: fail-closed y escapado', () => {
  const cs = normalizarCartasSii({ ok: true, cartas: [{ id: 'x<1', titulo: 'a' }, { id: '7', titulo: '<script>x</script>', texto: '<img src=x onerror=alert(1)> texto largo de la carta del SII' }] });
  assert.equal(cs.lista.length, 1);
  const v = String(vCartas({}, cs));
  assert.ok(!v.includes('<script>') && !v.includes('<img'));
});
test('Aviso carta_sii: se acepta y lleva a «cartas»', () => {
  const n = normalizarAvisos({ ok: true, avisos: [{ id: 9, evento: 'carta_sii', titulo: 'Te llegó una carta del SII 📩', texto: 'Carta: Respuesta al contribuyente.', ruta: 'cartas' }] }, { verMiCuenta: false });
  assert.equal(n.avisos.length, 1); assert.equal(n.avisos[0].ruta, 'cartas');
});
