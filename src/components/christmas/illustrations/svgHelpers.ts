import { useId } from 'react'

export interface IllustrationProps {
  className?: string
  /** Accessible name. When omitted the illustration is treated as decorative. */
  title?: string
}

export interface SvgIds {
  /** Instance-unique id for a gradient, filter, clip path or symbol. */
  id: (name: string) => string
  /** `url(#…)` reference to an id created with `id()`. */
  url: (name: string) => string
  /** `#…` reference (for `<use href>`) to an id created with `id()`. */
  href: (name: string) => string
}

export function useSvgIds(prefix: string): SvgIds {
  const base = `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return {
    id: (name) => `${base}-${name}`,
    url: (name) => `url(#${base}-${name})`,
    href: (name) => `#${base}-${name}`,
  }
}

export function svgA11yProps(title: string | undefined, titleId: string) {
  return title
    ? ({ role: 'img', 'aria-labelledby': titleId } as const)
    : ({ 'aria-hidden': true, focusable: 'false' } as const)
}
