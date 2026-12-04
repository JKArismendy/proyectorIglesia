import { useState, type FormEvent } from 'react'
import type { ControlEnVivo } from './controlEnVivo'

/** Desplegable bajo el Monitor para escribir un texto y proyectarlo. */
export function TextoEnPantalla({ control }: { control: ControlEnVivo }) {
  const [abierto, setAbierto] = useState(false)
  // Lo escrito se conserva aunque se cierre el desplegable.
  const [borrador, setBorrador] = useState('')

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    control.escribirTexto(borrador)
  }

  return (
    <div className="desplegable-monitor">
      <button
        className="interruptor"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
      >
        Texto en pantalla
        <span aria-hidden="true">{abierto ? '▲' : '▼'}</span>
      </button>
      {abierto && (
        <form onSubmit={enviar}>
          <textarea
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            placeholder="Escribe algo para enviarlo a la segunda pantalla"
            aria-label="Texto en pantalla"
            rows={4}
            autoFocus
          />
          <button type="submit">Enviar a la pantalla</button>
        </form>
      )}
    </div>
  )
}
