import gsap from 'gsap'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

const LOGO_SLICES = [0, 1, 2, 3, 4, 5] as const

interface Props {
  ready: boolean
  reducedMotion: boolean
  logoTarget: RefObject<HTMLImageElement | null>
  viewerTarget: RefObject<HTMLDivElement | null>
  onComplete: () => void
}

/** One opening per viewer mount; loading continues behind the brand reveal. */
export function ViewerOpening({ ready, reducedMotion, logoTarget, viewerTarget, onComplete }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const markRef = useRef<HTMLDivElement>(null)
  const [revealed, setRevealed] = useState(false)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const context = gsap.context(() => {
      if (reducedMotion) {
        gsap.set('.opening-slice', { autoAlpha: 1, yPercent: 0 })
        setRevealed(true)
        return
      }
      const reveal = gsap.timeline({ onComplete: () => setRevealed(true) })
      reveal.fromTo('.opening-slice', {
        yPercent: 115,
        rotationX: -65,
        autoAlpha: 0,
        filter: 'blur(8px)',
      }, {
        yPercent: 0,
        rotationX: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: 1.1,
        stagger: 0.065,
        ease: 'expo.out',
      }, 0.15)
      reveal.fromTo(markRef.current, { scale: 0.92 }, { scale: 1, duration: 1.6, ease: 'power3.out' }, 0)
      reveal.to(markRef.current, { scale: 1.035, duration: 0.65, ease: 'sine.inOut' }, 1.45)
    }, root)
    return () => context.revert()
  }, [reducedMotion])

  useLayoutEffect(() => {
    if (!ready || !revealed) return
    const root = rootRef.current
    const mark = markRef.current
    const viewer = viewerTarget.current
    const target = logoTarget.current
    if (!root || !mark || !viewer || !target) return

    const context = gsap.context(() => {
      const timeline = gsap.timeline({ onComplete })
      if (reducedMotion) {
        timeline.to(root, { opacity: 0, duration: 0.15 })
        timeline.set(viewer, { opacity: 1 }, 0)
        return
      }

      // Measure at exit so the destination matches the live responsive header.
      const destination = target.getBoundingClientRect()
      const origin = mark.getBoundingClientRect()
      const x = destination.left + destination.width / 2 - (origin.left + origin.width / 2)
      const y = destination.top + destination.height / 2 - (origin.top + origin.height / 2)
      const scale = destination.width / mark.offsetWidth
      timeline.set(target, { opacity: 0 })
      timeline.to('.opening-curtain', {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 1.15,
        ease: 'power3.inOut',
      }, 0)
      timeline.to('.opening-ink', { filter: 'brightness(0) invert(0)', duration: 0.6, ease: 'power2.inOut' }, 0.1)
      timeline.to(mark, { x, y, scale, duration: 1.15, ease: 'power3.inOut' }, 0)
      timeline.fromTo(viewer, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.35)
      timeline.set(target, { opacity: 1 }, 1.15)
      timeline.set(mark, { opacity: 0 }, 1.15)
    }, root)
    return () => context.revert()
  }, [logoTarget, onComplete, ready, reducedMotion, revealed, viewerTarget])

  return (
    <div ref={rootRef} className="brand-opening" role="status" aria-label="Opening CLAUGO" aria-live="polite">
      <div className="opening-curtain" />
      <div ref={markRef} className="opening-mark" aria-hidden="true">
        <div className="opening-ink">
          {LOGO_SLICES.map((index) => (
            <div key={index} className="opening-slice" style={{ clipPath: `inset(0 ${100 - (index + 1) * 100 / 6}% 0 ${index * 100 / 6}%)` }}>
              <img src="/brand/claugo-logo.webp" alt="" width={321} height={57} draggable={false} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
