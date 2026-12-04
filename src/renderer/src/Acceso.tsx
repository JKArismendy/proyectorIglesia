import { useEffect, useState, type FormEvent } from 'react'

export function Acceso({ alEntrar }: { alEntrar: () => void }) {
  const [esPrimeraVez, setEsPrimeraVez] = useState<boolean | null>(null)
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    window.api.existeUsuario().then((existe) => setEsPrimeraVez(!existe))
  }, [])

  if (esPrimeraVez === null) return null

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (esPrimeraVez && clave !== repetida) {
      setError('Las contraseñas no coinciden.')
      return
    }
    const resultado = esPrimeraVez
      ? await window.api.crearUsuario(usuario, clave)
      : await window.api.iniciarSesion(usuario, clave)

    if (resultado.ok) alEntrar()
    else setError(resultado.error)
  }

  return (
    <main className="acceso">
      <form onSubmit={enviar}>
        <h1>ProyectorIglesia</h1>
        <p>{esPrimeraVez ? 'Crea el usuario administrador.' : 'Ingresa para continuar.'}</p>

        <label>
          Usuario
          <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoFocus required />
        </label>
        <label>
          Contraseña
          <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} required />
        </label>
        {esPrimeraVez && (
          <label>
            Repite la contraseña
            <input
              type="password"
              value={repetida}
              onChange={(e) => setRepetida(e.target.value)}
              required
            />
          </label>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit">{esPrimeraVez ? 'Crear y entrar' : 'Entrar'}</button>
      </form>
    </main>
  )
}
