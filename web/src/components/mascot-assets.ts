// Original PNG dimensions. Optimized WebPs preserve this aspect ratio and use
// widths of 160, 320, and up to 640 px without upscaling the source.
export const mascotAssets = {
  'tabby-celebrating': [448, 491],
  'tabby-loaf': [1254, 1254],
  'tabby-reading': [481, 420],
  'tabby-sitting': [1254, 1254],
  'tabby-sleeping': [487, 388],
  'tabby-waving': [1254, 1254],
  'tuxedo-laptop': [534, 443],
  'tuxedo-sitting': [1254, 1254],
  'tuxedo-stretching': [467, 478],
  'tuxedo-thinking': [417, 509],
  'tuxedo-waving': [1254, 1254],
  'tuxedo-winking': [1254, 1254],
} as const

export type MascotVariant = keyof typeof mascotAssets
export type MascotMotion = 'still' | 'breathe' | 'float' | 'bounce' | 'peek' | 'visit' | 'hop' | 'sway' | 'stretch' | 'slide'

export function mascotForVisit(variants: readonly [MascotVariant, ...MascotVariant[]], key: string) {
  let hash = 0
  for (const character of key) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return key === 'default' ? variants[0] : variants[hash % variants.length]
}
