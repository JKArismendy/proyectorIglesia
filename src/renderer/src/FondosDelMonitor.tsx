import { useState } from 'react'
import type { ControlEnVivo } from './controlEnVivo'
import { GaleriaFondos } from './GaleriaFondos'
import { useFondos } from './useFondos'

/** Todos los fondos de la app. Se carga al abrir, para incluir los recién agregados. */
function Lista({ control }: { control: ControlEnVivo }) {
  const { fondos, errorDeCarga } = useFondos()

  if (errorDeCarga) {
    return (
      <p className="error" role="alert">
        {errorDeCarga}
      </p>
    )
  }
  if (fondos.length === 0) return null

  return (
    <div className="fondos-monitor-lista">
      <GaleriaFondos
        fondos={fondos}
        proyeccion={{
          enPantalla: control.contenido.fondoId,
          // Solo cambia el fondo: el texto y los controles activos se mantienen.
          alProyectar: control.ponerFondo
        }}
      />
    </div>
  )
}

/** Desplegable bajo el Monitor para poner cualquier fondo, esté o no en el servicio. */
export function FondosDelMonitor({ control }: { control: ControlEnVivo }) {
  const [abierto, setAbierto] = useState(false)

  return (
    <div className="desplegable-monitor fondos-monitor">
      <button
        className="interruptor"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
      >
        Fondos
        <span aria-hidden="true">{abierto ? '▲' : '▼'}</span>
      </button>
      {abierto && <Lista control={control} />}
    </div>
  )
}
