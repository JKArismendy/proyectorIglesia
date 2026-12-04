import { useState } from 'react'
import { Anuncios } from './Anuncios'
import { Configuracion } from './Configuracion'
import { ContextoEnVivo, useEnVivo } from './controlEnVivo'
import { ControlesEnVivo } from './ControlesEnVivo'
import { Escena } from './Escena'
import { Estilos } from './Estilos'
import { FondosDelMonitor } from './FondosDelMonitor'
import { IndicadorPantalla } from './IndicadorPantalla'
import { MedioDelMonitor } from './MedioDelMonitor'
import { Medios } from './Medios'
import { ProduccionEnVivo, type VistaEnVivo } from './ProduccionEnVivo'
import { Servicios } from './Servicios'
import { TextoEnPantalla } from './TextoEnPantalla'
import { useServicios } from './useServicios'

type Seccion = 'envivo' | 'servicios' | 'anuncios' | 'medios' | 'estilos'

export function Panel({ alSalir }: { alSalir: () => void }) {
  const control = useEnVivo()
  const servicios = useServicios()
  const activo = servicios.estado?.servicios.find((s) => s.id === servicios.estado?.activoId)
  const [configurando, setConfigurando] = useState(false)
  const [seccion, setSeccion] = useState<Seccion>('servicios')
  const [edicion, setEdicion] = useState<{ id: string; desdeEnVivo: boolean } | null>(null)
  // Anuncios se abrió con «Ir a edición» desde ENVIVO.
  const [anunciosDesdeEnVivo, setAnunciosDesdeEnVivo] = useState(false)
  const [vistaEnVivo, setVistaEnVivo] = useState<VistaEnVivo>({
    pestana: 'fondos',
    cancionId: null,
    pasajeId: null
  })

  function irA(destino: Seccion) {
    setSeccion(destino)
    setEdicion(null)
    setAnunciosDesdeEnVivo(false)
    servicios.setError('')
  }

  function editar(id: string, desdeEnVivo: boolean) {
    irA('servicios')
    setEdicion({ id, desdeEnVivo })
  }

  // Solo la opción ENVIVO del Menú pone el servicio en pantalla.
  function entrarEnVivo() {
    irA('envivo')
    if (activo) control.mostrarNombreDeServicio(activo.nombre)
  }

  return (
    <ContextoEnVivo.Provider value={control}>
    <div className="panel">
      <aside>
        <h3>Menú</h3>
        <button
          className={`opcion-menu opcion-envivo ${seccion === 'envivo' ? 'activa' : ''}`}
          onClick={entrarEnVivo}
        >
          <span className="punto-grabando" aria-hidden="true" />
          <strong>ENVIVO</strong>
          <small>{activo?.nombre ?? 'Sin servicio seleccionado'}</small>
        </button>
        <button
          className={`opcion-menu ${seccion === 'servicios' ? 'activa' : ''}`}
          onClick={() => irA('servicios')}
        >
          Servicios
        </button>
        <button
          className={`opcion-menu ${seccion === 'anuncios' ? 'activa' : ''}`}
          onClick={() => irA('anuncios')}
        >
          Anuncios
        </button>
        <button
          className={`opcion-menu ${seccion === 'medios' ? 'activa' : ''}`}
          onClick={() => irA('medios')}
        >
          Medios
        </button>
        <button
          className={`opcion-menu ${seccion === 'estilos' ? 'activa' : ''}`}
          onClick={() => irA('estilos')}
        >
          Estilos
        </button>
        <div className="espacio" />
        <button className="secundario" onClick={alSalir}>
          Cerrar sesión
        </button>
        <IndicadorPantalla />
        <button className="opcion-menu" onClick={() => setConfigurando(true)}>
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          Configuración
        </button>
      </aside>

      {configurando && <Configuracion alCerrar={() => setConfigurando(false)} />}

      <section className="centro">
        <h3>Contenido</h3>
        {seccion === 'envivo' &&
          (activo ? (
            <ProduccionEnVivo
              key={activo.id}
              servicio={activo}
              servicios={servicios}
              vista={vistaEnVivo}
              alCambiarVista={(cambios) =>
                setVistaEnVivo((actual) => ({ ...actual, ...cambios }))
              }
              alEditar={() => {
                if (vistaEnVivo.pestana !== 'anuncios') return editar(activo.id, true)
                irA('anuncios')
                setAnunciosDesdeEnVivo(true)
              }}
            />
          ) : (
            <p className="vacio">
              {servicios.error || 'Selecciona un servicio en el menú Servicios.'}
            </p>
          ))}
        {seccion === 'servicios' && (
          <Servicios
            servicios={servicios}
            editandoId={edicion?.id ?? null}
            desdeEnVivo={edicion?.desdeEnVivo ?? false}
            alEditar={(id) => editar(id, false)}
            alVolver={() => irA(edicion?.desdeEnVivo ? 'envivo' : 'servicios')}
          />
        )}
        {seccion === 'anuncios' && (
          <Anuncios alVolverAEnVivo={anunciosDesdeEnVivo ? () => irA('envivo') : undefined} />
        )}
        {seccion === 'medios' && <Medios />}
        {seccion === 'estilos' && <Estilos fondoActual={control.contenido.fondoId} />}
      </section>

      <section className="vista">
        <h3>Monitor</h3>
        <div className="miniatura">
          <Escena contenido={control.contenido} version="mini" />
        </div>
        <ControlesEnVivo control={control} />
        <TextoEnPantalla control={control} />
        <FondosDelMonitor control={control} />
        <MedioDelMonitor control={control} />
      </section>
    </div>
    </ContextoEnVivo.Provider>
  )
}
