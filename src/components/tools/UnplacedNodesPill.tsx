'use client'

import { useState } from 'react'
import { hasCoordinates, type SupplyChainNode } from '@/lib/supply-chain-data'

/** The nodes that have no marker, in the order they sit in the data. */
export function getUnplacedNodes(nodes: SupplyChainNode[]): SupplyChainNode[] {
  return nodes.filter(node => !hasCoordinates(node))
}

/** How an unplaced node is described in the list: country level, or no single place. */
export function describeUnplaced(node: SupplyChainNode): string {
  return node.placement === 'country' ? `Country level: ${node.country}` : 'No single site'
}

/**
 * A node with no marker (a gas, a software group, a country-level figure) is
 * reached from here, from the top-five ranking and from the lists of connected
 * nodes. The pill sits inside the map frame, bottom left, and opens a short
 * list; each entry selects the node like a click on the map would.
 */
export function UnplacedNodesPill({
  nodes,
  onSelectNode,
}: {
  nodes: SupplyChainNode[]
  onSelectNode: (node: SupplyChainNode) => void
}) {
  const [open, setOpen] = useState(false)
  const unplaced = getUnplacedNodes(nodes)
  if (unplaced.length === 0) return null
  const label = `${unplaced.length} ${unplaced.length === 1 ? 'node' : 'nodes'} not placed on the map`

  return (
    <div className="absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)]">
      {open && (
        <ul
          aria-label="Nodes not placed on the map"
          className="mb-2 w-72 max-w-full space-y-1 rounded-lg border border-border-subtle bg-stone-charcoal/95 p-2 text-xs shadow-lg"
        >
          {unplaced.map(node => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => {
                  onSelectNode(node)
                  setOpen(false)
                }}
                className="flex min-h-[44px] w-full flex-col items-start justify-center rounded-md px-2 py-1 text-left transition-colors hover:bg-stone-teal/20"
              >
                <span className="text-sm font-medium text-text-primary">{node.name}</span>
                <span className="text-text-muted">{describeUnplaced(node)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        className="min-h-[44px] rounded-full border border-border-subtle bg-stone-charcoal/90 px-3 py-2 text-xs text-text-primary transition-colors hover:border-stone-teal/60 sm:min-h-0"
      >
        {label}
      </button>
    </div>
  )
}
