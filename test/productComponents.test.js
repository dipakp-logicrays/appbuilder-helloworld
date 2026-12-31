/** @jest-environment jsdom */
import React from 'react'
import { fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ProductCard from '../web-src/src/components/products/ProductCard'
import ProductDetailModal from '../web-src/src/components/products/ProductDetailModal'
import { getProductDetail } from '../web-src/src/api/products'

jest.mock('../web-src/src/api/products', () => {
  const actual = jest.requireActual('../web-src/src/api/products')
  return {
    ...actual,
    getProductDetail: jest.fn()
  }
})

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

const FULL_DETAIL = {
  ...BASE_PRODUCT,
  __typename: 'ConfigurableProduct',
  product_reviews_enabled: true,
  only_x_left_in_stock: 4,
  url_key: 'helios-evercool-short',
  meta_title: 'Helios EverCool Short | Store',
  meta_description: 'Lightweight athletic short.',
  rating_summary: 80,
  review_count: 2,
  weight: 0.5,
  categories: [
    { uid: 'c1', name: 'Men', url_path: 'men' },
    { uid: 'c2', name: 'Shorts', url_path: 'men/shorts' }
  ],
  media_gallery: [
    { url: 'https://img.test/short-lg.jpg', label: 'Front View', disabled: false, position: 1 },
    { url: 'https://img.test/short-back.jpg', label: 'Back View', disabled: false, position: 2 },
    { url: 'https://img.test/short-hidden.jpg', label: 'Hidden View', disabled: true, position: 3 }
  ],
  configurable_options: [
    {
      attribute_code: 'color',
      label: 'Color',
      values: [
        { label: 'Black', value_index: 49 },
        { label: 'Blue', value_index: 50 }
      ]
    }
  ],
  price_range: {
    minimum_price: {
      final_price: { value: 20, currency: 'USD' },
      regular_price: { value: 25, currency: 'USD' },
      discount: { amount_off: 5, percent_off: 20 }
    },
    maximum_price: {
      final_price: { value: 28, currency: 'USD' }
    }
  },
  custom_attributesV2: {
    items: [
      { code: 'status', value: 'Enabled' },
      { code: 'visibility', value: 'Catalog, Search' },
      { code: 'goofre_weight_unit', value: 'lbs' },
      {
        code: 'material',
        selected_options: [
          { label: 'Cotton', value: '1' },
          { label: 'LumaTech&trade;', value: '2' }
        ]
      },
      { code: 'performance_fabric', value: 'Yes' },
      { code: 'new', value: '1' }
    ]
  },
  reviews: {
    items: [
      {
        average_rating: 60,
        nickname: 'Lidia',
        summary: 'Wish it had more pocket',
        text: 'Still a great short overall.',
        created_at: '2026-06-03 09:18:04',
        ratings_breakdown: [{ name: 'Rating', value: '3' }]
      },
      {
        average_rating: 100,
        nickname: 'Tamisha',
        summary: 'Love this!',
        text: 'Comfortable and durable.',
        created_at: '2026-06-04 10:00:00',
        ratings_breakdown: [{ name: 'Rating', value: '5' }]
      }
    ],
    page_info: { current_page: 1, page_size: 20, total_pages: 1 }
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
  beforeEach(() => {
    getProductDetail.mockReset()
    getProductDetail.mockResolvedValue(null)
  })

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

  it('invokes onSelectProduct when image, title, or View Details button is clicked', async () => {
    const user = userEvent.setup()
    const onSelect = jest.fn()
    renderSpectrum(<ProductCard product={BASE_PRODUCT} onSelectProduct={onSelect} />)

    await user.click(screen.getByRole('img', { name: 'Short' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenLastCalledWith(BASE_PRODUCT)

    await user.click(screen.getByRole('button', { name: 'Helios EverCool™ Short' }))
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenLastCalledWith(BASE_PRODUCT)

    await user.click(screen.getByRole('button', { name: 'View Details' }))
    expect(onSelect).toHaveBeenCalledTimes(3)
    expect(onSelect).toHaveBeenLastCalledWith(BASE_PRODUCT)
  })

  it('renders wide ProductDetailModal with badges, price range, gallery switching, options, and categories', async () => {
    const user = userEvent.setup()
    getProductDetail.mockResolvedValue(FULL_DETAIL)

    renderSpectrum(<ProductDetailModal product={BASE_PRODUCT} meshUrl="http://localhost:5000/graphql" onDismiss={jest.fn()} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(await screen.findByText('Status: Enabled')).toBeInTheDocument()
    expect(getProductDetail).toHaveBeenCalledWith('MSH09', { meshUrl: 'http://localhost:5000/graphql', store: undefined })

    expect(screen.getByText('In Stock')).toBeInTheDocument()
    expect(screen.getByText('Only 4 left')).toBeInTheDocument()
    expect(screen.getAllByText('Configurable')).toHaveLength(2)
    expect(screen.getByText('Save 20%')).toBeInTheDocument()
    expect(screen.getByText('Rating 80% (2 reviews)')).toBeInTheDocument()
    expect(screen.getByText('Performance Fabric')).toBeInTheDocument()
    expect(screen.getByText('New')).toBeInTheDocument()
    expect(screen.getByText('$20.00 – $28.00')).toBeInTheDocument()
    expect(screen.getByText('$25.00')).toBeInTheDocument()
    expect(screen.getByText('Full • breathable fabric.')).toBeInTheDocument()
    expect(screen.getByText('Black')).toBeInTheDocument()
    expect(screen.getByText('Blue')).toBeInTheDocument()
    expect(screen.getByText('Shorts')).toBeInTheDocument()

    // Thumbnail gallery excludes disabled images and switches primary image
    expect(screen.queryByRole('button', { name: /Hidden View/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Back View/i }))
    expect(screen.getByRole('img', { name: 'Back View' })).toHaveAttribute('src', 'https://img.test/short-back.jpg')
  })

  it('switches between Attributes and SEO & Meta tabs inside ProductDetailModal', async () => {
    const user = userEvent.setup()
    getProductDetail.mockResolvedValue(FULL_DETAIL)

    renderSpectrum(<ProductDetailModal product={BASE_PRODUCT} onDismiss={jest.fn()} />)
    await screen.findByText('Status: Enabled')

    await user.click(screen.getByRole('tab', { name: /Attributes/i }))
    expect(screen.getByText('Cotton, LumaTech™')).toBeInTheDocument()
    expect(screen.getByText('0.5 lbs')).toBeInTheDocument()
    expect(screen.getByText('Catalog, Search')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /SEO & Meta/i }))
    expect(screen.getByText('helios-evercool-short')).toBeInTheDocument()
    expect(screen.getByText('Helios EverCool Short | Store')).toBeInTheDocument()
    expect(screen.getByText('Lightweight athletic short.')).toBeInTheDocument()
    expect(screen.getByText('men, men/shorts')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Reviews & Ratings \(2\)/i }))
    expect(screen.getByText('4.0 / 5')).toBeInTheDocument()
    expect(screen.getByText('80% average')).toBeInTheDocument()
    expect(screen.getByText('Lidia')).toBeInTheDocument()
    expect(screen.getByText('Wish it had more pocket')).toBeInTheDocument()
    expect(screen.getByText('Rating: 3/5')).toBeInTheDocument()
    expect(screen.getByText('Tamisha')).toBeInTheDocument()
    expect(screen.getByText('Love this!')).toBeInTheDocument()
  })

  it('hides Reviews & Ratings tab and rating badge when disabled in admin or product has no reviews', async () => {
    getProductDetail.mockResolvedValueOnce({
      ...FULL_DETAIL,
      product_reviews_enabled: false
    })

    const { rerender } = renderSpectrum(<ProductDetailModal product={BASE_PRODUCT} onDismiss={jest.fn()} />)
    await screen.findByText('Status: Enabled')
    expect(screen.queryByRole('tab', { name: /Reviews & Ratings/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/Rating 80%/)).not.toBeInTheDocument()

    getProductDetail.mockResolvedValueOnce({
      ...FULL_DETAIL,
      sku: 'MSH10',
      product_reviews_enabled: true,
      review_count: 0,
      reviews: { items: [] }
    })

    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <ProductDetailModal product={{ ...BASE_PRODUCT, sku: 'MSH10' }} onDismiss={jest.fn()} />
      </Provider>
    )
    await screen.findByText('Status: Enabled')
    expect(screen.queryByRole('tab', { name: /Reviews & Ratings/i })).not.toBeInTheDocument()
  })

  it('shows non-blocking Limited Preview alert when full detail fetch fails', async () => {
    getProductDetail.mockRejectedValueOnce(new Error('Detail query failed'))

    renderSpectrum(<ProductDetailModal product={BASE_PRODUCT} onDismiss={jest.fn()} />)

    expect(await screen.findByText('Detail query failed')).toBeInTheDocument()
    expect(screen.getByText('Limited Preview')).toBeInTheDocument()
    expect(screen.getByText('Full • breathable fabric.')).toBeInTheDocument()
  })

  it('resets image error fallback when a new product image URL is provided', async () => {
    const { rerender } = renderSpectrum(
      <ProductDetailModal product={BASE_PRODUCT} onDismiss={jest.fn()} />
    )
    await screen.findByRole('dialog')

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

    expect(await screen.findByRole('img', { name: 'Next Product' })).toHaveAttribute('src', 'https://img.test/next-lg.jpg')
  })

  it('closes ProductDetailModal asynchronously (after exit transition) when Close button is pressed', async () => {
    const user = userEvent.setup()

    function Wrapper () {
      const [selected, setSelected] = React.useState(BASE_PRODUCT)
      return <ProductDetailModal product={selected} onDismiss={() => setSelected(null)} />
    }

    renderSpectrum(<Wrapper />)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'))
  })
})
