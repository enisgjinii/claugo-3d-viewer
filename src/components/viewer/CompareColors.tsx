import { CLAUGO_PRODUCT } from '../../config/product.ts'

interface Props {
  pane: 'left' | 'right'
  value: string
  onChange: (color: string) => void
}

export function CompareColors({ pane, value, onChange }: Props) {
  const selected = CLAUGO_PRODUCT.colors.find((color) => color.id === value)
  return (
    <div className="compare-colors" role="group" aria-label={`${pane === 'left' ? 'Left' : 'Right'} comparison color`}>
      <span className="compare-color-name">{selected?.label}</span>
      {CLAUGO_PRODUCT.colors.map((color) => (
        <button key={color.id} type="button" aria-label={color.label} title={color.label} aria-pressed={value === color.id} onClick={() => onChange(color.id)}>
          <span style={{ backgroundColor: color.swatch }} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
