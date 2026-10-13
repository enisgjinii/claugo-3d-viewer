import { useEffect, useState } from 'react'

const MOBILE_QUERY = '(max-width: 820px)'
const MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export interface ResponsiveViewer {
  isMobile: boolean
  reducedMotion: boolean
}

function readMatcher(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(query).matches
}

export function useResponsiveViewer(): ResponsiveViewer {
  const [isMobile, setIsMobile] = useState(() => readMatcher(MOBILE_QUERY))
  const [reducedMotion, setReducedMotion] = useState(() => readMatcher(MOTION_QUERY))

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE_QUERY)
    const motion = window.matchMedia(MOTION_QUERY)
    const onMobile = () => setIsMobile(mobile.matches)
    const onMotion = () => setReducedMotion(motion.matches)
    mobile.addEventListener('change', onMobile)
    motion.addEventListener('change', onMotion)
    onMobile()
    onMotion()
    return () => {
      mobile.removeEventListener('change', onMobile)
      motion.removeEventListener('change', onMotion)
    }
  }, [])

  return { isMobile, reducedMotion }
}
