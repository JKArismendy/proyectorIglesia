# Instrucciones para Claude en este proyecto

Este archivo lo lee Claude en cada sesión, en cualquier equipo. Las reglas de aquí reemplazan
cualquier memoria previa de otro equipo.

## Qué es
ProyectorIglesia: app de proyección en vivo para iglesias (Electron, React, TypeScript).
Hoy se usa en Windows. La versión para macOS está preparada, pero sin probar.

## Cómo trabajamos
- Todo se hace a través de GitHub: `git pull` antes de empezar, commits con mensaje claro y `git push`.
- Antes de cambiar algo, revisa `README.md` y `ESTADO.md`. Al terminar, actualízalos si cambió algo que describen.
- Actualiza `data/tareas.yml` cuando cambie el estado de una tarea. Formato: `proyectos:` y `tareas:` con
  `id`, `titulo`, `proyecto`, `estado` (pendiente | en-curso | hecha) y `depende` opcional.
- Respuestas cortas, en español, un solo tema por respuesta. Como máximo una pregunta.
- Haz solo lo pedido. Si un cambio afecta un comportamiento, una visibilidad o un control que no se mencionó,
  pregunta antes. Después de cada cambio, comprueba que lo que ya funcionaba sigue igual; compilar no basta.

## Reglas del producto
- **Todo dentro de la app.** Quien usa la app nunca debe necesitar otro programa, un comando ni una IA.
  Cualquier función que un usuario necesite (agregar fondos, videos, canciones, Biblias) debe tener su botón
  en la app. Los scripts de `herramientas/` solo preparan el contenido incluido antes de distribuir.
- **Sin medios en el repositorio.** No subir imágenes, videos, audio, Biblias ni `resources/`. La app debe
  funcionar sin `resources/`. No quitar esas exclusiones de `.gitignore`.
- **Anuncios no son agenda.** El día y la fecha solo se muestran. No añadir repeticiones automáticas.
  Un anuncio se activa o desactiva sin eliminarlo; solo se desactiva solo al pasar su fecha.
- **Nada cambia lo proyectado sin una acción explícita.** Seleccionar un servicio no toca la pantalla;
  solo ENVIVO proyecta. Los controles bajo el Monitor deben estar disponibles en cualquier opción del menú.
- **Sin orden fijo del servicio.** El operador debe poder ir a cualquier elemento en cualquier momento.
- **Centro de control audiovisual (futuro).** Varias pantallas de salida, cada una con su contenido.
  No construir las pantallas nuevas ni reorganizar el código para ellas hasta que se detallen.

## Estructura de plataformas
- `src/`: núcleo compartido por Windows y Mac. Código que vale para ambos va aquí.
- `plataformas/windows/`: empaquetado portable Windows (`electron-builder.json`), lanzador `inicio.js`.
  Solo cosas específicas de Windows.
- `plataformas/mac/`: empaquetado `.dmg` (`electron-builder.json`) y `preparar.sh`. Solo cosas de macOS.
- No mezclar: si algo específico de un sistema aparece en `src/`, sepáralo con una comprobación clara
  y documenta el cambio.
- `produccion/` es la versión portable de Windows en uso y **no está en git**. No modificarla ni borrarla.
  Su carpeta `datos/` tiene datos reales de la iglesia: nunca reemplazarla.

## Comandos
- `npm install` (en cada sistema; `sharp` es nativo), `npm run dev`, `npm run typecheck`, `npm run build`.
- Windows: `npm run build:win` (portable `.exe`).
- macOS: `npm run build:mac` (`.dmg`), o `./plataformas/mac/preparar.sh build`.
- Requisito de `resources/`: no está en git. Si falta, pedirla al usuario; no inventarla.

## Pendiente
- Mover `produccion/` a `produccion/windows/` (requiere respaldo de `datos/` y confirmación del usuario).
- Probar `build:win` y `build:mac`. Las exclusiones de `resources/` en `electron-builder.json` no están verificadas.
- Firma y notarización para macOS (requiere cuenta de Apple Developer).
