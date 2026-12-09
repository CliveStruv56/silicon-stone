import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SUPPLY_CHAIN_NODES } from '@/lib/supply-chain-data'
import { UnplacedNodesPill, getUnplacedNodes, describeUnplaced } from './UnplacedNodesPill'

describe('unplaced nodes pill', () => {
  it('counts every node with no marker, and says so in the label', () => {
    const unplaced = getUnplacedNodes(SUPPLY_CHAIN_NODES).map(n => n.id).sort()
    expect(unplaced).toEqual(['eda-us', 'gallium-germanium-china', 'hbm-korea', 'neon-gas', 'other-nvidia-substrate-makers', 'rare-earths-china'])
    const html = renderToStaticMarkup(createElement(UnplacedNodesPill, { nodes: SUPPLY_CHAIN_NODES, onSelectNode: () => {} }))
    expect(html).toContain('6 nodes not placed on the map')
  })

  it('shows nothing when every node in view has a marker', () => {
    const placed = SUPPLY_CHAIN_NODES.filter(n => n.coordinates)
    expect(renderToStaticMarkup(createElement(UnplacedNodesPill, { nodes: placed, onSelectNode: () => {} }))).toBe('')
  })

  it('describes a country-level node by its country and any other as having no single site', () => {
    const byId = (id: string) => SUPPLY_CHAIN_NODES.find(n => n.id === id)!
    expect(describeUnplaced(byId('rare-earths-china'))).toBe('Country level: China')
    expect(describeUnplaced(byId('neon-gas'))).toBe('No single site')
  })
})
