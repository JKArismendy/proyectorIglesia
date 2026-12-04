import { useState } from 'react'
import { Acceso } from './Acceso'
import { Panel } from './Panel'

export function App() {
  const [sesionIniciada, setSesionIniciada] = useState(false)

  if (!sesionIniciada) return <Acceso alEntrar={() => setSesionIniciada(true)} />

  return (
    <Panel
      alSalir={async () => {
        await window.api.cerrarSesion()
        setSesionIniciada(false)
      }}
    />
  )
}
