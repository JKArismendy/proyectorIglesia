import { useEffect, useState } from 'react'
import type { Fondo, ResultadoImportacion } from '../../shared/tipos'
import { ConfirmarEliminar } from './ConfirmarEliminar'
import { useControlEnVivo } from './controlEnVivo'
import { Biblias } from './Biblias'
import { Canciones } from './Canciones'
import { GaleriaFondos } from './GaleriaFondos'
import { Pestanas } from './Pestanas'
import { revisarVideo } from './revisarVideo'
import { useFondos } from './useFondos'

const pestanas = [
  { id: 'fondos', titulo: 'Fondos' },
  { id: 'canciones', titulo: 'Canciones' },
  { id: 'biblias', titulo: 'Biblias' }
] as const

function resumen({ agregados, actualizados, fallidos, avisos }: ResultadoImportacion): string {
  return [
    agregados && `Fondos agregados: ${agregados}.`,
    actualizados && `Fondos actualizados: ${actualizados}.`,
    fallidos.length &&
      `No se pudieron usar: ${fallidos.join(', ')}. Los videos deben ser MP4 compatibles (H.264).`,
    ...avisos
  ]
    .filter(Boolean)
    .join(' ')
}

function MediosFondos() {
  const { fondos, errorDeCarga, recargar } = useFondos()
  const [mensaje, setMensaje] = useState('')
  const [agregando, setAgregando] = useState(false)
  const [porEliminar, setPorEliminar] = useState<{ fondo: Fondo; usos: number } | null>(null)
  const [errorAlEliminar, setErrorAlEliminar] = useState('')
  const control = useControlEnVivo()
  const [ocultos, setOcultos] = useState(0)

  // Se vuelve a contar cada vez que cambia la lista.
  useEffect(() => {
    window.api.contarFondosOcultos().then(setOcultos)
  }, [fondos])

  async function restaurar() {
    const resultado = await window.api.restaurarFondos()
    setMensaje(resultado.ok ? 'Fondos incluidos restaurados.' : resultado.error)
    await recargar()
  }

  async function pedirEliminar(fondo: Fondo) {
    const { servicios } = await window.api.obtenerServicios()
    setErrorAlEliminar('')
    setPorEliminar({ fondo, usos: servicios.filter((s) => s.fondos.includes(fondo.id)).length })
  }

  async function eliminar(id: string) {
    const resultado = await window.api.eliminarFondo(id)
    if (!resultado.ok) return setErrorAlEliminar(resultado.error)
    await control.olvidarFondo(id)
    setPorEliminar(null)
    setMensaje('Fondo eliminado.')
    await recargar()
  }

  async function agregar() {
    setAgregando(true)
    setMensaje('')
    try {
      const { total, videos } = await window.api.elegirFondos()
      if (total === 0) return
      setMensaje('Agregando…')
      // De uno en uno, para no exigirle demasiado al equipo.
      const revisiones = []
      for (const { ficha } of videos) revisiones.push(await revisarVideo(ficha))
      setMensaje(resumen(await window.api.confirmarFondos(revisiones)))
      await recargar()
    } catch {
      setMensaje('No se pudieron agregar los fondos.')
    } finally {
      setAgregando(false)
    }
  }

  return (
    <>
      <div className="acciones-superiores">
        <button onClick={agregar} disabled={agregando}>
          Agregar fondos
        </button>
        {ocultos > 0 && (
          <button className="secundario" onClick={restaurar}>
            Restaurar fondos incluidos ({ocultos})
          </button>
        )}
        <span role="status">{errorDeCarga || mensaje}</span>
      </div>
      <p className="ayuda">
        Imágenes (JPG, PNG) y videos (MP4). Se usan tal como los subes. Si tienes varias
        resoluciones, ponles el mismo nombre terminado en <b>-720p</b>, <b>-1080p</b>,{' '}
        <b>-2k</b> o <b>-4k</b>. Ejemplo: mar-1080p.mp4 y mar-4k.mp4.
      </p>
      <GaleriaFondos fondos={fondos} alEliminar={pedirEliminar} />
      {porEliminar && (
        <ConfirmarEliminar
          titulo="Eliminar fondo"
          mensaje={`¿Eliminar «${porEliminar.fondo.nombre ?? porEliminar.fondo.id}»? ${
            porEliminar.fondo.propio
              ? 'Se borra de la app con todas sus resoluciones. Tus archivos originales no se tocan.'
              : 'Viene con la app: dejará de aparecer y podrás recuperarlo con «Restaurar fondos incluidos».'
          } Servicios que lo usan: ${porEliminar.usos}.`}
          error={errorAlEliminar}
          alConfirmar={() => eliminar(porEliminar.fondo.id)}
          alCancelar={() => setPorEliminar(null)}
        />
      )}
    </>
  )
}

export function Medios() {
  const [activa, setActiva] = useState<(typeof pestanas)[number]['id']>('fondos')

  return (
    <>
      <div className="encabezado">
        <h2>Medios</h2>
      </div>
      <Pestanas pestanas={pestanas} activa={activa} alCambiar={setActiva} />
      <div role="tabpanel">
        {activa === 'fondos' && <MediosFondos />}
        {activa === 'canciones' && <Canciones />}
        {activa === 'biblias' && <Biblias />}
      </div>
    </>
  )
}
