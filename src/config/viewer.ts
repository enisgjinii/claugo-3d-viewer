/**
 * Studio framing and rendering limits. Camera coordinates are derived from
 * the measured model; these values only describe the editorial constraints.
 */
export const VIEWER = {
  fov: 28,
  dpr: [1, 2] as const,
  desktopMargin: 0.98,
  mobileMargin: 0.76,
  dampingFactor: 0.085,
  rotateSpeed: 0.72,
  zoomSpeed: 0.65,
  polarMin: 0.3,
  polarMax: 1.45,
  easeInMs: 900,
  exposure: 1,
  environmentIntensity: 0.65,
  dracoDecoderPath: '/draco/',
  /** Yaw applied after centering. 0 keeps the authored forward axis. */
  modelYaw: 0,
  background: '#f3f0ea',
  minDistanceFactor: 1.02,
  maxDistanceFactor: 2.2,
} as const
