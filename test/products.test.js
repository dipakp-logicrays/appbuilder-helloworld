import {
  DEFAULT_CATALOG_CONFIG,
  DEFAULT_PAGE_SIZE,
  PRODUCT_SORT_OPTIONS,
  buildCategoryLabelMap,
  buildFilterInput,
  formatAttributeLabel,
  formatProductType,
  getProductDetail,
  getSortInput,
  formatPlainText,
  formatPrice,
  isProductReviewsEnabled,
  normalizeCatalogConfig,
  normalizeProductAttributes,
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
      aggregations: [],
      catalogConfig: DEFAULT_CATALOG_CONFIG,
      categoryLabels: {},
      pageInfo: { currentPage: 2, pageSize: 12, totalPages: 3 }
    })
  })

  it('normalizes Magento storeConfig pagination and view mode settings', () => {
    expect(normalizeCatalogConfig(undefined)).toEqual(DEFAULT_CATALOG_CONFIG)
    expect(normalizeCatalogConfig({
      grid_per_page: 12,
      grid_per_page_values: '12,24,36',
      list_per_page: 15,
      list_per_page_values: '10,15,20,30',
      list_mode: 'list-grid',
      product_reviews_enabled: '1'
    })).toEqual({
      gridPerPage: 12,
      gridPerPageOptions: [12, 24, 36],
      listPerPage: 15,
      listPerPageOptions: [10, 15, 20, 30],
      listMode: 'list-grid',
      defaultView: 'list',
      allowViewSwitch: true,
      reviewsEnabled: true
    })
    expect(normalizeCatalogConfig({ list_mode: 'grid' })).toEqual(
      expect.objectContaining({ defaultView: 'grid', allowViewSwitch: false })
    )
  })

  it('builds disambiguated category labels for duplicate Magento category names', () => {
    const labels = buildCategoryLabelMap([
      {
        uid: 'root',
        name: 'Default Category',
        children: [
          {
            uid: 'men',
            name: 'Men',
            children: [{ uid: 'men-tops', name: 'Tops' }]
          },
          {
            uid: 'women',
            name: 'Women',
            children: [{ uid: 'women-tops', name: 'Tops' }]
          },
          {
            uid: 'gear',
            name: 'Gear'
          }
        ]
      }
    ])
    expect(labels['men-tops']).toBe('Men › Tops')
    expect(labels['women-tops']).toBe('Women › Tops')
    expect(labels.gear).toBe('Gear')
  })

  it('builds GraphQL filter inputs and forwards filters in searchProducts', async () => {
    expect(buildFilterInput({})).toBeUndefined()
    expect(buildFilterInput({ color: [] })).toBeUndefined()
    expect(buildFilterInput({
      category_uid: ['MjE='],
      color: ['49', '50'],
      price: ['20_50']
    })).toEqual({
      category_uid: { in: ['MjE='] },
      color: { in: ['49', '50'] },
      price: { from: '20', to: '50' }
    })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          products: {
            total_count: 1,
            page_info: { current_page: 1, page_size: 12, total_pages: 1 },
            aggregations: [{ attribute_code: 'color', label: 'Color', count: 1, options: [{ label: 'Blue', value: '50', count: 1 }] }],
            items: [{ uid: '1', sku: 'SKU-1', name: 'Blue Shirt' }]
          }
        }
      })
    })

    const result = await searchProducts({ filters: { color: ['50'], price: ['20_50'] } })
    const body = JSON.parse(global.fetch.mock.calls[0][1].body)
    expect(body.variables.filter).toEqual({
      color: { in: ['50'] },
      price: { from: '20', to: '50' }
    })
    expect(result.aggregations).toHaveLength(1)
  })

  it('handles empty items array or missing products payload safely', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: null })
    })
    await expect(searchProducts({ page: 1, pageSize: 12 })).resolves.toEqual({
      items: [],
      totalCount: 0,
      aggregations: [],
      catalogConfig: DEFAULT_CATALOG_CONFIG,
      categoryLabels: {},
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

  it('formats product types and attribute labels with acronym preservation', () => {
    expect(formatProductType('ConfigurableProduct')).toBe('Configurable')
    expect(formatProductType('SimpleProduct')).toBe('Simple')
    expect(formatProductType('CustomBundleProduct')).toBe('CustomBundle')
    expect(formatProductType('')).toBe('')

    expect(formatAttributeLabel('performance_fabric')).toBe('Performance Fabric')
    expect(formatAttributeLabel('tax_class_id')).toBe('Tax Class ID')
    expect(formatAttributeLabel('url_key')).toBe('URL Key')
    expect(formatAttributeLabel('sku')).toBe('SKU')
  })

  it('normalizes custom_attributesV2, decodes HTML entities, extracts status and flag badges, and skips duplicate media/HTML codes', () => {
    const normalized = normalizeProductAttributes({
      weight: 0.5,
      custom_attributesV2: {
        items: [
          { code: 'name', value: 'Duplicate Name' },
          { code: 'description', value: '<p>Skip HTML</p>' },
          { code: 'image', value: '/a/b.jpg' },
          { code: 'status', value: 'Enabled' },
          { code: 'goofre_weight_unit', value: 'lbs' },
          {
            code: 'material',
            selected_options: [
              { label: 'Cotton', value: '1' },
              { label: 'LumaTech&trade;', value: '2' }
            ]
          },
          { code: 'performance_fabric', value: 'Yes' },
          { code: 'new', value: '1' },
          { code: 'sale', value: 'No' },
          { code: 'visibility', value: 'Catalog, Search' }
        ]
      }
    })

    expect(normalized.status).toBe('Enabled')
    expect(normalized.flags).toEqual([
      { code: 'performance_fabric', label: 'Performance Fabric', variant: 'indigo' },
      { code: 'new', label: 'New', variant: 'info' }
    ])

    const codes = normalized.attributes.map((a) => a.code)
    expect(codes).not.toContain('name')
    expect(codes).not.toContain('description')
    expect(codes).not.toContain('image')
    expect(normalized.attributes[0]).toEqual({
      code: 'weight',
      label: 'Weight',
      value: '0.5 lbs',
      rawValue: '0.5'
    })
    expect(normalized.attributes.find((a) => a.code === 'material').value).toBe('Cotton, LumaTech™')
  })

  it('fetches full product detail by SKU with storeConfig review flag and handles empty SKU safely', async () => {
    expect(isProductReviewsEnabled({ product_reviews_enabled: '1' })).toBe(true)
    expect(isProductReviewsEnabled({ product_reviews_enabled: '0' })).toBe(false)
    expect(isProductReviewsEnabled({ product_reviews_enabled: true })).toBe(true)
    expect(isProductReviewsEnabled({ product_reviews_enabled: false })).toBe(false)
    expect(isProductReviewsEnabled(undefined)).toBe(false)

    expect(await getProductDetail('   ')).toBeNull()
    expect(global.fetch).not.toHaveBeenCalled()

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          storeConfig: { product_reviews_enabled: '1' },
          products: {
            items: [{ __typename: 'ConfigurableProduct', sku: 'MSH09', name: 'Troy Yoga Short' }]
          }
        }
      })
    })

    const detail = await getProductDetail('  MSH09  ')
    const body = JSON.parse(global.fetch.mock.calls[0][1].body)
    expect(body.variables).toEqual({ sku: 'MSH09' })
    expect(detail).toEqual({
      __typename: 'ConfigurableProduct',
      sku: 'MSH09',
      name: 'Troy Yoga Short',
      product_reviews_enabled: true
    })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          storeConfig: { product_reviews_enabled: '0' },
          products: {
            items: [{ sku: 'MSH09', name: 'Troy Yoga Short' }]
          }
        }
      })
    })
    const disabledDetail = await getProductDetail('MSH09')
    expect(disabledDetail.product_reviews_enabled).toBe(false)
  })

  it('retries getProductDetail without custom_attributesV2 when Magento throws Internal server error', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        errors: [{ message: 'Internal server error' }]
      })
    })
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          storeConfig: { product_reviews_enabled: '1' },
          products: {
            items: [{
              __typename: 'SimpleProduct',
              sku: '24-MB01',
              name: 'Joust Duffle Bag',
              url_key: 'joust-duffle-bag'
            }]
          }
        }
      })
    })

    const detail = await getProductDetail('24-MB01')
    expect(global.fetch).toHaveBeenCalledTimes(2)
    expect(JSON.parse(global.fetch.mock.calls[1][1].body).query).not.toContain('custom_attributesV2')
    expect(detail).toEqual({
      __typename: 'SimpleProduct',
      sku: '24-MB01',
      name: 'Joust Duffle Bag',
      url_key: 'joust-duffle-bag',
      product_reviews_enabled: true,
      custom_attributes_unavailable: true
    })
  })
})
