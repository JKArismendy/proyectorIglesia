import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Estilos } from '../../shared/estilos'
import type { ContenidoEnVivo, Logo, MedioEnPantalla } from '../../shared/tipos'
import { TextoDeEscena } from './TextoDeEscena'
import { useCapas } from './useCapas'
import { useEstilos } from './useEstilos'
import { duraciones, useVelocidad } from './useVelocidad'

/** «mini» es el tamaño del Monitor. */
export type VersionFondo = 'mini' | '720' | '1080' | '1440' | '2160'

interface PropsFondo {
  id: string
  version: VersionFondo
  saliendo: boolean
  alTerminar: () => void
}

function Fondo({ id, version, saliendo, alTerminar }: PropsFondo) {
  // Si falta una versión grande (imágenes agregadas), se usa la de 1080.
  const [respaldo, setRespaldo] = useState(false)
  // El fundido empieza cuando la imagen o el video ya se pueden ver.
  const [cargado, setCargado] = useState(false)
  const clase = `fondo ${cargado ? 'cargado' : ''} ${saliendo ? 'saliendo' : ''}`

  if (id.startsWith('video-')) {
    // El Monitor usa una copia muy ligera para no gastar recursos dos veces.
    const usada = respaldo ? '1080' : version === 'mini' ? 'previa' : version
    return (
      <video
        className={clase}
        src={`medios://video/${usada}/${id}`}
        autoPlay
        loop
        muted
        playsInline
        onLoadedData={() => setCargado(true)}
        onAnimationEnd={alTerminar}
        onError={() => setRespaldo(true)}
      />
    )
  }

  // La aplicación entrega la versión disponible más adecuada.
  const usada = respaldo ? '1080' : version
  return (
    <img
      className={clase}
      src={`medios://fondo/${usada}/${id}`}
      alt=""
      onLoad={() => setCargado(true)}
      onAnimationEnd={alTerminar}
      onError={() => setRespaldo(true)}
    />
  )
}

interface PropsMedio {
  medio: MedioEnPantalla
  mudo: boolean
  pausado: boolean
}

/** Video o imagen del equipo. El video suena y se reproduce una sola vez. */
function Medio({ medio, mudo, pausado }: PropsMedio) {
  const video = useRef<HTMLVideoElement>(null)
  const { reinicio = 0, volumen = 1 } = medio

  // Debe ir antes que el efecto de reproducir, que depende de la posición.
  useEffect(() => {
    if (reinicio && video.current) video.current.currentTime = 0
  }, [reinicio])

  useEffect(() => {
    if (pausado) video.current?.pause()
    // Un video ya terminado se queda en su último cuadro.
    else if (!video.current?.ended) video.current?.play().catch(() => {})
  }, [pausado, reinicio])

  useEffect(() => {
    if (video.current) video.current.volume = volumen
  }, [volumen])

  const direccion = `medios://archivo/${medio.id}`
  if (medio.tipo === 'imagen') return <img src={direccion} alt="" />
  return <video ref={video} src={direccion} autoPlay={!pausado} muted={mudo} playsInline />
}

/** El video del logo se repite hasta que se quita, salvo que se haya indicado que no es un bucle. */
function VideoDeLogo({ logo, previa }: { logo: Logo; previa: boolean }) {
  const [falla, setFalla] = useState(false)
  if (falla) return <ImagenDeLogo logo={logo} />
  return (
    <video
      className="video-logo"
      src={`medios://logo/${previa ? 'previa' : 'video'}?v=${logo.video.version}`}
      autoPlay
      loop={logo.video.bucle}
      muted
      playsInline
      onError={() => setFalla(true)}
    />
  )
}

/**
 * Respaldo si el video no se puede reproducir. Aparece muy despacio, creciendo
 * hasta su tamaño normal.
 */
function ImagenDeLogo({ logo }: { logo: Logo }) {
  const [cargado, setCargado] = useState(false)
  if (logo.version === null) {
    return (
      <p className="logo listo" style={{ fontSize: '5cqw' }}>
        {logo.nombre}
      </p>
    )
  }
  return (
    <img
      className={cargado ? 'logo listo' : 'logo'}
      src={`medios://logo/actual?v=${logo.version}`}
      alt={logo.nombre}
      // La animación espera a la imagen para que no aparezca de golpe.
      onLoad={() => setCargado(true)}
    />
  )
}

const claseDeCapa = (base: string, capa: { saliendo: boolean; trasOtra: boolean }): string =>
  `${base} ${capa.saliendo ? 'saliendo' : capa.trasOtra ? 'tras-otra' : ''}`

/** Lo que se ve en EnVivo. El Monitor usa esta misma pieza a menor tamaño. */
export function Escena({
  contenido,
  version,
  estilosDePrueba
}: {
  contenido: ContenidoEnVivo
  version: VersionFondo
  /** Para la vista previa de Estilos, antes de guardarlos. */
  estilosDePrueba?: Estilos
}) {
  const { texto, clase, anuncios, pie, fondoId, sinTexto, negro, logo, medio } = contenido
  const velocidad = useVelocidad()
  const guardados = useEstilos()

  const fondos = useCapas(fondoId, fondoId ?? '', 'relevo')
  const textos = useCapas(
    sinTexto || (!texto && !pie) ? null : `${texto}|${pie}`,
    { texto, clase, anuncios, pie },
    'cruce'
  )
  const medios = useCapas(medio?.id ?? null, medio, 'relevo')
  // Pantalla negra y logo van encima, sin descartar el contenido.
  const tapas = useCapas(
    negro ? 'negro' : logo ? `logo|${logo.version}|${logo.video.version}|${logo.video.bucle}|${logo.nombre}` : null,
    negro ? null : logo,
    'relevo'
  )

  return (
    <div className="escena" style={{ '--fundido': duraciones[velocidad] } as CSSProperties}>
      {fondos.capas.map((capa) => (
        <Fondo
          key={capa.n}
          id={capa.valor}
          version={version}
          saliendo={capa.saliendo}
          alTerminar={() => fondos.terminar(capa.n)}
        />
      ))}

      {textos.capas.map((capa) => (
        <div
          key={capa.n}
          className={claseDeCapa('capa-texto', capa)}
          onAnimationEnd={() => textos.terminar(capa.n)}
        >
          <TextoDeEscena valor={capa.valor} estilos={estilosDePrueba ?? guardados} />
        </div>
      ))}

      {medios.capas.map((capa) => {
        // La capa guarda lo que había al aparecer; los controles llegan después.
        const actual = capa.valor!.id === medio?.id ? medio : capa.valor!
        return (
          <div
            key={capa.n}
            className={claseDeCapa('capa-medio', capa)}
            onAnimationEnd={(e) => e.target === e.currentTarget && medios.terminar(capa.n)}
          >
            <Medio
              medio={actual}
              // Solo suena la pantalla en vivo; el Monitor va en silencio.
              mudo={version === 'mini'}
              pausado={capa.saliendo || negro || logo !== null || actual.pausado === true}
            />
          </div>
        )
      })}

      {tapas.capas.map((capa) => (
        <div
          key={capa.n}
          className={claseDeCapa('tapa', capa)}
          // Las animaciones del logo también llegan aquí: solo cuenta la propia.
          onAnimationEnd={(e) => e.target === e.currentTarget && tapas.terminar(capa.n)}
        >
          {capa.valor && <VideoDeLogo logo={capa.valor} previa={version === 'mini'} />}
        </div>
      ))}
    </div>
  )
}
