import { useState, type FormEvent } from 'react'
import type { Servicio } from '../../shared/tipos'
import { CancionesServicio } from './CancionesServicio'
import { GaleriaFondos } from './GaleriaFondos'
import { Pestanas } from './Pestanas'
import { pestanasDeServicio, type PestanaDeServicio } from './pestanasDeServicio'
import { SelectorFondos } from './SelectorFondos'
import { useFondos } from './useFondos'
import { VersiculosServicio } from './VersiculosServicio'

interface Props {
  servicio: Servicio
  error: string
  alRenombrar: (nombre: string) => Promise<boolean>
  alGuardarFondos: (ids: string[]) => Promise<boolean>
  alGuardarCanciones: (ids: string[]) => Promise<boolean>
  alGuardarPasajes: (pasajes: Servicio['pasajes']) => Promise<boolean>
  alAsignarFondo: (destino: string, fondoId: string | null) => Promise<boolean>
  alFijarLineas: (cancionId: string, lineas: number | null) => Promise<boolean>
  textoVolver: string
  alVolver: () => void
}

export function EditorServicio({
  servicio,
  error,
  alRenombrar,
  alGuardarFondos,
  alGuardarCanciones,
  alGuardarPasajes,
  alAsignarFondo,
  alFijarLineas,
  textoVolver,
  alVolver
}: Props) {
  const [activa, setActiva] = useState<PestanaDeServicio>('fondos')
  const [seleccionando, setSeleccionando] = useState(false)
  // Nombre en edición; null mientras no se está cambiando.
  const [nombre, setNombre] = useState<string | null>(null)
  const { fondos, errorDeCarga } = useFondos()
  const delServicio = fondos.filter((fondo) => servicio.fondos.includes(fondo.id))

  async function renombrar(evento: FormEvent) {
    evento.preventDefault()
    if (await alRenombrar(nombre!)) setNombre(null)
  }

  return (
    <>
      <div className="encabezado">
        {nombre === null ? (
          <div className="titulo-servicio">
            <h2>{servicio.nombre}</h2>
            <button className="secundario" onClick={() => setNombre(servicio.nombre)}>
              Cambiar nombre
            </button>
          </div>
        ) : (
          <form className="titulo-servicio" onSubmit={renombrar}>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setNombre(null)}
              aria-label="Nombre del servicio"
              maxLength={80}
              autoFocus
              required
            />
            <button type="submit">Guardar</button>
            <button type="button" className="secundario" onClick={() => setNombre(null)}>
              Cancelar
            </button>
          </form>
        )}
        <button className="secundario" onClick={alVolver}>
          {textoVolver}
        </button>
      </div>

      <Pestanas pestanas={pestanasDeServicio} activa={activa} alCambiar={setActiva} />

      <div role="tabpanel">
        {(error || errorDeCarga) && (
          <p className="error" role="alert">
            {error || errorDeCarga}
          </p>
        )}
        {activa === 'canciones' && (
          <CancionesServicio
            servicio={servicio}
            error={error}
            alGuardar={alGuardarCanciones}
            alAsignarFondo={alAsignarFondo}
            alFijarLineas={alFijarLineas}
          />
        )}
        {activa === 'versiculos' && (
          <VersiculosServicio
            servicio={servicio}
            error={error}
            alGuardar={alGuardarPasajes}
          />
        )}
        {activa === 'fondos' && (
          <>
            <div className="acciones-superiores">
              <button onClick={() => setSeleccionando(true)}>Seleccionar</button>
              <span>Fondos de este servicio: {delServicio.length}</span>
            </div>
            {delServicio.length > 0 ? (
              <GaleriaFondos
                fondos={delServicio}
                sinFiltros
                alDesmarcar={(fondo) =>
                  alGuardarFondos(servicio.fondos.filter((id) => id !== fondo.id))
                }
              />
            ) : (
              <p className="vacio">Este servicio todavía no tiene fondos.</p>
            )}
            {seleccionando && (
              <SelectorFondos
                fondos={fondos}
                elegidos={servicio.fondos}
                error={error}
                alAceptar={async (ids) => {
                  if (await alGuardarFondos(ids)) setSeleccionando(false)
                }}
                alCancelar={() => setSeleccionando(false)}
              />
            )}
          </>
        )}
      </div>
    </>
  )
}
