import { useState } from 'react'
import type { Fondo } from '../../shared/tipos'

const nombresDeColor: Record<string, string> = { cafe: 'Café' }
const nombreColor = (color: string): string =>
  nombresDeColor[color] ?? color.charAt(0).toUpperCase() + color.slice(1)

interface Props {
  fondos: Fondo[]
  sinFiltros?: boolean
  /** Si se indica, cada miniatura muestra una X al pasar el cursor. */
  alEliminar?: (fondo: Fondo) => void
  /** Si se indica, cada miniatura muestra un chulo que la quita de la selección. */
  alDesmarcar?: (fondo: Fondo) => void
  /** Si se indica, cada fondo se puede marcar o desmarcar. */
  seleccion?: {
    ids: string[]
    alCambiar: (fondoId: string, incluido: boolean) => void
  }
  /** Si se indica, al hacer clic en un fondo se proyecta. */
  proyeccion?: {
    enPantalla: string | null
    alProyectar: (fondoId: string) => void
  }
}

export function GaleriaFondos({
  fondos,
  sinFiltros,
  alEliminar,
  alDesmarcar,
  seleccion,
  proyeccion
}: Props) {
  const [color, setColor] = useState('')
  const [tono, setTono] = useState('')
  const [tipo, setTipo] = useState('')
  const [soloMarcados, setSoloMarcados] = useState(false)

  const marcados = new Set(seleccion?.ids)
  const colores = [...new Set(fondos.map((f) => f.color))]
  const visibles = fondos.filter(
    (f) =>
      (!color || f.color === color) &&
      (!tono || f.tono === tono) &&
      (!tipo || (tipo === 'animados') === Boolean(f.animado)) &&
      (!soloMarcados || marcados.has(f.id))
  )

  return (
    <>
      <div className="filtros" hidden={sinFiltros}>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo">
          <option value="">Fijos y animados</option>
          <option value="fijos">Fijos</option>
          <option value="animados">Animados</option>
        </select>
        <select value={color} onChange={(e) => setColor(e.target.value)} aria-label="Color">
          <option value="">Todos los colores</option>
          {colores.map((c) => (
            <option key={c} value={c}>
              {nombreColor(c)}
            </option>
          ))}
        </select>
        <select value={tono} onChange={(e) => setTono(e.target.value)} aria-label="Tono">
          <option value="">Todos los tonos</option>
          <option value="oscuro">Oscuros</option>
          <option value="medio">Medios</option>
          <option value="claro">Claros</option>
        </select>
        {seleccion && (
          <label>
            <input
              type="checkbox"
              checked={soloMarcados}
              onChange={(e) => setSoloMarcados(e.target.checked)}
            />
            Ver solo los elegidos ({fondos.filter((f) => marcados.has(f.id)).length})
          </label>
        )}
        <span>
          {visibles.length} de {fondos.length}
        </span>
      </div>

      <ul className="galeria">
        {visibles.map((fondo) => {
          const titulo = fondo.nombre ?? (fondo.propio ? 'Agregado' : fondo.id)
          const nombre = [
            fondo.animado ? `▶ Video · ${titulo}` : titulo,
            fondo.versiones?.join(', ')
          ]
            .filter(Boolean)
            .join(' · ')
          const imagen = (
            <img
              src={`medios://fondo/mini/${fondo.id}`}
              alt={nombre}
              width={320}
              height={180}
              loading="lazy"
              decoding="async"
            />
          )
          const marcado = marcados.has(fondo.id)
          return (
            <li key={fondo.id}>
              {seleccion ? (
                <button
                  // Puede estar dentro de un formulario: no debe enviarlo.
                  type="button"
                  className={`miniatura-fondo ${marcado ? 'marcado' : ''}`}
                  aria-pressed={marcado}
                  onClick={() => seleccion.alCambiar(fondo.id, !marcado)}
                >
                  {imagen}
                  {marcado && <b>✓</b>}
                </button>
              ) : proyeccion ? (
                <button
                  className={`miniatura-fondo ${proyeccion.enPantalla === fondo.id ? 'en-vivo' : ''}`}
                  aria-current={proyeccion.enPantalla === fondo.id}
                  title="Poner en pantalla"
                  onClick={() => proyeccion.alProyectar(fondo.id)}
                >
                  {imagen}
                </button>
              ) : (
                <div className="miniatura-fondo">{imagen}</div>
              )}
              <span>{nombre}</span>
              {alEliminar && (
                <button
                  className="eliminar-fondo"
                  aria-label={`Eliminar ${nombre}`}
                  title="Eliminar"
                  onClick={() => alEliminar(fondo)}
                >
                  ×
                </button>
              )}
              {alDesmarcar && (
                <button
                  className="chulo chulo-miniatura"
                  aria-label={`Quitar del servicio: ${nombre}`}
                  title="Quitar del servicio"
                  onClick={() => alDesmarcar(fondo)}
                >
                  ✓
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {visibles.length === 0 && <p className="vacio">No hay fondos para mostrar.</p>}
    </>
  )
}
