import { useEffect, useState } from 'react'
import { api, esJefe } from './api.js'
import { pesos, num, pct, nombrePeriodo, descargarCsv, useFiltros, Segmentos, Tabla, Cargando, Vacio, Fallo } from './ui.jsx'

const SEV = { alta: ['Alta', 'cl-badge--error'], media: ['Media', 'cl-badge--pendiente'], baja: ['Baja', 'cl-badge--neutro'] }
const TIPO = { venta_vendedor: 'Venta fuera de lo normal', cliente_pico: 'Compra atípica de cliente', notas_credito: 'Notas de crédito altas', sin_categoria: 'Catálogo incompleto',
  sin_vendedor: 'Facturas sin vendedor', lineas_en_cero: 'Líneas en cero', concentracion: 'Concentración en un cliente' }
const mesCorto = (p) => ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][parseInt(p.slice(5, 7), 10) - 1] + ' ' + p.slice(2, 4)

function Tendencia({ serie }) {
  const [h, setH] = useState(null)
  const W = 760, H = 220, mi = 64, md = 16, ms = 16, mb = 28
  const max = Math.max(...serie.map(s => s.monto), 1)
  const x = i => mi + (serie.length === 1 ? 0 : i * (W - mi - md) / (serie.length - 1))
  const y = v => H - mb - (v / max) * (H - mb - ms)
  const ruta = serie.map((s, i) => `${i ? 'L' : 'M'}${x(i)},${y(s.monto)}`).join(' ')
  return (
    <div>
      <svg className="vt-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Venta mensual de ${mesCorto(serie[0].periodo)} a ${mesCorto(serie[serie.length - 1].periodo)}`}>
        {[0, 0.5, 1].map(f => <g key={f}><line x1={mi} x2={W - md} y1={y(max * f)} y2={y(max * f)} stroke="#e4e3df" strokeWidth="1" /><text x={mi - 8} y={y(max * f)} dy="0.35em" textAnchor="end">{pesos(max * f)}</text></g>)}
        <path d={ruta} fill="none" stroke="#2a78d6" strokeWidth="2" strokeLinejoin="round" />
        {serie.map((s, i) => <g key={s.periodo}>
          <text x={x(i)} y={H - 8} textAnchor="middle">{mesCorto(s.periodo)}</text>
          <circle cx={x(i)} cy={y(s.monto)} r={i === serie.length - 1 ? 5 : 4} fill="#2a78d6" stroke="#fff" strokeWidth="2" />
          <rect x={x(i) - 22} y={ms} width={44} height={H - mb - ms} fill="transparent" onMouseEnter={() => setH(i)} onMouseLeave={() => setH(null)} />
        </g>)}
        {h != null && <line x1={x(h)} x2={x(h)} y1={ms} y2={H - mb} stroke="#9a9993" strokeDasharray="3 3" />}
      </svg>
      <div className="vt-tip" aria-live="polite">{h != null ? `${nombrePeriodo(serie[h].periodo)}: ${pesos(serie[h].monto)} · ${serie[h].clientes} clientes activos · ${num(serie[h].piezas)} piezas` : 'Pasa el cursor sobre un mes para ver el detalle.'}</div>
      <details><summary className="vt-nota" style={{ cursor: 'pointer' }}>Ver como tabla</summary>
        <Tabla etiqueta="serie" buscar={false} filas={serie} columnas={[{ k: 'periodo', t: 'Mes', f: s => nombrePeriodo(s.periodo) }, { k: 'monto', t: 'Venta', num: true, f: s => pesos(s.monto) },
          { k: 'clientes', t: 'Clientes activos', num: true }, { k: 'piezas', t: 'Piezas', num: true, f: s => num(s.piezas) }]} />
      </details>
    </div>
  )
}

const Kpi = ({ t, v, nota }) => <div className="cl-kpi"><div className="cl-kpi__label">{t}</div><div className="cl-kpi__value">{v}</div>{nota && <div className="cl-kpi__note">{nota}</div>}</div>

export default function Monitoreo() {
  const [f0, setF] = useFiltros()
  const [pedir, setPedir] = useState({ p: f0.b, v: f0.v, h: 6, s: 2 })
  const [form, setForm] = useState({ h: 6, s: 2 })
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState('alertas')

  useEffect(() => {
    let vivo = true
    setDatos(null); setError(null)
    api.monitoreo(pedir.p, pedir.v || undefined, pedir.h, pedir.s).then(d => vivo && setDatos(d)).catch(e => vivo && setError(e))
    return () => { vivo = false }
  }, [pedir])

  const k = datos?.kpis
  const cliCols = (extra) => [{ k: 'cliente', t: 'Cliente' }, { k: 'zona', t: 'Zona' }, { k: 'vendedor', t: 'Vendedor' }, ...extra]
  const LISTAS = datos && {
    alertas: { n: 'Alertas', filas: datos.anomalias, cols: [
      { k: 'severidad', t: 'Severidad', v: a => SEV[a.severidad][0], f: a => <span className={'cl-badge ' + SEV[a.severidad][1]}>{SEV[a.severidad][0]}</span> },
      { k: 'tipo', t: 'Qué pasó', v: a => TIPO[a.tipo] || a.tipo, f: a => TIPO[a.tipo] || a.tipo }, { k: 'sujeto', t: 'Quién' }, { k: 'detalle', t: 'Detalle' },
      { k: 'valor', t: 'Valor', num: true, f: a => a.valor == null ? '-' : pesos(a.valor) }, { k: 'esperado', t: 'Esperado', num: true, f: a => a.esperado == null ? '-' : pesos(a.esperado) }] },
    perdidos: { n: 'Dejaron de comprar', filas: datos.perdidos, cols: cliCols([{ k: 'ultima_compra', t: 'Última compra', f: r => nombrePeriodo(r.ultima_compra) }, { k: 'meses_sin_compra', t: 'Meses sin compra', num: true },
      { k: 'promedio_mensual', t: 'Promedio mensual', num: true, f: r => pesos(r.promedio_mensual) }, { k: 'monto_historico', t: 'Compró en el historial', num: true, f: r => pesos(r.monto_historico) }]) },
    nuevos: { n: 'Clientes nuevos', filas: datos.nuevos, cols: cliCols([{ k: 'monto', t: 'Compra del mes', num: true, f: r => pesos(r.monto) }]) },
    reactivados: { n: 'Reactivados', filas: datos.reactivados, cols: cliCols([{ k: 'ultima_compra_previa', t: 'Compró antes en', f: r => nombrePeriodo(r.ultima_compra_previa) }, { k: 'monto', t: 'Compra del mes', num: true, f: r => pesos(r.monto) }]) },
    baja: { n: 'Compran menos', filas: datos.a_la_baja, cols: cliCols([{ k: 'monto', t: 'Compra del mes', num: true, f: r => pesos(r.monto) }, { k: 'promedio_previo', t: 'Promedio previo', num: true, f: r => pesos(r.promedio_previo) }, { k: 'variacion', t: 'Variación', num: true, f: r => pct(r.variacion) }]) },
  }
  const lista = LISTAS?.[vista]

  return (
    <div className="vt-stack">
      <div className="cl-pagehead">
        <h1>Monitoreo de ventas</h1>
        {lista?.filas.length > 0 && <button className="cl-btn" onClick={() => descargarCsv(`monitoreo_${vista}_${pedir.p}.csv`, lista.cols.map(c => ({ t: c.t, v: r => (c.v ? c.v(r) : r[c.k]) })), lista.filas)}>Exportar CSV</button>}
      </div>

      <form className="cl-filters" onSubmit={e => { e.preventDefault(); setF({ b: f0.b, v: f0.v }); setPedir({ p: f0.b, v: f0.v.trim(), h: form.h, s: form.s }) }}>
        <div className="cl-field"><label htmlFor="mp">Mes a revisar</label><input id="mp" type="month" className="cl-input" value={f0.b} onChange={e => e.target.value && setF({ b: e.target.value })} /></div>
        {esJefe() && <div className="cl-field"><label htmlFor="mv">Vendedor (nombre en Odoo)</label><input id="mv" className="cl-input" value={f0.v} onChange={e => setF({ v: e.target.value })} placeholder="Todos" /></div>}
        <div className="cl-field"><label htmlFor="mh">Historial</label><select id="mh" className="cl-input" value={form.h} onChange={e => setForm({ ...form, h: +e.target.value })}><option value={6}>6 meses</option><option value={9}>9 meses</option><option value={12}>12 meses</option></select></div>
        <div className="cl-field"><label htmlFor="ms">Sin compra desde hace</label><select id="ms" className="cl-input" value={form.s} onChange={e => setForm({ ...form, s: +e.target.value })}><option value={2}>2 meses</option><option value={3}>3 meses</option><option value={4}>4 meses</option></select></div>
        <button className="cl-btn cl-btn--primary">Actualizar</button>
        {esJefe() && <button type="button" className="cl-btn" onClick={() => api.limpiarCache().then(() => setPedir(p => ({ ...p })))} title="Vuelve a leer Odoo">Releer Odoo</button>}
      </form>

      {error && <Fallo error={error} />}
      {!datos && !error && <Cargando />}

      {k && <>
        <div className="cl-kpis">
          <Kpi t={'Venta ' + nombrePeriodo(datos.periodo)} v={pesos(k.monto)} nota={k.var_mes == null ? 'Sin mes anterior para comparar' : `${pct(k.var_mes)} contra el mes anterior`} />
          <Kpi t="Clientes activos" v={k.clientes_activos} />
          <Kpi t="Nuevos" v={k.nuevos} nota="Primera compra en el periodo" />
          <Kpi t="Reactivados" v={k.reactivados} nota="Volvieron tras una pausa" />
          <Kpi t="Dejaron de comprar" v={k.perdidos} nota={`Compraban antes: ${pesos(k.monto_perdidos_historico)} en el historial`} />
          <Kpi t="Alertas" v={k.anomalias} nota={datos.anomalias.filter(a => a.severidad === 'alta').length + ' de severidad alta'} />
        </div>
        <section className="cl-card"><h2>Tendencia mensual</h2><Tendencia serie={datos.serie} /></section>
        <section className="vt-stack">
          <Segmentos etiqueta="Lista" valor={vista} onChange={setVista} opciones={Object.entries(LISTAS).map(([id, l]) => [id, `${l.n} (${l.filas.length})`])} />
          {lista.filas.length === 0 ? <Vacio titulo="Nada que revisar aquí" texto="No hay registros con los criterios actuales." /> : <Tabla key={vista} etiqueta={vista} filas={lista.filas} columnas={lista.cols} />}
          <p className="vt-nota">Alertas por monto solo se generan arriba de {pesos(datos.parametros.monto_minimo_alerta)}. "Dejó de comprar" = compró en el historial y no en los últimos {datos.parametros.meses_sin} meses. Los montos respetan las reglas de exclusión y las notas de crédito.</p>
        </section>
      </>}
    </div>
  )
}
