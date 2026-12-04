import { useEffect, useState, type FormEvent } from 'react'
import type { Cancion, DatosCancion } from '../../shared/tipos'
import { Ventana } from './Ventana'

export function Canciones() {
  const [canciones, setCanciones] = useState<Cancion[] | null>(null)
  const [edicion, setEdicion] = useState<DatosCancion | null>(null)
  const [porEliminar, setPorEliminar] = useState<Cancion | null>(null)
  const [error, setError] = useState('')

  async function cargar() {
    try {
      setCanciones(await window.api.obtenerCanciones())
    } catch {
      setError('No se pudieron leer las canciones guardadas.')
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function cerrar() {
    setEdicion(null)
    setPorEliminar(null)
    setError('')
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = await window.api.guardarCancion(edicion!)
    if (!resultado.ok) return setError(resultado.error)
    cerrar()
    await cargar()
  }

  async function eliminar(id: string) {
    const resultado = await window.api.eliminarCancion(id)
    if (!resultado.ok) return setError(resultado.error)
    cerrar()
    await cargar()
  }

  const aviso = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  return (
    <>
      <div className="acciones-superiores">
        <button onClick={() => setEdicion({ titulo: '', letra: '' })}>Agregar canción</button>
      </div>
      {!edicion && !porEliminar && aviso}
      {canciones?.length === 0 && <p className="vacio">Todavía no hay canciones.</p>}

      <ul className="lista">
        {canciones?.map((cancion) => (
          <li key={cancion.id}>
            <div>
              <strong>{cancion.titulo}</strong>
            </div>
            <div className="botones-lista">
              <button className="secundario" onClick={() => setEdicion(cancion)}>
                Editar
              </button>
              <button className="secundario" onClick={() => setPorEliminar(cancion)}>
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {edicion && (
        <Ventana alCerrar={cerrar}>
          <form onSubmit={guardar}>
            <h2>{edicion.id ? 'Editar canción' : 'Agregar canción'}</h2>
            <label>
              Nombre de la canción
              <input
                value={edicion.titulo}
                onChange={(e) => setEdicion({ ...edicion, titulo: e.target.value })}
                maxLength={120}
                autoFocus
                required
              />
            </label>
            <label>
              Letra. Deja una línea en blanco entre diapositivas.
              <textarea
                value={edicion.letra}
                onChange={(e) => setEdicion({ ...edicion, letra: e.target.value })}
                rows={14}
                required
              />
            </label>
            {aviso}
            <div className="acciones">
              <button type="submit">Guardar</button>
              <button type="button" className="secundario" onClick={cerrar}>
                Cancelar
              </button>
            </div>
          </form>
        </Ventana>
      )}

      {porEliminar && (
        <Ventana alCerrar={cerrar}>
          <form
            onSubmit={(evento) => {
              evento.preventDefault()
              eliminar(porEliminar.id)
            }}
          >
            <h2>Eliminar canción</h2>
            <p>¿Eliminar «{porEliminar.titulo}»? No se puede deshacer.</p>
            {aviso}
            <div className="acciones">
              <button type="submit" className="peligro">
                Eliminar
              </button>
              <button type="button" className="secundario" onClick={cerrar} autoFocus>
                Cancelar
              </button>
            </div>
          </form>
        </Ventana>
      )}
    </>
  )
}
