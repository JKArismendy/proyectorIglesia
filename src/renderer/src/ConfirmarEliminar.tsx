import { Ventana } from './Ventana'

interface Props {
  titulo: string
  mensaje: string
  error: string
  alConfirmar: () => void
  alCancelar: () => void
}

export function ConfirmarEliminar({ titulo, mensaje, error, alConfirmar, alCancelar }: Props) {
  return (
    <Ventana alCerrar={alCancelar}>
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          alConfirmar()
        }}
      >
        <h2>{titulo}</h2>
        <p>{mensaje}</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="acciones">
          <button type="submit" className="peligro">
            Eliminar
          </button>
          <button type="button" className="secundario" onClick={alCancelar} autoFocus>
            Cancelar
          </button>
        </div>
      </form>
    </Ventana>
  )
}
