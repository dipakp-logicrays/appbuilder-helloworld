/** @jest-environment jsdom */
import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import BrandLogo from '../web-src/src/components/common/BrandLogo'
import HeroBanner from '../web-src/src/components/common/HeroBanner'
import StockBadge from '../web-src/src/components/common/StockBadge'
import ProductMedia from '../web-src/src/components/common/ProductMedia'
import PaginationBar, { buildPageItems } from '../web-src/src/components/common/PaginationBar'

function renderSpectrum (ui) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      {ui}
    </Provider>
  )
}

describe('Shared common reusable components', () => {
  it('renders BrandLogo with default or custom letter', () => {
    const { rerender } = renderSpectrum(<BrandLogo />)
    expect(screen.getByText('A')).toBeInTheDocument()

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <BrandLogo letter="M" />
      </Provider>
    )
    expect(screen.getByText('M')).toBeInTheDocument()
  })

  it('renders HeroBanner with eyebrow, title, description, and children', () => {
    renderSpectrum(
      <HeroBanner eyebrow="New" title="Catalog" description="Browse items" compact>
        <button type="button">CTA</button>
      </HeroBanner>
    )

    expect(screen.getByText('New')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Catalog' })).toBeInTheDocument()
    expect(screen.getByText('Browse items')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'CTA' })).toBeInTheDocument()
  })

  it('maps StockBadge labels for IN_STOCK, OUT_OF_STOCK, and fallback statuses', () => {
    const { rerender } = renderSpectrum(<StockBadge status="IN_STOCK" />)
    expect(screen.getByText('In Stock')).toBeInTheDocument()

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <StockBadge status="OUT_OF_STOCK" />
      </Provider>
    )
    expect(screen.getByText('Out of Stock')).toBeInTheDocument()

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <StockBadge status={null} />
      </Provider>
    )
    expect(screen.getByText('Unknown')).toBeInTheDocument()
  })

  it('renders ProductMedia image and falls back cleanly on error or missing src', () => {
    const { rerender } = renderSpectrum(<ProductMedia src="https://img.test/a.jpg" alt="Item A" />)
    const img = screen.getByRole('img', { name: 'Item A' })
    fireEvent.error(img)
    expect(screen.getByLabelText('No product image')).toBeInTheDocument()

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <ProductMedia src="https://img.test/b.jpg" alt="Item B" />
      </Provider>
    )
    expect(screen.getByRole('img', { name: 'Item B' })).toHaveAttribute('src', 'https://img.test/b.jpg')
  })

  it('handles PaginationBar boundaries, numbered pages, ellipsis windowing, and page changes', async () => {
    expect(buildPageItems(1, 0)).toEqual([])
    expect(buildPageItems(2, 5)).toEqual([1, 2, 3, 4, 5])
    expect(buildPageItems(6, 15)).toEqual([1, 'ellipsis-1', 5, 6, 7, 'ellipsis-7', 15])
    expect(buildPageItems(2, 15)).toEqual([1, 2, 3, 4, 'ellipsis-4', 15])
    expect(buildPageItems(14, 15)).toEqual([1, 'ellipsis-1', 12, 13, 14, 15])

    const user = userEvent.setup()
    const onPageChange = jest.fn()
    renderSpectrum(<PaginationBar currentPage={2} totalPages={5} onPageChange={onPageChange} />)

    expect(screen.getByText('Page 2 of 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 2, current page' })).toHaveAttribute('aria-current', 'page')
    await user.click(screen.getByRole('button', { name: 'Go to page 4' }))
    expect(onPageChange).toHaveBeenCalledWith(4)
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(onPageChange).toHaveBeenCalledWith(1)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onPageChange).toHaveBeenCalledWith(3)
  })
})
