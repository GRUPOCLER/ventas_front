import { useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { login, getUser, cerrarSesion, esJefe, esAdmin } from './api.js'
import { ToastProvider } from './ui.jsx'
import Cumplimiento from './Cumplimiento.jsx'
import Clientes from './Clientes.jsx'
import Monitoreo from './Monitoreo.jsx'
import Reporte from './Reporte.jsx'
import Categorias from './Categorias.jsx'
import Admin from './Admin.jsx'

function Login({ alEntrar }) {
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  async function enviar(e) {
    e.preventDefault(); setError(''); setCargando(true)
    try { alEntrar(await login(usuario, password)) } catch (err) { setError(err.message) } finally { setCargando(false) }
  }
  return (
    <div className="cl-login">
      <div className="cl-login__card">
        <span className="cl-logo cl-logo--color cl-logo--grande" role="img" aria-label="Grupo CLER" />
        <h1>CLER Ventas</h1>
        <span className="cl-muted">Reportes comerciales de Grupo CLER</span>
        <form onSubmit={enviar}>
          <div className="cl-field"><label htmlFor="u">Usuario o correo</label><input id="u" className="cl-input" value={usuario} onChange={e => setUsuario(e.target.value)} autoComplete="username" autoFocus /></div>
          <div className="cl-field"><label htmlFor="p">Contraseña</label><input id="p" className="cl-input" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" aria-invalid={!!error} /></div>
          {error && <span className="cl-error" role="alert">{error}</span>}
          <button className="cl-btn cl-btn--primary" disabled={cargando || !usuario || !password}>{cargando ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </div>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(getUser())
  if (!user) return <ToastProvider><Login alEntrar={setUser} /></ToastProvider>
  return (
    <ToastProvider>
      <header className="cl-topbar">
        <span className="cl-brand"><span className="cl-logo" role="img" aria-label="Grupo CLER" /> Ventas</span>
        <nav className="cl-nav" aria-label="Principal">
          <NavLink to="/monitoreo">Monitoreo</NavLink>
          <NavLink to="/cumplimiento">Cumplimiento</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/categorias">Categorías y flujo</NavLink>
          <NavLink to="/reporte">Reporte</NavLink>
          {esJefe() && <NavLink to="/admin">Administración</NavLink>}
        </nav>
        <span className="cl-user">{user.nombre} ({user.rol})</span>
        <button className="cl-btn" onClick={() => { cerrarSesion(); setUser(null) }}>Salir</button>
      </header>
      <main className="cl-page">
        <Routes>
          <Route path="/monitoreo" element={<Monitoreo />} />
          <Route path="/cumplimiento" element={<Cumplimiento />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/categorias" element={<Categorias />} />
          <Route path="/reporte" element={<Reporte />} />
          <Route path="/ya-no-asignados" element={<Navigate to="/clientes" replace />} />
          <Route path="/admin" element={esJefe() ? <Admin /> : <Navigate to="/monitoreo" replace />} />
          <Route path="*" element={<Navigate to="/monitoreo" replace />} />
        </Routes>
      </main>
    </ToastProvider>
  )
}
