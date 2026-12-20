# Plataforma macOS

Todo lo que solo aplica a Mac vive aquí.

- `preparar.sh`: script para el Mac. Revisa Node.js y `resources/`, instala dependencias y:
  - `./plataformas/mac/preparar.sh` abre la app en desarrollo (`npm run dev`);
  - `./plataformas/mac/preparar.sh build` genera el `.dmg` (`npm run build:mac`).
  Primera vez, si no es ejecutable: `chmod +x plataformas/mac/preparar.sh`.
- `electron-builder.json`: empaquetado a `.dmg` (`npm run build:mac`).
  Debe ejecutarse en un Mac: el `.dmg` y `sharp` requieren macOS.
- Los datos se guardan en `~/Library/Application Support/`, la ruta por defecto de Electron.
  No hace falta lanzador propio.

Pendiente: firma y notarización con cuenta de Apple Developer. Sin firma, macOS avisa la primera
vez; se abre con clic derecho → Abrir.

El núcleo compartido sigue en `src/`. No pongas aquí código que también necesite Windows.
