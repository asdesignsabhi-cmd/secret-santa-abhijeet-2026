import type { Layout, StageId } from '../../types'

export interface CameraPose {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
  /** World-space half-width that must stay in frame; the camera backs away on narrow screens. */
  fitWidth?: number
}

type PoseSet = Record<Layout, CameraPose>

/** Where the camera stands for every stop on the journey. */
export const cameraPoses: Record<StageId, PoseSet> = {
  landing: {
    wide: { position: [0, 7.2, 24], target: [0, 5.2, 0], fov: 30 },
    compact: { position: [0, 7.4, 28], target: [0, 5.5, -2], fov: 42 },
  },
  village: {
    wide: { position: [0, 11, 26], target: [0, 1.5, -2], fov: 36, fitWidth: 12.6 },
    compact: { position: [0, 15, 23], target: [0, 0.6, -4.5], fov: 50 },
  },
  identify: {
    wide: { position: [3.0, 5.0, 5.4], target: [3.15, 2.25, -2.0], fov: 36 },
    compact: { position: [2.35, 6.2, 9.4], target: [2.35, 3.4, -1.6], fov: 50 },
  },
  chamber: {
    wide: { position: [0, 2.6, 8.2], target: [0, 2.3, 0], fov: 36 },
    compact: { position: [0, 2.6, 11], target: [0, 2.1, 0], fov: 46 },
  },
  reveal: {
    wide: { position: [0, 2.9, 6.4], target: [0, 3.9, -1], fov: 38 },
    compact: { position: [0, 3.1, 8.4], target: [0, 4.3, -1], fov: 50 },
  },
  workshop: {
    wide: { position: [0, 1.75, 7.6], target: [0, 1.65, 0], fov: 38 },
    compact: { position: [0, 1.9, 9.2], target: [0, 1.9, 0], fov: 52 },
  },
  finale: {
    wide: { position: [0, 15.5, 31], target: [0, 3.2, -3], fov: 32 },
    compact: { position: [0, 19, 38], target: [0, 4.2, -4], fov: 44 },
  },
  'post-office': {
    wide: { position: [5.6, 3.4, 6.6], target: [8.3, 1.75, -0.9], fov: 40 },
    compact: { position: [3.2, 5.2, -1.2], target: [3.2, 1.9, -8.9], fov: 50 },
  },
  celebration: {
    wide: { position: [-3.6, 3.6, 8.2], target: [-2.4, 2.8, -2.0], fov: 38 },
    compact: { position: [-2.45, 4.8, 6.4], target: [-2.45, 3.0, -3.0], fov: 52 },
  },
  'how-it-works': {
    wide: { position: [1.4, 2.3, 12.5], target: [-0.6, 2.2, 0], fov: 36 },
    compact: { position: [0, 3.2, 14], target: [0, 2.6, 0], fov: 50 },
  },
  participants: {
    wide: { position: [-2, 6.5, 20], target: [0, 3.4, 0], fov: 34 },
    compact: { position: [0, 7.5, 24], target: [0, 3.8, -2], fov: 48 },
  },
  admin: {
    wide: { position: [0, 12, 36], target: [0, 7, 0], fov: 30 },
    compact: { position: [0, 12, 40], target: [0, 7.5, -2], fov: 42 },
  },
}

/** The opening shot the landing camera glides in from. */
export const introPose: PoseSet = {
  wide: { position: [0, 12, 36], target: [0, 7, 0], fov: 30 },
  compact: { position: [0, 12, 40], target: [0, 7.5, -2], fov: 42 },
}
