import { useEffect, useState } from 'react'
import { api, esJefe } from './api.js'
import { pesos, num, pct, nombrePeriodo, periodoActual, mismoMesAnioAnterior, descargarCsv, Cargando, Vacio, Fallo } from './ui.jsx'

const ESTADO = { 'Nuevo': 'cl-badge--completado', 'Sin compra': 'cl-badge--error', 'Compra en ambos': 'cl-badge--neutro', 'Sin movimiento': 'cl-badge--neutro' }
const VISTAS = [['divisiones', 'Por división'], ['grupos', 'Por grupo de producto'], ['marcas', 'Por marca']]

export default function Categorias() {
  const [b, setB] = useState(periodoActual())
  const [a, setA] = useState(mismoMesAnioAnterior(periodoActual()))
  const [vendedor, setVendedor] = useState('')
  const [pedir, setPedir] = useState({ a: mismoMesAnioAnterior(periodoActual()), b: periodoActual(), v: '' })
  const [vista, setVista] = useState('divisiones')
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vivo = true
    setDatos(null); setError(null)
    api.categorias(pedir.a, pedir.b, pedir.v || undefined).then(d => vivo && setDatos(d)).catch(e => vivo && setError(e))
    return () => { vivo = false }
  }, [pedir])

  const filas = datos?.[vista] || []
  const t = datos?.total
  const conDivision = vista === 'grupos'

  return (
    <div className="vt-stack">
      <div className="cl-pagehead">
        <h1>Ventas por categoría</h1>
        {filas.length > 0 && <button className="cl-btn" onClick={() => descargarCsv(`categorias_${vista}_${pedir.a}_vs_${pedir.b}.csv`, [
          ...(conDivision ? [{ t: 'División', v: f => f.division }] : []), { t: 'Nombre', v: f => f.nombre },
          { t: 'Piezas ' + pedir.a, v: f => f.piezas_a }, { t: 'Piezas ' + pedir.b, v: f => f.piezas_b },
          { t: 'Monto ' + pedir.a, v: f => f.monto_a }, { t: 'Monto ' + pedir.b, v: f => f.monto_b },
          { t: 'Variación', v: f => f.var_monto }, { t: '% de la venta', v: f => f.pct_b }], filas)}>Exportar CSV</button>}
      </div>

      <form className="cl-filters" onSubmit={e => { e.preventDefault(); setPedir({ a, b, v: vendedor.trim() }) }}>
        <div className="cl-field"><label htmlFor="ca">Periodo base</label><input id="ca" type="month" className="cl-input" value={a} onChange={e => e.target.value && setA(e.target.value)} /></div>
        <div className="cl-field"><label htmlFor="cb">Periodo a comparar</label><input id="cb" type="month" className="cl-input" value={b} onChange={e => e.target.value && setB(e.target.value)} /></div>
        {esJefe() && <div className="cl-field"><label htmlFor="cv">Vendedor (nombre en Odoo)</label><input id="cv" className="cl-input" value={vendedor} onChange={e => setVendedor(e.target.value)} placeholder="Todos" /></div>}
        <button className="cl-btn cl-btn--primary">Consultar</button>
        <span className="cl-spacer" />
        <div className="cl-segmented" role="group" aria-label="Agrupar por">
          {VISTAS.map(([k, n]) => <button key={k} type="button" aria-pressed={vista === k} onClick={() => setVista(k)}>{n}</button>)}
        </div>
      </form>

      {error && <Fallo error={error} />}
      {!datos && !error && <Cargando />}

      {t && <div className="cl-kpis">
        <div className="cl-kpi"><div className="cl-kpi__label">Venta {nombrePeriodo(pedir.a)}</div><div className="cl-kpi__value">{pesos(t.monto_a)}</div></div>
        <div className="cl-kpi"><div className="cl-kpi__label">Venta {nombrePeriodo(pedir.b)}</div><div className="cl-kpi__value">{pesos(t.monto_b)}</div></div>
        <div className="cl-kpi"><div className="cl-kpi__label">Piezas {nombrePeriodo(pedir.b)}</div><div className="cl-kpi__value">{num(t.piezas_b)}</div><div className="cl-kpi__note">Sin flete</div></div>
      </div>}

      {datos && filas.length === 0 && <Vacio titulo="Sin ventas para mostrar" texto="Cambia los periodos o el vendedor." />}

      {filas.length > 0 && (
        <div className="cl-tablewrap">
          <table className="cl-table">
            <thead><tr>{conDivision && <th>División</th>}<th>{conDivision ? 'Grupo' : vista === 'marcas' ? 'Marca' : 'División'}</th><th>Estado</th>
              <th className="cl-num">Pzs {pedir.a}</th><th className="cl-num">Pzs {pedir.b}</th><th className="cl-num">Monto {pedir.a}</th><th className="cl-num">Monto {pedir.b}</th><th className="cl-num">Variación</th><th className="cl-num">% venta</th></tr></thead>
            <tbody>
              {filas.map(f => (
                <tr key={(f.division || '') + f.nombre}>
                  {conDivision && <td>{f.division}</td>}
                  <td>{f.nombre}</td>
                  <td><span className={'cl-badge ' + ESTADO[f.estado]}>{f.estado}</span></td>
                  <td className="cl-num">{num(f.piezas_a)}</td><td className="cl-num">{num(f.piezas_b)}</td>
                  <td className="cl-num">{pesos(f.monto_a)}</td><td className="cl-num">{pesos(f.monto_b)}</td>
                  <td className="cl-num">{f.var_monto == null ? '-' : pct(f.var_monto)}</td>
                  <td className="cl-num">{pct(f.pct_b)}</td>
                </tr>))}
              <tr><td colSpan={conDivision ? 3 : 2}><strong>Total</strong></td>
                <td className="cl-num">{num(t.piezas_a)}</td><td className="cl-num">{num(t.piezas_b)}</td>
                <td className="cl-num">{pesos(t.monto_a)}</td><td className="cl-num">{pesos(t.monto_b)}</td><td /><td className="cl-num">{pct(1)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
