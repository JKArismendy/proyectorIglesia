import { useEffect, useState } from 'react'
import type { Anuncio } from '../../shared/tipos'
import { Tarjetas } from './Tarjetas'
import {
  bloqueDeAnuncio,
  estaActivo,
  pantallasDeLista,
  textoDeAnuncio,
  textoDeVarios
} from './textoDeAnuncios'
import { useFondos } from './useFondos'

/** Anuncios activos para proyectar: como lista y uno por uno. */
export function AnunciosEnVivo() {
  const [anuncios, setAnuncios] = useState<Anuncio[] | null>(null)
  const [error, setError] = useState('')
  const { fondos } = useFondos()

  useEffect(() => {
    window.api
      .obtenerAnuncios()
      .then(setAnuncios)
      .catch(() => setError('No se pudieron leer los anuncios guardados.'))
  }, [])

  if (error) {
    return (
      <p className="error" role="alert">
        {error}
      </p>
    )
  }
  if (!anuncios) return null

  const activos = anuncios.filter(estaActivo)
  if (activos.length === 0) {
    return <p className="vacio">No hay anuncios activos. Créalos en Menú → Anuncios.</p>
  }
  // Un fondo que ya no existe se ignora.
  const fondoDe = (a: Anuncio): string | null =>
    fondos.some((f) => f.id === a.fondoId) ? a.fondoId : null

  return (
    <>
      <h4 className="subtitulo">Lista completa</h4>
      <Tarjetas
        id="anuncios:lista"
        diapositivas={pantallasDeLista(activos).map((grupo, n) => ({
          clave: `anuncios:lista:${n}`,
          texto: textoDeVarios(grupo),
          clase: 'anuncio' as const,
          anuncios: grupo.map(bloqueDeAnuncio),
          pie: '',
          fondoId: null
        }))}
      />
      <h4 className="subtitulo">Uno por uno</h4>
      <Tarjetas
        id="anuncios:uno"
        diapositivas={activos.map((a) => ({
          clave: `anuncios:uno:${a.id}`,
          texto: textoDeAnuncio(a),
          clase: 'anuncio' as const,
          anuncios: [bloqueDeAnuncio(a)],
          pie: '',
          fondoId: fondoDe(a)
        }))}
      />
    </>
  )
}
