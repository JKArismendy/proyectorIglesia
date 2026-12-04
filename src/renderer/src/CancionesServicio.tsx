import { useEffect, useState } from 'react'
import type { Cancion, Servicio } from '../../shared/tipos'
import { fondoAsignado } from './contenidoDeServicio'
import { useControlEnVivo } from './controlEnVivo'
import { ElegirFondo } from './ElegirFondo'
import { posicionEquivalente, separarDiapositivas } from './separarDiapositivas'
import { Tarjetas } from './Tarjetas'
import { Ventana } from './Ventana'

const opcionesDeLineas = [1, 2, 3, 4, 5, 6, 7, 8]

interface Props {
  servicio: Servicio
  error: string
  /** En ENVIVO se proyecta; en edición solo se prepara. */
  enVivo?: boolean
  cancionInicial?: string | null
  alAbrir?: (cancionId: string) => void
  /** Solo en edición: cambia las canciones del servicio. */
  alGuardar?: (ids: string[]) => Promise<boolean>
  alAsignarFondo: (destino: string, fondoId: string | null) => Promise<boolean>
  alFijarLineas: (cancionId: string, lineas: number | null) => Promise<boolean>
}

/** Muestra las canciones del servicio; en edición permite elegirlas. */
export function CancionesServicio({
  servicio,
  error,
  enVivo = false,
  cancionInicial = null,
  alAbrir,
  alGuardar,
  alAsignarFondo,
  alFijarLineas
}: Props) {
  const elegidas = servicio.canciones
  const control = useControlEnVivo()
  const [canciones, setCanciones] = useState<Cancion[] | null>(null)
  const [errorDeCarga, setErrorDeCarga] = useState('')
  const [abiertaId, setAbiertaId] = useState(cancionInicial)
  // Selección en curso mientras la ventana está abierta; null si está cerrada.
  const [marcadas, setMarcadas] = useState<string[] | null>(null)

  useEffect(() => {
    window.api
      .obtenerCanciones()
      .then(setCanciones)
      .catch(() => setErrorDeCarga('No se pudieron leer las canciones guardadas.'))
  }, [])

  if (errorDeCarga) {
    return (
      <p className="error" role="alert">
        {errorDeCarga}
      </p>
    )
  }
  if (!canciones) return null

  const delServicio = canciones.filter((cancion) => elegidas.includes(cancion.id))
  const abierta = delServicio.find((c) => c.id === abiertaId) ?? delServicio[0]
  const fondoId = abierta ? fondoAsignado(servicio, abierta.id) : null
  const idLista = `${servicio.id}:cancion:${abierta?.id}`
  const lineas = abierta ? (servicio.lineas[abierta.id] ?? null) : null

  const dividir = (porTarjeta: number | null, fondo: string | null) =>
    separarDiapositivas(abierta!.letra, porTarjeta).map((texto, n) => ({
      clave: `${idLista}:${porTarjeta ?? 'estrofa'}:${n}`,
      texto,
      clase: 'cancion' as const,
      pie: '',
      fondoId: fondo
    }))

  async function cambiarFondo(nuevo: string | null) {
    // Si la canción está en vivo, el fondo se ve de inmediato.
    if ((await alAsignarFondo(abierta!.id, nuevo)) && nuevo && enVivo) {
      if (control.secuencia?.id === idLista) await control.cambiarFondo(nuevo)
    }
  }

  async function cambiarLineas(nuevas: number | null) {
    if (!(await alFijarLineas(abierta!.id, nuevas)) || !enVivo) return
    const anteriores = separarDiapositivas(abierta!.letra, lineas)
    const siguientes = dividir(nuevas, fondoId)
    await control.reubicar(idLista, siguientes, (clave) =>
      posicionEquivalente(
        anteriores,
        Number(clave.split(':').at(-1)),
        siguientes.map((d) => d.texto)
      )
    )
  }

  const marcar = (id: string, incluida: boolean) =>
    setMarcadas((actuales) =>
      incluida ? [...actuales!, id] : actuales!.filter((actual) => actual !== id)
    )

  return (
    <>
      {!enVivo && (
        <div className="acciones-superiores">
          <button onClick={() => setMarcadas(elegidas)}>Seleccionar</button>
          <span>Canciones de este servicio: {delServicio.length}</span>
        </div>
      )}

      {!abierta && <p className="vacio">Este servicio todavía no tiene canciones.</p>}

      {abierta && (
        <>
          <ul className="pasajes" aria-label="Canciones de este servicio">
            {delServicio.map((cancion) => (
              <li key={cancion.id} className={cancion.id === abierta.id ? 'activo' : ''}>
                <button
                  onClick={() => {
                    setAbiertaId(cancion.id)
                    alAbrir?.(cancion.id)
                  }}
                >
                  {cancion.titulo}
                </button>
                {!enVivo && (
                  <button
                    className="quitar-cancion"
                    aria-label={`Quitar del servicio: ${cancion.titulo}`}
                    title="Quitar del servicio"
                    onClick={() => alGuardar!(elegidas.filter((id) => id !== cancion.id))}
                  >
                    <span className="chulo">✓</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
          <label className="lineas-por-tarjeta">
            Líneas por tarjeta
            <select
              value={lineas ?? ''}
              onChange={(e) => cambiarLineas(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">Estrofa completa</option>
              {opcionesDeLineas.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <ElegirFondo
            titulo="Fondo de esta canción"
            opciones={servicio.fondos}
            elegido={fondoId}
            alElegir={cambiarFondo}
          />
          <Tarjetas id={idLista} diapositivas={dividir(lineas, fondoId)} soloVista={!enVivo} />
        </>
      )}

      {marcadas && (
        <Ventana alCerrar={() => setMarcadas(null)}>
          <form
            onSubmit={async (evento) => {
              evento.preventDefault()
              if (await alGuardar!(marcadas)) setMarcadas(null)
            }}
          >
            <h2>Seleccionar canciones</h2>
            {canciones.length === 0 ? (
              <p className="vacio">No hay canciones. Agrégalas primero en Medios → Canciones.</p>
            ) : (
              <ul className="opciones-canciones">
                {canciones.map((cancion) => (
                  <li key={cancion.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={marcadas.includes(cancion.id)}
                        onChange={(e) => marcar(cancion.id, e.target.checked)}
                      />
                      {cancion.titulo}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="selector-pie">
              <button type="button" className="secundario" onClick={() => setMarcadas(null)}>
                Cancelar
              </button>
              <button type="submit">OK</button>
            </div>
          </form>
        </Ventana>
      )}
    </>
  )
}
