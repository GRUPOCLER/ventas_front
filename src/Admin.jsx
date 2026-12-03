import { useCallback, useEffect, useState } from 'react'
import { api, esAdmin } from './api.js'
import { pesos, nombrePeriodo, periodoActual, descargarBlob, useToast, Cargando, Vacio, Fallo, ErroresCarga } from './ui.jsx'

function SubirArchivo({ etiqueta, accion, alTerminar, ayuda }) {
  const avisar = useToast()
  const [archivo, setArchivo] = useState(null)
  const [error, setError] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  async function subir() {
    setError(null); setSubiendo(true)
    try { const r = await accion(archivo); avisar(`Carga lista: ${r.metas ?? r.codigos} registros.`); setArchivo(null); alTerminar() }
    catch (e) { setError(e) } finally { setSubiendo(false) }
  }
  return (
    <div>
      <div className="vt-archivo">
        <div className="cl-field"><label htmlFor={'f' + etiqueta}>{etiqueta}</label>
          <input id={'f' + etiqueta} className="cl-input" type="file" accept=".xlsx,.csv" onChange={e => { setArchivo(e.target.files[0] || null); setError(null) }} /></div>
        <button className="cl-btn cl-btn--primary" disabled={!archivo || subiendo} onClick={subir}>{subiendo ? 'Cargando...' : 'Cargar archivo'}</button>
      </div>
      {ayuda && <p className="vt-nota">{ayuda}</p>}
      <ErroresCarga error={error} />
    </div>
  )
}

function Metas() {
  const avisar = useToast()
  const [periodo, setPeriodo] = useState(periodoActual())
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  const cargar = useCallback(() => { setLista(null); api.metas(periodo).then(setLista).catch(setError) }, [periodo])
  useEffect(cargar, [cargar])
  return (
    <div className="vt-stack">
      <div className="cl-card">
        <h2>Cargar metas</h2>
        <p className="vt-nota">Una fila por vendedor y mes. El nombre del vendedor debe ser igual al de Odoo. Si cargas una meta que ya existe, se actualiza.</p>
        <div className="vt-acciones" style={{ margin: '12px 0' }}>
          <button className="cl-btn" onClick={async () => { try { descargarBlob('plantilla_metas.xlsx', await api.metasPlantilla()) } catch (e) { avisar(e.message, 'error') } }}>Descargar plantilla</button>
        </div>
        <SubirArchivo etiqueta="Archivo de metas (.xlsx o .csv)" accion={api.metasCargar} alTerminar={cargar} />
      </div>
      <div className="cl-filters"><div className="cl-field"><label htmlFor="mp">Ver metas de</label><input id="mp" type="month" className="cl-input" value={periodo} onChange={e => e.target.value && setPeriodo(e.target.value)} /></div></div>
      {error && <Fallo error={error} />}
      {!lista && !error && <Cargando />}
      {lista && lista.length === 0 && <Vacio titulo="Sin metas" texto={`No hay metas cargadas para ${nombrePeriodo(periodo)}.`} />}
      {lista && lista.length > 0 && <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Vendedor</th><th className="cl-num">Meta</th></tr></thead>
        <tbody>{lista.map(m => <tr key={m.vendedor}><td>{m.vendedor}</td><td className="cl-num">{pesos(m.meta)}</td></tr>)}</tbody></table></div>}
    </div>
  )
}

function Catalogo() {
  const [r, setR] = useState(null)
  const [error, setError] = useState(null)
  const cargar = useCallback(() => { api.catalogoResumen().then(setR).catch(setError) }, [])
  useEffect(cargar, [cargar])
  return (
    <div className="vt-stack">
      <div className="cl-card">
        <h2>Catálogo de categorías</h2>
        <p className="vt-nota">Columnas obligatorias: CODIGO, DESCRIPCION, TIPO, MARCA, DIVISION y GRUPO. Si un código viene repetido con categorías distintas, no se carga nada y te digo cuáles son. Los duplicados idénticos se juntan solos.</p>
        <div style={{ marginTop: 12 }}><SubirArchivo etiqueta="Catálogo (.xlsx o .csv)" accion={api.catalogoCargar} alTerminar={cargar} /></div>
      </div>
      {error && <Fallo error={error} />}
      {!r && !error && <Cargando />}
      {r && <div className="cl-card"><h2>{r.codigos.toLocaleString('es-MX')} códigos cargados</h2>
        {r.divisiones.map(d => <span key={d.division} className="cl-badge cl-badge--neutro vt-chip">{d.division}: {d.codigos.toLocaleString('es-MX')}</span>)}</div>}
    </div>
  )
}

const TIPOS = { cliente: 'Cliente (contiene el texto)', codigo: 'Código de producto', marca: 'Marca', division: 'División', grupo: 'Grupo', etiqueta: 'Etiqueta del cliente' }
const EFECTOS = { todo: 'Quitar monto y piezas', piezas: 'Quitar solo piezas (ej. flete)' }

function Reglas() {
  const avisar = useToast()
  const vacio = { vendedor: '', tipo: 'cliente', valor: '', efecto: 'todo', nota: '' }
  const [form, setForm] = useState(vacio)
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  const cargar = useCallback(() => { api.reglas().then(setLista).catch(setError) }, [])
  useEffect(cargar, [cargar])
  async function crear(e) {
    e.preventDefault()
    try { await api.reglaCrear({ ...form, vendedor: form.vendedor.trim() || '*' }); avisar('Regla creada.'); setForm(vacio); cargar() } catch (err) { avisar(err.message, 'error') }
  }
  async function alternar(r) { try { await api.reglaActiva(r.id, !r.activa); cargar() } catch (err) { avisar(err.message, 'error') } }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <div className="vt-stack">
      <form className="cl-card" onSubmit={crear}>
        <h2>Nueva regla de exclusión</h2>
        <div className="cl-formgrid">
          <div className="cl-field"><label htmlFor="rv">Vendedor</label><input id="rv" className="cl-input" value={form.vendedor} onChange={set('vendedor')} placeholder="Vacío = todos" /></div>
          <div className="cl-field"><label htmlFor="rt">Qué excluir</label><select id="rt" className="cl-input" value={form.tipo} onChange={set('tipo')}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="cl-field"><label htmlFor="rval">Valor</label><input id="rval" className="cl-input" value={form.valor} onChange={set('valor')} /></div>
          <div className="cl-field"><label htmlFor="re">Efecto</label><select id="re" className="cl-input" value={form.efecto} onChange={set('efecto')}>{Object.entries(EFECTOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="cl-field"><label htmlFor="rn">Nota</label><input id="rn" className="cl-input" value={form.nota} onChange={set('nota')} placeholder="Para qué sirve" /></div>
        </div>
        <div className="vt-acciones" style={{ marginTop: 12 }}><button className="cl-btn cl-btn--primary" disabled={!form.valor.trim()}>Guardar regla</button></div>
      </form>
      {error && <Fallo error={error} />}
      {!lista && !error && <Cargando />}
      {lista && lista.length === 0 && <Vacio titulo="Sin reglas" texto="Aún no hay exclusiones. Por ejemplo: cliente Raiker para todos, o código FB1 solo en piezas." />}
      {lista && lista.length > 0 && <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Vendedor</th><th>Excluye</th><th>Efecto</th><th>Nota</th><th>Estado</th><th /></tr></thead>
        <tbody>{lista.map(r => <tr key={r.id} className={r.activa ? '' : 'is-done'}>
          <td>{r.vendedor === '*' ? 'Todos' : r.vendedor}</td><td>{TIPOS[r.tipo]}: <b>{r.valor}</b></td><td>{EFECTOS[r.efecto]}</td><td>{r.nota}</td>
          <td><span className={'cl-badge ' + (r.activa ? 'cl-badge--completado' : 'cl-badge--neutro')}>{r.activa ? 'Activa' : 'Desactivada'}</span></td>
          <td><button className="cl-btn" onClick={() => alternar(r)}>{r.activa ? 'Desactivar' : 'Activar'}</button></td></tr>)}</tbody></table></div>}
    </div>
  )
}

function Usuarios() {
  const avisar = useToast()
  const vacio = { usuario: '', nombre: '', email: '', rol: 'vendedor', vendedor_odoo: '', password: '', activo: true }
  const [form, setForm] = useState(vacio)
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  const cargar = useCallback(() => { api.usuarios().then(setLista).catch(setError) }, [])
  useEffect(cargar, [cargar])
  async function guardar(e) {
    e.preventDefault()
    try { await api.usuarioGuardar(form); avisar('Usuario guardado.'); setForm(vacio); cargar() } catch (err) { avisar(err.message, 'error') }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <div className="vt-stack">
      <form className="cl-card" onSubmit={guardar}>
        <h2>{lista?.some(u => u.usuario === form.usuario.trim().toLowerCase()) ? 'Editar usuario' : 'Nuevo usuario'}</h2>
        <div className="cl-formgrid">
          <div className="cl-field"><label htmlFor="uu">Usuario</label><input id="uu" className="cl-input" value={form.usuario} onChange={set('usuario')} /></div>
          <div className="cl-field"><label htmlFor="un">Nombre</label><input id="un" className="cl-input" value={form.nombre} onChange={set('nombre')} /></div>
          <div className="cl-field"><label htmlFor="ue">Correo</label><input id="ue" className="cl-input" value={form.email} onChange={set('email')} /></div>
          <div className="cl-field"><label htmlFor="ur">Rol</label><select id="ur" className="cl-input" value={form.rol} onChange={set('rol')}><option value="vendedor">Vendedor (ve lo suyo)</option><option value="jefe">Jefe comercial (ve todo y administra metas y reglas)</option><option value="admin">Administrador</option></select></div>
          {form.rol === 'vendedor' && <div className="cl-field"><label htmlFor="uo">Nombre en Odoo</label><input id="uo" className="cl-input" value={form.vendedor_odoo} onChange={set('vendedor_odoo')} /><span className="cl-help">Tal cual aparece como vendedor en las facturas.</span></div>}
          <div className="cl-field"><label htmlFor="up">Contraseña</label><input id="up" className="cl-input" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /><span className="cl-help">Mínimo 8 caracteres. Déjala vacía para no cambiarla.</span></div>
        </div>
        <div className="vt-acciones" style={{ marginTop: 12 }}><button className="cl-btn cl-btn--primary" disabled={!form.usuario.trim()}>Guardar usuario</button></div>
      </form>
      {error && <Fallo error={error} />}
      {!lista && !error && <Cargando />}
      {lista && <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Vendedor en Odoo</th><th>Estado</th><th /></tr></thead>
        <tbody>{lista.map(u => <tr key={u.usuario}><td>{u.usuario}</td><td>{u.nombre}</td><td>{u.rol}</td><td>{u.vendedor_odoo}</td>
          <td><span className={'cl-badge ' + (u.activo ? 'cl-badge--completado' : 'cl-badge--neutro')}>{u.activo ? 'Activo' : 'Inactivo'}</span></td>
          <td><button className="cl-btn" onClick={() => setForm({ ...vacio, ...u, password: '' })}>Editar</button></td></tr>)}</tbody></table></div>}
    </div>
  )
}

function Conexion() {
  const [e, setE] = useState(null)
  const [error, setError] = useState(null)
  const probar = () => { setE(null); setError(null); api.odooEstado().then(setE).catch(setError) }
  useEffect(probar, [])
  return (
    <div className="cl-card">
      <h2>Conexión a Odoo</h2>
      {error && <p className="cl-error">{error.message}</p>}
      {!e && !error && <Cargando />}
      {e && <ul style={{ margin: '0 0 12px 18px' }}>
        <li>Variables: {e.configurado ? <span className="cl-badge cl-badge--completado">Completas</span> : <span className="cl-badge cl-badge--error">Faltan: {e.faltan.join(', ')}</span>}</li>
        <li>Versión de Odoo: {e.version || 'sin respuesta'}</li>
        <li>Inicio de sesión: {e.login_ok ? <span className="cl-badge cl-badge--completado">Correcto</span> : <span className="cl-badge cl-badge--error">Sin acceso</span>}</li>
        {e.error && <li className="cl-error">{e.error}</li>}
      </ul>}
      <button className="cl-btn" onClick={probar}>Probar de nuevo</button>
      <p className="vt-nota" style={{ marginTop: 8 }}>Este sistema solo lee de Odoo; nunca escribe.</p>
    </div>
  )
}

export default function Admin() {
  const pestanas = [['metas', 'Metas'], ['catalogo', 'Catálogo'], ['reglas', 'Reglas de exclusión'], ...(esAdmin() ? [['usuarios', 'Usuarios']] : []), ['odoo', 'Conexión a Odoo']]
  const [tab, setTab] = useState('metas')
  return (
    <div className="vt-stack">
      <div className="cl-pagehead"><h1>Administración</h1></div>
      <div className="cl-tabs" role="tablist">{pestanas.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'metas' && <Metas />}{tab === 'catalogo' && <Catalogo />}{tab === 'reglas' && <Reglas />}{tab === 'usuarios' && <Usuarios />}{tab === 'odoo' && <Conexion />}
    </div>
  )
}
