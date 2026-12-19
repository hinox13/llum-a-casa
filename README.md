# Llum

Panel de pared para consultar el término horario de energía PVPC peninsular sin impuestos. Funciona directamente en un navegador moderno y está pensado para uso doméstico. Fuente: [Red Eléctrica de España (REData)](https://www.ree.es/es/datos/apidatos).

![Panel de Llum con dos días de ejemplo](docs/1280x800.png)

Capturas con precios sintéticos de prueba · [1280 × 800](docs/1280x800.png) · [1024 × 600](docs/1024x600.png) · [800 × 480](docs/800x480.png) · [800 × 1280](docs/800x1280.png) · [390 × 844](docs/390x844.png)

## Uso

- El reloj y los precios siguen la hora de Madrid. Toca una barra para consultar su intervalo y su precio con más decimales. El marco azul identifica la hora actual. Las barras anteriores aparecen atenuadas. Cada día tiene su propia clasificación y ambos gráficos comparten escala.
- Las horas más barata y más cara son extremos de todo el día, incluso si ya pasaron. Toca **Mejor franja de 2 h** para comparar las próximas horas completas de menor coste. Las ventanas de 1, 2 y 3 horas pueden cruzar medianoche si hay precios publicados. Se indica el día de inicio. Se supone consumo uniforme y se compara la media por kWh. La estimación no cuantifica el ahorro de un electrodoméstico real.
- Pulsa **i** para ver el alcance del precio y las fechas de actualización y consulta. Consulta las [comprobaciones, atribución y límites de uso](DATA_SOURCES.md).

## Publicación en GitHub Pages

1. Sube el proyecto a la rama `main` de un repositorio con Pages disponible. Para este proyecto, el remoto configurado es `hinox13/llum`.
2. En **Settings → Pages → Build and deployment → Source** selecciona **GitHub Actions**. Comprueba que Actions está permitido en el repositorio.
3. En **Actions → Pruebas y publicación → Run workflow**, selecciona `main` y confirma. Si el primer envío se ejecutó antes de activar Pages, repite el flujo ahora. Los siguientes envíos a `main` ejecutan las pruebas y despliegan automáticamente. Las solicitudes de incorporación solo ejecutan las pruebas.
4. Espera a que termine **deploy** y abre la URL del entorno **github-pages**. La dirección prevista es [https://hinox13.github.io/llum/](https://hinox13.github.io/llum/). En otra cuenta usa `https://USUARIO.github.io/REPOSITORIO/`, con barra final.

El [flujo](.github/workflows/pages.yml) publica solo los archivos de la aplicación mediante el [mecanismo oficial de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Los permisos de escritura de Pages e identidad se limitan al despliegue. No requiere secretos ni programación periódica en Actions. Las consultas las hace la tableta mientras la página está activa.

## Tableta Android

1. Actualiza Android System WebView y Fully Kiosk Browser. Activa fecha y hora automáticas, conexión wifi y almacenamiento del sitio. Bloquea la orientación horizontal si lo prefieres.
2. En Fully configura **Start URL** con la dirección HTTPS publicada. Activa pantalla completa, oculta las barras de navegación y usa escala del 100 %. Mantén JavaScript y almacenamiento local activados.
3. En [Device Management](https://www.fully-kiosk.com/docs/en/configuration/device-management) activa **Keep Screen On** y **Launch on Boot**. Permite el inicio automático en Android si el fabricante lo restringe. Reinicia y comprueba el arranque.
4. Para reducir la luz nocturna, programa reposo o brillo en Fully o Android según versión y licencia. El modo nocturno de Llum atenúa el contenido. El brillo físico depende del dispositivo. La solicitud de mantener la pantalla activa es opcional y el navegador puede rechazarla.
5. Deja cargar una vez con conexión. Prueba el modo avión y después recupera la wifi. Evita recargas periódicas y el borrado automático de datos del sitio. Si la primera carga falla antes de abrir Llum, configura en Fully el reintento de la URL inicial tras un error de red. Las opciones disponibles dependen del dispositivo.

## Arquitectura y configuración

HTML, CSS y módulos JavaScript estáticos con rutas relativas. Las barras son botones HTML posicionados con CSS y los iconos usan SVG. No hay compilación, bibliotecas en ejecución, servidor propio, seguimiento ni anuncios.

- [config.js](js/config.js) concentra nombre, idioma, zona, filtros, proveedor, unidad (`c€/kWh` o `€/kWh`), intervalos, umbrales, electrodomésticos en horas enteras, bloqueo de pantalla, diagnóstico y modo nocturno (desactivado, de 23 a 7). Evita credenciales. Los filtros y el validador están preparados para España peninsular. Cambiar de mercado o huso requiere adaptar también el proveedor, las etiquetas y las pruebas.
- [api.js](js/api.js) solicita hoy y mañana por separado, con 15 segundos de espera máxima. Valida antes de guardar en localStorage con versión, fecha, horas y marcas temporales. [prices.js](js/prices.js) calcula intervalos sobre instantes absolutos y respeta días de 23, 24 o 25 horas. A y B indican la primera y segunda aparición. Los empates comparten rango medio y una amplitud de hasta 1 €/MWh da nivel medio.
- [app.js](js/app.js) revisa el reloj cada minuto y al volver al primer plano. Revalida cada dos horas. Desde las 20:00 consulta cada cinco minutos si falta mañana, sin garantizar la hora de publicación. Ante fallos reintenta desde 30 segundos, duplicando la espera hasta 15 minutos o el intervalo activo si es menor. [ui.js](js/ui.js) actualiza las gráficas cuando cambia la hora o llegan precios.
- [sw.js](sw.js) prioriza la red para la interfaz y mantiene una copia local. Pages identifica la caché por revisión. Tras publicar una actualización, vuelve a abrir la URL para cargar el código nuevo. Los precios se actualizan sin recargar.

## Desarrollo y pruebas

Para ver la aplicación basta un servidor HTTP estático. Por ejemplo, desde la raíz en un ordenador con Python ejecuta `python3 -m http.server 8000` y abre [localhost](http://localhost:8000/). Abrir index.html como archivo local impide cargar módulos en algunos navegadores.

Con Node.js 22 en el ordenador ejecuta lo siguiente.

```sh
npm ci
npx playwright install --with-deps chromium
npm test
npm run browser
npm run browser -- --live
```

Las pruebas unitarias utilizan datos sintéticos. Playwright sirve la aplicación bajo /llum/, simula otra zona horaria, comprueba toques, desconexión, medianoche y recuperación, y actualiza las cinco capturas de docs. La última orden es opcional, requiere REE en línea y guarda capturas reales en /tmp en Linux. Comprueba también la recarga sin conexión. Ningún dato de prueba se carga en producción.

## Diagnóstico y límites

- **Precio no disponible** indica que falta una serie completa para la fecha de Madrid. Comprueba el reloj, la red y el estado de REE. Un 502 de REE con ausencia de datos de mañana puede ser normal antes de la publicación. Para otros fallos activa temporalmente `debug` y revisa la consola.
- **Sin conexión** conserva las horas válidas. Al agotarse los días almacenados se necesita conexión. Android puede suspender temporizadores en segundo plano o eliminar almacenamiento. El primer arranque requiere red. En WebView antiguos pueden faltar funciones modernas como diálogo, módulos o caché sin conexión.
- Si Pages muestra 404, verifica la rama, el flujo y la ruta completa. Si persiste una versión antigua, recarga con conexión y usa el borrado de datos del sitio como último recurso, pues elimina también los precios guardados.
- La disponibilidad, el esquema y CORS dependen de REE. No hay alternativa mayorista ni predicciones. La verificación en Chromium de escritorio no sustituye una prueba prolongada en el modelo concreto de tableta.

[Licencia del software](LICENSE) · [Condiciones de los datos](DATA_SOURCES.md)
