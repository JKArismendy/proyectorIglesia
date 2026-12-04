import { useEffect, useState, type FormEvent } from 'react'
import type { Anuncio, DatosAnuncio } from '../../shared/tipos'
import { ConfirmarEliminar } from './ConfirmarEliminar'
import { GaleriaFondos } from './GaleriaFondos'
import { SelectorDeHora } from './SelectorDeHora'
import { cuandoEs, diasParaElegir, estaActivo, estaVencido } from './textoDeAnuncios'
import { useFondos } from './useFondos'
import { Ventana } from './Ventana'

const nuevo: DatosAnuncio = {
  titulo: '',
  detalle: '',
  dia: '',
  fecha: null,
  hora: null,
  activo: true,
  fondoId: null
}

/** Fondo de un anuncio, elegido entre todos los de la app. */
function FondoDeAnuncio({
  elegido,
  alElegir
}: {
  elegido: string | null
  alElegir: (fondoId: string | null) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const { fondos, errorDeCarga } = useFondos()
  const existe = fondos.some((f) => f.id === elegido)

  return (
    <div className="fondo-anuncio">
      <span>Fondo</span>
      <div>
        {existe ? (
          <img src={`medios://fondo/mini/${elegido}`} alt="Fondo elegido" />
        ) : (
          <em>El que esté en pantalla</em>
        )}
        <button type="button" className="secundario" onClick={() => setAbierto(!abierto)}>
          {abierto ? 'Cerrar fondos' : 'Elegir fondo'}
        </button>
        {existe && (
          <button type="button" className="secundario" onClick={() => alElegir(null)}>
            No usar fondo propio
          </button>
        )}
      </div>
      {errorDeCarga && <p className="error">{errorDeCarga}</p>}
      {abierto && (
        <div className="fondo-anuncio-lista">
          <GaleriaFondos
            fondos={fondos}
            seleccion={{
              ids: elegido ? [elegido] : [],
              alCambiar: (id, incluido) => {
                alElegir(incluido ? id : null)
                if (incluido) setAbierto(false)
              }
            }}
          />
        </div>
      )}
    </div>
  )
}

/** Crear, editar y eliminar anuncios. Aquí no se proyecta nada. */
export function Anuncios({ alVolverAEnVivo }: { alVolverAEnVivo?: () => void }) {
  const [anuncios, setAnuncios] = useState<Anuncio[] | null>(null)
  const [edicion, setEdicion] = useState<DatosAnuncio | null>(null)
  const [porEliminar, setPorEliminar] = useState<Anuncio | null>(null)
  const [error, setError] = useState('')

  async function cargar() {
    try {
      setAnuncios(await window.api.obtenerAnuncios())
    } catch {
      setError('No se pudieron leer los anuncios guardados.')
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function cerrar() {
    setEdicion(null)
    setPorEliminar(null)
    setError('')
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = await window.api.guardarAnuncio(edicion!)
    if (!resultado.ok) return setError(resultado.error)
    cerrar()
    await cargar()
  }

  async function eliminar(id: string) {
    const resultado = await window.api.eliminarAnuncio(id)
    if (!resultado.ok) return setError(resultado.error)
    cerrar()
    await cargar()
  }

  async function alternarActivo(anuncio: Anuncio) {
    const resultado = await window.api.guardarAnuncio({ ...anuncio, activo: !anuncio.activo })
    setError(resultado.ok ? '' : resultado.error)
    if (resultado.ok) await cargar()
  }

  const aviso = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  return (
    <>
      <div className="encabezado">
        <h2>Anuncios</h2>
        <div className="botones-encabezado">
          <button onClick={() => setEdicion(nuevo)}>Agregar anuncio</button>
          {alVolverAEnVivo && (
            <button className="secundario" onClick={alVolverAEnVivo}>
              Volver a ENVIVO
            </button>
          )}
        </div>
      </div>
      {!edicion && !porEliminar && aviso}
      {anuncios?.length === 0 && <p className="vacio">Todavía no hay anuncios.</p>}

      <ul className="lista">
        {anuncios?.map((anuncio) => (
          <li key={anuncio.id} className={estaActivo(anuncio) ? '' : 'inactivo'}>
            <div>
              <strong>{anuncio.titulo}</strong>
              <span>
                {cuandoEs(anuncio) || 'Sin día ni fecha'}
                {estaVencido(anuncio) && ' · Vencido: cambia la fecha para activarlo'}
              </span>
            </div>
            <div className="botones-lista">
              <button
                className={`estado-anuncio ${estaActivo(anuncio) ? 'activo' : ''}`}
                aria-pressed={estaActivo(anuncio)}
                disabled={estaVencido(anuncio)}
                title={estaActivo(anuncio) ? 'Clic para desactivar' : 'Clic para activar'}
                onClick={() => alternarActivo(anuncio)}
              >
                {estaActivo(anuncio) ? 'Activo' : 'Inactivo'}
              </button>
              <button className="secundario" onClick={() => setEdicion(anuncio)}>
                Editar
              </button>
              <button className="secundario" onClick={() => setPorEliminar(anuncio)}>
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {edicion && (
        <Ventana alCerrar={cerrar}>
          <form onSubmit={guardar}>
            <h2>{edicion.id ? 'Editar anuncio' : 'Agregar anuncio'}</h2>
            <label>
              Título
              <input
                value={edicion.titulo}
                onChange={(e) => setEdicion({ ...edicion, titulo: e.target.value })}
                maxLength={120}
                autoFocus
                required
              />
            </label>
            <label>
              Detalle (opcional)
              <textarea
                value={edicion.detalle}
                onChange={(e) => setEdicion({ ...edicion, detalle: e.target.value })}
                maxLength={500}
                rows={6}
              />
            </label>
            <label>
              Día (opcional)
              <select
                value={edicion.dia}
                onChange={(e) => setEdicion({ ...edicion, dia: e.target.value })}
              >
                <option value="">Ninguno</option>
                {diasParaElegir.map((dia) => (
                  <option key={dia} value={dia}>
                    {dia}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Fecha (opcional). Cuando pasa, el anuncio se desactiva.
              <input
                type="date"
                value={edicion.fecha ?? ''}
                onChange={(e) => setEdicion({ ...edicion, fecha: e.target.value || null })}
              />
            </label>
            {edicion.fecha && (
              <button
                type="button"
                className="secundario"
                onClick={() => setEdicion({ ...edicion, fecha: null })}
              >
                Quitar fecha
              </button>
            )}
            <SelectorDeHora
              valor={edicion.hora}
              alCambiar={(hora) => setEdicion({ ...edicion, hora })}
            />
            <FondoDeAnuncio
              elegido={edicion.fondoId}
              alElegir={(fondoId) => setEdicion({ ...edicion, fondoId })}
            />
            {aviso}
            <div className="acciones">
              <button type="submit">Guardar</button>
              <button type="button" className="secundario" onClick={cerrar}>
                Cancelar
              </button>
            </div>
          </form>
        </Ventana>
      )}

      {porEliminar && (
        <ConfirmarEliminar
          titulo="Eliminar anuncio"
          mensaje={`¿Eliminar «${porEliminar.titulo}»? No se puede deshacer.`}
          error={error}
          alConfirmar={() => eliminar(porEliminar.id)}
          alCancelar={cerrar}
        />
      )}
    </>
  )
}
