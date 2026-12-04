const horas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const dos = (n: number): string => String(n).padStart(2, '0')
const minutos = Array.from({ length: 60 }, (_, n) => dos(n))

interface Props {
  /** HH:MM en 24 horas, que es como se guarda; null = sin hora. */
  valor: string | null
  alCambiar: (valor: string | null) => void
}

/** Hora en formato de 12 horas, sin depender de la configuración de Windows. */
export function SelectorDeHora({ valor, alCambiar }: Props) {
  const enVeinticuatro = valor ? Number(valor.slice(0, 2)) : 0
  const hora = valor ? enVeinticuatro % 12 || 12 : ''
  const minuto = valor ? valor.slice(3) : '00'
  const periodo = enVeinticuatro >= 12 ? 'pm' : 'am'

  const componer = (h: number, m: string, p: string): string =>
    `${dos((h % 12) + (p === 'pm' ? 12 : 0))}:${m}`

  return (
    <div className="selector-hora">
      <span>Hora (opcional)</span>
      <div>
        <select
          aria-label="Hora"
          value={hora}
          onChange={(e) =>
            alCambiar(e.target.value ? componer(Number(e.target.value), minuto, periodo) : null)
          }
        >
          <option value="">Sin hora</option>
          {horas.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <b aria-hidden="true">:</b>
        <select
          aria-label="Minutos"
          value={minuto}
          disabled={!valor}
          onChange={(e) => alCambiar(componer(Number(hora), e.target.value, periodo))}
        >
          {minutos.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          aria-label="a. m. o p. m."
          value={periodo}
          disabled={!valor}
          onChange={(e) => alCambiar(componer(Number(hora), minuto, e.target.value))}
        >
          <option value="am">a. m.</option>
          <option value="pm">p. m.</option>
        </select>
      </div>
    </div>
  )
}
