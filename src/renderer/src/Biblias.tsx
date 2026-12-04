import { useEffect, useState, type FormEvent } from 'react'
import type { Biblia, DatosBiblia } from '../../shared/tipos'
import { ConfirmarEliminar } from './ConfirmarEliminar'
import { Ventana } from './Ventana'

const campos: { clave: keyof DatosBiblia; etiqueta: string }[] = [
  { clave: 'nombre', etiqueta: 'Nombre' },
  { clave: 'version', etiqueta: 'Versión' },
  { clave: 'idioma', etiqueta: 'Idioma' }
]

export function Biblias() {
  const [biblias, setBiblias] = useState<Biblia[] | null>(null)
  const [nueva, setNueva] = useState<{ datos: DatosBiblia; aviso: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [porEliminar, setPorEliminar] = useState<{ biblia: Biblia; pasajes: number } | null>(null)

  async function pedirEliminar(biblia: Biblia) {
    const { servicios } = await window.api.obtenerServicios()
    setError('')
    const pasajes = servicios
      .flatMap((s) => s.pasajes)
      .filter((p) => p.bibliaId === biblia.id).length
    setPorEliminar({ biblia, pasajes })
  }

  async function eliminar(id: string) {
    const resultado = await window.api.eliminarBiblia(id)
    if (!resultado.ok) return setError(resultado.error)
    setPorEliminar(null)
    await cargar()
  }
  const [error, setError] = useState('')

  async function cargar() {
    try {
      setBiblias(await window.api.obtenerBiblias())
    } catch {
      setError('No se pudieron leer las Biblias.')
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function cerrar() {
    setNueva(null)
    setError('')
  }

  async function elegir() {
    setOcupado(true)
    setError('')
    try {
      const seleccion = await window.api.elegirBiblia()
      if (seleccion.estado === 'error') setError(seleccion.error)
      if (seleccion.estado === 'lista') {
        setNueva({ datos: seleccion.propuesta, aviso: seleccion.aviso })
      }
    } catch {
      setError('No se pudo leer el archivo.')
    } finally {
      setOcupado(false)
    }
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = await window.api.guardarBiblia(nueva!.datos)
    if (!resultado.ok) return setError(resultado.error)
    cerrar()
    await cargar()
  }

  const mensajeDeError = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  return (
    <>
      <div className="acciones-superiores">
        <button onClick={elegir} disabled={ocupado}>
          Agregar Biblia
        </button>
      </div>
      {!nueva && !porEliminar && mensajeDeError}
      {biblias?.length === 0 && <p className="vacio">Todavía no hay Biblias.</p>}

      <ul className="lista">
        {biblias?.map((biblia) => (
          <li key={biblia.id}>
            <div>
              <strong>{biblia.nombre}</strong>
              <span>
                Versión: {biblia.version} · Idioma: {biblia.idioma}
              </span>
            </div>
            {biblia.propia && (
              <button className="secundario" onClick={() => pedirEliminar(biblia)}>
                Eliminar
              </button>
            )}
          </li>
        ))}
      </ul>

      {porEliminar && (
        <ConfirmarEliminar
          titulo="Eliminar Biblia"
          mensaje={`¿Eliminar «${porEliminar.biblia.nombre}»? Pasajes de los servicios que se quitarán: ${porEliminar.pasajes}.`}
          error={error}
          alConfirmar={() => eliminar(porEliminar.biblia.id)}
          alCancelar={() => {
            setPorEliminar(null)
            setError('')
          }}
        />
      )}

      {nueva && (
        <Ventana alCerrar={cerrar}>
          <form onSubmit={guardar}>
            <h2>Agregar Biblia</h2>
            {nueva.aviso && <p className="ayuda">{nueva.aviso}</p>}
            {campos.map(({ clave, etiqueta }) => (
              <label key={clave}>
                {etiqueta}
                <input
                  value={nueva.datos[clave]}
                  onChange={(e) =>
                    setNueva({ ...nueva, datos: { ...nueva.datos, [clave]: e.target.value } })
                  }
                  maxLength={120}
                  required
                />
              </label>
            ))}
            {mensajeDeError}
            <div className="acciones">
              <button type="submit">Agregar</button>
              <button type="button" className="secundario" onClick={cerrar}>
                Cancelar
              </button>
            </div>
          </form>
        </Ventana>
      )}
    </>
  )
}
