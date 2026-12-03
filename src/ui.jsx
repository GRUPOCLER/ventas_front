import { useState, useCallback, useMemo, createContext, useContext } from 'react'

export const pesos = (n) => n == null ? '-' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n)
export const num = (n) => n == null ? '-' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(n)
export const pct = (n) => n == null ? '-' : new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 }).format(n)

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombrePeriodo = (p) => p ? `${MESES[parseInt(p.slice(5, 7), 10) - 1]} ${p.slice(0, 4)}` : ''

export function periodoActual() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Mexico_City' }))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export const mismoMesAnioAnterior = (p) => `${parseInt(p.slice(0, 4), 10) - 1}${p.slice(4)}`

// Semaforo de cumplimiento: siempre con palabras, nunca solo color.
export function EstadoCumplimiento({ valor }) {
  if (valor == null) return <span className="cl-badge cl-badge--neutro">Sin meta</span>
  if (valor >= 1) return <span className="cl-badge cl-badge--completado">Meta cumplida</span>
  if (valor >= 0.8) return <span className="cl-badge cl-badge--pendiente">En camino</span>
  return <span className="cl-badge cl-badge--error">Rezagado</span>
}

export function descargarCsv(nombre, columnas, filas) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const txt = [columnas.map(c => esc(c.t)).join(',')].concat(filas.map(f => columnas.map(c => esc(c.v(f))).join(','))).join('\r\n')
  descargarBlob(nombre, new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' }))
}
export function descargarBlob(nombre, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); URL.revokeObjectURL(a.href)
}

const Ctx = createContext(() => {})
export const useToast = () => useContext(Ctx)
export function ToastProvider({ children }) {
  const [lista, setLista] = useState([])
  const avisar = useCallback((texto, tipo = 'ok') => {
    const id = Math.random()
    setLista(l => [...l, { id, texto, tipo }])
    setTimeout(() => setLista(l => l.filter(x => x.id !== id)), 5000)
  }, [])
  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="cl-toasts" role="status" aria-live="polite">
        {lista.map(t => <div key={t.id} className="cl-toast"><strong className={t.tipo === 'ok' ? 'is-ok' : 'is-error'}>{t.tipo === 'ok' ? 'Listo' : 'Error'}</strong><span>{t.texto}</span></div>)}
      </div>
    </Ctx.Provider>
  )
}

export function Cargando() { return <div className="cl-empty"><div className="cl-skeleton" style={{ width: 180, margin: '0 auto' }} /></div> }
export function Vacio({ titulo, texto }) { return <div className="cl-empty"><h3>{titulo}</h3><p>{texto}</p></div> }
export function Fallo({ error }) { return <div className="cl-card" role="alert"><p className="cl-error">{error.message}</p></div> }

// Lista de problemas que devuelve el backend al rechazar una carga.
export function ErroresCarga({ error }) {
  if (!error) return null
  return (
    <div className="cl-card" role="alert" style={{ borderColor: 'var(--danger)', marginTop: 12 }}>
      <p className="cl-error">{error.message}</p>
      {error.lista?.length > 0 && <ul style={{ margin: '8px 0 0 18px' }}>{error.lista.map((e, i) => <li key={i} className="cl-muted">{e}</li>)}</ul>}
    </div>
  )
}


// Filtros compartidos entre pestanas (periodo base, periodo a comparar, vendedor): se recuerdan durante la sesion.
export function useFiltros() {
  const [f, setF] = useState(() => {
    let g = {}
    try { g = JSON.parse(sessionStorage.getItem('ventas.filtros')) || {} } catch { /* sin datos guardados */ }
    return { b: periodoActual(), a: mismoMesAnioAnterior(periodoActual()), v: '', ...g }
  })
  const set = useCallback((patch) => setF(x => {
    const n = { ...x, ...patch }
    try { sessionStorage.setItem('ventas.filtros', JSON.stringify(n)) } catch { /* modo privado */ }
    return n
  }), [])
  return [f, set]
}

export function Segmentos({ opciones, valor, onChange, etiqueta }) {
  return (
    <div className="cl-segmented" role="group" aria-label={etiqueta}>
      {opciones.map(([k, n]) => <button key={k} type="button" aria-pressed={valor === k} onClick={() => onChange(k)}>{n}</button>)}
    </div>
  )
}

// Tabla con busqueda, orden por columna y "mostrar mas" (para listas largas).
// columnas: [{ k, t, num, f: fila => nodo, v: fila => valor para ordenar/buscar }]
export function Tabla({ columnas, filas, buscar = true, vacio = 'Sin resultados.', tope = 50, etiqueta }) {
  const [q, setQ] = useState('')
  const [orden, setOrden] = useState(null)
  const [limite, setLimite] = useState(tope)
  const valor = (c, f) => (c.v ? c.v(f) : f[c.k])
  const vista = useMemo(() => {
    const t = q.trim().toLowerCase()
    let l = t ? filas.filter(f => columnas.some(c => String(valor(c, f) ?? '').toLowerCase().includes(t))) : filas
    if (orden) {
      const c = columnas.find(x => x.k === orden.k)
      l = [...l].sort((x, y) => {
        const a = valor(c, x), b = valor(c, y)
        const r = typeof a === 'number' && typeof b === 'number' ? a - b : String(a ?? '').localeCompare(String(b ?? ''), 'es')
        return orden.desc ? -r : r
      })
    }
    return l
  }, [filas, q, orden, columnas])
  const alternar = (k) => setOrden(o => !o || o.k !== k ? { k, desc: false } : o.desc ? null : { k, desc: true })
  return (
    <div className="vt-stack" style={{ gap: 'var(--space-2)' }}>
      {buscar && filas.length > 8 && (
        <div className="cl-field" style={{ maxWidth: 320 }}>
          <label htmlFor={'bq' + (etiqueta || '')}>Buscar</label>
          <input id={'bq' + (etiqueta || '')} className="cl-input" value={q} onChange={e => { setQ(e.target.value); setLimite(tope) }} placeholder="Cliente, zona, vendedor..." />
        </div>
      )}
      {vista.length === 0 ? <p className="vt-nota">{vacio}</p> : (
        <div className="cl-tablewrap">
          <table className="cl-table">
            <thead><tr>{columnas.map(c => (
              <th key={c.k} className={c.num ? 'cl-num' : ''} aria-sort={orden?.k === c.k ? (orden.desc ? 'descending' : 'ascending') : 'none'}>
                <button type="button" className="vt-th" onClick={() => alternar(c.k)}>{c.t}{orden?.k === c.k ? (orden.desc ? ' (desc.)' : ' (asc.)') : ''}</button>
              </th>))}</tr></thead>
            <tbody>{vista.slice(0, limite).map((f, i) => (
              <tr key={i}>{columnas.map(c => <td key={c.k} className={c.num ? 'cl-num' : ''}>{c.f ? c.f(f) : f[c.k]}</td>)}</tr>))}</tbody>
          </table>
        </div>
      )}
      <div className="vt-row">
        <span className="vt-nota">{vista.length} de {filas.length} registro{filas.length === 1 ? '' : 's'}</span>
        {vista.length > limite && <button type="button" className="cl-btn" onClick={() => setLimite(l => l + tope)}>Mostrar {Math.min(tope, vista.length - limite)} más</button>}
      </div>
    </div>
  )
}
