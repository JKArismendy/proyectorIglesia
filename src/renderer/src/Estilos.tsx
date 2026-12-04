import { useEffect, useState } from 'react'
import {
  estilosOriginales,
  fuentes,
  gruposDeEstilo,
  tamanoMaximo,
  tamanoMinimo,
  type Alineacion,
  type EstiloDeTexto,
  type Estilos as TodosLosEstilos,
  type GrupoDeEstilo,
  type ParteDeEstilo
} from '../../shared/estilos'
import { contenidoVacio } from '../../shared/contenido'
import type { ContenidoEnVivo } from '../../shared/tipos'
import { Escena } from './Escena'
import { Pestanas } from './Pestanas'
import { useFondos } from './useFondos'

/** Texto de ejemplo de cada pestaña. */
const ejemplos: Record<GrupoDeEstilo, Partial<ContenidoEnVivo>> = {
  portada: { clase: 'portada', texto: 'Servicio dominical' },
  canciones: {
    clase: 'cancion',
    texto: 'Aquí se muestra la letra\nde la canción\ntal como saldrá en pantalla'
  },
  versiculos: {
    clase: 'versiculo',
    texto:
      'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree no se pierda, mas tenga vida eterna.',
    pie: 'Juan 3:16'
  },
  anuncios: {
    clase: 'anuncio',
    texto: 'Reunión de jóvenes',
    anuncios: [
      {
        titulo: 'Reunión de jóvenes',
        cuando: 'Sábado, 5 de diciembre, 7:30 p. m.',
        detalle: 'Te esperamos'
      }
    ]
  },
  libre: { clase: 'libre', texto: 'Este es un texto en pantalla' }
}

const interruptores = [
  ['negrita', 'Negrilla'],
  ['cursiva', 'Cursiva'],
  ['subrayado', 'Subrayado'],
  ['mayusculas', 'Mayúsculas'],
  ['sombra', 'Sombra']
] as const

const alineaciones: [Alineacion, string][] = [
  ['left', 'Izquierda'],
  ['center', 'Centro'],
  ['right', 'Derecha']
]

/** Los controles de una parte, por ejemplo la letra de las canciones. */
function Campos({
  estilo,
  alCambiar
}: {
  estilo: EstiloDeTexto
  alCambiar: (cambios: Partial<EstiloDeTexto>) => void
}) {
  // Lo que se va escribiendo, aunque todavía no sea un tamaño válido.
  const [escrito, setEscrito] = useState<string | null>(null)

  return (
    <>
      <div className="campos-estilo">
        <label>
          Tipo de letra
          <select
            value={estilo.fuente}
            onChange={(e) => alCambiar({ fuente: e.target.value as EstiloDeTexto['fuente'] })}
          >
            {fuentes.map((f) => (
              <option key={f.id} value={f.id} style={{ fontFamily: f.familia }}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tamaño
          <input
            type="number"
            min={tamanoMinimo}
            max={tamanoMaximo}
            value={escrito ?? estilo.tamano}
            onChange={(e) => {
              setEscrito(e.target.value)
              const tamano = Number(e.target.value)
              if (tamano >= tamanoMinimo && tamano <= tamanoMaximo) alCambiar({ tamano })
            }}
            onBlur={() => setEscrito(null)}
          />
        </label>
        <label>
          Color
          <input
            type="color"
            value={estilo.color}
            onChange={(e) => alCambiar({ color: e.target.value })}
          />
        </label>
      </div>

      <div className="campos-estilo">
        <div className="grupo-botones">
          {interruptores.map(([propiedad, titulo]) => (
            <button
              key={propiedad}
              aria-pressed={estilo[propiedad]}
              onClick={() => alCambiar({ [propiedad]: !estilo[propiedad] })}
            >
              {titulo}
            </button>
          ))}
        </div>
        <div className="grupo-botones" aria-label="Alineación">
          {alineaciones.map(([alineacion, titulo]) => (
            <button
              key={alineacion}
              aria-pressed={estilo.alineacion === alineacion}
              onClick={() => alCambiar({ alineacion })}
            >
              {titulo}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

/** Estilos generales: se prueban en la vista previa y se aplican al guardar. */
export function Estilos({ fondoActual }: { fondoActual: string | null }) {
  const [guardados, setGuardados] = useState<TodosLosEstilos | null>(null)
  const [borrador, setBorrador] = useState<TodosLosEstilos | null>(null)
  const [grupoId, setGrupoId] = useState<GrupoDeEstilo>('portada')
  const [parteElegida, setParteElegida] = useState<ParteDeEstilo>('portadaTitulo')
  const [error, setError] = useState('')
  const { fondos } = useFondos()

  useEffect(() => {
    window.api
      .obtenerEstilos()
      .then((estilos) => {
        setGuardados(estilos)
        setBorrador(estilos)
      })
      .catch(() => setError('No se pudieron leer los estilos.'))
  }, [])

  const grupo = gruposDeEstilo.find((g) => g.id === grupoId)!
  const partes: readonly (readonly [ParteDeEstilo, string])[] = grupo.partes
  const parte = partes.some(([id]) => id === parteElegida) ? parteElegida : partes[0]![0]
  const hayCambios = JSON.stringify(borrador) !== JSON.stringify(guardados)

  async function guardar() {
    const resultado = await window.api.guardarEstilos(borrador!)
    if (!resultado.ok) return setError(resultado.error)
    setError('')
    setGuardados(borrador)
  }

  function restablecer() {
    setBorrador((actual) => ({
      ...actual!,
      ...Object.fromEntries(partes.map(([id]) => [id, estilosOriginales[id]]))
    }))
  }

  return (
    <>
      <div className="encabezado">
        <h2>Estilos</h2>
        <div className="botones-encabezado">
          <button disabled={!borrador || !hayCambios} onClick={guardar}>
            Guardar
          </button>
          <button className="secundario" disabled={!borrador} onClick={restablecer}>
            Restablecer
          </button>
        </div>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {hayCambios && (
        <p className="ayuda">Hay cambios sin guardar. Se pierden si sales de Estilos.</p>
      )}

      <Pestanas pestanas={gruposDeEstilo} activa={grupoId} alCambiar={setGrupoId} />

      {borrador && (
        <div role="tabpanel">
          {partes.length > 1 && (
            <div className="campos-estilo">
              <div className="grupo-botones" aria-label="Parte que se está cambiando">
                {partes.map(([id, titulo]) => (
                  <button key={id} aria-pressed={id === parte} onClick={() => setParteElegida(id)}>
                    {titulo}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Campos
            key={parte}
            estilo={borrador[parte]}
            alCambiar={(cambios) =>
              setBorrador((actual) => ({
                ...actual!,
                [parte]: { ...actual![parte], ...cambios }
              }))
            }
          />

          <div className="miniatura vista-previa-estilo">
            <Escena
              key={grupoId}
              version="mini"
              estilosDePrueba={borrador}
              contenido={{
                ...contenidoVacio,
                fondoId: fondoActual ?? fondos[0]?.id ?? null,
                ...ejemplos[grupoId]
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}
