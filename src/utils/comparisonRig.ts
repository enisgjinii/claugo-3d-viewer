import type { RefObject } from 'react'
import type { OrbitControls } from 'three-stdlib'

interface Peer {
  controls: RefObject<OrbitControls | null>
  interrupt: RefObject<(() => void) | null>
}

export function createComparisonRig() {
  const peers = new Map<number, Peer>()
  let leader = 0
  return {
    register(id: number, peer: Peer) {
      peers.set(id, peer)
      return () => { if (peers.get(id) === peer) peers.delete(id) }
    },
    isLeader(id: number) { return leader === id },
    interact(id: number, damping: boolean) {
      leader = id
      peers.forEach((peer, peerId) => {
        peer.interrupt.current?.()
        const controls = peer.controls.current
        if (!controls) return
        controls.enableDamping = peerId === id && damping
        controls.autoRotate = false
      })
    },
    sync(id: number) {
      if (id !== leader) return
      const source = peers.get(id)?.controls.current
      if (!source) return
      peers.forEach((peer, peerId) => {
        const target = peer.controls.current
        if (peerId === id || !target) return
        target.enableDamping = false
        target.autoRotate = false
        target.target.copy(source.target)
        target.object.position.copy(source.object.position)
        target.object.quaternion.copy(source.object.quaternion)
        target.object.up.copy(source.object.up)
        target.update()
      })
    },
  }
}

export type ComparisonRig = ReturnType<typeof createComparisonRig>
