const RING_RADIUS = 300
const CENTER_X = 0
const CENTER_Y = 0

export interface Position {
  x: number
  y: number
}

export function calculateRadialPositions(
  parentX: number,
  parentY: number,
  childCount: number,
  radius: number = RING_RADIUS
): Position[] {
  if (childCount === 0) return []
  if (childCount === 1) {
    return [{ x: parentX, y: parentY - radius }]
  }

  const positions: Position[] = []
  const startAngle = -Math.PI / 2
  const angleStep = (2 * Math.PI) / childCount

  for (let i = 0; i < childCount; i++) {
    const angle = startAngle + i * angleStep
    positions.push({
      x: parentX + Math.cos(angle) * radius,
      y: parentY + Math.sin(angle) * radius
    })
  }

  return positions
}

export function getCenterPosition(): Position {
  return { x: CENTER_X, y: CENTER_Y }
}
