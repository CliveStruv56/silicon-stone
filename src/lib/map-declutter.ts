// Screen-space decluttering for map markers.
//
// At the zoom that fits the whole world on screen, nodes a few kilometres
// apart (three TSMC sites in Taiwan, three suppliers in central Tokyo) land on
// the same pixels and only the top one can be clicked. This fans each crowded
// group out on a small ring around its centre, in pixel space, so every marker
// has its own clickable spot. Positions are recomputed whenever the zoom
// changes; the true coordinates are kept for the thin leader lines.

export interface ScreenPoint {
  id: string
  x: number
  y: number
}

export interface SpreadPoint {
  x: number
  y: number
  /** Which side a text label should sit on so it points away from its group. */
  labelSide: 'left' | 'right'
  /** True when the marker was moved off its true position. */
  moved: boolean
}

export interface SpreadOptions {
  /** Markers closer than this (px) are treated as overlapping. */
  minDistance: number
  /** Arc length between neighbours on a ring (px). */
  spacing: number
  /**
   * Optional box (px) every marker must stay inside. A group that would spill
   * over an edge is slid back in as a whole, keeping its shape.
   */
  bounds?: { minX: number; minY: number; maxX: number; maxY: number }
}

export const DEFAULT_SPREAD: SpreadOptions = { minDistance: 26, spacing: 28 }

function find(parent: Map<string, string>, id: string): string {
  let root = id
  while (parent.get(root) !== root) root = parent.get(root)!
  // path compression
  let cur = id
  while (parent.get(cur) !== root) {
    const next = parent.get(cur)!
    parent.set(cur, root)
    cur = next
  }
  return root
}

function union(parent: Map<string, string>, a: string, b: string): boolean {
  const ra = find(parent, a)
  const rb = find(parent, b)
  if (ra === rb) return false
  // deterministic: smaller id becomes the root
  if (ra < rb) parent.set(rb, ra)
  else parent.set(ra, rb)
  return true
}

function layout(points: ScreenPoint[], parent: Map<string, string>, spacing: number, bounds?: SpreadOptions['bounds']): Map<string, SpreadPoint> {
  const groups = new Map<string, ScreenPoint[]>()
  for (const p of points) {
    const root = find(parent, p.id)
    const list = groups.get(root) ?? []
    list.push(p)
    groups.set(root, list)
  }
  const out = new Map<string, SpreadPoint>()
  for (const members of groups.values()) {
    if (members.length === 1) {
      const [p] = members
      const [dx, dy] = shiftInto([p], bounds)
      out.set(p.id, { x: p.x + dx, y: p.y + dy, labelSide: 'right', moved: dx !== 0 || dy !== 0 })
      continue
    }
    const cx = members.reduce((sum, p) => sum + p.x, 0) / members.length
    const cy = members.reduce((sum, p) => sum + p.y, 0) / members.length
    // Radius at which neighbouring markers on the ring sit exactly `spacing` apart.
    const radius = spacing / (2 * Math.sin(Math.PI / members.length))
    // Keep the rough geography: order members by their true bearing from the centre.
    const ordered = [...members].sort((a, b) => {
      const da = Math.atan2(a.y - cy, a.x - cx)
      const db = Math.atan2(b.y - cy, b.x - cx)
      return da - db || a.id.localeCompare(b.id)
    })
    const start = Math.atan2(ordered[0].y - cy, ordered[0].x - cx) || -Math.PI / 2
    const ring = ordered.map((p, i) => {
      const angle = start + (2 * Math.PI * i) / ordered.length
      return { id: p.id, x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) }
    })
    const [dx, dy] = shiftInto(ring, bounds)
    for (const p of ring) {
      out.set(p.id, { x: p.x + dx, y: p.y + dy, labelSide: p.x >= cx ? 'right' : 'left', moved: true })
    }
  }
  return out
}

/** The smallest slide that brings a set of points inside `bounds` (centred if it cannot fit). */
function shiftInto(pts: { x: number; y: number }[], bounds?: SpreadOptions['bounds']): [number, number] {
  if (!bounds) return [0, 0]
  const axis = (lo: number, hi: number, min: number, max: number) => {
    if (hi - lo > max - min) return (min + max) / 2 - (lo + hi) / 2
    if (lo < min) return min - lo
    if (hi > max) return max - hi
    return 0
  }
  const xs = pts.map(p => p.x)
  const ys = pts.map(p => p.y)
  return [
    axis(Math.min(...xs), Math.max(...xs), bounds.minX, bounds.maxX),
    axis(Math.min(...ys), Math.max(...ys), bounds.minY, bounds.maxY),
  ]
}

/**
 * Returns a display position for every point such that no two are closer
 * than `minDistance`, where that is reachable by fanning overlapping groups
 * out on rings. Groups whose rings collide with a neighbour are merged and
 * laid out again, so the result never leaves two markers stacked.
 */
export function spreadOverlapping(points: ScreenPoint[], options: SpreadOptions = DEFAULT_SPREAD): Map<string, SpreadPoint> {
  const { minDistance, spacing, bounds } = options
  const parent = new Map(points.map(p => [p.id, p.id]))

  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y) < minDistance) {
        union(parent, points[i].id, points[j].id)
      }
    }
  }

  let placed = layout(points, parent, spacing, bounds)
  for (let pass = 0; pass < points.length; pass++) {
    let merged = false
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = placed.get(points[i].id)!
        const b = placed.get(points[j].id)!
        if (Math.hypot(a.x - b.x, a.y - b.y) < minDistance && union(parent, points[i].id, points[j].id)) merged = true
      }
    }
    if (!merged) break
    placed = layout(points, parent, spacing, bounds)
  }
  return placed
}

export type LabelPlacement = 'right' | 'left' | 'above' | 'below'

export interface LabelRequest {
  id: string
  /** Estimated label width in px. */
  width: number
}

interface Box { x1: number; y1: number; x2: number; y2: number }

const overlaps = (a: Box, b: Box) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2

/**
 * Greedy label placement: labels are placed in the order given (most
 * important first), each on the first side that hits no marker, no earlier
 * label and no map edge. A label that fits nowhere is left out rather than
 * drawn over another marker; the tooltip and the ranking list still name it.
 */
export function placeLabels(
  markers: Map<string, { x: number; y: number }>,
  labels: LabelRequest[],
  area: { width: number; height: number },
  opts: { markerRadius: number; labelHeight: number; gap: number } = { markerRadius: 12, labelHeight: 18, gap: 4 }
): Map<string, LabelPlacement> {
  const { markerRadius: r, labelHeight: h, gap } = opts
  const obstacles: Box[] = [...markers.values()].map(m => ({ x1: m.x - r, y1: m.y - r, x2: m.x + r, y2: m.y + r }))
  const placed = new Map<string, LabelPlacement>()
  for (const label of labels) {
    const m = markers.get(label.id)
    if (!m) continue
    const w = label.width
    const candidates: [LabelPlacement, Box][] = [
      ['right', { x1: m.x + r + gap, y1: m.y - h / 2, x2: m.x + r + gap + w, y2: m.y + h / 2 }],
      ['left', { x1: m.x - r - gap - w, y1: m.y - h / 2, x2: m.x - r - gap, y2: m.y + h / 2 }],
      ['above', { x1: m.x - w / 2, y1: m.y - r - gap - h, x2: m.x + w / 2, y2: m.y - r - gap }],
      ['below', { x1: m.x - w / 2, y1: m.y + r + gap, x2: m.x + w / 2, y2: m.y + r + gap + h }],
    ]
    for (const [side, box] of candidates) {
      const inside = box.x1 >= 0 && box.y1 >= 0 && box.x2 <= area.width && box.y2 <= area.height
      if (inside && !obstacles.some(o => overlaps(o, box))) {
        placed.set(label.id, side)
        obstacles.push(box)
        break
      }
    }
  }
  return placed
}
