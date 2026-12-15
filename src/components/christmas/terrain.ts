/** Height of the snowy ground — shared by the terrain mesh and everything placed on it. */
export function terrainHeight(x: number, z: number): number {
  const distance = Math.hypot(x * 0.8, z + 1)
  const plateau = Math.min(1, Math.max(0, (distance - 6) / 8))
  const drifts =
    0.1 * Math.sin(x * 0.33 + z * 0.21) +
    0.07 * Math.sin(x * 0.87 - z * 0.58) * Math.cos(z * 0.37) +
    0.04 * Math.sin(x * 1.9 + z * 1.3)
  const banks = Math.max(0, Math.abs(x) - 12)
  const behind = z < -9 ? -0.05 * (z + 9) * (z + 9) : 0
  const near = z > 8 ? Math.min(0.45, 0.01 * (z - 8) * (z - 8)) : 0
  return drifts * (0.25 + plateau * 0.75) + 0.03 * banks * banks + behind + near
}
