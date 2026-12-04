import { useState } from 'react'

export interface Capa<T> {
  /** Identificador único, aunque el mismo contenido vuelva a aparecer. */
  n: number
  valor: T
  /** Está desapareciendo; se retira al terminar su animación. */
  saliendo: boolean
  /** Entra mientras otra capa se va. */
  trasOtra: boolean
}

/**
 * Conserva lo que se estaba viendo el tiempo suficiente para animar su salida.
 *
 * «cruce»: lo anterior se desvanece a la vez que entra lo nuevo.
 * «relevo»: lo anterior sigue entero debajo hasta que lo nuevo termina de
 * aparecer, para que no se vea un hueco entre los dos.
 * En ambos casos, si no entra nada nuevo, lo anterior se desvanece.
 */
export function useCapas<T>(clave: string | null, valor: T, modo: 'cruce' | 'relevo') {
  const [estado, setEstado] = useState(() => ({
    clave,
    siguiente: 1,
    capas: (clave === null ? [] : [{ n: 0, valor, saliendo: false, trasOtra: false }]) as Capa<T>[]
  }))

  if (estado.clave !== clave) {
    // Como máximo se guardan la capa anterior y la nueva.
    const previa = estado.capas.at(-1)
    const capas: Capa<T>[] = []
    if (previa) {
      capas.push({ ...previa, saliendo: previa.saliendo || clave === null || modo === 'cruce' })
    }
    if (clave !== null) {
      capas.push({ n: estado.siguiente, valor, saliendo: false, trasOtra: previa !== undefined })
    }
    setEstado({ clave, siguiente: estado.siguiente + 1, capas })
  }

  /** Se llama cuando termina la animación de una capa. */
  function terminar(n: number) {
    setEstado((actual) => {
      const capa = actual.capas.find((c) => c.n === n)
      if (!capa) return actual
      if (capa.saliendo) return { ...actual, capas: actual.capas.filter((c) => c.n !== n) }
      // La capa de arriba ya se ve entera: lo que había debajo sobra.
      const esLaDeArriba = actual.capas.at(-1)?.n === n
      if (modo === 'relevo' && esLaDeArriba && actual.capas.length > 1) {
        return { ...actual, capas: [capa] }
      }
      return actual
    })
  }

  return { capas: estado.capas, terminar }
}
