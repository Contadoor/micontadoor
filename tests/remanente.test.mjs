// PREIVA-REM-1 (02-12-2026): texto del remanente según su origen (último F29 reajustado, sin saldo o sin F29 → $0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo } from '../js/demo.js';
import { normalizarImpuestos } from '../js/datos.js';
import { textoRemanente } from '../js/vistas-impuestos.js';

const base = () => JSON.parse(JSON.stringify(demo.impuestos(demo.refs.rio)));

test('remanente del F29 anterior con UTM provisoria queda marcado estimado', () => {
  const j = base();
  j.estimacion.remanente = { monto: 150000, cod77: 148000, periodo: '202610', fuente: 'f29_anterior', estimado: true };
  const n = normalizarImpuestos(j);
  assert.equal(n.est.remanente.fuente, 'f29_anterior');
  assert.equal(n.est.remanente.estimado, true);
  assert.match(textoRemanente(n.est.remanente), /octubre.*actualizado por UTM · estimado/i);
});

test('F29 sin saldo a favor → $0 con texto claro', () => {
  const j = base();
  j.estimacion.remanente = { monto: 0, cod77: 0, periodo: '202610', fuente: 'f29_sin_remanente', estimado: true };
  const n = normalizarImpuestos(j);
  assert.match(textoRemanente(n.est.remanente), /no dejó saldo a favor/);
});

test('F29 del período anterior no declarado → se considera $0', () => {
  const j = base();
  j.estimacion.remanente = { monto: 0, cod77: null, periodo: '202611', fuente: 'sin_f29_asume_cero', estimado: true };
  const n = normalizarImpuestos(j);
  assert.equal(n.est.remanente.monto, 0);
  assert.match(textoRemanente(n.est.remanente), /F29 de noviembre aún no está declarado: se considera \$0/i);
});

test('fuente con HTML no se interpreta (texto acotado)', () => {
  const j = base();
  j.estimacion.remanente = { monto: 1, cod77: 1, periodo: '202610', fuente: '<script>x</script>'.repeat(5), estimado: false };
  const n = normalizarImpuestos(j);
  assert.ok(n.est.remanente.fuente.length <= 30);
});
