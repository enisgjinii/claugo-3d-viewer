import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { VIEWER } from '../../config/viewer.ts'
import type { ModelFit } from '../../utils/model.ts'

function ShadowWarmup() {
  const remaining = useRef(90)
  const invalidate = useThree((state) => state.invalidate)
  useFrame(() => {
    if (remaining.current-- > 0) invalidate()
  })
  return null
}

function LocalStudioEnvironment() {
  return (
    <Environment resolution={512} frames={1} environmentIntensity={VIEWER.environmentIntensity}>
      <Lightformer intensity={6} color="#fff4e7" position={[-4, 3, 5]} rotation={[0, Math.PI * 0.75, 0]} scale={[4, 6, 1]} />
      <Lightformer intensity={4} color="#edf3ff" position={[4, 2, 3]} rotation={[0, -Math.PI * 0.75, 0]} scale={[2, 5, 1]} />
      <Lightformer intensity={5} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[5, 3, 1]} />
      <Lightformer intensity={1.5} position={[0, 2, -4]} rotation={[0, 0, 0]} scale={[3, 4, 1]} />
    </Environment>
  )
}

interface ViewerLightingProps {
  fit: ModelFit | null
  isMobile: boolean
}

export function ViewerLighting({ fit, isMobile }: ViewerLightingProps) {
  const span = Math.max(fit?.size.x ?? 1, fit?.size.y ?? 1, fit?.size.z ?? 1, 1)
  const shadowExtent = span * 2.4
  const floorY = fit ? -fit.size.y / 2 - fit.size.y * 0.004 : -0.5
  const shadowScale = fit ? Math.max(fit.size.x, fit.size.z) * 2.6 : 8
  const shadowFar = fit ? fit.size.y * 1.35 : 4

  const keyPosition = useMemo<[number, number, number]>(() => [span * 1.7, span * 3.4, span * 2.1], [span])

  return (
    <>
      <LocalStudioEnvironment />
      <hemisphereLight color="#f6f2eb" groundColor="#cfc3b4" intensity={0.42} />
      <ambientLight intensity={0.12} />
      <directionalLight
        position={keyPosition}
        intensity={1.65}
        color="#fff8f1"
        castShadow
        shadow-mapSize-width={isMobile ? 2048 : 4096}
        shadow-mapSize-height={isMobile ? 2048 : 4096}
        shadow-camera-near={span * 0.2}
        shadow-camera-far={span * 16}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[-span * 2.4, span * 1.3, span * 0.4]} intensity={0.7} color="#f4efe8" />
      <directionalLight position={[span * 0.15, span * 1.6, -span * 2.6]} intensity={0.65} color="#ffffff" />
      {fit ? (
        <>
        <ShadowWarmup />
        <ContactShadows
          position={[0, floorY, 0]}
          opacity={0.32}
          scale={shadowScale}
          blur={1.8}
          far={shadowFar}
          resolution={isMobile ? 1024 : 2048}
          color="#2a241f"
          frames={90}
          smooth
          depthWrite={false}
        />
        </>
      ) : null}
    </>
  )
}
