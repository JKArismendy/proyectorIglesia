import { app } from 'electron'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Resultado } from '../shared/tipos'

interface UsuarioGuardado {
  usuario: string
  sal: string
  hash: string
}

const archivo = (): string => join(app.getPath('userData'), 'usuario.json')

const calcularHash = (clave: string, sal: string): Buffer => scryptSync(clave, sal, 64)

export const existeUsuario = (): boolean => existsSync(archivo())

export function crearUsuario(usuario: string, clave: string): Resultado {
  if (existeUsuario()) return { ok: false, error: 'Ya existe un usuario.' }

  const nombre = usuario.trim()
  if (nombre.length < 3) return { ok: false, error: 'El usuario debe tener al menos 3 caracteres.' }
  if (clave.length < 6) return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' }

  const sal = randomBytes(16).toString('hex')
  const datos: UsuarioGuardado = { usuario: nombre, sal, hash: calcularHash(clave, sal).toString('hex') }
  writeFileSync(archivo(), JSON.stringify(datos), 'utf8')
  return { ok: true }
}

export function validarCredenciales(usuario: string, clave: string): Resultado {
  try {
    const guardado = JSON.parse(readFileSync(archivo(), 'utf8')) as UsuarioGuardado
    const claveCorrecta = timingSafeEqual(
      calcularHash(clave, guardado.sal),
      Buffer.from(guardado.hash, 'hex')
    )
    const usuarioCorrecto = usuario.trim().toLowerCase() === guardado.usuario.toLowerCase()
    if (claveCorrecta && usuarioCorrecto) return { ok: true }
    return { ok: false, error: 'Usuario o contraseña incorrectos.' }
  } catch {
    return { ok: false, error: 'No se pudo leer el usuario guardado.' }
  }
}
