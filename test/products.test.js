import {
  DEFAULT_PAGE_SIZE,
  PRODUCT_SORT_OPTIONS,
  getSortInput,
  formatPlainText,
  formatPrice,
  searchProducts
} from '../web-src/src/api/products'

describe('products API helper', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
  })

  it('decodes named and numeric HTML entities in a single pass and strips HTML tags/scripts safely in Node without DOM APIs', () => {
    const raw = '<script>alert("xss")</script><style>.a{color:red}</style><p>Helios EverCool&trade; Tee</p><ul><li>One&nbsp;Size</li><li>&#8226; &#x2122;</li></ul><p>&amp;trade;</p>'
    expect(formatPlainText(raw)).toBe('Helios EverCool™ Tee One Size • ™ &trade;')
    expect(formatPlainText(null)).toBe('')
    expect(formatPlainText('')).toBe('')
  })

  it('formats currency prices using Intl.NumberFormat with graceful fallback', () => {
    expect(formatPrice(24, 'USD')).toBe('$24.00')
    expect(formatPrice(19.5, 'USD')).toBe('$19.50')
    expect(formatPrice(10, 'INVALID')).toBe('INVALID 10.00')
    expect(formatPrice(null, 'USD')).toBe('')
  })

  it('maps sort keys (relevance, price_asc, price_desc, name_asc, name_desc) and omits relevance sort when search is empty', () => {
    expect(DEFAULT_PAGE_SIZE).toBe(12)
    expect(PRODUCT_SORT_OPTIONS.map((o) => o.key)).toEqual([
      'relevance',
      'price_asc',
      'price_desc',
      'name_asc',
      'name_desc'
    ])
    expect(getSortInput('relevance', '')).toBeUndefined()
    expect(getSortInput('relevance', '   ')).toBeUndefined()
    expect(getSortInput('relevance', 'shirt')).toEqual({ relevance: 'DESC' })
    expect(getSortInput('price_asc', '')).toEqual({ price: 'ASC' })
    expect(getSortInput('price_desc', '')).toEqual({ price: 'DESC' })
    expect(getSortInput('name_asc', '')).toEqual({ name: 'ASC' })
    expect(getSortInput('name_desc', '')).toEqual({ name: 'DESC' })
  })

  it('queries products via executeMeshQuery always sending search (empty string allowed) and omitting undefined sort', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { products: { total_count: 0, items: [], page_info: { current_page: 1, page_size: 12, total_pages: 0 } } } })
    })

    await searchProducts()
    const body1 = JSON.parse(global.fetch.mock.calls[0][1].body)
    expect(body1.variables).toEqual({ search: '', pageSize: 12, currentPage: 1 })
    expect(body1.variables).not.toHaveProperty('sort')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { products: { total_count: 0, items: [], page_info: { current_page: 2, page_size: 6, total_pages: 0 } } } })
    })

    await searchProducts({ search: '  Short  ', page: 2, pageSize: 6, sort: 'price_asc' })
    const body2 = JSON.parse(global.fetch.mock.calls[1][1].body)
    expect(body2.variables).toEqual({
      search: 'Short',
      pageSize: 6,
      currentPage: 2,
      sort: { price: 'ASC' }
    })
  })

  it('normalizes Magento products response into items, totalCount, and pageInfo', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          products: {
            total_count: 25,
            page_info: { current_page: 2, page_size: 12, total_pages: 3 },
            items: [{ uid: '1', sku: 'SKU-1', name: 'Test Product' }]
          }
        }
      })
    })

    const result = await searchProducts({ page: 2 })
    expect(result).toEqual({
      items: [{ uid: '1', sku: 'SKU-1', name: 'Test Product' }],
      totalCount: 25,
      pageInfo: { currentPage: 2, pageSize: 12, totalPages: 3 }
    })
  })

  it('handles empty items array or missing products payload safely', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: null })
    })
    await expect(searchProducts({ page: 1, pageSize: 12 })).resolves.toEqual({
      items: [],
      totalCount: 0,
      pageInfo: { currentPage: 1, pageSize: 12, totalPages: 0 }
    })
  })

  it('propagates GraphQL and network errors with a product-specific error message', async () => {
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(searchProducts()).rejects.toThrow('Failed to reach the products service. Please try again.')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ errors: [{ message: 'Invalid sort field' }] })
    })
    await expect(searchProducts()).rejects.toThrow('Invalid sort field')
  })
})
