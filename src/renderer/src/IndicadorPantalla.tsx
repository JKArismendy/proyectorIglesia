import { useEffect, useState } from 'react'
import type { EstadoPantallas } from '../../shared/tipos'

const esMac = navigator.userAgent.includes('Macintosh')

export function IndicadorPantalla() {
  const [estado, setEstado] = useState<EstadoPantallas>({ disponibles: [], proyectandoEn: null })
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const cancelar = window.api.alCambiarPantallas(setEstado)
    window.api.obtenerPantallas().then(setEstado)
    return cancelar
  }, [])

  const { disponibles, proyectandoEn } = estado
  const conectada = disponibles.length > 0
  const proyectando = proyectandoEn !== null

  async function proyectarEn(id: number) {
    const resultado = await window.api.abrirEnVivo(id)
    setError(resultado.ok ? '' : resultado.error)
  }

  function alPulsar() {
    const abrir = !abierto
    setAbierto(abrir)
    setError('')
    // Con una sola segunda pantalla, el clic abre EnVivo directamente.
    if (abrir && !proyectando && disponibles.length === 1) proyectarEn(disponibles[0].id)
  }

  const textoEstado = proyectando
    ? 'Proyectando'
    : conectada
      ? 'Segunda pantalla conectada'
      : 'Sin segunda pantalla'

  return (
    <div className="indicador">
      {abierto && (
        <div className="indicador-detalle">
          {conectada ? (
            <ul>
              {disponibles.map((pantalla) => (
                <li key={pantalla.id}>
                  <strong>{pantalla.nombre}</strong>
                  <span>
                    {pantalla.ancho} × {pantalla.alto}
                    {pantalla.principal ? ' · principal' : ''}
                  </span>
                  {pantalla.id === proyectandoEn ? (
                    <button className="secundario" onClick={() => window.api.cerrarEnVivo()}>
                      Cerrar EnVivo
                    </button>
                  ) : (
                    <button onClick={() => proyectarEn(pantalla.id)}>Proyectar aquí</button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No se detecta otra pantalla. Conéctala y {esMac ? 'en Ajustes del Sistema → Pantallas, elige' : 'en Windows pulsa'}{' '}
              {!esMac && (<><kbd>Win</kbd> +{' '}<kbd>P</kbd> y elige </>)}<strong>Extender</strong>. El modo Duplicar no funciona.
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}

      <button className="indicador-boton" onClick={alPulsar} aria-expanded={abierto}>
        <span className={`punto ${proyectando ? 'vivo' : conectada ? 'listo' : ''}`} />
        {textoEstado}
      </button>
    </div>
  )
}
