import { useEffect } from 'react'
import { useControlEnVivo, type Diapositiva } from './controlEnVivo'

interface Props {
  id: string
  diapositivas: Diapositiva[]
  /** Vista previa para la edición: no se puede proyectar. */
  soloVista?: boolean
}

/** Una tarjeta por diapositiva. En ENVIVO, al hacer clic se proyecta. */
export function Tarjetas({ id, diapositivas, soloVista = false }: Props) {
  const { clave, proyectarDiapositiva, sincronizar } = useControlEnVivo()

  // Si esta lista está en uso, las flechas deben seguir sus cambios.
  useEffect(() => {
    if (!soloVista && diapositivas.length > 0) sincronizar(id, diapositivas)
  }, [id, soloVista, diapositivas.map((d) => `${d.clave}|${d.fondoId}|${d.texto}`).join()])

  return (
    <ol className="tarjetas">
      {diapositivas.map((diapositiva, indice) => {
        const enPantalla = !soloVista && diapositiva.clave === clave
        const interior = (
          <>
            <span className="tarjeta-pantalla">
              {diapositiva.fondoId && (
                <img src={`medios://fondo/mini/${diapositiva.fondoId}`} alt="" loading="lazy" />
              )}
              <span>{diapositiva.texto}</span>
            </span>
            <span className="tarjeta-pie">
              <b>{indice + 1}</b>
              {enPantalla && <em>EN VIVO</em>}
              <span>{diapositiva.pie}</span>
            </span>
          </>
        )
        return (
          <li key={diapositiva.clave}>
            {soloVista ? (
              <div className="tarjeta">{interior}</div>
            ) : (
              <button
                className={`tarjeta ${enPantalla ? 'en-vivo' : ''}`}
                aria-current={enPantalla}
                onClick={() => proyectarDiapositiva(id, diapositivas, indice)}
              >
                {interior}
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}
