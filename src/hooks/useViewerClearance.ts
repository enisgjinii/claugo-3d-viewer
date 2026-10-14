import { useLayoutEffect, useState, type RefObject } from 'react'

/** Measure the actual floating controls, including safe areas and open panels. */
export function useViewerClearance(root: RefObject<HTMLElement | null>, enabled: boolean, revision: string) {
  const [clearance, setClearance] = useState({ top: 0, bottom: 0, height: 0 })
  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const measure = () => {
      const bounds = element.getBoundingClientRect()
      let top = 0, bottom = 0
      if (enabled) {
        for (const node of element.querySelectorAll<HTMLElement>('.top-bar, .color-bar, .side-tools, .tools-extra')) {
          if (!node.getClientRects().length) continue
          top = Math.max(top, node.getBoundingClientRect().bottom - bounds.top + 16)
        }
        for (const node of element.querySelectorAll<HTMLElement>('.viewer-dock, .view-panel')) {
          if (!node.getClientRects().length) continue
          bottom = Math.max(bottom, bounds.bottom - node.getBoundingClientRect().top + 16)
        }
      }
      const next = { top, bottom, height: bounds.height }
      setClearance((current) => current.top === top && current.bottom === bottom && current.height === bounds.height ? current : next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    element.querySelectorAll('.top-bar, .color-bar, .side-tools, .tools-extra, .viewer-dock, .view-panel').forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [enabled, revision, root])
  return clearance
}
