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
- Sin subir todavía: `package.json`, `package-lock.json`, `IndicadorPantalla.tsx` y `plataformas/` (ver «Cambios sin subir»).
- No se suben medios, Biblias ni `resources/`. `produccion/` y `out/` están fuera de git.

## Plataformas
- `src/`: núcleo compartido por Windows y Mac. Único código específico de plataforma: el texto de ayuda de `IndicadorPantalla.tsx` (detección por user agent).
- `plataformas/windows/`: `electron-builder.json`, `inicio.js` (lanzador portable) y `LEEME.md`.
- `plataformas/mac/`: `electron-builder.json` y `LEEME.md`.
- Scripts: `npm run build:win` (portable `.exe`) y `npm run build:mac` (`.dmg`, solo en macOS).
- `electron-builder` añadido como dependencia de desarrollo.

**Verificado:** `npm run typecheck` y `npm run build` pasan en Windows.
**No verificado:** `build:win`, `build:mac`, qué entra en el paquete (las exclusiones de `resources/` se dedujeron del README) y la app en macOS.

## Cambios sin subir
- `package.json`, `package-lock.json`, `src/renderer/src/IndicadorPantalla.tsx`, carpeta `plataformas/`.
- Para subirlos: revisar, hacer commit y push (no se ha hecho).

## Versión portátil Windows (`produccion/`, 604 MB, fuera de git)
- Se copia completa al portátil y se abre `ProyectorIglesia.exe`. No necesita Node.js.
- `produccion/datos` guarda usuario, canciones, servicios, etc. **No reemplazarla** si ya se usó en la iglesia.
- `produccion/resources/app/inicio.js` redirige los datos a `datos\` (`app.setPath('userData', ...)`). Copia de referencia en `plataformas/windows/inicio.js`.
- Usuario olvidado: la contraseña no se puede recuperar (solo hay hash `scrypt`). Para crear uno nuevo, borrar `produccion/datos/usuario.json` (copiar `datos` antes). No borra el resto.
- Actualizar: compilar fuera del proyecto y cambiar solo `produccion/resources/app/out` (`npx electron-vite build --outDir <temporal>`). El script que la armó fue temporal y no está guardado.
- Probado: abre, y en una copia cargan 23 fondos y 4 Biblias. Falta probar videos y proyector en el portátil.

## Versión para Mac (pendiente de probar)
- Configuración y scripts preparados; no se ha generado ni probado ningún build de Mac.
- Llevar al Mac: todo menos `node_modules\`, `out\`, `dist\` y `produccion\`. Incluir `resources\` (no está en git). `datos\` solo si se quieren los datos.
- En el Mac: `npm install` (`sharp` es nativo), `npx install-electron`, `npm run dev`; para el paquete, `npm run build:mac`.
- Pendiente de decidir: mover `produccion\` a `produccion\windows\` (respaldar `datos\` antes) y cómo generar el build de Mac (en el Mac propio o con GitHub Actions, que requiere push).
- Pendiente: firma y notarización con cuenta de Apple Developer.

## Ojo
- El código y el `README.md` esperan `resources/logo/logo-tabernaculo-bucle.mp4` y `-previa.mp4`,
  pero la carpeta tiene `logo-loop.mp4`. Hoy se ve el logo porque hay uno subido desde la app.

## Desarrollo
- `npm install`, `npx install-electron` (una vez), `npm run dev`; `npm run typecheck` revisa tipos; `npm run build` compila.
