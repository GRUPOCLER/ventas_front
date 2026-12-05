// Cliente del backend de ventas (FastAPI en Railway).
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

let _token = localStorage.getItem('ventas_token') || ''
let _user = JSON.parse(localStorage.getItem('ventas_user') || 'null')

export const getUser = () => _user
export const esJefe = () => ['admin', 'jefe'].includes(_user?.rol)
export const esAdmin = () => _user?.rol === 'admin'

export function cerrarSesion() {
  _token = ''; _user = null
  localStorage.removeItem('ventas_token'); localStorage.removeItem('ventas_user')
}

// Convierte el detalle de error del backend (texto u objeto con listas) en un mensaje y una lista.
export class ErrorApi extends Error {
  constructor(status, detalle) {
    const d = detalle && typeof detalle === 'object' ? detalle : { mensaje: String(detalle || 'Error') }
    super(d.mensaje || 'Error')
    this.status = status
    this.lista = (d.errores || []).concat((d.conflictos || []).map(c => `${c.codigo}: ${c.a.join(' / ')}  vs  ${c.b.join(' / ')}`))
  }
}

// Interruptor global "contar ventas intercompania": vive en los filtros de la sesion y se agrega a las consultas de reportes.
const conInterco = () => { try { return !!JSON.parse(sessionStorage.getItem('ventas.filtros'))?.i } catch { return false } }

async function pedir(ruta, opts = {}) {
  if (conInterco() && /^\/api\/(reportes|analitica)\//.test(ruta)) ruta += (ruta.includes('?') ? '&' : '?') + 'interco=1'
  const headers = { ...(opts.headers || {}) }
  if (_token) headers.Authorization = 'Bearer ' + _token
  if (opts.body && !(opts.body instanceof FormData)) headers['Content-Type'] = 'application/json'
  let r
  try {
    r = await fetch(API_URL + ruta, { ...opts, headers, body: opts.body && !(opts.body instanceof FormData) ? JSON.stringify(opts.body) : opts.body })
  } catch {
    throw new ErrorApi(0, 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.')
  }
  if (r.status === 401 && _token) { cerrarSesion(); window.location.reload() }
  if (!r.ok) {
    let d; try { d = (await r.json()).detail } catch { d = r.statusText }
    // Sin detalle de la app: la respuesta viene de la plataforma (dominio o puerto mal apuntados, servicio caido).
    if (!d) d = `El servidor respondió ${r.status} sin detalle. Revisa que VITE_API_URL apunte al backend y que el backend tenga dominio público.`
    throw new ErrorApi(r.status, d)
  }
  return opts.blob ? r.blob() : r.json()
}

export async function login(usuario, password) {
  const d = await pedir('/api/auth/login', { method: 'POST', body: { usuario, password } })
  _token = d.token; _user = { usuario: d.usuario, nombre: d.nombre, rol: d.rol, vendedor_odoo: d.vendedor_odoo }
  localStorage.setItem('ventas_token', _token); localStorage.setItem('ventas_user', JSON.stringify(_user))
  return _user
}

const q = (o) => '?' + Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== false && v !== null).map(([k, v]) => `${k}=${encodeURIComponent(v === true ? 'true' : v)}`).join('&')

export const api = {
  cumplimiento: (periodo, vendedor, equipo, notas_credito) => pedir('/api/reportes/cumplimiento' + q({ periodo, vendedor, equipo, notas_credito })),
  filtros: () => pedir('/api/reportes/filtros'),
  clientesZona: (periodo_a, periodo_b, vendedor, equipo, notas_credito) => pedir('/api/reportes/clientes-zona' + q({ periodo_a, periodo_b, vendedor, equipo, notas_credito })),
  categorias: (periodo_a, periodo_b, vendedor, equipo, notas_credito) => pedir('/api/reportes/categorias' + q({ periodo_a, periodo_b, vendedor, equipo, notas_credito })),
  yaNoAsignados: (periodo_a, periodo_b, vendedor, notas_credito) => pedir('/api/reportes/ya-no-asignados' + q({ periodo_a, periodo_b, vendedor, notas_credito })),
  monitoreo: (periodo, vendedor, equipo, meses_hist, meses_sin) => pedir('/api/analitica/monitoreo' + q({ periodo, vendedor, equipo, meses_hist, meses_sin })),
  flujo: (periodo, vendedor, equipo, agrupar) => pedir('/api/analitica/flujo' + q({ periodo, vendedor, equipo, agrupar })),
  limpiarCache: () => pedir('/api/analitica/cache', { method: 'DELETE' }),
  reporte: (periodos, comparar, audiencia, vendedor, equipo) => pedir('/api/analitica/reporte' + q({ periodos, comparar, audiencia, vendedor, equipo })),
  metas: (periodo) => pedir('/api/metas' + q({ periodo })),
  metasCargar: (archivo) => { const f = new FormData(); f.append('archivo', archivo); return pedir('/api/metas/cargar', { method: 'POST', body: f }) },
  metasPlantilla: () => pedir('/api/metas/plantilla', { blob: true }),
  importarVentas: (archivo) => { const f = new FormData(); f.append('archivo', archivo); return pedir('/api/importar/ventas', { method: 'POST', body: f }) },
  importarResumen: () => pedir('/api/importar/resumen'),
  importarBorrar: (sociedad, periodo) => pedir('/api/importar/ventas' + q({ sociedad, periodo }), { method: 'DELETE' }),
  ventasPlantilla: () => pedir('/api/importar/ventas/plantilla', { blob: true }),
  clientesPlantilla: () => pedir('/api/importar/clientes/plantilla', { blob: true }),
  clientes: () => pedir('/api/importar/clientes'),
  clienteAsignar: (cliente, vendedor, equipo) => pedir('/api/importar/clientes', { method: 'PUT', body: { cliente, vendedor, equipo } }),
  clientesLote: (items) => pedir('/api/importar/clientes/lote', { method: 'PUT', body: { items } }),
  clientesSugerir: () => pedir('/api/importar/clientes/sugerir', { method: 'POST' }),
  clientesCargar: (archivo) => { const f = new FormData(); f.append('archivo', archivo); return pedir('/api/importar/clientes/cargar', { method: 'POST', body: f }) },
  equivalencias: () => pedir('/api/importar/vendedores'),
  equivalenciaGuardar: (origen, vendedor, equipo) => pedir('/api/importar/vendedores', { method: 'PUT', body: { origen, vendedor, equipo } }),
  catalogoResumen: () => pedir('/api/catalogo/resumen'),
  catalogoCargar: (archivo) => { const f = new FormData(); f.append('archivo', archivo); return pedir('/api/catalogo/cargar', { method: 'POST', body: f }) },
  reglas: () => pedir('/api/reglas'),
  reglaCrear: (b) => pedir('/api/reglas', { method: 'POST', body: b }),
  reglaActiva: (id, activa) => pedir('/api/reglas/' + id, { method: 'PATCH', body: { activa } }),
  usuarios: () => pedir('/api/auth/usuarios'),
  usuarioGuardar: (b) => pedir('/api/auth/usuarios', { method: 'POST', body: b }),
  odooEstado: () => pedir('/api/odoo/estado'),
}
