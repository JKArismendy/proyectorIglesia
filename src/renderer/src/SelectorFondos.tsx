import { useEffect, useRef, useState } from 'react'
import type { Fondo } from '../../shared/tipos'
import { GaleriaFondos } from './GaleriaFondos'

interface Props {
  fondos: Fondo[]
  elegidos: string[]
  error: string
  alAceptar: (ids: string[]) => void
  alCancelar: () => void
}

/** Ventana con todos los fondos. Los cambios solo se aplican al pulsar OK. */
export function SelectorFondos({ fondos, elegidos, error, alAceptar, alCancelar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [ids, setIds] = useState(elegidos)

  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal()
  }, [])

  return (
    <dialog ref={dialogo} className="selector" onClose={alCancelar}>
      <h2>Seleccionar fondos</h2>
      <div className="selector-cuerpo">
        <GaleriaFondos
          fondos={fondos}
          seleccion={{
            ids,
            alCambiar: (id, incluido) =>
              setIds((actuales) =>
                incluido ? [...actuales, id] : actuales.filter((actual) => actual !== id)
              )
          }}
        />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="selector-pie">
        <button className="secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button onClick={() => alAceptar(ids)}>OK</button>
      </div>
    </dialog>
  )
}
