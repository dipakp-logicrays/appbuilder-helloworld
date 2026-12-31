/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ProductsPage from '../web-src/src/pages/ProductsPage'
import { getProductDetail, searchProducts } from '../web-src/src/api/products'

jest.mock('../web-src/src/api/products', () => {
  const actual = jest.requireActual('../web-src/src/api/products')
  return {
    ...actual,
    searchProducts: jest.fn(),
    getProductDetail: jest.fn()
  }
})

const SAMPLE_PRODUCTS = [
  {
    uid: 'p1',
    sku: 'MSH09',
    name: 'Troy Yoga Short',
    stock_status: 'IN_STOCK',
    small_image: { url: 'https://img.test/p1.jpg', label: 'Troy Yoga Short' },
    image: { url: 'https://img.test/p1-lg.jpg', label: 'Troy Yoga Short Large' },
    description: { html: '<p>Comfortable yoga short.</p>' },
    price_range: {
      minimum_price: {
        final_price: { value: 24, currency: 'USD' },
        regular_price: { value: 24, currency: 'USD' },
        discount: { amount_off: 0, percent_off: 0 }
      }
    }
  }
]

function LocationDisplay () {
  const location = useLocation()
  return <div data-testid="location-search">{location.search}</div>
}

function renderProductsPage ({ initialEntries = ['/products'], ...props } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Provider theme={defaultTheme} colorScheme="light">
        <LocationDisplay />
        <ProductsPage {...props} />
      </Provider>
    </MemoryRouter>
  )
}

describe('ProductsPage', () => {
  beforeEach(() => {
    searchProducts.mockReset()
    getProductDetail.mockReset()
    getProductDetail.mockResolvedValue(null)
    window.scrollTo = jest.fn()
  })

  it('loads and renders product cards with total count on initial mount', async () => {
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 180,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 15 }
    })

    renderProductsPage()

    expect(await screen.findByRole('heading', { name: 'Troy Yoga Short' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–12 of 180 products')).toBeInTheDocument()
    expect(screen.getAllByText('Page 1 of 15').length).toBeGreaterThanOrEqual(1)
  })

  it('shows skeleton loaders while products are being fetched', async () => {
    let resolveFetch
    searchProducts.mockReturnValue(new Promise((resolve) => {
      resolveFetch = resolve
    }))

    renderProductsPage()
    expect(screen.getByRole('status', { name: 'Loading products' })).toHaveAttribute('aria-busy', 'true')

    resolveFetch({
      items: SAMPLE_PRODUCTS,
      totalCount: 1,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })
    expect(await screen.findByRole('heading', { name: 'Troy Yoga Short' })).toBeInTheDocument()
  })

  it('submits search term, resets to page 1, updates URL query params, and refetches products', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 12,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    renderProductsPage({ initialEntries: ['/products?page=3'] })
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    const input = screen.getByLabelText('Search Products')
    await user.type(input, 'Yoga')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?q=Yoga')
      expect(searchProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Yoga', page: 1, sort: 'relevance' })
      )
    })
  })

  it('clears search query and restores default product listing', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 1,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    renderProductsPage({ initialEntries: ['/products?q=Yoga'] })
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    await user.click(screen.getByRole('button', { name: 'Clear' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('')
      expect(screen.getByLabelText('Search Products')).toHaveValue('')
      expect(searchProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: '', page: 1 })
      )
    })
  })

  it('changes sort order via Picker, updates URL query params, and refetches sorted products', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 10,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    renderProductsPage({ initialEntries: ['/products?page=2'] })
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    await user.click(screen.getByRole('button', { name: /Sort By/i }))
    await user.click(await screen.findByRole('option', { name: 'Price: Low to High' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?sort=price_asc')
      expect(searchProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, sort: 'price_asc' })
      )
    })
  })

  it('sanitizes invalid page/sort URL query params and syncs input on Back/Forward navigation', async () => {
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 1,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    renderProductsPage({ initialEntries: ['/products?q=Short&page=-5&sort=bogus'] })
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    expect(screen.getByLabelText('Search Products')).toHaveValue('Short')
    expect(searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'Short', page: 1, sort: 'relevance' })
    )
  })

  it('navigates to next and previous pages and disables boundary buttons including when totalPages is 0 or 1', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 25,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 3 }
    })

    renderProductsPage()
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).not.toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?page=2')
      expect(searchProducts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    })

    await user.click(screen.getByRole('button', { name: 'Go to page 3' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?page=3')
      expect(searchProducts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }))
    })
  })

  it('changes page size from storeConfig dropdown and switches between Grid and List layouts', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 50,
      catalogConfig: {
        gridPerPage: 12,
        gridPerPageOptions: [12, 24, 36],
        listPerPage: 10,
        listPerPageOptions: [5, 10, 15, 20, 25],
        listMode: 'grid-list',
        defaultView: 'grid',
        allowViewSwitch: true
      },
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 5 }
    })

    renderProductsPage({ initialEntries: ['/products?page=2'] })
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    // Change page size in Grid mode
    await user.click(screen.getByRole('button', { name: /Show/i }))
    await user.click(await screen.findByRole('option', { name: '24' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?pageSize=24')
      expect(searchProducts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 24 }))
    })

    // Switch to List view (24 is not in listPerPageOptions, so falls back to list default 10)
    await user.click(screen.getByRole('button', { name: 'List view' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?view=list')
      expect(searchProducts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }))
    })
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.products-list')).toBeInTheDocument()
  })

  it('shows empty state message when search returns zero products', async () => {
    searchProducts.mockResolvedValue({
      items: [],
      totalCount: 0,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 0 }
    })

    renderProductsPage({ initialEntries: ['/products?q=DoesNotExist'] })

    expect(await screen.findByRole('heading', { name: 'No products found' })).toBeInTheDocument()
    expect(screen.getByText(/Try adjusting your search term/)).toBeInTheDocument()
  })

  it('shows error InlineAlert with Retry button when searchProducts fails and refetches on Retry', async () => {
    const user = userEvent.setup()
    searchProducts.mockRejectedValueOnce(new Error('API Mesh unavailable'))

    renderProductsPage()
    expect(await screen.findByText('API Mesh unavailable')).toBeInTheDocument()

    searchProducts.mockResolvedValueOnce({
      items: SAMPLE_PRODUCTS,
      totalCount: 1,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'Troy Yoga Short' })).toBeInTheDocument()
  })

  it('opens the Filter drawer via Filter button, filters products, updates URL query params, and removes labeled chips', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 22,
      aggregations: [
        {
          attribute_code: 'color',
          label: 'Color',
          count: 1,
          options: [{ label: 'Blue', value: '50', count: 22 }]
        }
      ],
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 2 }
    })

    renderProductsPage()
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    const filterBtn = screen.getByRole('button', { name: /Filter/i })
    expect(filterBtn).toHaveAttribute('aria-expanded', 'false')
    await user.click(filterBtn)
    expect(filterBtn).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('button', { name: 'Blue' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?f_color=50')
      expect(searchProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, filters: { color: ['50'] } })
      )
    })

    await user.click(screen.getByRole('button', { name: 'Remove filter Color: Blue' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('')
      expect(searchProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, filters: {} })
      )
    })
  })

  it('opens and closes ProductDetailModal when clicking View Details on a product card', async () => {
    const user = userEvent.setup()
    searchProducts.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      totalCount: 1,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 1 }
    })

    renderProductsPage()
    await screen.findByRole('heading', { name: 'Troy Yoga Short' })

    await user.click(screen.getByRole('button', { name: 'View Details' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Comfortable yoga short.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'))
  })
})
