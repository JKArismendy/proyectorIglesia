/**
 * Al cambiar la división, busca la diapositiva nueva que contiene la primera
 * línea de la que se estaba viendo.
 */
export function posicionEquivalente(
  anteriores: string[],
  posicion: number,
  nuevas: string[]
): number {
  const contar = (diapositiva: string): number => diapositiva.split('\n').length
  const linea = anteriores.slice(0, posicion).reduce((suma, d) => suma + contar(d), 0)
  let vistas = 0
  const indice = nuevas.findIndex((d) => (vistas += contar(d)) > linea)
  return indice < 0 ? nuevas.length - 1 : indice
}

/**
 * Divide la letra en diapositivas. Cada línea en blanco separa una estrofa.
 * Con «lineas», cada estrofa se reparte en grupos de ese tamaño, sin mezclar
 * líneas de estrofas distintas.
 */
export function separarDiapositivas(letra: string, lineas: number | null): string[] {
  return letra.split(/\n\s*\n/).flatMap((estrofa) => {
    const renglones = estrofa
      .split('\n')
      .map((renglon) => renglon.trim())
      .filter(Boolean)
    if (renglones.length === 0) return []

    const tamano = lineas ?? renglones.length
    return Array.from({ length: Math.ceil(renglones.length / tamano) }, (_, n) =>
      renglones.slice(n * tamano, (n + 1) * tamano).join('\n')
    )
  })
}
