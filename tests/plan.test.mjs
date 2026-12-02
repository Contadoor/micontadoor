// Luciano 01-12-2026: el plan Cumplimiento (nivel básico) NO ve Proyecciones, «Tu año» ni Reuniones — sin teasers ni candados.
// Sí ve su situación tributaria (con su propio detalle, sin IVA estimado), trámites con el SII, pagos, convenios y trabajos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo } from '../js/demo.js';
import { permisos, conTrabajos, normalizarImpuestos, rutaPermitida, RUTAS_PRO } from '../js/datos.js';
import { CONFIG } from '../js/config.js';
import { tabs } from '../js/vistas-comunes.js';
import { vInicio } from '../js/vistas-reporte.js';
import { vMas } from '../js/vistas-cuenta.js';
import { tarjetaSituacion, vSituacion } from '../js/vistas-impuestos.js';

const MALO = '"><img src=x onerror=alert(1)><script>alert(2)</script>';
function ctx(ref) {
  const resumen = conTrabajos(demo.resumen(ref), demo.trabajos(ref));
  const sesion = demo.sesion();
  const impuestos = normalizarImpuestos(demo.impuestos(ref));
  return { cfg: CONFIG, api: { modo: 'demo', capacidades: { historialImpuestos: true } }, sesion, empresa: sesion.empresas.find((e) => e.ref === ref), resumen,
    perm: permisos(resumen), impuestos, tema: 'claro', version: 'x', abiertos: new Set(), solicitudes: new Set(),
    reuniones: { estado: 'ok', cupo: { n: 1, disponibles: 1 }, proximas: [], historial: [], acuerdos: [], temas: [] },
    waMejora: 'https://wa.me/1', waEquipo: 'https://wa.me/1', enlaceDoc: () => null };
}
const cum = () => ctx(demo.refs.aromos);   // demo: Panadería Los Aromos = básico
const pro = () => ctx(demo.refs.rio);

test('rutas solo PRO: Cumplimiento vuelve al Inicio; PRO entra; sin permisos = fuera', () => {
  for (const r of ['preiva', 'prerenta', 'impuestos-historial', 'reuniones', 'reunion-nueva']) {
    assert.ok(RUTAS_PRO.has(r));
    assert.equal(rutaPermitida(r, { pro: false }), false, r);
    assert.equal(rutaPermitida(r, { pro: true }), true, r);
    assert.equal(rutaPermitida(r, null), false, 'sin permisos cargados: fail-closed');
  }
  for (const r of ['inicio', 'reporte', 'situacion', 'cartas', 'trabajos', 'convenios', 'mas']) assert.equal(rutaPermitida(r, { pro: false }), true, r);
});

test('Cumplimiento: sin pestaña Proyecciones, sin «Tu año», sin Reuniones y sin teasers', () => {
  const c = cum(); assert.equal(c.perm.pro, false);
  const t = String(tabs(c, 'inicio')); const m = String(vMas(c)); const i = String(vInicio(c));
  assert.ok(!t.includes('Proyecciones') && !t.includes('impuestos-historial'), 'barra');
  assert.ok(!m.includes('data-ir="impuestos-historial"') && !m.includes('data-ir="reuniones"'), 'Más');
  assert.ok(!i.includes('Mejorar mi plan') && !i.includes('data-ir="preiva"') && !i.includes('data-ir="prerenta"') && !i.includes('data-ir="reuniones"'), 'Inicio');
  assert.ok(i.includes('Tu situación tributaria') && i.includes('data-ir="situacion"'), 'la situación tributaria se mantiene');
  assert.ok(m.includes('Contadoor PRO') && m.includes('Conocer'), 'una sola invitación discreta en Mi plan');
});

test('PRO: mantiene Proyecciones, «Tu año» y Reuniones', () => {
  const c = pro(); assert.equal(c.perm.pro, true);
  assert.ok(String(tabs(c, 'inicio')).includes('Proyecciones'));
  const m = String(vMas(c)); assert.ok(m.includes('data-ir="impuestos-historial"') && m.includes('data-ir="reuniones"'));
  assert.ok(String(tarjetaSituacion(c.impuestos, true)).includes('data-ir="preiva"'));
});

test('detalle de situación para Cumplimiento: observaciones sin IVA estimado; sin datos → mensaje neutro; escapa HTML', () => {
  const c = cum();
  const s = String(vSituacion(c, c.impuestos));
  assert.ok(s.includes('Observaciones del SII') && !s.includes('IVA estimado') && !s.includes('Ventas del mes'));
  assert.ok(String(vSituacion(c, null)).includes('Aún no tenemos tu situación'));
  const j = demo.impuestos(demo.refs.aromos); j.observaciones.items = [{ tipo: 'f29_no_declarado', periodo: '2026-09', titulo: MALO }];
  const e = String(vSituacion(c, normalizarImpuestos(j)));
  assert.ok(!e.includes('<script>') && !/onerror=/.test(e));
});

test('aviso preiva_revisa: se acepta, lleva a «preiva» y solo PRO lo ve listado', async () => {
  const { normalizarAvisos } = await import('../js/datos.js');
  const n = normalizarAvisos({ ok: true, avisos: [{ id: 5, evento: 'preiva_revisa', titulo: 'Revisa cómo va tu IVA de diciembre 📈', texto: 'x', ruta: 'preiva' }] }, { verMiCuenta: false });
  assert.equal(n.avisos.length, 1); assert.equal(n.avisos[0].ruta, 'preiva');
  const { tarjetaAvisos } = await import('../js/vistas-avisos.js');
  const base = { pushEstado: 'disponible', avisos: { correo: { disponible: false } } };
  assert.ok(String(tarjetaAvisos({ ...base, perm: { pro: true } })).includes('Revisa cómo va tu IVA'));
  assert.ok(!String(tarjetaAvisos({ ...base, perm: { pro: false } })).includes('Revisa cómo va tu IVA'));
});
