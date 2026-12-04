import { BrowserWindow, type BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'

export function crearVentana(
  vista: 'panel' | 'envivo',
  opciones: BrowserWindowConstructorOptions
): BrowserWindow {
  const ventana = new BrowserWindow({
    ...opciones,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  ventana.webContents.on('will-navigate', (evento) => evento.preventDefault())

  const urlDesarrollo = process.env['ELECTRON_RENDERER_URL']
  if (urlDesarrollo) ventana.loadURL(`${urlDesarrollo}#${vista}`)
  else ventana.loadFile(join(__dirname, '../renderer/index.html'), { hash: vista })

  return ventana
}
