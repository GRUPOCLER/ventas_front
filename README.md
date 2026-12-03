# CLER Ventas (frontend)

Pantallas de reportes comerciales de Grupo CLER. Backend: repo `ventass` (FastAPI). React + Vite, estilo CLER (`src/cler-ui.css`).

## Pantallas
- **Cumplimiento de meta**: venta vs meta por vendedor, con semaforo en palabras, flete aparte y lo excluido por reglas. CSV.
- **Clientes por zona**: compara dos periodos, marca Nuevo / Sin compra. CSV.
- **Administracion** (jefe y admin): metas (plantilla Excel), catalogo de categorias, reglas de exclusion, usuarios (solo admin) y estado de la conexion a Odoo.
- Vendedor: ve solo lo suyo. Jefe y admin: todo.

## Railway
Sin Procfile: Railway detecta Vite, construye con `npm run build` y sirve `dist/` como sitio estatico. No agregar un Procfile con `npm`: la imagen final no trae Node.

Variable `VITE_API_URL` = URL publica del backend (sin diagonal final). Se lee al construir, asi que si cambia hay que redesplegar.
Despues, en el backend poner `CORS_ORIGINS` con la URL de este frontend.

## Desarrollo
`npm install && VITE_API_URL=http://localhost:8000 npm run dev`
