import { contenidoVacio } from '../../shared/contenido'
import type { Servicio } from '../../shared/tipos'
import { AnunciosEnVivo } from './AnunciosEnVivo'
import { CancionesServicio } from './CancionesServicio'
import { portadaDeServicio } from './contenidoDeServicio'
import { useControlEnVivo } from './controlEnVivo'
import { GaleriaFondos } from './GaleriaFondos'
import { Pestanas } from './Pestanas'
import { pestanasEnVivo, type PestanaEnVivo } from './pestanasDeServicio'
import { useFondos } from './useFondos'
import type { ControlServicios } from './useServicios'
import { VersiculosServicio } from './VersiculosServicio'

/** Lo que estaba abierto, para encontrarlo igual al volver a ENVIVO. */
export interface VistaEnVivo {
  pestana: PestanaEnVivo
  cancionId: string | null
  pasajeId: string | null
}

interface Props {
  servicio: Servicio
  servicios: ControlServicios
  vista: VistaEnVivo
  alCambiarVista: (cambios: Partial<VistaEnVivo>) => void
  alEditar: () => void
}

/** Operación en vivo: se proyecta lo preparado, sin agregar ni quitar elementos. */
export function ProduccionEnVivo({ servicio, servicios, vista, alCambiarVista, alEditar }: Props) {
  const { error, setError, aplicar } = servicios
  const control = useControlEnVivo()
  const { fondos, errorDeCarga } = useFondos()
  const delServicio = fondos.filter((fondo) => servicio.fondos.includes(fondo.id))
  const { texto, fondoId, negro, logo, medio } = control.contenido
  /** Fondo que está en pantalla sin nada encima. */
  const fondoSolo = !texto && !negro && !logo && !medio ? fondoId : null

  async function mostrarPortada() {
    try {
      await control.mostrar(await portadaDeServicio(servicio))
    } catch {
      setError('No se pudo mostrar la portada.')
    }
  }

  return (
    <>
      <div className="encabezado">
        <h2 className="titulo-envivo">{servicio.nombre}</h2>
        <div className="botones-encabezado">
          <button onClick={mostrarPortada}>Mostrar portada</button>
          <button className="secundario" onClick={alEditar}>
            Ir a edición
          </button>
        </div>
      </div>

      <Pestanas
        pestanas={pestanasEnVivo}
        activa={vista.pestana}
        alCambiar={(pestana) => alCambiarVista({ pestana })}
      />

      <div role="tabpanel">
        {(error || errorDeCarga) && (
          <p className="error" role="alert">
            {error || errorDeCarga}
          </p>
        )}
        {vista.pestana === 'fondos' &&
          (delServicio.length > 0 ? (
            <GaleriaFondos
              fondos={delServicio}
              sinFiltros
              proyeccion={{
                enPantalla: fondoSolo,
                alProyectar: (id) => control.mostrar({ ...contenidoVacio, fondoId: id })
              }}
            />
          ) : (
            <p className="vacio">Este servicio todavía no tiene fondos.</p>
          ))}
        {vista.pestana === 'anuncios' && <AnunciosEnVivo />}
        {vista.pestana === 'versiculos' && (
          <VersiculosServicio
            enVivo
            servicio={servicio}
            error={error}
            pasajeInicial={vista.pasajeId}
            alAbrir={(pasajeId) => alCambiarVista({ pasajeId })}
            alGuardar={(pasajes) =>
              aplicar(window.api.guardarPasajesDeServicio(servicio.id, pasajes))
            }
          />
        )}
        {vista.pestana === 'canciones' && (
          <CancionesServicio
            enVivo
            servicio={servicio}
            error={error}
            cancionInicial={vista.cancionId}
            alAbrir={(cancionId) => alCambiarVista({ cancionId })}
            alAsignarFondo={(destino, id) =>
              aplicar(window.api.asignarFondo(servicio.id, destino, id))
            }
            alFijarLineas={(cancionId, lineas) =>
              aplicar(window.api.fijarLineas(servicio.id, cancionId, lineas))
            }
          />
        )}
      </div>
    </>
  )
}
