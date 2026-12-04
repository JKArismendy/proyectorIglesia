import { useCallback, useEffect, useState } from 'react'
import type { EstadoServicios, Resultado } from '../../shared/tipos'

/** Servicios guardados, compartidos por el menú, Servicios y ENVIVO. */
export function useServicios() {
  const [estado, setEstado] = useState<EstadoServicios | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      setEstado(await window.api.obtenerServicios())
    } catch {
      setError('No se pudieron leer los servicios guardados.')
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function aplicar(accion: Promise<Resultado>): Promise<boolean> {
    const resultado = await accion
    setError(resultado.ok ? '' : resultado.error)
    if (resultado.ok) await cargar()
    return resultado.ok
  }

  return { estado, error, setError, aplicar }
}

export type ControlServicios = ReturnType<typeof useServicios>
