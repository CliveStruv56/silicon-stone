'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapGL, { Marker, Source, Layer, NavigationControl } from 'react-map-gl/maplibre'
import type { LayerProps, MapRef } from 'react-map-gl/maplibre'
import type { FeatureCollection, Feature, LineString } from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Maximize2 } from 'lucide-react'
import {
  SUPPLY_CHAIN_NODES,
  scoreNodeForExposure,
  formatScore,
  NODE_COLORS,
  RISK_COLORS,
  hasCoordinates,
  type PlacedNode,
  type SupplyChainNode,
  type ScenarioId,
  type ExposureProfile,
} from '@/lib/supply-chain-data'
import { spreadOverlapping, placeLabels, type LabelPlacement, type SpreadPoint } from '@/lib/map-declutter'

// Free dark basemap from CARTO (no API key required for limited use)
const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'

const connectionLayerStyle: LayerProps = {
  id: 'connections',
  type: 'line',
  paint: {
    'line-color': ['get', 'color'],
    'line-width': ['get', 'width'],
    'line-opacity': ['get', 'opacity'],
  },
}

/** Thin lines from a fanned-out marker back to its true location. */
const leaderLayerStyle: LayerProps = {
  id: 'leaders',
  type: 'line',
  paint: {
    'line-color': '#e7e5e4',
    'line-width': 1,
    'line-opacity': 0.35,
  },
}

/**
 * Bounds of every node in the model (not only the filtered ones), so the
 * opening view always shows the whole chain, East Asia included.
 */
const ALL_NODE_BOUNDS: [[number, number], [number, number]] = (() => {
  const placed = SUPPLY_CHAIN_NODES.filter(hasCoordinates)
  const lngs = placed.map(n => n.coordinates[0])
  const lats = placed.map(n => n.coordinates[1])
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]]
})()

const EMPTY_IDS: string[] = []

/** Room for the fanned rings, the overlays in the corners, and name labels to the right of the East Asia cluster. */
function fitPadding(width: number) {
  return width < 640
    ? { top: 52, bottom: 36, left: 32, right: 32 }
    : { top: 72, bottom: 56, left: 64, right: 190 }
}

interface SupplyChainMapProps {
  connectionsGeoJSON: FeatureCollection<LineString>
  filteredNodes: SupplyChainNode[]
  selectedNode: SupplyChainNode | null
  connectedNodeIds: Set<string>
  exposureProfile: ExposureProfile
  selectedScenarioId: ScenarioId
  /** Nodes that get a visible name label (the run's top ranking). */
  labelledNodeIds?: string[]
  onSelectNode: (node: SupplyChainNode) => void
}

/**
 * The maplibre portion of the supply-chain mapper, split out so the page can
 * load it via next/dynamic (ssr: false) — maplibre-gl is the single heaviest
 * dependency on this route and shouldn't block first paint or hydration.
 *
 * It opens fitted to every node, and fans out markers that would sit on top of
 * each other at the current zoom, so each one can be clicked without panning.
 */
export function SupplyChainMap({
  connectionsGeoJSON,
  filteredNodes,
  selectedNode,
  connectedNodeIds,
  exposureProfile,
  selectedScenarioId,
  labelledNodeIds = EMPTY_IDS,
  onSelectNode,
}: SupplyChainMapProps) {
  const selectedNodeId = selectedNode?.id ?? null
  const mapRef = useRef<MapRef>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const [display, setDisplay] = useState<Map<string, SpreadPoint & { lngLat: [number, number] }>>(new Map())
  const [labelSides, setLabelSides] = useState<Map<string, LabelPlacement>>(new Map())

  // A non-geographic node has no marker: it is reached from the ranking and
  // from the connected-node lists in the panel.
  const placedNodes = useMemo(() => filteredNodes.filter(hasCoordinates), [filteredNodes])

  const recomputeDisplay = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const points = placedNodes.map(node => {
      const p = map.project(node.coordinates)
      return { id: node.id, x: p.x, y: p.y }
    })
    const width = map.getContainer().clientWidth
    const height = map.getContainer().clientHeight
    const narrow = width < 640
    // Keep every marker clear of the edges and of the overlays in the top corners.
    const spread = spreadOverlapping(points, {
      ...(narrow ? { minDistance: 22, spacing: 24 } : { minDistance: 28, spacing: 32 }),
      bounds: { minX: 14, minY: narrow ? 56 : 64, maxX: width - (narrow ? 14 : 52), maxY: height - 14 },
    })
    const next = new Map<string, SpreadPoint & { lngLat: [number, number] }>()
    for (const [id, point] of spread) {
      const ll = map.unproject([point.x, point.y])
      next.set(id, { ...point, lngLat: [ll.lng, ll.lat] })
    }
    // Name labels for the run's top nodes (and the selected one), most
    // important first, each placed where it covers no marker or other label.
    const wanted = [...(selectedNodeId ? [selectedNodeId] : []), ...labelledNodeIds.filter(id => id !== selectedNodeId)]
    const labels = wanted
      .map(id => placedNodes.find(node => node.id === id))
      .filter((node): node is PlacedNode => !!node)
      .map(node => ({ id: node.id, width: node.name.length * 6.8 + 14 }))
    setLabelSides(placeLabels(spread, labels, { width, height }))
    setDisplay(next)
    setMapWidth(width)
  }, [placedNodes, labelledNodeIds, selectedNodeId])

  const fitAll = useCallback((animate: boolean) => {
    const map = mapRef.current
    if (!map) return
    map.fitBounds(ALL_NODE_BOUNDS, { padding: fitPadding(map.getContainer().clientWidth), duration: animate ? 600 : 0 })
  }, [])

  useEffect(() => {
    recomputeDisplay()
  }, [recomputeDisplay])

  const positionOf = useCallback(
    (node: PlacedNode): [number, number] => display.get(node.id)?.lngLat ?? node.coordinates,
    [display]
  )

  // Connection lines run between the displayed marker positions, so they meet
  // the dots the viewer sees.
  const displayedConnections: FeatureCollection<LineString> = useMemo(() => ({
    type: 'FeatureCollection',
    features: connectionsGeoJSON.features.map(feature => {
      const from = display.get(String(feature.properties?.from))?.lngLat
      const to = display.get(String(feature.properties?.to))?.lngLat
      if (!from || !to) return feature
      return { ...feature, geometry: { type: 'LineString', coordinates: [from, to] } }
    }),
  }), [connectionsGeoJSON, display])

  const leaders: FeatureCollection<LineString> = useMemo(() => {
    const features: Feature<LineString>[] = []
    for (const node of placedNodes) {
      const shown = display.get(node.id)
      if (!shown?.moved) continue
      features.push({
        type: 'Feature',
        properties: { id: node.id },
        geometry: { type: 'LineString', coordinates: [node.coordinates, shown.lngLat] },
      })
    }
    return { type: 'FeatureCollection', features }
  }, [placedNodes, display])

  const labelled = useMemo(() => new Set(labelledNodeIds), [labelledNodeIds])
  const showLabels = mapWidth >= 640

  const LABEL_POSITION: Record<LabelPlacement, string> = {
    right: 'left-full top-1/2 -translate-y-1/2 ml-1',
    left: 'right-full top-1/2 -translate-y-1/2 mr-1',
    above: 'bottom-full left-1/2 -translate-x-1/2 mb-1',
    below: 'top-full left-1/2 -translate-x-1/2 mt-1',
  }

  return (
    <MapGL
      ref={mapRef}
      initialViewState={{
        bounds: ALL_NODE_BOUNDS,
        fitBoundsOptions: { padding: { top: 72, bottom: 56, left: 64, right: 190 } },
      }}
      minZoom={-1}
      style={{ width: '100%', height: '100%' }}
      mapStyle={MAP_STYLE}
      attributionControl={false}
      onLoad={() => {
        fitAll(false)
        recomputeDisplay()
      }}
      onZoomEnd={recomputeDisplay}
      onResize={recomputeDisplay}
    >
      <NavigationControl position="top-right" showCompass={false} />

      <button
        type="button"
        onClick={() => fitAll(true)}
        aria-label="Show every node"
        title="Show every node"
        className="absolute right-[10px] top-[82px] z-10 flex h-[29px] w-[29px] items-center justify-center rounded bg-white text-stone-900 shadow"
      >
        <Maximize2 className="h-4 w-4" />
      </button>

      <Source id="leaders" type="geojson" data={leaders}>
        <Layer {...leaderLayerStyle} />
      </Source>

      {/* Connection Lines */}
      <Source id="connections" type="geojson" data={displayedConnections}>
        <Layer {...connectionLayerStyle} />
      </Source>

      {/* Node Markers */}
      {placedNodes.map((node) => {
        const isSelected = selectedNode?.id === node.id
        const isConnected = connectedNodeIds.has(node.id)
        const labelSide = labelSides.get(node.id)
        const isLabelled = labelled.has(node.id) || isSelected
        const nodeExposureScore = scoreNodeForExposure(node, exposureProfile, selectedScenarioId)
        const markerSize = isSelected ? 20 : labelled.has(node.id) ? 16 : 13
        const ringSize = isSelected ? 26 : labelled.has(node.id) ? 22 : 19
        const opacity = selectedNode
          ? (isSelected || isConnected) ? 1 : 0.3
          : 1
        const [lng, lat] = positionOf(node)

        return (
          <Marker
            key={node.id}
            longitude={lng}
            latitude={lat}
            anchor="center"
            style={{ zIndex: isSelected ? 3 : isLabelled ? 2 : 1 }}
            onClick={(e) => {
              e.originalEvent.stopPropagation()
              onSelectNode(node)
            }}
          >
            <div
              role="button"
              aria-label={`${node.name}, exposure ${formatScore(nodeExposureScore)} out of 10`}
              className="relative flex cursor-pointer items-center justify-center transition-opacity duration-300"
              style={{ opacity, width: ringSize, height: ringSize }}
              data-tooltip-id="map-tooltip"
              data-tooltip-content={`${node.name} (${node.type}) · exposure ${formatScore(nodeExposureScore)}/10`}
            >
              {/* Risk ring */}
              <div
                className="absolute inset-0 rounded-full"
                style={{ border: `2px solid ${RISK_COLORS[node.risk]}` }}
              />
              {/* Node type fill */}
              <div
                className="rounded-full border-2 border-white"
                style={{
                  width: markerSize,
                  height: markerSize,
                  backgroundColor: NODE_COLORS[node.type],
                }}
              />
              {/* Selection indicator */}
              {isSelected && (
                <div
                  className="absolute rounded-full border border-white animate-spin"
                  style={{
                    width: 34,
                    height: 34,
                    borderStyle: 'dashed',
                    animationDuration: '8s',
                  }}
                />
              )}
              {showLabels && isLabelled && labelSide && (
                <span
                  className={`pointer-events-none absolute whitespace-nowrap rounded bg-slate-deep/85 px-1.5 py-0.5 text-[12px] font-medium leading-tight text-text-primary ${LABEL_POSITION[labelSide]}`}
                >
                  {node.name}
                </span>
              )}
            </div>
          </Marker>
        )
      })}
    </MapGL>
  )
}
