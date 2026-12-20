# Estado de ProyectorIglesia (2026-12-20)

App de proyección en vivo para iglesias: Electron, React y TypeScript.
Hoy se usa en Windows. La versión para macOS tiene la configuración lista, pero sin probar.
Detalle de uso en `README.md`; avance tarea por tarea en `data/tareas.yml`.

## Qué hay
- **Hecho:** acceso local, Panel, segunda pantalla, configuración, servicios, fondos, canciones y Biblias.
- **Programado, falta confirmar en la app (`en-curso`):** ENVIVO y controles, transiciones, logo en video, fondos animados, anuncios, estilos, video o imagen suelta, medios propios y Biblias USX/USFM.
- **Pendiente:** medir consumo, instalador, icono propio, dividir versículos, estilos particulares, varias pantallas, descargas y nube.
- **Por confirmar:** derechos del texto de Sagradas Escrituras y de los contenidos a distribuir.

## Repositorio
- https://github.com/JKArismendy/proyectorIglesia, rama `main`. Último commit publicado: `0e5fb87` (README y ESTADO).
- Último commit: `cf92843` (plataformas, scripts de build y script `preparar.sh` para Mac).
- No se suben medios, Biblias ni `resources/`. `produccion/` y `out/` están fuera de git.
- `CLAUDE.md` (raíz) tiene las reglas de trabajo para Claude en cualquier equipo, incluido el Mac. La memoria de este equipo no viaja con el repositorio.

## Plataformas
- `src/`: núcleo compartido por Windows y Mac. Único código específico de plataforma: el texto de ayuda de `IndicadorPantalla.tsx` (detección por user agent).
- `plataformas/windows/`: `electron-builder.json`, `inicio.js` (lanzador portable) y `LEEME.md`.
- `plataformas/mac/`: `electron-builder.json` y `LEEME.md`.
- Scripts: `npm run build:win` (portable `.exe`) y `npm run build:mac` (`.dmg`, solo en macOS).
- `electron-builder` añadido como dependencia de desarrollo.

**Verificado:** `npm run typecheck` y `npm run build` pasan en Windows.
**No verificado:** `build:win`, `build:mac`, qué entra en el paquete (las exclusiones de `resources/` se dedujeron del README) y la app en macOS.

## Versión portátil Windows (`produccion/windows/`, unos 1,6 GB, fuera de git)
- Se copia completa al portátil y se abre `ProyectorIglesia.exe`. No necesita Node.js.
- `produccion/windows/datos` guarda usuario, canciones, servicios, etc. **No reemplazarla** si ya se usó en la iglesia.
- `produccion/windows/resources/app/inicio.js` redirige los datos a `datos\` (`app.setPath('userData', ...)`). Copia de referencia en `plataformas/windows/inicio.js`.
- Usuario olvidado: la contraseña no se puede recuperar (solo hay hash `scrypt`). Para crear uno nuevo, borrar `produccion/windows/datos/usuario.json` (copiar `datos` antes). No borra el resto.
- Actualizar: compilar fuera del proyecto y cambiar solo `produccion/windows/resources/app/out` (`npx electron-vite build --outDir <temporal>`). El script que la armó fue temporal y no está guardado.
- Probado: abre, y en una copia cargan 23 fondos y 4 Biblias. Falta probar videos y proyector en el portátil.

## Versión para Mac (pendiente de probar)
- Configuración y scripts preparados; no se ha generado ni probado ningún build de Mac.
- Llevar al Mac: todo menos `node_modules\`, `out\`, `dist\` y `produccion\`. Incluir `resources\` (no está en git). `datos\` solo si se quieren los datos.
- En el Mac: `npm install` (`sharp` es nativo), `npx install-electron`, `npm run dev`; para el paquete, `npm run build:mac`.
- Pendiente de decidir: cómo generar el build de Mac (en el Mac propio o con GitHub Actions, que requiere push).
- Pendiente: firma y notarización con cuenta de Apple Developer.

## Registro de cambios (2026-12-20)
- `0e5fb87`: README y ESTADO documentan la recuperación de usuario y la ruta de datos de cada versión.
- `cf92843`: separación por plataforma (`plataformas/windows`, `plataformas/mac`), scripts `build:win` y
  `build:mac`, `electron-builder` como dependencia, `preparar.sh` para Mac y texto de la segunda pantalla
  según el sistema (`IndicadorPantalla.tsx`).
- `a3a62b7`: ESTADO corregido.
- `c2cbed0`: `CLAUDE.md` con las reglas de trabajo del proyecto.
- Correcciones de README: rutas de fondos, segunda pantalla en Mac, sección de generación de versiones y nota para Claude.
- `produccion\` movida a `produccion\windows\` (sin cambios dentro). Respaldo completo, verificado igual al original, en `C:\Users\ing_a\Documents\respaldo-proyectorIglesia-2026-12-20\produccion`. Fuera de git (la carpeta tiene su propio `.gitignore`).
- Verificado en Windows: typecheck y build. No verificado: build de Windows y de Mac, la app en Mac.

## Ojo
- El código y el `README.md` esperan `resources/logo/logo-tabernaculo-bucle.mp4` y `-previa.mp4`,
  pero la carpeta tiene `logo-loop.mp4`. Hoy se ve el logo porque hay uno subido desde la app.

## Desarrollo
- `npm install`, `npx install-electron` (una vez), `npm run dev`; `npm run typecheck` revisa tipos; `npm run build` compila.
