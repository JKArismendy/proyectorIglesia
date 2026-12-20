# ProyectorIglesia

Aplicación de proyección en vivo para iglesias. Hoy se usa en Windows; la versión para macOS está preparada, pero sin probar (ver «Versión para Mac»).

## Cómo ejecutarla

Requisitos en el equipo de desarrollo: Node.js LTS (https://nodejs.org).

```
npm install
npx install-electron
npm run dev
```

`npx install-electron` descarga el ejecutable de Electron. Solo hace falta una vez
después de instalar. `npm install` debe hacerse en cada sistema (`sharp` es nativo).

**Generar versiones**

| Comando | Qué genera | Dónde se ejecuta |
|---|---|---|
| `npm run build:win` | `dist/windows/…-windows.exe` (portable) | Windows |
| `npm run build:mac` | `dist/mac/…-mac-<arch>.dmg` | macOS |
| `./plataformas/mac/preparar.sh build` | Lo mismo que `build:mac`, con revisiones previas | macOS |

**Qué no está en GitHub** y hay que copiar a mano al equipo nuevo: `resources/` (fondos, logo y medios).
Los datos de la iglesia (`datos/`) solo si se quieren en ese equipo.

**Para Claude:** las reglas de trabajo del proyecto están en `CLAUDE.md`. Revisa también `ESTADO.md`
para el estado actual, incluido lo que no está verificado.

La primera vez pide crear el usuario administrador. Se guarda en `usuario.json`, en la
carpeta de datos de la app. Esa carpeta depende de cómo se ejecute:

- Desarrollo (`npm run dev`) y versión instalada: `%APPDATA%\ProyectorIglesia`
  (en modo desarrollo puede aparecer como `%APPDATA%\proyector-iglesia`).
- Versión portátil: `produccion\datos\`, junto a `ProyectorIglesia.exe`.
- macOS: `~/Library/Application Support/ProyectorIglesia` (en desarrollo, `proyector-iglesia`).

La contraseña no se almacena en texto plano: se guarda solo un hash `scrypt` con una sal.
No se puede recuperar; si se olvida, borra `usuario.json` de la carpeta correspondiente y
la app pedirá crear un usuario nuevo. Esto no borra canciones, servicios, anuncios ni fondos.
Antes de borrarlo, respalda la carpeta de datos.

## Archivos que no están en el repositorio

La carpeta `resources/` no se sube, ni ningún medio (imágenes, videos o audio). Cada
iglesia agrega desde la app sus propios fondos, videos, logo y Biblias.

## Nombres

| Nombre | Qué es |
|---|---|
| **Acceso** | Vista de usuario y contraseña |
| **Panel** | Pantalla principal, desde donde se controla todo |
| **EnVivo** | Segunda pantalla, completa y sin bordes |

Zonas del Panel: **Menú** (izquierda), **Contenido** (centro), **Monitor**
(derecha, copia de lo que sale en EnVivo) e **Indicador** (abajo a la izquierda).
Una futura pantalla para músicos se llamaría **Escenario**.

## Operación en vivo

En el Menú, **ENVIVO** muestra el servicio seleccionado. Al pulsarlo se pone en
pantalla su nombre, sobre el fondo que ya estaba. Ni al entrar en la app ni al
**Seleccionar** un servicio cambia la pantalla. Para quitar la selección, pulsa
**Seleccionado para en vivo**; lo proyectado se mantiene. Es el lugar donde se proyecta: haz clic en un fondo (sale solo, sin texto) o en la tarjeta de un versículo
o de una canción. **Mostrar portada** pone el nombre del servicio sobre su primer fondo.

Desde ENVIVO no se agregan ni se quitan elementos. Para eso está **Ir a edición**,
que abre el editor del servicio con el botón **Volver a ENVIVO**. En **Servicios** y en
su editor las tarjetas son solo vista previa. Los controles de debajo del Monitor y
sus atajos de teclado funcionan desde cualquier opción del Menú.

Debajo de ellos, el desplegable **Texto en pantalla** permite escribir un texto y
proyectarlo sobre el fondo actual.

Le sigue el desplegable **Fondos**, que muestra todos los fondos de la app. Al
elegir uno cambia solo el fondo en pantalla; el texto y los controles activos se
mantienen.

| Acción | Teclado |
|---|---|
| Siguiente | `→`, `↓`, espacio o `Av Pág` |
| Anterior | `←`, `↑` o `Re Pág` |
| Quitar texto | `T` |
| Pantalla negra | `N` |
| Logo | `L` |

**Transiciones:** todo lo proyectado entra y sale gradualmente. La velocidad elegida
en Configuración controla la entrada; la salida dura un 70 % de ese tiempo.

**Logo:** reproduce en bucle `resources/logo/logo-tabernaculo-bucle.mp4`; el Monitor
usa la copia ligera `logo-tabernaculo-previa.mp4`. Ambas se generan desde el
original, `logo-tabernaculo.mp4`, con `npm run logo` (requiere `ffmpeg`): quita la
pausa de la repetición, reduce el logo a la mitad y centra sus textos. Los cortes y
la posición están ajustados a este video; si lo cambias, revísalos en
`herramientas/generar-logo.mjs`. Si el video falla, se muestra la imagen elegida en
Configuración (entra en 3 segundos, creciendo) o el nombre de la iglesia.

En Versículos, cada pasaje agregado al servicio tiene su propio fondo: selecciona
el pasaje y elige uno de los fondos del servicio.

El teclado no actúa mientras escribes o hay una ventana abierta.

**Video o imagen** abre el explorador de archivos del sistema (Windows o Finder en Mac) para mostrar un archivo a pantalla
completa, entero y sin agregarlo a los fondos. El video suena solo en la pantalla en
vivo y se reproduce una vez; **Pantalla negra** y **Logo** lo ponen en pausa.
**Quitar de la pantalla** vuelve al fondo y al texto que había. Con un video aparecen
además **Pausar / Continuar**, **Desde el inicio** y **Volumen**.

## Anuncios

Se crean en **Menú → Anuncios** y sirven para todos los servicios. Cada uno tiene
título y, si se quiere, detalle, día, fecha, hora y fondo. El día, la fecha y la hora
son información que se muestra en pantalla; no es una agenda. Un día sin fecha se
entiende como de todas las semanas.

En pantalla, el título va en un renglón y debajo, en otro, el día, la fecha y la hora
que tenga, con 2 puntos menos. Si un renglón no cabe, la letra se reduce.

Solo los anuncios **activos** aparecen en ENVIVO. Cada uno se puede desactivar y
volver a activar sin eliminarlo. Además, al pasar el día de su fecha se desactiva
solo; para activarlo de nuevo hay que cambiar o quitar la fecha.

En ENVIVO, la pestaña **Anuncios** ofrece la lista completa (en las pantallas que haga
falta) y cada anuncio por separado.

## Estilos

**Menú → Estilos** define cómo se ve todo el texto proyectado, en pestañas: Portada,
Canciones, Versículos (texto y cita), Anuncios (título; día, fecha y hora; detalle) y
Texto en pantalla. Se puede elegir tipo de letra, tamaño, color, negrilla, cursiva,
subrayado, mayúsculas, sombra y alineación. Se prueba en la vista previa y se aplica
al pulsar **Guardar**; **Restablecer** recupera el estilo original de la pestaña.

El tamaño usa los puntos de una diapositiva 16:9 y es el máximo: si el texto no cabe,
la letra se reduce. Las fuentes incluidas son de licencia OFL (paquetes `@fontsource`);
el instalador debe llevar sus archivos de licencia.

## Configuración

Se abre con el engranaje, abajo a la izquierda del Menú. Por ahora permite editar
los datos de la iglesia. El nombre aparece en la barra de título de la ventana.
Los datos se guardan en `iglesia.json`, en la misma carpeta que el usuario.

## Biblias

En **Medios → Biblias** se agregan archivos ZIP, USX, USFM (`.usfm`, `.sfm`), JSON,
SQLite (`.sqlite`, `.sqlite3`, `.db`), SQL o PDF. El ZIP con USX o USFM se elige tal
como se descarga, sin descomprimirlo. Un archivo USX o USFM suelto contiene un solo
libro. El PDF se guarda, pero no permite buscar ni proyectar versículos.

## Fondos

```
resources/fondos/fijos/
  catalogo.json
  <color>/<color>-NN.png
```

- Colores: azul, turquesa, verde, morado, rosado, rojo, naranja, cafe, neutro y
  multicolor. El color se asignó a ojo, según el tono que domina.
- Dentro de cada color, la numeración va del más oscuro (`01`) al más claro.
- `catalogo.json` guarda de cada fondo: `id`, `archivo`, `color`, `tono`
  (oscuro, medio o claro, según el brillo medio), `brillo`, `medida` y
  `nombreOriginal`.
- Los fondos con movimiento, cuando se agreguen, irán en `resources/fondos/movimiento/`.
- Para agregar uno nuevo, usa el siguiente número libre de su color y regístralo
  en el catálogo. No renumeres los existentes: la app los identificará por su `id`.

La app solo muestra los 20 fondos de `resources/fondos/incluidos.json` (2 por
color). El resto de la colección queda para la futura descarga y no debe ir en el
instalador.

Usa las copias de `resources/fondos/optimizados/` (miniatura, 720,
1080 y 2160). Si agregas o cambias originales del catálogo, genera las copias con
`npm run fondos` (solo crea las que falten). Los fondos agregados desde la app se
guardan en la carpeta de datos de la app, dentro de `fondos/` (ver la ruta de cada versión al principio de este documento).

## Agregar fondos desde la app

En **Medios → Fondos → Agregar fondos** se eligen imágenes (JPG, PNG) y videos
(MP4). Los archivos se copian y se usan **tal como están**; la app solo crea la
miniatura. No hace falta ningún programa externo.

Los archivos con el mismo nombre y de la misma clase forman un solo fondo si el
nombre termina en la resolución: `-720p`, `-1080p`, `-2k` (o `-1440p`) y `-4k` (o
`-2160p`). La terminación `-16x9` se ignora. Sin resolución, cada archivo es un
fondo de una sola versión. Se puede agregar otra resolución más adelante.

En cada pantalla se usa la versión más pequeña que la cubre; si ninguna alcanza,
la mayor disponible. El Monitor usa la más pequeña.

Las secciones siguientes sobre `npm run` son solo para preparar, durante el
desarrollo, el contenido que viene incluido.

## Eliminar fondos

En **Medios → Fondos**, al pasar el cursor sobre una miniatura aparece una **×**. Pide
confirmación. Los fondos agregados se borran; los incluidos con la app solo se
ocultan y se recuperan con **Restaurar fondos incluidos**. Restaurarlos no los
vuelve a agregar a los servicios.

## Fondos animados

- Originales: `resources/fondos/motion/` (1080p, 2K y 4K). No van en el instalador.
- Datos de cada uno: `resources/fondos/motion/catalogo.json`. Sus ids empiezan por
  `video-`.
- La app usa las copias de `resources/fondos/optimizados/video/` (previa, 720, 1080,
  1440 y 2160) y una imagen fija en `optimizados/mini/`.
- Para agregar uno: copia los tres originales con el nombre
  `fondo-<tema>-16x9-<1080p|2k|4k>.mp4`, añade el tema en
  `herramientas/generar-videos.mjs` y en el catálogo, y ejecuta `npm run videos`
  (requiere `ffmpeg`).

EnVivo usa la versión que corresponde a su resolución y el Monitor la copia
`previa`. Las listas muestran la imagen fija.

## Segunda pantalla

La segunda pantalla debe estar en modo **extendido**, no duplicado. Con **Duplicar**,
el sistema informa una sola pantalla y no se puede proyectar.

- Windows: pulsa `Win` + `P` y elige **Extender**.
- macOS: en Ajustes del Sistema → Pantallas, desactiva «Duplicar» y deja la pantalla extendida.
  Esto no se ha probado todavía en un Mac.

El indicador de abajo a la izquierda muestra el estado:

| Color | Significado |
|---|---|
| Rojo | No hay segunda pantalla |
| Amarillo | Conectada, sin proyectar |
| Verde | Proyectando |

## Versión para Mac

Estado: scripts y configuración preparados. Sin probar en un Mac todavía.

**Estructura**

```
src/                       núcleo compartido (Windows y Mac)
plataformas/
  windows/                 electron-builder.json, inicio.js (lanzador portable), LEEME.md
  mac/                     electron-builder.json, LEEME.md
produccion/                versión portable Windows (fuera de git; pendiente moverla a produccion/windows/)
```

**Comandos**

- Windows: `npm run build:win` genera `dist/windows/ProyectorIglesia-<versión>-windows.exe` (portable).
- macOS, en un Mac: `npm run build:mac` genera `dist/mac/ProyectorIglesia-<versión>-mac-<arch>.dmg`.

En Mac no existe la versión «portable» de Windows. Su equivalente es el `.dmg`, que se
arrastra a Aplicaciones.

**Diferencias entre plataformas**

- Datos: `~/Library/Application Support/` (ruta por defecto de Electron). No hay lanzador propio.
- Segunda pantalla: el texto de ayuda cambia según el sistema (`IndicadorPantalla.tsx`, detecta Mac por el user agent).
- Firma: sin cuenta de Apple Developer, macOS avisa la primera vez; se abre con clic derecho → Abrir. Firma y notarización pendientes.
- `sharp` es nativo: `npm install` debe hacerse en cada sistema, no copiar `node_modules`.
- Un `.dmg` instalado no necesita Node.js. Node hace falta solo para desarrollar y generar el build.

**Cómo empezar en el Mac**

1. Clonar el repositorio y copiar `resources/` (no está en git). Copiar `datos/` solo si se quieren los datos de la iglesia.
2. Desde la carpeta del proyecto, en Terminal:
   - Para probar la app: `./plataformas/mac/preparar.sh`
   - Para generar el `.dmg`: `./plataformas/mac/preparar.sh build`

El script revisa que estén Node.js y `resources/`, instala las dependencias y ejecuta el paso pedido.
Si no es ejecutable, usa `chmod +x plataformas/mac/preparar.sh` una vez.

**Pendiente**

- Decidir si `produccion\` se mueve a `produccion\windows\` (respaldar `datos\` antes).
- Probar `build:win` y `build:mac`. Las exclusiones de `resources/` en `electron-builder.json` se dedujeron del README y hay que verificarlas.
- Generar el build de Mac en un Mac propio o con GitHub Actions (requiere push).
- Firma y notarización con cuenta de Apple Developer.
