import { useState } from 'react'
import type { MedioEnPantalla } from '../../shared/tipos'
import type { ControlEnVivo } from './controlEnVivo'

/** Comprueba antes de proyectar que este equipo puede mostrar el archivo. */
function sePuedeMostrar({ id, tipo }: MedioEnPantalla): Promise<boolean> {
  const direccion = `medios://archivo/${id}`
  return new Promise((resolver) => {
    if (tipo === 'imagen') {
      const imagen = new Image()
      imagen.onload = () => resolver(true)
      imagen.onerror = () => resolver(false)
      imagen.src = direccion
      return
    }
    const video = document.createElement('video')
    const terminar = (sirve: boolean): void => {
      clearTimeout(limite)
      video.onloadeddata = video.onerror = null
      // Libera el archivo.
      video.removeAttribute('src')
      video.load()
      resolver(sirve)
    }
    const limite = setTimeout(() => terminar(false), 20000)
    video.onloadeddata = () => terminar(video.videoWidth > 0)
    video.onerror = () => terminar(false)
    video.muted = true
    video.preload = 'auto'
    video.src = direccion
  })
}

function ControlesDeVideo({
  control,
  medio
}: {
  control: ControlEnVivo
  medio: MedioEnPantalla
}) {
  const volumen = Math.round((medio.volumen ?? 1) * 100)

  return (
    <>
      <div className="controles-video">
        <button
          className="secundario"
          onClick={() => control.ajustarMedio({ pausado: !medio.pausado })}
        >
          {medio.pausado ? '▶ Continuar' : '⏸ Pausar'}
        </button>
        <button
          className="secundario"
          onClick={() =>
            control.ajustarMedio({ pausado: false, reinicio: (medio.reinicio ?? 0) + 1 })
          }
        >
          ⏮ Desde el inicio
        </button>
      </div>
      <label className="volumen">
        Volumen
        <input
          type="range"
          min={0}
          max={100}
          value={volumen}
          onChange={(e) => control.ajustarMedio({ volumen: Number(e.target.value) / 100 })}
        />
        <span>{volumen} %</span>
      </label>
    </>
  )
}

/** Abre el explorador de Windows y muestra a pantalla completa lo que se elija. */
export function MedioDelMonitor({ control }: { control: ControlEnVivo }) {
  const [error, setError] = useState('')
  const [abriendo, setAbriendo] = useState(false)
  const { medio } = control.contenido

  async function elegir() {
    setAbriendo(true)
    setError('')
    try {
      const elegido = await window.api.elegirArchivoParaMostrar()
      if (!elegido) return
      if (await sePuedeMostrar(elegido)) await control.mostrarMedio(elegido)
      else setError(`No se puede mostrar «${elegido.nombre}» en este equipo.`)
    } catch {
      setError('No se pudo abrir el archivo.')
    } finally {
      setAbriendo(false)
    }
  }

  return (
    <div className="desplegable-monitor">
      <button className="interruptor" disabled={abriendo} onClick={elegir}>
        Video o imagen
        <span aria-hidden="true">…</span>
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {medio && (
        <>
          <p className="nombre-medio">En pantalla: {medio.nombre}</p>
          {medio.tipo === 'video' && <ControlesDeVideo control={control} medio={medio} />}
          <button onClick={() => control.quitarMedio()}>Quitar de la pantalla</button>
        </>
      )}
    </div>
  )
}
