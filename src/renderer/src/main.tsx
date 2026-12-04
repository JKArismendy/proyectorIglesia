import { createRoot } from 'react-dom/client'
import { App } from './App'
import { EnVivo } from './EnVivo'
import './estilos.css'
import './fuentes'

const esEnVivo = window.location.hash === '#envivo'
document.body.classList.toggle('envivo', esEnVivo)

createRoot(document.getElementById('raiz')!).render(esEnVivo ? <EnVivo /> : <App />)
