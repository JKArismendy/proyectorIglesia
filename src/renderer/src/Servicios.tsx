import { useState, type FormEvent } from 'react'
import { contenidoVacio } from '../../shared/contenido'
import { useControlEnVivo } from './controlEnVivo'
import { EditorServicio } from './EditorServicio'
import type { ControlServicios } from './useServicios'

const fecha = (iso: string): string =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })

interface Props {
  servicios: ControlServicios
  /** Servicio abierto en el editor; null muestra la lista. */
  editandoId: string | null
  /** El editor se abrió desde ENVIVO y debe volver allí. */
  desdeEnVivo: boolean
  alEditar: (id: string) => void
  alVolver: () => void
}

export function Servicios({ servicios, editandoId, desdeEnVivo, alEditar, alVolver }: Props) {
  const { estado, error, setError, aplicar } = servicios
  const control = useControlEnVivo()
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [porEliminarId, setPorEliminarId] = useState<string | null>(null)
  const [confirmacion, setConfirmacion] = useState('')

  function pedirEliminar(id: string | null) {
    setPorEliminarId(id)
    setConfirmacion('')
    setError('')
  }

  async function eliminar(id: string) {
    const eraElActivo = id === estado?.activoId
    const eliminado = await aplicar(window.api.eliminarServicio(id, confirmacion))
    // Un servicio eliminado no debe seguir en pantalla.
    if (eliminado && eraElActivo) await control.mostrar(contenidoVacio)
  }

  function cancelar() {
    setCreando(false)
    setNombre('')
    setError('')
  }

  async function crear(evento: FormEvent) {
    evento.preventDefault()
    if (await aplicar(window.api.crearServicio(nombre))) cancelar()
  }

  const editando = estado?.servicios.find((servicio) => servicio.id === editandoId)
  if (editando) {
    return (
      <EditorServicio
        servicio={editando}
        error={error}
        alRenombrar={(nuevo) => aplicar(window.api.renombrarServicio(editando.id, nuevo))}
        alAsignarFondo={(destino, fondoId) =>
          aplicar(window.api.asignarFondo(editando.id, destino, fondoId))
        }
        alFijarLineas={(cancionId, lineas) =>
          aplicar(window.api.fijarLineas(editando.id, cancionId, lineas))
        }
        alGuardarFondos={(ids) => aplicar(window.api.guardarFondosDeServicio(editando.id, ids))}
        alGuardarPasajes={(pasajes) =>
          aplicar(window.api.guardarPasajesDeServicio(editando.id, pasajes))
        }
        alGuardarCanciones={(ids) =>
          aplicar(window.api.guardarCancionesDeServicio(editando.id, ids))
        }
        textoVolver={desdeEnVivo ? 'Volver a ENVIVO' : 'Volver a Servicios'}
        alVolver={alVolver}
      />
    )
  }

  return (
    <>
      <div className="encabezado">
        <h2>Servicios</h2>
        {!creando && <button onClick={() => setCreando(true)}>Crear servicio</button>}
      </div>

      {creando && (
        <form className="nuevo-servicio" onSubmit={crear}>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && cancelar()}
            placeholder="Nombre del servicio"
            aria-label="Nombre del servicio"
            maxLength={80}
            autoFocus
            required
          />
          <button type="submit">Guardar</button>
          <button type="button" className="secundario" onClick={cancelar}>
            Cancelar
          </button>
        </form>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {estado?.servicios.length === 0 && <p className="vacio">Todavía no hay servicios.</p>}

      <ul className="lista-servicios">
        {estado?.servicios.map((servicio) => {
          const activo = servicio.id === estado.activoId
          return (
            <li key={servicio.id} className={activo ? 'activo' : ''}>
              <div>
                <strong>{servicio.nombre}</strong>
                <span>Creado el {fecha(servicio.creado)}</span>
              </div>
              {porEliminarId === servicio.id ? (
                <form
                  className="confirmar-eliminar"
                  onSubmit={(evento) => {
                    evento.preventDefault()
                    if (confirmacion !== servicio.nombre) return
                    eliminar(servicio.id)
                  }}
                >
                  <label>
                    <span>
                      Para eliminarlo, escribe exactamente: <b>{servicio.nombre}</b>
                    </span>
                    <input
                      value={confirmacion}
                      onChange={(e) => setConfirmacion(e.target.value)}
                      onKeyDown={(e) => e.key === 'Escape' && pedirEliminar(null)}
                      autoComplete="off"
                      spellCheck={false}
                      autoFocus
                    />
                  </label>
                  <div className="botones">
                    <button
                      type="submit"
                      className="peligro"
                      disabled={confirmacion !== servicio.nombre}
                    >
                      Eliminar servicio
                    </button>
                    <button type="button" className="secundario" onClick={() => pedirEliminar(null)}>
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <div className="botones">
                  {activo ? (
                    // Al pulsarlo se quita la selección; la pantalla no cambia.
                    <button
                      className="quitar-seleccion"
                      aria-pressed="true"
                      onClick={() => aplicar(window.api.seleccionarServicio(null))}
                    >
                      <em>Seleccionado para en vivo</em>
                    </button>
                  ) : (
                    // Solo lo marca; la pantalla no cambia.
                    <button onClick={() => aplicar(window.api.seleccionarServicio(servicio.id))}>
                      Seleccionar
                    </button>
                  )}
                  <button className="secundario" onClick={() => alEditar(servicio.id)}>
                    Editar
                  </button>
                  <button className="secundario" onClick={() => pedirEliminar(servicio.id)}>
                    Eliminar
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
