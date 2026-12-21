# Estado de ProyectorIglesia (2026-12-21)

App de proyección en vivo para iglesias: Electron, React y TypeScript. Solo para Windows.
Detalle de uso en `README.md`; avance tarea por tarea en `data/tareas.yml`.

## Qué hay
- **Hecho:** acceso local, Panel, segunda pantalla, configuración, servicios, fondos, canciones y Biblias.
- **Programado, falta confirmar en la app (`en-curso`):** ENVIVO y controles, transiciones, logo en video, fondos animados, anuncios, estilos, video o imagen suelta, medios propios y Biblias USX/USFM.
- **Pendiente:** medir consumo, instalador, icono propio, dividir versículos, estilos particulares, varias pantallas, descargas y nube.
- **Por confirmar:** derechos del texto de Sagradas Escrituras y de los contenidos a distribuir.

## Repositorio
- https://github.com/JKArismendy/proyectorIglesia, rama `main`.
- No se suben medios, Biblias ni `resources/`. `produccion/` y `out/` están fuera de git.
- `CLAUDE.md` (raíz) tiene las reglas de trabajo para Claude.

## Versión portátil Windows (`produccion/windows/`, unos 1,6 GB, fuera de git)
- Se copia completa al portátil y se abre `ProyectorIglesia.exe`. No necesita Node.js.
- `produccion/windows/datos` guarda usuario, canciones, servicios, etc. **No reemplazarla** si ya se usó en la iglesia.
- `produccion/windows/resources/app/inicio.js` redirige los datos a `datos\` (`app.setPath('userData', ...)`). Copia de referencia en `plataformas/windows/inicio.js`.
- Usuario olvidado: la contraseña no se puede recuperar (solo hay hash `scrypt`). Para crear uno nuevo, borrar `produccion/windows/datos/usuario.json` (copiar `datos` antes). No borra el resto.
- Actualizar: compilar fuera del proyecto y cambiar solo `produccion/windows/resources/app/out` (`npx electron-vite build --outDir <temporal>`). El script que la armó fue temporal y no está guardado.
- Probado: abre, y en una copia cargan 23 fondos y 4 Biblias. Falta probar videos y proyector en el portátil.
- Respaldo previo a moverla: `C:\Users\ing_a\Documents\respaldo-proyectorIglesia-2026-12-20\produccion`.

## Empaquetado y desarrollo
- `plataformas/windows/`: `electron-builder.json` (portable), `inicio.js` (lanzador) y `LEEME.md`.
- Scripts: `npm run build:win` genera el `.exe` portable en `dist/windows/`.
- `npm install`, `npx install-electron` (una vez), `npm run dev`; `npm run typecheck` revisa tipos; `npm run build` compila.
- **Verificado:** `npm run typecheck` y `npm run build`.
- **No verificado:** `npm run build:win` y qué entra en el paquete (las exclusiones de `resources/` se dedujeron del README).

## Ojo
- El código y el `README.md` esperan `resources/logo/logo-tabernaculo-bucle.mp4` y `-previa.mp4`,
  pero la carpeta tiene `logo-loop.mp4`. Hoy se ve el logo porque hay uno subido desde la app.

## Registro de cambios
- 2026-12-20, `0e5fb87`: README y ESTADO documentan la recuperación de usuario y la ruta de datos de la versión portable.
- 2026-12-20, `c2cbed0`: `CLAUDE.md` con las reglas de trabajo del proyecto.
- 2026-12-20, `0e650ec`: `produccion\` movida a `produccion\windows\` (sin cambios dentro), con respaldo verificado.
- 2026-12-21: se retiró la parte de macOS (`plataformas/mac/`, script `build:mac`, texto de la segunda pantalla para Mac y la documentación asociada). El proyecto queda solo para Windows.
