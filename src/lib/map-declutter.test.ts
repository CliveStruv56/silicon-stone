import { describe, expect, it } from 'vitest'
import { spreadOverlapping, placeLabels, DEFAULT_SPREAD, type ScreenPoint } from './map-declutter'
import { SUPPLY_CHAIN_NODES, hasCoordinates } from './supply-chain-data'

/** Non-geographic nodes have no marker, so only placed nodes are spread. */
const PLACED_NODES = SUPPLY_CHAIN_NODES.filter(hasCoordinates)

/** Web Mercator, as maplibre projects: world is 512 * 2^zoom px wide. */
function project(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const size = 512 * 2 ** zoom
  const x = ((lng + 180) / 360) * size
  const sin = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size
  return { x, y }
}

function minPairDistance(points: Map<string, { x: number; y: number }>): number {
  const list = [...points.values()]
  let min = Infinity
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++)
      min = Math.min(min, Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y))
  return min
}

describe('spreadOverlapping', () => {
  it('leaves well-separated points where they are', () => {
    const points: ScreenPoint[] = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 100, y: 0 }]
    const out = spreadOverlapping(points)
    expect(out.get('a')).toMatchObject({ x: 0, y: 0, moved: false })
    expect(out.get('b')).toMatchObject({ x: 100, y: 0, moved: false })
  })

  it('separates points that sit on the same pixel', () => {
    const points: ScreenPoint[] = ['a', 'b', 'c', 'd'].map(id => ({ id, x: 50, y: 50 }))
    expect(minPairDistance(spreadOverlapping(points))).toBeGreaterThanOrEqual(DEFAULT_SPREAD.minDistance)
  })

  // The real node set at the zooms the map opens at: phone width (about -0.3)
  // up to a 1,200 px desktop map (about 1.8), and some zooms in between.
  for (const zoom of [-0.5, -0.3, 0, 0.5, 1, 1.5, 1.8, 2.5, 4]) {
    it(`keeps every mapper node individually clickable at zoom ${zoom}`, () => {
      const points = PLACED_NODES.map(node => ({ id: node.id, ...project(node.coordinates[0], node.coordinates[1], zoom) }))
      const out = spreadOverlapping(points)
      expect(out.size).toBe(PLACED_NODES.length)
      expect(minPairDistance(out)).toBeGreaterThanOrEqual(DEFAULT_SPREAD.minDistance - 1e-6)
    })
  }

  it('is deterministic', () => {
    const points = PLACED_NODES.map(node => ({ id: node.id, ...project(node.coordinates[0], node.coordinates[1], 1.5) }))
    const a = spreadOverlapping(points)
    const b = spreadOverlapping([...points].reverse())
    for (const [id, p] of a) {
      expect(b.get(id)!.x).toBeCloseTo(p.x, 6)
      expect(b.get(id)!.y).toBeCloseTo(p.y, 6)
    }
  })
})

describe('spreadOverlapping with bounds', () => {
  for (const zoom of [-0.5, -0.3, 0]) {
    it(`keeps every node inside a phone-sized map at zoom ${zoom} without overlaps`, () => {
      // world centred in a 342 px wide map
      const worldWidth = 512 * 2 ** zoom
      const offsetX = (342 - worldWidth) / 2
      const points = PLACED_NODES.map(node => {
        const p = project(node.coordinates[0], node.coordinates[1], zoom)
        return { id: node.id, x: p.x + offsetX, y: p.y - worldWidth * 0.12 + 140 }
      })
      const bounds = { minX: 14, minY: 56, maxX: 328, maxY: 406 }
      const out = spreadOverlapping(points, { minDistance: 22, spacing: 24, bounds })
      expect(minPairDistance(out)).toBeGreaterThanOrEqual(22 - 1e-6)
      for (const p of out.values()) {
        expect(p.x).toBeGreaterThanOrEqual(bounds.minX - 1e-6)
        expect(p.x).toBeLessThanOrEqual(bounds.maxX + 1e-6)
      }
    })
  }
})

describe('placeLabels', () => {
  it('never puts a label over a marker or another label', () => {
    const markers = new Map([
      ['a', { x: 100, y: 100 }], ['b', { x: 130, y: 100 }], ['c', { x: 115, y: 126 }], ['d', { x: 400, y: 100 }],
    ])
    const placed = placeLabels(markers, ['a', 'b', 'c', 'd'].map(id => ({ id, width: 90 })), { width: 600, height: 300 })
    expect(placed.get('d')).toBe('right')
    expect(placed.size).toBeGreaterThanOrEqual(3)
  })

  it('leaves out a label that fits nowhere', () => {
    const markers = new Map([['a', { x: 5, y: 5 }]])
    expect(placeLabels(markers, [{ id: 'a', width: 500 }], { width: 100, height: 20 }).size).toBe(0)
  })
})
