import { useEffect } from 'react'
import type { ControlEnVivo } from './controlEnVivo'

const teclasSiguiente = ['ArrowRight', 'ArrowDown', ' ', 'PageDown']
const teclasAnterior = ['ArrowLeft', 'ArrowUp', 'PageUp']

/** Botones rápidos bajo el Monitor y sus atajos de teclado. */
export function ControlesEnVivo({ control }: { control: ControlEnVivo }) {
  const { contenido, secuencia, clave } = control
  const posicion = secuencia?.diapositivas.findIndex((d) => d.clave === clave) ?? -1
  const total = secuencia?.diapositivas.length ?? 0

  useEffect(() => {
    function alPulsar(evento: KeyboardEvent) {
      // No se interviene mientras se escribe o hay una ventana abierta.
      const escribiendo = (evento.target as HTMLElement).closest('input, textarea, select')
      if (escribiendo || document.querySelector('dialog[open]')) return
      if (evento.ctrlKey || evento.altKey || evento.metaKey) return

      const tecla = evento.key.length === 1 ? evento.key.toLowerCase() : evento.key
      let accion: (() => unknown) | undefined
      if (secuencia && teclasSiguiente.includes(evento.key)) accion = () => control.mover(1)
      else if (secuencia && teclasAnterior.includes(evento.key)) accion = () => control.mover(-1)
      else if (!evento.repeat && tecla === 't') accion = control.alternarSinTexto
      else if (!evento.repeat && tecla === 'n') accion = control.alternarNegro
      else if (!evento.repeat && tecla === 'l') accion = control.alternarLogo
      if (!accion) return

      evento.preventDefault()
      accion()
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [control, secuencia])

  const interruptores = [
    { titulo: 'Quitar texto', atajo: 'T', activo: contenido.sinTexto, accion: control.alternarSinTexto },
    { titulo: 'Pantalla negra', atajo: 'N', activo: contenido.negro, accion: control.alternarNegro },
    { titulo: 'Logo', atajo: 'L', activo: contenido.logo !== null, accion: control.alternarLogo }
  ]

  return (
    <div className="controles">
      <div className="navegacion">
        <button className="secundario" disabled={posicion <= 0} onClick={() => control.mover(-1)}>
          ◀ Anterior
        </button>
        <span>{posicion >= 0 ? `${posicion + 1} / ${total}` : '—'}</span>
        <button
          className="secundario"
          disabled={posicion < 0 || posicion >= total - 1}
          onClick={() => control.mover(1)}
        >
          Siguiente ▶
        </button>
      </div>

      {interruptores.map(({ titulo, atajo, activo, accion }) => (
        <button
          key={atajo}
          className={`interruptor ${activo ? 'activo' : ''}`}
          aria-pressed={activo}
          onClick={() => accion()}
        >
          {titulo}
          <kbd>{atajo}</kbd>
        </button>
      ))}
      <p className="ayuda">Avanza con las flechas o la barra espaciadora.</p>
    </div>
  )
}
