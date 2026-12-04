import { useCallback, useEffect, useState } from 'react'
import type { Fondo } from '../../shared/tipos'

export function useFondos() {
  const [fondos, setFondos] = useState<Fondo[]>([])
  const [errorDeCarga, setErrorDeCarga] = useState('')

  const recargar = useCallback(async () => {
    try {
      setFondos(await window.api.obtenerFondos())
      setErrorDeCarga('')
    } catch {
      setErrorDeCarga('No se pudieron leer los fondos.')
    }
  }, [])

  useEffect(() => {
    recargar()
  }, [recargar])

  return { fondos, errorDeCarga, recargar }
}
