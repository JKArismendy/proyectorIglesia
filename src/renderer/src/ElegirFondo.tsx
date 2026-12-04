interface Props {
  titulo: string
  /** Fondos del servicio. */
  opciones: string[]
  elegido: string | null
  alElegir: (fondoId: string | null) => void
}

/** Tira de miniaturas para asignar un fondo a los versículos o a una canción. */
export function ElegirFondo({ titulo, opciones, elegido, alElegir }: Props) {
  if (opciones.length === 0) {
    return <p className="ayuda">Para elegir un fondo, agrégalo primero en la pestaña Fondos.</p>
  }
  return (
    <div className="elegir-fondo">
      <span>{titulo}</span>
      <div>
        <button
          className={`sin-asignar ${elegido === null ? 'marcado' : ''}`}
          aria-pressed={elegido === null}
          onClick={() => alElegir(null)}
        >
          El actual
        </button>
        {opciones.map((id) => (
          <button
            key={id}
            className={elegido === id ? 'marcado' : ''}
            aria-pressed={elegido === id}
            aria-label={`Fondo ${id}`}
            onClick={() => alElegir(id)}
          >
            <img src={`medios://fondo/mini/${id}`} alt="" loading="lazy" />
            {id.startsWith('video-') && <b aria-label="Video">▶</b>}
          </button>
        ))}
      </div>
    </div>
  )
}
