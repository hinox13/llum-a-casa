# Datos y derechos de uso

Revisión del 19 de diciembre de 2026. Fuente: Red Eléctrica de España (REData).

## Comprobaciones

- La [documentación de REData](https://www.ree.es/es/datos/apidatos) explica los filtros. Se hicieron peticiones GET reales a `https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real` con inicio 00:00 y fin 23:59 del mismo día, `time_trunc=hour`, `geo_trunc=electric_system`, `geo_limit=peninsular` y `geo_ids=8741`.
- El 19/12 se recibió HTTP 200 sin credenciales, con `Access-Control-Allow-Origin: *`. Chromium pudo leer el JSON desde otro origen. El título del widget mer13 identificaba el mercado peninsular. Dentro de `included`, el objeto 1001 tenía tipo y título PVPC, magnitud price, fecha de actualización propia y 24 pares de valor y fecha con desplazamiento UTC. Llum comprueba el identificador, los metadatos y los instantes reales esperados. Rechaza días incompletos, duplicados y otras series.
- El JSON observado indica magnitud, sin unidad explícita. El [indicador 1001 de ESIOS](https://www.esios.ree.es/es/analisis/1001) mostraba €/MWh y coincidía con REData a las 23:00 peninsulares del 19/12 (124,34 €/MWh). División por 10 para c€/kWh o por 1000 para €/kWh. El redondeo se aplica al presentar. Si REE cambia la unidad sin cambiar el esquema se necesita revisión manual.
- [REE explica el PVPC](https://www.ree.es/es/operacion/sistema-electrico/pvpc) y [ESIOS identifica el término de energía sin impuestos](https://www.esios.ree.es/es/mercados-y-precios). Se presenta exclusivamente ese término. Quedan fuera potencia, impuestos y otros importes de factura. No se emplea el precio mayorista como sustituto.
- La petición del 20/12 devolvió HTTP 502 con un mensaje explícito de ausencia de datos durante la prueba. Se mantiene la espera. Se verificaron con datos sintéticos la vista de dos días y los cambios de hora. Queda pendiente observar una publicación real de mañana y ambos cambios estacionales en directo.

## Condiciones

Se consultaron el [aviso de REE](https://www.ree.es/es/aviso-legal), las [condiciones de ESIOS](https://www.esios.ree.es/es/aviso-legal-y-politica-de-privacidad) y la documentación de REData. El acceso técnico abierto y CORS permiten la consulta, sin acreditar por sí solos permiso para redistribuir. ESIOS prohíbe el uso comercial y remite al artículo 4.2.b de la Ley 37/2007. Como criterio conservador, el proyecto aplica también las siguientes condiciones al uso doméstico de REData.

- Identificar la fuente y mostrar la fecha de actualización original, separada del momento de consulta.
- Mantener el sentido de los datos. Los colores, medias, diferencias y franjas son cálculos locales orientativos.
- Evitar cualquier apariencia de patrocinio. Llum es independiente y utiliza un icono propio.
- Limitar el uso a la consulta personal. GitHub Pages sirve la aplicación. Cada navegador solicita los precios a REE y conserva localmente hasta dos días útiles. No hay ficheros de precios publicados, API intermediaria, archivo histórico ni credenciales. Las capturas del repositorio usan datos sintéticos.

La [licencia MIT](LICENSE) cubre el software de Llum. Los derechos de terceros sobre los datos permanecen separados. Antes de ofrecer un servicio a terceros, publicar series procesadas o cambiar la finalidad, revisar las condiciones vigentes y solicitar autorización a REE si procede. La revisión no constituye asesoramiento jurídico.
