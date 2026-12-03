import { useEffect, useMemo, useState } from 'react'
import { api, esJefe } from './api.js'
import { pesos, num, pct, nombrePeriodo, periodoActual, mismoMesAnioAnterior, descargarCsv, Cargando, Vacio, Fallo } from './ui.jsx'

const ESTADO = { 'Nuevo': 'cl-badge--completado', 'Sin compra': 'cl-badge--error', 'Compra en ambos': 'cl-badge--neutro' }

export default function ClientesZona() {
  const [b, setB] = useState(periodoActual())
  const [a, setA] = useState(mismoMesAnioAnterior(periodoActual()))
  const [vendedor, setVendedor] = useState('')
  const [pedir, setPedir] = useState({ a: mismoMesAnioAnterior(periodoActual()), b: periodoActual(), v: '' })
  const [filtro, setFiltro] = useState('todos')
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vivo = true
    setDatos(null); setError(null)
    api.clientesZona(pedir.a, pedir.b, pedir.v || undefined).then(d => vivo && setDatos(d)).catch(e => vivo && setError(e))
    return () => { vivo = false }
  }, [pedir])

  const filas = useMemo(() => (datos?.filas || []).filter(f => filtro === 'todos' || (filtro === 'nuevos' ? f.estado === 'Nuevo' : f.estado === 'Sin compra')), [datos, filtro])
  const zonas = useMemo(() => { const m = {}; filas.forEach(f => (m[f.zona] ||= []).push(f)); return Object.entries(m) }, [filas])
  const r = datos?.resumen

  return (
    <div className="vt-stack">
      <div className="cl-pagehead">
        <h1>Clientes por zona</h1>
        {filas.length > 0 && <button className="cl-btn" onClick={() => descargarCsv(`clientes_zona_${pedir.a}_vs_${pedir.b}.csv`, [
          { t: 'Zona', v: f => f.zona }, { t: 'Cliente', v: f => f.cliente }, { t: 'Estado', v: f => f.estado },
          { t: 'Piezas ' + pedir.a, v: f => f.piezas_a }, { t: 'Piezas ' + pedir.b, v: f => f.piezas_b },
          { t: 'Monto ' + pedir.a, v: f => f.monto_a }, { t: 'Monto ' + pedir.b, v: f => f.monto_b },
          { t: 'Variación', v: f => f.var_monto }, { t: 'Diferencia de monto', v: f => f.dif_monto }], filas)}>Exportar CSV</button>}
      </div>

      <form className="cl-filters" onSubmit={e => { e.preventDefault(); setPedir({ a, b, v: vendedor.trim() }) }}>
        <div className="cl-field"><label htmlFor="pa">Periodo base</label><input id="pa" type="month" className="cl-input" value={a} onChange={e => e.target.value && setA(e.target.value)} /></div>
        <div className="cl-field"><label htmlFor="pb">Periodo a comparar</label><input id="pb" type="month" className="cl-input" value={b} onChange={e => e.target.value && setB(e.target.value)} /></div>
        {esJefe() && <div className="cl-field"><label htmlFor="pv">Vendedor (nombre en Odoo)</label><input id="pv" className="cl-input" value={vendedor} onChange={e => setVendedor(e.target.value)} placeholder="Todos" /></div>}
        <button className="cl-btn cl-btn--primary">Consultar</button>
        <span className="cl-spacer" />
        <div className="cl-segmented" role="group" aria-label="Mostrar">
          <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos</button>
          <button type="button" aria-pressed={filtro === 'nuevos'} onClick={() => setFiltro('nuevos')}>Nuevos</button>
          <button type="button" aria-pressed={filtro === 'sin'} onClick={() => setFiltro('sin')}>Sin compra</button>
        </div>
      </form>

      {error && <Fallo error={error} />}
      {!datos && !error && <Cargando />}

      {r && <div className="cl-kpis">
        <div className="cl-kpi"><div className="cl-kpi__label">Clientes en {nombrePeriodo(pedir.a)}</div><div className="cl-kpi__value">{r.clientes_a}</div></div>
        <div className="cl-kpi"><div className="cl-kpi__label">Clientes en {nombrePeriodo(pedir.b)}</div><div className="cl-kpi__value">{r.clientes_b}</div></div>
        <div className="cl-kpi"><div className="cl-kpi__label">Nuevos</div><div className="cl-kpi__value">{r.nuevos}</div><div className="cl-kpi__note">Compraron solo en {nombrePeriodo(pedir.b)}</div></div>
        <div className="cl-kpi"><div className="cl-kpi__label">Sin compra</div><div className="cl-kpi__value">{r.sin_compra}</div><div className="cl-kpi__note">Compraron solo en {nombrePeriodo(pedir.a)}</div></div>
      </div>}

      {datos && filas.length === 0 && <Vacio titulo="Sin clientes para mostrar" texto="Cambia los periodos o el filtro." />}

      {filas.length > 0 && (
        <div className="cl-tablewrap">
          <table className="cl-table">
            <thead><tr><th>Cliente</th><th>Estado</th><th className="cl-num">Pzs {pedir.a}</th><th className="cl-num">Pzs {pedir.b}</th><th className="cl-num">Monto {pedir.a}</th><th className="cl-num">Monto {pedir.b}</th><th className="cl-num">Variación</th><th className="cl-num">Diferencia</th></tr></thead>
            <tbody>
              {zonas.map(([zona, lista]) => [
                <tr key={'z' + zona} className="vt-zona"><td colSpan={8}>{zona} ({lista.length} cliente{lista.length === 1 ? '' : 's'})</td></tr>,
                ...lista.map(f => (
                  <tr key={zona + f.cliente}>
                    <td>{f.cliente}</td>
                    <td><span className={'cl-badge ' + ESTADO[f.estado]}>{f.estado}</span></td>
                    <td className="cl-num">{num(f.piezas_a)}</td><td className="cl-num">{num(f.piezas_b)}</td>
                    <td className="cl-num">{pesos(f.monto_a)}</td><td className="cl-num">{pesos(f.monto_b)}</td>
                    <td className="cl-num">{f.var_monto == null ? '-' : pct(f.var_monto)}</td>
                    <td className="cl-num">{pesos(f.dif_monto)}</td>
                  </tr>))
              ])}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
