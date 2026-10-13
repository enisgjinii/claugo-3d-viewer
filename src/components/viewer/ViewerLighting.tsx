import { ContactShadows } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import * as THREE from 'three'
import { VIEWER } from '../../config/viewer.ts'
import type { ModelFit } from '../../utils/model.ts'

function LocalStudioEnvironment() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const environment = pmrem.fromScene(room, 0.04).texture
    scene.environment = environment
    scene.environmentIntensity = VIEWER.environmentIntensity

    return () => {
      scene.environment = null
      environment.dispose()
      room.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return
        child.geometry.dispose()
        const materials = Array.isArray(child.material) ? child.material : [child.material]
        for (const material of materials) material.dispose()
      })
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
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
        intensity={2.35}
        color="#fff8f1"
        castShadow
        shadow-mapSize-width={isMobile ? 1024 : 2048}
        shadow-mapSize-height={isMobile ? 1024 : 2048}
        shadow-camera-near={span * 0.2}
        shadow-camera-far={span * 16}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[-span * 2.4, span * 1.3, span * 0.4]} intensity={0.55} color="#f4efe8" />
      <directionalLight position={[span * 0.15, span * 1.6, -span * 2.6]} intensity={0.32} color="#ffffff" />
      {fit ? (
        <ContactShadows
          position={[0, floorY, 0]}
          opacity={0.28}
          scale={shadowScale}
          blur={2.4}
          far={shadowFar}
          resolution={isMobile ? 512 : 1024}
          color="#2a241f"
          frames={1}
          smooth
          depthWrite={false}
        />
      ) : null}
    </>
  )
}
