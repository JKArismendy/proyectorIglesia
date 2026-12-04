import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { contenidoVacio } from '../../shared/contenido'
import type {
  BloqueAnuncio,
  ClaseDeTexto,
  ContenidoEnVivo,
  MedioEnPantalla
} from '../../shared/tipos'

export interface Diapositiva {
  /** Identifica la tarjeta para resaltarla cuando está en vivo. */
  clave: string
  texto: string
  clase: ClaseDeTexto
  anuncios?: BloqueAnuncio[]
  pie: string
  /** null = se mantiene el fondo que esté puesto. */
  fondoId: string | null
}

interface Estado {
  contenido: ContenidoEnVivo
  /** Lista por la que se avanza con Anterior y Siguiente. */
  secuencia: { id: string; diapositivas: Diapositiva[] } | null
  clave: string | null
}

const inicial: Estado = { contenido: contenidoVacio, secuencia: null, clave: null }

export function useEnVivo() {
  const [estado, setEstado] = useState(inicial)
  // La referencia evita usar un estado viejo al pulsar teclas muy seguidas.
  const actual = useRef(inicial)

  const aplicar = useCallback(async (nuevo: Estado) => {
    actual.current = nuevo
    setEstado(nuevo)
    await window.api.proyectar(nuevo.contenido)
  }, [])

  const acciones = useMemo(() => {
    const cambiar = (cambios: Partial<ContenidoEnVivo>) =>
      aplicar({ ...actual.current, contenido: { ...actual.current.contenido, ...cambios } })

    function proyectarDiapositiva(id: string, diapositivas: Diapositiva[], indice: number) {
      const diapositiva = diapositivas[indice]
      if (!diapositiva) return Promise.resolve()
      return aplicar({
        secuencia: { id, diapositivas },
        clave: diapositiva.clave,
        contenido: {
          ...contenidoVacio,
          texto: diapositiva.texto,
          clase: diapositiva.clase,
          anuncios: diapositiva.anuncios,
          pie: diapositiva.pie,
          fondoId: diapositiva.fondoId ?? actual.current.contenido.fondoId
        }
      })
    }

    return {
      proyectarDiapositiva,
      /** Muestra algo que no pertenece a una lista, como la portada. */
      mostrar: (contenido: ContenidoEnVivo) =>
        aplicar({ contenido, secuencia: null, clave: null }),
      mover(paso: number) {
        const { secuencia, clave } = actual.current
        if (!secuencia) return
        const posicion = secuencia.diapositivas.findIndex((d) => d.clave === clave)
        return proyectarDiapositiva(secuencia.id, secuencia.diapositivas, posicion + paso)
      },
      /** Actualiza la lista en uso sin cambiar lo que se ve. */
      sincronizar(id: string, diapositivas: Diapositiva[]) {
        const { secuencia } = actual.current
        if (secuencia?.id !== id) return
        // Si la tarjeta en vivo ya no existe en la lista nueva (por ejemplo, al
        // cambiar las líneas por tarjeta), se sigue con la anterior hasta que se
        // haga clic en otra.
        if (!diapositivas.some((d) => d.clave === actual.current.clave)) return
        actual.current = { ...actual.current, secuencia: { id, diapositivas } }
        setEstado(actual.current)
      },
      /** Nombre del servicio al pulsar ENVIVO; el fondo se conserva. */
      mostrarNombreDeServicio: (nombre: string) =>
        aplicar({
          secuencia: null,
          clave: null,
          contenido: {
            ...contenidoVacio,
            texto: nombre,
            clase: 'portada',
            fondoId: actual.current.contenido.fondoId
          }
        }),
      escribirTexto: (texto: string) =>
        aplicar({
          secuencia: null,
          clave: null,
          contenido: { ...contenidoVacio, texto, fondoId: actual.current.contenido.fondoId }
        }),
      /**
       * Si la lista está en vivo, la reemplaza y muestra enseguida la tarjeta
       * indicada, sin quitar la pantalla negra, el logo ni «Quitar texto».
       */
      reubicar(id: string, diapositivas: Diapositiva[], posicion: (clave: string) => number) {
        const { secuencia, clave, contenido } = actual.current
        if (secuencia?.id !== id || !clave) return
        const nueva = diapositivas[posicion(clave)]
        if (!nueva) return
        return aplicar({
          secuencia: { id, diapositivas },
          clave: nueva.clave,
          contenido: {
            ...contenido,
            texto: nueva.texto,
            pie: nueva.pie,
            fondoId: nueva.fondoId ?? contenido.fondoId
          }
        })
      },
      /** Deja de usar un fondo que se acaba de eliminar. */
      olvidarFondo(fondoId: string) {
        const { secuencia, contenido } = actual.current
        const sinEl = <T extends { fondoId: string | null }>(cosa: T): T =>
          cosa.fondoId === fondoId ? { ...cosa, fondoId: null } : cosa
        const nuevo = {
          ...actual.current,
          contenido: sinEl(contenido),
          secuencia: secuencia && {
            ...secuencia,
            diapositivas: secuencia.diapositivas.map(sinEl)
          }
        }
        if (contenido.fondoId === fondoId) return aplicar(nuevo)
        actual.current = nuevo
        setEstado(nuevo)
      },
      /** Cambia el fondo sin alterar el texto ni los controles activos. */
      cambiarFondo: (fondoId: string) => cambiar({ fondoId }),
      /** Como cambiarFondo, pero retira el video o imagen que lo taparía. */
      ponerFondo: (fondoId: string) => cambiar({ fondoId, medio: undefined }),
      /** Conserva debajo el fondo y el texto, para volver a ellos al quitarlo. */
      mostrarMedio: (medio: MedioEnPantalla) => cambiar({ medio, negro: false, logo: null }),
      quitarMedio: () => cambiar({ medio: undefined }),
      /** Pausa, volumen o regreso al inicio del video en pantalla. */
      ajustarMedio(cambios: Partial<MedioEnPantalla>) {
        const { medio } = actual.current.contenido
        if (medio) return cambiar({ medio: { ...medio, ...cambios } })
      },
      alternarSinTexto: () => cambiar({ sinTexto: !actual.current.contenido.sinTexto }),
      alternarNegro: () => cambiar({ negro: !actual.current.contenido.negro, logo: null }),
      async alternarLogo() {
        if (actual.current.contenido.logo) return cambiar({ logo: null })
        const [version, video, iglesia] = await Promise.all([
          window.api.obtenerLogo(),
          window.api.obtenerVideoDelLogo(),
          window.api.obtenerIglesia()
        ])
        return cambiar({ negro: false, logo: { version, nombre: iglesia.nombre, video } })
      }
    }
  }, [aplicar])

  return useMemo(() => ({ ...estado, ...acciones }), [estado, acciones])
}

export type ControlEnVivo = ReturnType<typeof useEnVivo>

export const ContextoEnVivo = createContext<ControlEnVivo | null>(null)

export const useControlEnVivo = (): ControlEnVivo => useContext(ContextoEnVivo)!
