// Lanzador de la versión portable para Windows.
// Guarda los datos (usuario, canciones, servicios...) en una carpeta "datos" junto al .exe,
// para que la carpeta portable sea autocontenida. Copia de referencia de
// produccion\windows\resources\app\inicio.js.
const { app } = require('electron')
const { mkdirSync } = require('node:fs')
const { dirname, join } = require('node:path')

const datos = join(dirname(process.execPath), 'datos')
mkdirSync(datos, { recursive: true })
app.setPath('userData', datos)
require('./out/main/index.js')
