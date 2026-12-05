## Primera version
- Login, Cumplimiento de meta, Clientes por zona y Administracion (metas, catalogo, reglas, usuarios, conexion a Odoo).
- Probado de punta a punta con navegador contra el backend (Odoo simulado): permisos por rol, cargas con errores, semaforo con palabras y vista movil.

- Se quita el Procfile: Railway sirve el sitio estatico (la imagen final no trae npm). Se agrega package-lock.json.

- Si el servidor responde sin detalle, el mensaje ahora dice el codigo HTTP y que revisar (VITE_API_URL / dominio del backend).

## Reporte Por categoria
Nueva pestana "Por categoria": division, grupo de producto y marca, periodo base vs periodo a comparar, con total que cuadra contra Cumplimiento. El flete suma monto pero no piezas.

## Clientes ya no asignados
Nueva pestana: clientes que el vendedor atendio alguna vez y hoy tienen otro vendedor en Odoo, con resumen por zona y detalle.

## Monitoreo, Sankey y navegacion
- Pestana Monitoreo (KPIs, tendencia, listas de clientes y alertas), Flujo Sankey dentro de Categorias, Clientes agrupa Por zona y Ya no asignados.
- Filtros compartidos entre pestanas (sessionStorage), Tabla con busqueda/orden/mostrar mas, segmentos de 36 px.

## Filtros de equipo y vendedor
- Equipo de ventas y vendedor como listas desplegables (jefe/admin); "Otro" permite escribir un vendedor que ya no esta activo.
- Cumplimiento se puede agrupar por vendedor o por equipo; el Sankey tambien (primera columna Equipo o Vendedor).

## Reporte
Nueva pestana Reporte: periodos por rango o meses sueltos, comparacion contra periodo anterior y/o anio anterior, version para Direccion General, Direccion Comercial o vendedor, tendencia, puente de variacion, tablas, acciones; imprimir/PDF y copiar resumen.

## Revision de reportes, graficas y storytelling
- Cada reporte abre con una conclusion en una frase (Titular) y una linea de para que sirve; chips con los filtros aplicados.
- Filtros se aplican solos (con retardo al teclear); meses en listas en espanol; se conserva lo mostrado (atenuado) mientras carga; Reintentar en errores; la lista elegida se recuerda.
- Graficas nuevas: barras horizontales con marca del periodo anterior, monto, peso y variacion en palabras (Categorias, Clientes por zona); avance contra meta (Cumplimiento); sparklines en KPI; tendencia con promedio, maximo/minimo y foco por teclado.

## Otro ERP (importacion de ventas)
- Administracion > Otro ERP: carga del Excel, lo cargado por sociedad y mes (con borrar), vendedores por asignar y equivalencias editables.
- Filtro "Ventas intercompanias: No contar / Contar" junto a los demas filtros (se recuerda en la sesion y se manda como ?interco=1).
- Cumplimiento compara solo a quienes tienen meta y avisa cuanto vendio quien no la tiene.

## Asignar ventas por cliente y plantillas
- Administracion > Otro ERP: "Asignar ventas por cliente" (sin asignar / todos, buscar, vendedor y equipo por cliente), "Sugerir desde Odoo" con coincidencias exactas y parecidas para revisar y aplicar, plantilla de clientes (descargar, llenar, subir) y plantilla de ventas descargable.
