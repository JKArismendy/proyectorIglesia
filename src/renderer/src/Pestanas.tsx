interface Props<T extends string> {
  pestanas: readonly { id: T; titulo: string }[]
  activa: T
  alCambiar: (id: T) => void
}

export function Pestanas<T extends string>({ pestanas, activa, alCambiar }: Props<T>) {
  return (
    <div className="pestanas" role="tablist">
      {pestanas.map(({ id, titulo }) => (
        <button
          key={id}
          role="tab"
          aria-selected={id === activa}
          className={id === activa ? 'activa' : ''}
          onClick={() => alCambiar(id)}
        >
          {titulo}
        </button>
      ))}
    </div>
  )
}
