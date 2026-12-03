import { Fragment, useEffect, useState } from 'react'
import { api, esJefe } from './api.js'
import { pesos, num, pct, nombrePeriodo, useFiltros, FiltroVendedor, Segmentos, EstadoCumplimiento, descargarCsv, Cargando, Vacio, Fallo } from './ui.jsx'

function Fila({ nombre, f, equipo, sangria }) {
  return (
    <tr className={equipo ? 'vt-zona' : ''}>
      <td style={sangria ? { paddingLeft: 28 } : undefined}>{nombre}</td>
      <td className="cl-num">{f.meta != null ? pesos(f.meta) : <span className="cl-muted">Sin meta</span>}</td>
      <td className="cl-num">{pesos(f.venta)}</td>
      <td className="cl-num">{num(f.piezas)}</td>
      <td><div className="vt-celda-cumpl"><span className="cl-dato">{pct(f.cumplimiento)}</span><EstadoCumplimiento valor={f.cumplimiento} /></div></td>
      <td className="cl-num">{pct(f.cumplimiento_sin_marcado)}</td>
      <td className="cl-num">{f.faltante != null ? pesos(f.faltante) : '-'}</td>
    </tr>
  )
}

export default function Cumplimiento() {
  const [f0, setF] = useFiltros()
  const periodo = f0.b, setPeriodo = x => setF({ b: x })
  const [notas, setNotas] = useState(true)
  const [ver, setVer] = useState('vendedor')
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vivo = true
    setDatos(null); setError(null)
    api.cumplimiento(periodo, f0.v.trim() || undefined, f0.e || undefined, notas).then(d => vivo && setDatos(d)).catch(e => vivo && setError(e))
    return () => { vivo = false }
  }, [periodo, notas, f0.v, f0.e])

  const filas = datos?.filas || []
  const filasCsv = (datos?.equipos || []).flatMap(e => e.vendedores.map(f => ({ ...f, equipo: e.equipo })))
  const meta = filas.reduce((s, f) => s + (f.meta || 0), 0)
  const venta = filas.reduce((s, f) => s + f.venta, 0)
  const marcado = filas.reduce((s, f) => s + f.monto_marcado, 0)
  const conMeta = meta > 0
  const excl = Object.entries(datos?.excluido || {})

  return (
    <div className="vt-stack">
      <div className="cl-pagehead">
        <h1>Cumplimiento de meta</h1>
        {datos && filas.length > 0 && <button className="cl-btn" onClick={() => descargarCsv(`cumplimiento_${periodo}.csv`, [
          { t: 'Equipo', v: f => f.equipo || '' }, { t: 'Vendedor', v: f => f.vendedor }, { t: 'Meta', v: f => f.meta }, { t: 'Venta sin IVA', v: f => f.venta }, { t: 'Piezas', v: f => f.piezas },
          { t: 'Cumplimiento', v: f => f.cumplimiento }, { t: 'Monto de conceptos sin piezas (flete)', v: f => f.monto_marcado },
          { t: 'Cumplimiento sin ese monto', v: f => f.cumplimiento_sin_marcado }, { t: 'Faltante', v: f => f.faltante }], filasCsv)}>Exportar CSV</button>}
      </div>

      <div className="cl-filters">
        <div className="cl-field"><label htmlFor="per">Mes de factura</label><input id="per" type="month" className="cl-input" value={periodo} onChange={e => e.target.value && setPeriodo(e.target.value)} /></div>
        <div className="cl-field">
          <label>Notas de crédito</label>
          <div className="cl-segmented" role="group" aria-label="Notas de crédito">
            <button aria-pressed={!notas} onClick={() => setNotas(false)}>No restar</button>
            <button aria-pressed={notas} onClick={() => setNotas(true)}>Restar</button>
          </div>
        </div>
        <FiltroVendedor f={f0} setF={setF} />
        <div className="cl-field"><label>Agrupar por</label><Segmentos etiqueta="Agrupar por" valor={ver} onChange={setVer} opciones={[['vendedor', 'Vendedor'], ['equipo', 'Equipo de ventas']]} /></div>
        <span className="cl-spacer" />
        <span className="vt-nota">Facturas publicadas, subtotal sin IVA, por fecha de factura.</span>
      </div>

      {error && <Fallo error={error} />}
      {!datos && !error && <Cargando />}
      {datos && filas.length === 0 && <Vacio titulo="Sin ventas en este mes" texto={`No hay facturas publicadas en ${nombrePeriodo(periodo)} con los filtros actuales.`} />}

      {datos && filas.length > 0 && <>
        <div className="cl-kpis">
          <div className="cl-kpi"><div className="cl-kpi__label">Meta</div><div className="cl-kpi__value">{conMeta ? pesos(meta) : '-'}</div><div className="cl-kpi__note">{nombrePeriodo(periodo)}</div></div>
          <div className="cl-kpi"><div className="cl-kpi__label">Venta sin IVA</div><div className="cl-kpi__value">{pesos(venta)}</div><div className="cl-kpi__note">Incluye {pesos(marcado)} de flete u otros sin piezas</div></div>
          <div className="cl-kpi"><div className="cl-kpi__label">Cumplimiento</div><div className="cl-kpi__value">{conMeta ? pct(venta / meta) : '-'}</div><div className="cl-kpi__note">{conMeta ? <EstadoCumplimiento valor={venta / meta} /> : 'Falta cargar la meta'}</div></div>
          <div className="cl-kpi"><div className="cl-kpi__label">Faltante</div><div className="cl-kpi__value">{conMeta ? pesos(Math.max(meta - venta, 0)) : '-'}</div><div className="cl-kpi__note">{conMeta ? `Sin flete: ${pct((venta - marcado) / meta)}` : ''}</div></div>
        </div>

        <div className="cl-tablewrap">
          <table className="cl-table">
            <thead><tr><th>{ver === 'equipo' ? 'Equipo / vendedor' : 'Vendedor'}</th><th className="cl-num">Meta</th><th className="cl-num">Venta sin IVA</th><th className="cl-num">Piezas</th><th>Cumplimiento</th><th className="cl-num">Sin flete</th><th className="cl-num">Faltante</th></tr></thead>
            <tbody>
              {ver === 'vendedor' && filas.map(f => <Fila key={f.vendedor} nombre={f.vendedor} f={f} />)}
              {ver === 'equipo' && (datos.equipos || []).map(e => (
                <Fragment key={e.equipo}>
                  <Fila nombre={`${e.equipo} (${e.vendedores.length} vendedor${e.vendedores.length === 1 ? '' : 'es'})`} f={e} equipo />
                  {e.vendedores.map(f => <Fila key={e.equipo + f.vendedor} nombre={f.vendedor} f={f} sangria />)}
                </Fragment>))}
            </tbody>
          </table>
        </div>
      </>}

      {datos && (excl.length > 0 || datos.codigos_sin_categoria.length > 0) && (
        <div className="cl-card">
          <h2>Qué se tomó en cuenta</h2>
          {excl.length > 0 && <>
            <p className="vt-nota">Excluido por reglas ({esJefe() ? 'se administran en Administración' : 'las define tu jefe comercial'}):</p>
            <ul style={{ margin: '4px 0 12px 18px' }}>{excl.map(([k, v]) => <li key={k}>{k}: {v.lineas} línea(s), {pesos(v.monto)}</li>)}</ul>
          </>}
          {datos.codigos_sin_categoria.length > 0 && <p className="vt-nota">Productos vendidos que no están en el catálogo de categorías: {datos.codigos_sin_categoria.join(', ')}</p>}
        </div>
      )}
    </div>
  )
}
