/** @jest-environment jsdom */
import React from 'react'
import { fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ProductCard from '../web-src/src/components/ProductCard'
import ProductDetailModal from '../web-src/src/components/ProductDetailModal'

const BASE_PRODUCT = {
  uid: '1',
  sku: 'MSH09',
  name: 'Helios EverCool&trade; Short',
  stock_status: 'IN_STOCK',
  small_image: { url: 'https://img.test/short-sm.jpg', label: 'Short' },
  image: { url: 'https://img.test/short-lg.jpg', label: 'Short Large' },
  short_description: { html: '<p>Short blurb</p>' },
  description: { html: '<p>Full &bull; breathable fabric.</p>' },
  price_range: {
    minimum_price: {
      final_price: { value: 24, currency: 'USD' },
      regular_price: { value: 24, currency: 'USD' },
      discount: { amount_off: 0, percent_off: 0 }
    }
  }
}

function renderSpectrum (ui) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      {ui}
    </Provider>
  )
}

describe('ProductCard and ProductDetailModal', () => {
  it('renders ProductCard with image, decoded name, SKU, formatted price, and IN_STOCK badge', () => {
    renderSpectrum(<ProductCard product={BASE_PRODUCT} onSelectProduct={jest.fn()} />)

    expect(screen.getByRole('img', { name: 'Short' })).toHaveAttribute('src', 'https://img.test/short-sm.jpg')
    expect(screen.getByRole('heading', { name: 'Helios EverCool™ Short' })).toBeInTheDocument()
    expect(screen.getByText('SKU: MSH09')).toBeInTheDocument()
    expect(screen.getByText('$24.00')).toBeInTheDocument()
    expect(screen.getByText('In Stock')).toBeInTheDocument()
  })

  it('shows OUT_OF_STOCK badge and regular price strikethrough when product is discounted', () => {
    const discounted = {
      ...BASE_PRODUCT,
      stock_status: 'OUT_OF_STOCK',
      price_range: {
        minimum_price: {
          final_price: { value: 18, currency: 'USD' },
          regular_price: { value: 24, currency: 'USD' },
          discount: { amount_off: 6, percent_off: 25 }
        }
      }
    }

    renderSpectrum(<ProductCard product={discounted} onSelectProduct={jest.fn()} />)

    expect(screen.getByText('Out of Stock')).toBeInTheDocument()
    expect(screen.getByText('$18.00')).toBeInTheDocument()
    expect(screen.getByText('$24.00')).toBeInTheDocument()
    expect(screen.getByText('-25%')).toBeInTheDocument()
  })

  it('renders fallback placeholder when product image URL is missing or fails to load', () => {
    const noImage = { ...BASE_PRODUCT, small_image: null, image: null }
    const { rerender } = renderSpectrum(<ProductCard product={noImage} onSelectProduct={jest.fn()} />)
    expect(screen.getByLabelText('No product image')).toBeInTheDocument()

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <ProductCard product={BASE_PRODUCT} onSelectProduct={jest.fn()} />
      </Provider>
    )
    const img = screen.getByRole('img', { name: 'Short' })
    fireEvent.error(img)
    expect(screen.getByLabelText('No product image')).toBeInTheDocument()
  })

  it('invokes onSelectProduct with product when View Details button is clicked', async () => {
    const user = userEvent.setup()
    const onSelect = jest.fn()
    renderSpectrum(<ProductCard product={BASE_PRODUCT} onSelectProduct={onSelect} />)

    await user.click(screen.getByRole('button', { name: 'View Details' }))
    expect(onSelect).toHaveBeenCalledWith(BASE_PRODUCT)
  })

  it('renders ProductDetailModal with full image, decoded description, SKU, price, discount, and stock badge when open', () => {
    const discounted = {
      ...BASE_PRODUCT,
      price_range: {
        minimum_price: {
          final_price: { value: 20, currency: 'USD' },
          regular_price: { value: 25, currency: 'USD' },
          discount: { amount_off: 5, percent_off: 20 }
        }
      }
    }

    renderSpectrum(<ProductDetailModal product={discounted} onDismiss={jest.fn()} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Short Large' })).toHaveAttribute('src', 'https://img.test/short-lg.jpg')
    expect(screen.getByText('Full • breathable fabric.')).toBeInTheDocument()
    expect(screen.getByText('SKU: MSH09')).toBeInTheDocument()
    expect(screen.getByText('$20.00')).toBeInTheDocument()
    expect(screen.getByText('$25.00')).toBeInTheDocument()
    expect(screen.getByText('Save 20%')).toBeInTheDocument()
    expect(screen.getByText('In Stock')).toBeInTheDocument()
  })

  it('resets image error fallback when a new product image URL is provided', () => {
    const { rerender } = renderSpectrum(
      <ProductDetailModal product={BASE_PRODUCT} onDismiss={jest.fn()} />
    )

    fireEvent.error(screen.getByRole('img', { name: 'Short Large' }))
    expect(screen.getByLabelText('No product image')).toBeInTheDocument()

    const nextProduct = {
      ...BASE_PRODUCT,
      uid: '2',
      sku: 'MSH10',
      image: { url: 'https://img.test/next-lg.jpg', label: 'Next Product' }
    }
    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <ProductDetailModal product={nextProduct} onDismiss={jest.fn()} />
      </Provider>
    )

    expect(screen.getByRole('img', { name: 'Next Product' })).toHaveAttribute('src', 'https://img.test/next-lg.jpg')
  })

  it('closes ProductDetailModal asynchronously (after exit transition) when Close button is pressed', async () => {
    const user = userEvent.setup()

    function Wrapper () {
      const [selected, setSelected] = React.useState(BASE_PRODUCT)
      return <ProductDetailModal product={selected} onDismiss={() => setSelected(null)} />
    }

    renderSpectrum(<Wrapper />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'))
  })
})
