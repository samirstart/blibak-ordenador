# App de ordenador (Windows, Mac y Linux)

Este proyecto ya viene preparado con los datos de tu sitio (dirección, nombre, colores e icono).
No hay que tocar ningún archivo: si quieres cambiar algo, cámbialo en el panel
(*Admin › Configuración › App móvil › App de ordenador*) y descarga el proyecto otra vez.

## Qué hace

- Abre tu sitio en una **ventana propia**, con la misma barra y el mismo menú que la web.
- **Icono junto al reloj**: al cerrar la ventana la app sigue abierta y recibe mensajes, avisos y llamadas.
  Para salir del todo: clic derecho en el icono › *Salir*.
- **Avisos del ordenador** cuando llega algo y la ventana no está delante. Al pulsarlos, se abre esa página.
- **Llamadas**: la ventana sale delante y suena (la llamada es la de la web).
- **Número de no leídos** en el icono (barra de tareas de Windows, Dock de Mac, Linux si el escritorio lo admite).
- **Abrir al iniciar el ordenador** (escondida junto al reloj). Viene encendido; se quita en el menú del icono.
- **Una sola ventana** aunque se abra dos veces.
- **Sin conexión**: pantalla de la app con *Reintentar* (lo intenta sola cada 15 segundos).
- Las webs de otros sitios se abren en el navegador. Entrar con Google y los pagos siguen dentro.
- Cámara, micrófono, avisos y ubicación solo para tu sitio.
- **Se actualiza sola** si pusiste un repositorio de GitHub en el panel (ver abajo).
- Lo de dentro (módulos, menú, ajustes…) viene de tu sitio: activar o quitar un módulo **no necesita versión nueva**.

## Crear los instaladores

Salen tres archivos (los nombres no llevan número de versión para que el enlace de descarga no cambie):

| Sistema | Archivo |
|---|---|
| Windows 10 y 11 | `<nombre>-Windows.exe` (instalación con pasos, logo y color de tu marca) |
| Mac (Intel y Apple) | `<nombre>-Mac.dmg` (arrastrar a Aplicaciones) y `<nombre>-Mac.zip` (para actualizar) |
| Linux | `<nombre>-Linux.AppImage` y `<nombre>-Linux.deb` |

### Opción A — En GitHub (recomendado, gratis, sin instalar nada)

1. Crea una cuenta en github.com y un **repositorio nuevo** (puede ser público o privado; para que la app
   se actualice sola y los enlaces de descarga funcionen para todos, **público**).
2. Sube **todo el contenido** de esta carpeta (botón *Add file › Upload files*, o con git).
3. En el repositorio: pestaña **Actions** › *Crear instaladores* › **Run workflow**. Tarda unos 10–15 minutos.
4. Si en el panel pusiste este repositorio (`usuario/repositorio`), los instaladores se publican en
   **Releases** y la página *Descarga la app* de tu sitio ya los enlaza. Si no, están en la ejecución
   (Actions › la ejecución › *Artifacts*).
5. Para una versión nueva: en el panel pulsa *Descargar el proyecto* otra vez (la versión sube sola),
   sube los archivos al mismo repositorio y vuelve a pulsar *Run workflow*.

> El repositorio del panel tiene que ser **este mismo** donde se crean: GitHub solo deja publicar en el propio repositorio.

### Opción B — En tu ordenador

1. Instala **Node.js 20** o más nuevo (nodejs.org).
2. Abre una terminal en esta carpeta y escribe `npm install`.
3. Para probarla: `npm start`.
4. Para crear el instalador de tu sistema: `npm run dist` (salen en la carpeta `dist`).
   Windows se crea en Windows, Mac en un Mac y Linux en Linux (o todos en GitHub, opción A).
5. Sube los archivos donde quieras y pega sus enlaces en el panel.

## Firma de los instaladores (importante)

Sin firmar funcionan, pero:

- **Windows** enseña *«Windows protegió su PC»* la primera vez: hay que pulsar *Más información › Ejecutar de todas formas*.
  Para que no salga hace falta un **certificado de firma de código** (de pago, a una empresa certificadora).
  Con él: en GitHub › *Settings › Secrets and variables › Actions*, crea `CSC_LINK` (el certificado .pfx en base64) y `CSC_KEY_PASSWORD`.
- **Mac** no deja abrir una app sin firmar con doble clic (hay que pulsar clic derecho › *Abrir*, o permitirla en
  *Ajustes del Sistema › Privacidad y seguridad*), y **no se actualiza sola** sin firma. Para firmarla hace falta la
  **cuenta de desarrollador de Apple** (99 $ al año) y su certificado (`CSC_LINK`, `CSC_KEY_PASSWORD`; para la notarización,
  `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` y `APPLE_TEAM_ID`).
- **Linux** no pide firma.

## Avisos con la app cerrada

En el ordenador no hay un servicio como el de los móviles que despierte una app cerrada. Mientras la app está
abierta (aunque sea solo el icono junto al reloj) llegan los avisos y suenan las llamadas; si se sale del todo, no.
Por eso viene con *Abrir al iniciar el ordenador* encendido.

## Archivos

```
blibak.json                 datos de tu sitio (los prepara el panel)
electron-builder.config.js  cómo se crean los instaladores
src/main.js                 la ventana, el icono junto al reloj, avisos, permisos, actualizaciones
src/preload.js              puente con la página (número de no leídos y avisos nuevos)
src/offline.html            pantalla «Sin conexión»
src/i18n.js                 textos de la app (español, inglés, árabe y francés)
src/assets/                 iconos (los prepara el panel)
build/                      icono e imágenes de la instalación (los prepara el panel)
.github/workflows/build.yml crear los instaladores en GitHub
```
