import { useEffect, useState } from 'react'
import { estilosOriginales, type Estilos } from '../../shared/estilos'

/** Los estilos guardados, actualizados en cuanto se cambian. */
export function useEstilos(): Estilos {
  const [estilos, setEstilos] = useState<Estilos>(estilosOriginales)

  useEffect(() => {
    const cancelar = window.api.alCambiarEstilos(setEstilos)
    window.api.obtenerEstilos().then(setEstilos)
    return cancelar
  }, [])

  return estilos
}
