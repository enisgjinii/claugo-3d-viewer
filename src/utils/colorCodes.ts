export interface ColorCodes {
  hex: string
  rgb: string
  hsl: string
}

function channel(hex: string, start: number): number {
  return Number.parseInt(hex.slice(start, start + 2), 16)
}

export function colorCodes(swatch: string): ColorCodes {
  const hex = swatch.toUpperCase()
  const red = channel(hex, 1)
  const green = channel(hex, 3)
  const blue = channel(hex, 5)
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (max + min) / 2
  const delta = max - min
  let hue = 0
  let saturation = 0

  if (delta > 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1))
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }

  return {
    hex,
    rgb: `rgb(${red}, ${green}, ${blue})`,
    hsl: `hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`,
  }
}
