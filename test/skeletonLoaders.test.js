/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import {
  AttributeRowsSkeleton,
  CodeResponseSkeleton,
  CountryViewSkeleton,
  FilterSidebarSkeleton,
  InlineMessageSkeleton,
  ProductGridSkeleton,
  SkeletonBlock
} from '../web-src/src/components/common/SkeletonLoaders'

describe('SkeletonLoaders', () => {
  it('renders SkeletonBlock with variant defaults and custom overrides', () => {
    const { container } = render(
      <>
        <SkeletonBlock variant="text" />
        <SkeletonBlock variant="pill" width="90px" />
        <SkeletonBlock variant="circle" />
        <SkeletonBlock variant="rect" height="120px" />
      </>
    )
    const blocks = container.querySelectorAll('.skeleton-block')
    expect(blocks).toHaveLength(4)
    expect(blocks[0]).toHaveStyle({ width: '100%', height: '14px', borderRadius: '6px' })
    expect(blocks[1]).toHaveStyle({ width: '90px', height: '20px', borderRadius: '999px' })
    expect(blocks[2]).toHaveStyle({ width: '36px', height: '36px', borderRadius: '50%' })
    expect(blocks[3]).toHaveStyle({ width: '100%', height: '120px', borderRadius: '10px' })
  })

  it('renders accessible ProductGridSkeleton and FilterSidebarSkeleton status containers', () => {
    const { container } = render(
      <>
        <ProductGridSkeleton count={4} />
        <FilterSidebarSkeleton groups={2} />
      </>
    )
    expect(screen.getByRole('status', { name: 'Loading products' })).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelectorAll('.product-skeleton-card')).toHaveLength(4)
    expect(screen.getByRole('status', { name: 'Loading filters' })).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelectorAll('.filter-skeleton-group')).toHaveLength(2)
  })

  it('renders AttributeRowsSkeleton inside table bodies, CodeResponseSkeleton, and InlineMessageSkeleton', () => {
    const { container } = render(
      <>
        <table>
          <tbody>
            <AttributeRowsSkeleton rows={3} />
          </tbody>
        </table>
        <CodeResponseSkeleton label="Calling Runtime action" />
        <InlineMessageSkeleton label="Submitting newsletter subscription" />
      </>
    )
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(screen.getByRole('status', { name: 'Calling Runtime action' })).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status', { name: 'Submitting newsletter subscription' })).toHaveAttribute('aria-busy', 'true')
  })

  it('renders CountryViewSkeleton with accessible status role for both card and table variants', () => {
    const { rerender, container } = render(<CountryViewSkeleton variant="card" />)
    expect(screen.getByRole('status', { name: 'Loading country details' })).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelectorAll('.country-skeleton-fact')).toHaveLength(6)

    rerender(<CountryViewSkeleton variant="table" rows={4} />)
    expect(screen.getByRole('status', { name: 'Loading countries' })).toHaveAttribute('aria-busy', 'true')
  })
})
