import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { fuentes, type EstiloDeTexto, type Estilos } from '../../shared/estilos'
import type { BloqueAnuncio, ClaseDeTexto } from '../../shared/tipos'

export interface TextoProyectado {
  texto: string
  clase?: ClaseDeTexto
  anuncios?: BloqueAnuncio[]
  pie: string
}

/** Una diapositiva 16:9 mide 960 puntos de ancho; «cqw» es el 1 % del ancho. */
const enAncho = (puntos: number): string => `${puntos / 9.6}cqw`

/** El tamaño se multiplica por «--escala», que se reduce si el texto no cabe. */
const css = (e: EstiloDeTexto): CSSProperties => ({
  fontFamily: fuentes.find((f) => f.id === e.fuente)!.familia,
  fontSize: `calc(var(--escala, 1) * ${enAncho(e.tamano)})`,
  fontWeight: e.negrita ? 600 : 400,
  fontStyle: e.cursiva ? 'italic' : 'normal',
  textDecoration: e.subrayado ? 'underline' : 'none',
  textTransform: e.mayusculas ? 'uppercase' : 'none',
  color: e.color,
  textAlign: e.alineacion,
  textShadow: e.sombra ? '0 0.3cqw 1cqw rgb(0 0 0 / 0.75)' : 'none'
})

const partePrincipal = {
  portada: 'portadaTitulo',
  cancion: 'cancionLetra',
  versiculo: 'versiculoTexto',
  anuncio: 'anuncioDetalle',
  libre: 'libreTexto'
} as const

/** Reduce la letra solo lo necesario para que todo quepa en la pantalla. */
function useAjuste() {
  const area = useRef<HTMLDivElement>(null)
  const caja = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const contenedor = area.current!
    const bloque = caja.current!

    function cabe(escala: number): boolean {
      bloque.style.setProperty('--escala', String(escala))
      return (
        bloque.offsetHeight <= contenedor.clientHeight &&
        [bloque, ...Array.from(bloque.querySelectorAll<HTMLElement>('div'))].every(
          (e) => e.scrollWidth <= e.clientWidth + 2
        )
      )
    }

    function ajustar(): void {
      if (cabe(1)) return
      let menor = 0.05
      let mayor = 1
      for (let intento = 0; intento < 8; intento++) {
        const medio = (menor + mayor) / 2
        if (cabe(medio)) menor = medio
        else mayor = medio
      }
      cabe(menor)
    }

    ajustar()
    const observador = new ResizeObserver(ajustar)
    observador.observe(contenedor)
    // Una fuente recién cargada cambia las medidas.
    document.fonts.addEventListener('loadingdone', ajustar)
    return () => {
      observador.disconnect()
      document.fonts.removeEventListener('loadingdone', ajustar)
    }
  })

  return { area, caja }
}

/** El texto de la pantalla con los estilos generales. */
export function TextoDeEscena({ valor, estilos }: { valor: TextoProyectado; estilos: Estilos }) {
  const { area, caja } = useAjuste()
  const { texto, clase = 'libre', anuncios, pie } = valor

  return (
    <div className="cuadro-texto">
      <div className="area-texto" ref={area}>
        <div className="caja-texto" ref={caja}>
          {anuncios ? (
            <div className="anuncios-en-pantalla" style={{ fontSize: css(estilos.anuncioTitulo).fontSize }}>
              {anuncios.map((anuncio, n) => (
                <div key={n}>
                  <div className="una-linea" style={css(estilos.anuncioTitulo)}>
                    {anuncio.titulo}
                  </div>
                  {anuncio.cuando && (
                    <div className="una-linea" style={css(estilos.anuncioCuando)}>
                      {anuncio.cuando}
                    </div>
                  )}
                  {anuncio.detalle && (
                    <div className="varias-lineas" style={css(estilos.anuncioDetalle)}>
                      {anuncio.detalle}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="varias-lineas" style={css(estilos[partePrincipal[clase]])}>
              {texto}
            </div>
          )}
        </div>
      </div>
      {pie && (
        <div className="cita" style={css(estilos.versiculoCita)}>
          {pie}
        </div>
      )}
    </div>
  )
}
