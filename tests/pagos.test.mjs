import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarPagos } from '../js/datos.js';
import { tarjetaPagos } from '../js/vistas-pagos.js';
import { demo } from '../js/demo.js';

test('Pagos: demo Río → tarjeta con pagado, pagando y esperando fondos', () => {
  const p = normalizarPagos(demo.pagos(demo.refs.rio));
  assert.equal(p.estado, 'ok'); assert.equal(p.lista.length, 3);
  const t = String(tarjetaPagos(p));
  assert.ok(t.includes('Estado de tus pagos') && t.includes('2 en curso') && t.includes('Pagado ✓') && t.includes('Pagando') && t.includes('Esperando tu transferencia') && t.includes('$985.000'));
});
test('Pagos: sin pagos o error → sin tarjeta', () => {
  assert.equal(String(tarjetaPagos(normalizarPagos({ ok: true, pagos: [] }))), '');
  assert.equal(String(tarjetaPagos(normalizarPagos(null))), '');
  assert.equal(String(tarjetaPagos(null)), '');
});
test('Pagos: fail-closed (estado desconocido, monto o período inválido) y escapado', () => {
  const p = normalizarPagos({ ok: true, pagos: [
    { id: 1, concepto: 'X', periodo: '2026-10', monto: 1, estado: 'inventado' },
    { id: 2, concepto: 'X', periodo: 'oct', monto: 1, estado: 'pagado' },
    { id: 3, concepto: '<img src=x onerror=alert(1)>', periodo: '2026-10', monto: 1000, estado: 'pagado', pagado_el: '2026-11-02' }] });
  assert.equal(p.lista.length, 1);
  const t = String(tarjetaPagos(p));
  assert.ok(!t.includes('<img') && t.includes('Todo pagado') && t.includes('pagado el'));
});
