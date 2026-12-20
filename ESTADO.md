# Estado de ProyectorIglesia (2026-12-20)

App de proyección en vivo para iglesias, hoy en Windows: Electron, React y TypeScript.
Versión para macOS planificada (ver más abajo).
Detalle de uso en `README.md`; avance tarea por tarea en `data/tareas.yml`.

## Qué hay
- **Hecho:** acceso local, Panel, segunda pantalla, configuración, servicios, fondos, canciones y Biblias.
- **Programado, falta confirmar en la app (`en-curso`):** ENVIVO y controles, transiciones, logo en video, fondos animados, anuncios, estilos, video o imagen suelta, medios propios y Biblias USX/USFM.
- **Pendiente:** medir consumo, instalador, icono propio, dividir versículos, estilos particulares, varias pantallas, descargas y nube.
- **Por confirmar:** derechos del texto de Sagradas Escrituras y de los contenidos a distribuir.

## Repositorio
- https://github.com/JKArismendy/proyectorIglesia, rama `main`, un commit inicial (a3228cf).
- No se suben medios, Biblias ni `resources/`.
- `ESTADO.md` aún no está subido.

## Versión portátil (`produccion/`, 604 MB, fuera de git)
- Se copia completa al portátil y se abre `ProyectorIglesia.exe`.
- `produccion/datos` guarda usuario, canciones, servicios, etc. **No reemplazarla** si ya se usó en la iglesia.
  La redirige `produccion/resources/app/inicio.js` (`app.setPath('userData', ...)`), así que
  `%APPDATA%` no se usa en esta versión.
- Usuario olvidado: la contraseña no se puede recuperar (solo hay hash `scrypt`). Para crear uno
  nuevo, borrar `produccion/datos/usuario.json` (copiar `datos` antes). No borra el resto.
- Para actualizarla: compilar fuera del proyecto y cambiar solo `produccion/resources/app/out`
  (`npx electron-vite build --outDir <temporal>`). El script que la armó fue temporal y no está guardado.
- Probado: abre, y en una copia cargan 23 fondos y 4 Biblias. Falta probar videos y proyector en el portátil.

## Versión para Mac (planificada, no hecha)
- Nada implementado todavía. Solo hay acuerdo sobre la idea (detalle en `README.md`).
- Idea: núcleo compartido en `src/`; lo específico en `plataformas/windows/` y `plataformas/mac/`;
  `produccion/` separada en `windows/` y `mac/`; scripts `build:win` y `build:mac`.
- Pendiente de decidir: mover `produccion\` a `produccion\windows\` (respaldar `datos\` antes) y
  generar el build de Mac en un Mac propio o con GitHub Actions (requiere push).
- Verificado en el código: el núcleo no tiene lógica específica de Windows. Lo específico está en el
  texto de la interfaz («Win + P», explorador) y en `inicio.js` de la versión portable.
- Llevar al Mac: todo menos `node_modules\`, `out\` y `produccion\`. Incluir `resources\` (no está en git).
  `datos\` solo si se quieren los datos. `npm install` debe hacerse en el Mac (`sharp` es nativo).
- Pendiente de verificar: cualquier build de Mac, porque no hay Mac disponible para probar aquí.

## Ojo
- El código y el `README.md` esperan `resources/logo/logo-tabernaculo-bucle.mp4` y `-previa.mp4`,
  pero la carpeta tiene `logo-loop.mp4`. Hoy se ve el logo porque hay uno subido desde la app.

## Desarrollo
- `npm install`, `npx install-electron` (una vez), `npm run dev`; `npm run typecheck` revisa tipos.
