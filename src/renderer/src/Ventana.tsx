import { useEffect, useRef, type ReactNode } from 'react'

/** Ventana emergente sobre el Panel. Se cierra también con Esc. */
export function Ventana({ alCerrar, children }: { alCerrar: () => void; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal()
  }, [])

  return (
    <dialog ref={dialogo} className="configuracion ventana" onClose={alCerrar}>
      {children}
    </dialog>
  )
}
