import { useEffect, useState } from 'react'
import type { Biblia, LibroBiblia, Pasaje, Servicio, Versiculo } from '../../shared/tipos'
import { useControlEnVivo } from './controlEnVivo'
import { ElegirFondo } from './ElegirFondo'
import { Tarjetas } from './Tarjetas'

interface Eleccion {
  bibliaId: string
  libro: number | null
  capitulo: number | null
  desde: number | null
  hasta: number | null
}

const sinElegir = { libro: null, capitulo: null, desde: null, hasta: null }

/** «Juan 3», «Juan 3:16», «Juan 3:16-18» o «Juan 3:16 en adelante». */
function referencia(p: Pasaje): string {
  const base = `${p.libroNombre} ${p.capitulo}`
  if (p.desde === null) return base
  if (p.hasta === null) return `${base}:${p.desde} en adelante`
  return p.desde === p.hasta ? `${base}:${p.desde}` : `${base}:${p.desde}-${p.hasta}`
}

const esIgual = (a: Pasaje, b: Pasaje): boolean =>
  a.bibliaId === b.bibliaId &&
  a.libro === b.libro &&
  a.capitulo === b.capitulo &&
  a.desde === b.desde &&
  a.hasta === b.hasta

const numero = (valor: string): number | null => (valor ? Number(valor) : null)

interface Props {
  servicio: Servicio
  error: string
  /** En ENVIVO se proyecta lo guardado; en edición se agrega y se quita. */
  enVivo?: boolean
  pasajeInicial?: string | null
  alAbrir?: (pasajeId: string) => void
  alGuardar: (pasajes: Pasaje[]) => Promise<boolean>
}

export function VersiculosServicio({
  servicio,
  error,
  enVivo = false,
  pasajeInicial = null,
  alAbrir,
  alGuardar
}: Props) {
  const { pasajes } = servicio
  const control = useControlEnVivo()
  const [biblias, setBiblias] = useState<Biblia[] | null>(null)
  // Se abre con el primer pasaje guardado, si lo hay.
  const [eleccion, setEleccion] = useState<Eleccion>(() => {
    const primero = pasajes.find((p) => p.id === pasajeInicial) ?? pasajes[0]
    if (!primero) return { bibliaId: '', ...sinElegir }
    const { bibliaId, libro, capitulo, desde, hasta } = primero
    return { bibliaId, libro, capitulo, desde, hasta }
  })
  const [libros, setLibros] = useState<LibroBiblia[]>([])
  const [versiculos, setVersiculos] = useState<Versiculo[]>([])
  const [errorDeCarga, setErrorDeCarga] = useState('')
  const { bibliaId, libro, capitulo, desde, hasta } = eleccion

  useEffect(() => {
    window.api
      .obtenerBiblias()
      .then((todas) => {
        const utiles = todas.filter((b) => b.consultable)
        setBiblias(utiles)
        setEleccion((actual) =>
          utiles.some((b) => b.id === actual.bibliaId)
            ? actual
            : { bibliaId: utiles[0]?.id ?? '', ...sinElegir }
        )
      })
      .catch(() => setErrorDeCarga('No se pudieron leer las Biblias.'))
  }, [])

  useEffect(() => {
    // Si cambia la elección antes de terminar la carga, se ignora la respuesta vieja.
    let vigente = true
    setLibros([])
    setErrorDeCarga('')
    if (bibliaId) {
      window.api
        .obtenerLibros(bibliaId)
        .then((lista) => vigente && setLibros(lista))
        .catch(() => vigente && setErrorDeCarga('No se pudo abrir esa Biblia.'))
    }
    return () => {
      vigente = false
    }
  }, [bibliaId])

  useEffect(() => {
    let vigente = true
    setVersiculos([])
    if (bibliaId && libro !== null && capitulo !== null) {
      window.api
        .obtenerCapitulo(bibliaId, libro, capitulo)
        .then((lista) => vigente && setVersiculos(lista))
        .catch(() => vigente && setErrorDeCarga('No se pudo leer el capítulo.'))
    }
    return () => {
      vigente = false
    }
  }, [bibliaId, libro, capitulo])

  if (!biblias) {
    return errorDeCarga ? <p className="error">{errorDeCarga}</p> : null
  }
  if (biblias.length === 0) {
    return <p className="vacio">No hay Biblias disponibles. Agrégalas en Medios → Biblias.</p>
  }

  const elegido = libros.find((l) => l.numero === libro)
  const biblia = biblias.find((b) => b.id === bibliaId)
  const visibles = versiculos.filter(
    (v) => (desde === null || v.numero >= desde) && (hasta === null || v.numero <= hasta)
  )
  const actual: Pasaje | null =
    elegido && capitulo !== null
      ? {
          id: crypto.randomUUID(),
          bibliaId,
          libro: elegido.numero,
          libroNombre: elegido.nombre,
          capitulo,
          desde,
          hasta
        }
      : null
  /** Pasaje agregado al servicio que coincide con lo que se está viendo. */
  const guardado = actual ? pasajes.find((p) => esIgual(p, actual)) : undefined
  const fondoDe = (p: Pasaje): string | null =>
    p.fondoId && servicio.fondos.includes(p.fondoId) ? p.fondoId : null
  const fondoId = guardado ? fondoDe(guardado) : null
  // Cada pasaje agregado tiene su propia lista, aunque compartan capítulo.
  const idLista = guardado
    ? `${servicio.id}:pasaje:${guardado.id}`
    : `${servicio.id}:vista:${bibliaId}:${libro}:${capitulo}`
  const diapositivas = elegido
    ? visibles.map((v) => ({
        clave: `${idLista}:${v.numero}`,
        texto: v.texto,
        clase: 'versiculo' as const,
        pie: `${elegido.nombre} ${capitulo}:${v.numero} · ${biblia?.version ?? ''}`,
        fondoId
      }))
    : []

  async function asignarFondo(nuevo: string | null) {
    const cambiados = pasajes.map((p) => (p.id === guardado!.id ? { ...p, fondoId: nuevo } : p))
    // Si el pasaje está en vivo, el cambio se ve de inmediato.
    const enPantalla = enVivo && control.clave?.startsWith(`${idLista}:`)
    if ((await alGuardar(cambiados)) && nuevo && enPantalla) {
      await control.cambiarFondo(nuevo)
    }
  }

  if (enVivo && pasajes.length === 0) {
    return <p className="vacio">Este servicio todavía no tiene versículos.</p>
  }

  return (
    <>
      <div className="selector-pasaje" hidden={enVivo}>
        <label>
          Biblia
          <select
            value={bibliaId}
            onChange={(e) => setEleccion({ bibliaId: e.target.value, ...sinElegir })}
          >
            {biblias.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Libro
          <select
            value={libro ?? ''}
            disabled={libros.length === 0}
            onChange={(e) =>
              setEleccion({ bibliaId, ...sinElegir, libro: numero(e.target.value) })
            }
          >
            <option value="">{libros.length ? 'Elegir' : 'Cargando…'}</option>
            {libros.map((l) => (
              <option key={l.numero} value={l.numero}>
                {l.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Capítulo
          <select
            value={capitulo ?? ''}
            disabled={!elegido}
            onChange={(e) =>
              setEleccion({
                ...eleccion,
                capitulo: numero(e.target.value),
                desde: null,
                hasta: null
              })
            }
          >
            <option value="">Elegir</option>
            {elegido?.capitulos.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Versículo inicial
          <select
            value={desde ?? ''}
            disabled={versiculos.length === 0}
            onChange={(e) => {
              const nuevo = numero(e.target.value)
              const finalValido = nuevo !== null && hasta !== null && hasta >= nuevo
              setEleccion({ ...eleccion, desde: nuevo, hasta: finalValido ? hasta : null })
            }}
          >
            <option value="">Todos</option>
            {versiculos.map((v) => (
              <option key={v.numero} value={v.numero}>
                {v.numero}
              </option>
            ))}
          </select>
        </label>
        <label>
          Versículo final
          <select
            value={hasta ?? ''}
            disabled={desde === null}
            onChange={(e) => setEleccion({ ...eleccion, hasta: numero(e.target.value) })}
          >
            <option value="">Hasta el último</option>
            {versiculos
              .filter((v) => desde !== null && v.numero >= desde)
              .map((v) => (
                <option key={v.numero} value={v.numero}>
                  {v.numero}
                </option>
              ))}
          </select>
        </label>
      </div>

      {(error || errorDeCarga) && (
        <p className="error" role="alert">
          {error || errorDeCarga}
        </p>
      )}

      {!enVivo && (
        <div className="acciones-superiores">
          <button
            disabled={!actual || visibles.length === 0 || guardado !== undefined}
            onClick={() => alGuardar([...pasajes, actual!])}
          >
            {guardado ? 'Ya está en el servicio' : 'Agregar al servicio'}
          </button>
          <span>
            {actual && visibles.length > 0
              ? `${referencia(actual)} · Versículos: ${visibles.length}`
              : 'Elige un libro y un capítulo.'}
          </span>
        </div>
      )}

      {pasajes.length > 0 && (
        <ul className="pasajes" aria-label="Pasajes de este servicio">
          {pasajes.map((p) => (
            <li key={p.id} className={actual && esIgual(p, actual) ? 'activo' : ''}>
              <button
                onClick={() => {
                  setEleccion({
                    bibliaId: p.bibliaId,
                    libro: p.libro,
                    capitulo: p.capitulo,
                    desde: p.desde,
                    hasta: p.hasta
                  })
                  alAbrir?.(p.id)
                }}
              >
                {fondoDe(p) && <img src={`medios://fondo/mini/${fondoDe(p)}`} alt="" />}
                {referencia(p)}
                <small>{biblias.find((b) => b.id === p.bibliaId)?.version}</small>
              </button>
              {!enVivo && (
                <button
                  aria-label={`Quitar ${referencia(p)}`}
                  onClick={() => alGuardar(pasajes.filter((otro) => otro.id !== p.id))}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {guardado ? (
        <ElegirFondo
          titulo={`Fondo de ${referencia(guardado)}`}
          opciones={servicio.fondos}
          elegido={fondoId}
          alElegir={asignarFondo}
        />
      ) : (
        diapositivas.length > 0 && (
          <p className="ayuda">Agrega este pasaje al servicio para elegirle un fondo.</p>
        )
      )}
      <Tarjetas id={idLista} diapositivas={diapositivas} soloVista={!enVivo} />
    </>
  )
}
