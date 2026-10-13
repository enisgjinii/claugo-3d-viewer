import { useEffect, useState } from 'react'
import { CLAUGO_PRODUCT } from '../../config/product.ts'
import { colorCodes, type ColorCodes } from '../../utils/colorCodes.ts'

interface ViewerColorsProps {
  value: string
  onChange: (colorId: string) => void
}

const CODE_ROWS = [
  { key: 'hex', label: 'Hex' },
  { key: 'rgb', label: 'RGB' },
  { key: 'hsl', label: 'HSL' },
] as const

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = value
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.left = '-999px'
    document.body.appendChild(field)
    field.select()
    const copied = document.execCommand('copy')
    field.remove()
    return copied
  }
}

export function ViewerColors({ value, onChange }: ViewerColorsProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [toast, setToast] = useState(0)
  const openColor = CLAUGO_PRODUCT.colors.find((color) => color.id === openId)
  const codes: ColorCodes | null = openColor ? colorCodes(openColor.swatch) : null

  useEffect(() => {
    if (toast === 0) return
    const timer = window.setTimeout(() => setToast(0), 1600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const copyCode = (code: string) => {
    void copyText(code).then((copied) => {
      if (copied) setToast((count) => count + 1)
    })
  }

  return (
    <div
      className="color-bar"
      aria-label="Fabric colours"
      onMouseLeave={() => setOpenId(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpenId(null)
      }}
    >
      {CLAUGO_PRODUCT.colors.map((color) => (
        <button
          key={color.id}
          type="button"
          className="color-swatch"
          style={{ backgroundColor: color.swatch }}
          aria-label={color.label}
          aria-pressed={value === color.id}
          onMouseEnter={() => setOpenId(color.id)}
          onFocus={() => setOpenId(color.id)}
          onClick={() => onChange(color.id)}
        />
      ))}
      {codes ? (
        <div className="color-note" role="group" aria-label={`${openColor?.label ?? 'Colour'} codes`}>
          {CODE_ROWS.map((row) => (
            <button
              key={row.key}
              type="button"
              className="color-note-line"
              aria-label={`Copy ${row.label} ${codes[row.key]}`}
              onClick={() => copyCode(codes[row.key])}
            >
              {codes[row.key]}
            </button>
          ))}
          <p className={toast > 0 ? 'color-toast is-visible' : 'color-toast'} role="status" aria-live="polite">
            {toast > 0 ? 'Copied' : ''}
          </p>
        </div>
      ) : null}
    </div>
  )
}
