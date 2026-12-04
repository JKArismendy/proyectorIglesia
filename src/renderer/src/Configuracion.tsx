import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { DatosIglesia, Resultado, Velocidad, VideoDelLogo } from '../../shared/tipos'
import { useVelocidad } from './useVelocidad'

const campos: { clave: keyof DatosIglesia; etiqueta: string; tipo?: string }[] = [
  { clave: 'nombre', etiqueta: 'Nombre de la iglesia' },
  { clave: 'pastor', etiqueta: 'Pastor' },
  { clave: 'direccion', etiqueta: 'Dirección' },
  { clave: 'ciudad', etiqueta: 'Ciudad' },
  { clave: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
  { clave: 'correo', etiqueta: 'Correo', tipo: 'email' }
]

/** El logo se guarda al elegirlo, sin esperar al botón Guardar. */
function ConfigurarLogo() {
  const [version, setVersion] = useState<number | null>(null)
  const [video, setVideo] = useState<VideoDelLogo | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api.obtenerLogo().then(setVersion)
    window.api.obtenerVideoDelLogo().then(setVideo)
  }, [])

  async function aplicar(accion: Promise<Resultado>) {
    const resultado = await accion
    setError(resultado.ok ? '' : resultado.error)
    setVersion(await window.api.obtenerLogo())
    setVideo(await window.api.obtenerVideoDelLogo())
  }

  return (
    <>
      <h3>Logo</h3>
      <p className="ayuda">
        El botón Logo reproduce el video del logo. La imagen solo se usa si el video falla.
        {video?.version != null &&
          (video.bucle
            ? ' Video propio: se repite sin fin.'
            : ' Video propio: se reproduce una sola vez.')}
      </p>
      {version === null ? (
        <p className="ayuda">Sin imagen: el botón Logo mostrará el nombre de la iglesia.</p>
      ) : (
        <img className="vista-logo" src={`medios://logo/actual?v=${version}`} alt="Logo" />
      )}
      {error && <p className="error">{error}</p>}
      <div className="acciones">
        <button type="button" className="secundario" onClick={() => aplicar(window.api.elegirLogo())}>
          Elegir imagen o video
        </button>
        {(version !== null || video?.version != null) && (
          <button
            type="button"
            className="secundario"
            onClick={() => aplicar(window.api.quitarLogo())}
          >
            Quitar logo
          </button>
        )}
      </div>
    </>
  )
}

const velocidades: { valor: Velocidad; etiqueta: string }[] = [
  { valor: 'baja', etiqueta: 'Baja' },
  { valor: 'media', etiqueta: 'Media' },
  { valor: 'alta', etiqueta: 'Alta' }
]

/** La velocidad se guarda al elegirla, sin esperar al botón Guardar. */
function ConfigurarTransicion() {
  const velocidad = useVelocidad()
  const [error, setError] = useState('')

  async function elegir(valor: Velocidad) {
    const resultado = await window.api.guardarVelocidad(valor)
    setError(resultado.ok ? '' : resultado.error)
  }

  return (
    <>
      <h3>Velocidad de la transición</h3>
      <div className="velocidades" role="group" aria-label="Velocidad de la transición">
        {velocidades.map(({ valor, etiqueta }) => (
          <button
            key={valor}
            type="button"
            className={valor === velocidad ? '' : 'secundario'}
            aria-pressed={valor === velocidad}
            onClick={() => elegir(valor)}
          >
            {etiqueta}
          </button>
        ))}
      </div>
      <p className="ayuda">Baja es la más lenta y Alta la más rápida.</p>
      {error && <p className="error">{error}</p>}
    </>
  )
}

export function Configuracion({ alCerrar }: { alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [datos, setDatos] = useState<DatosIglesia | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api.obtenerIglesia().then(setDatos)
  }, [])

  useEffect(() => {
    if (datos && !dialogo.current?.open) dialogo.current?.showModal()
  }, [datos])

  if (!datos) return null

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = await window.api.guardarIglesia(datos!)
    if (resultado.ok) alCerrar()
    else setError(resultado.error)
  }

  return (
    <dialog ref={dialogo} className="configuracion ajustes" onClose={alCerrar}>
      <form onSubmit={guardar}>
        <h2>Configuración</h2>

        <div className="ajustes-columnas">
          <section>
            <h3>Datos de la iglesia</h3>
            <div className="ajustes-campos">
              {campos.map(({ clave, etiqueta, tipo }) => (
                <label key={clave}>
                  {etiqueta}
                  <input
                    type={tipo ?? 'text'}
                    value={datos[clave]}
                    onChange={(e) => setDatos({ ...datos, [clave]: e.target.value })}
                    maxLength={120}
                    required={clave === 'nombre'}
                    autoFocus={clave === 'nombre'}
                  />
                </label>
              ))}
            </div>
          </section>

          <section>
            <ConfigurarLogo />
            <ConfigurarTransicion />
          </section>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="acciones">
          <button type="submit">Guardar</button>
          <button type="button" className="secundario" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  )
}
