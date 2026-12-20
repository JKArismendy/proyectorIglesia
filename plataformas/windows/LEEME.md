# Plataforma Windows

Todo lo que solo aplica a Windows vive aquí.

- `electron-builder.json`: empaquetado de la versión portable (`npm run build:win`).
- `inicio.js`: lanzador de la versión portable. Guarda los datos en `datos\`, junto al `.exe`.
  Copia de referencia del que hoy está en `produccion\windows\resources\app\inicio.js`.

El núcleo compartido sigue en `src\`. No pongas aquí código que también necesite macOS.

Versión portable: ver `produccion\windows\` (fuera de git). Esa carpeta contiene datos reales
de la iglesia; no reemplazar `datos\` al actualizar.
