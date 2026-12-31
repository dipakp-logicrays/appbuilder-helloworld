import { executeMeshQuery } from './meshClient'
import { formatPlainText, formatPrice } from '../utils/formatters'

export { formatPlainText, formatPrice }

export const DEFAULT_PAGE_SIZE = 12

export const DEFAULT_CATALOG_CONFIG = {
  gridPerPage: 12,
  gridPerPageOptions: [12, 24, 36],
  listPerPage: 10,
  listPerPageOptions: [5, 10, 15, 20, 25],
  listMode: 'grid-list',
  defaultView: 'grid',
  allowViewSwitch: true,
  reviewsEnabled: false
}

function parsePerPageOptions (raw, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return fallback
  }
  const parsed = raw
    .split(',')
    .map((entry) => Number.parseInt(entry.trim(), 10))
    .filter((num) => Number.isInteger(num) && num > 0)
  const unique = Array.from(new Set(parsed)).sort((a, b) => a - b)
  return unique.length > 0 ? unique : fallback
}

export function normalizeCatalogConfig (storeConfig) {
  if (!storeConfig || typeof storeConfig !== 'object') {
    return { ...DEFAULT_CATALOG_CONFIG }
  }

  const rawGridOptions = parsePerPageOptions(
    storeConfig.grid_per_page_values,
    DEFAULT_CATALOG_CONFIG.gridPerPageOptions
  )
  const rawGridDefault = Number.parseInt(storeConfig.grid_per_page, 10)
  const gridPerPage = Number.isInteger(rawGridDefault) && rawGridDefault > 0
    ? rawGridDefault
    : rawGridOptions[0]
  const gridPerPageOptions = Array.from(new Set([...rawGridOptions, gridPerPage])).sort((a, b) => a - b)

  const rawListOptions = parsePerPageOptions(
    storeConfig.list_per_page_values,
    DEFAULT_CATALOG_CONFIG.listPerPageOptions
  )
  const rawListDefault = Number.parseInt(storeConfig.list_per_page, 10)
  const listPerPage = Number.isInteger(rawListDefault) && rawListDefault > 0
    ? rawListDefault
    : rawListOptions[0]
  const listPerPageOptions = Array.from(new Set([...rawListOptions, listPerPage])).sort((a, b) => a - b)

  const rawMode = String(storeConfig.list_mode || DEFAULT_CATALOG_CONFIG.listMode).trim().toLowerCase()
  const listMode = ['grid-list', 'list-grid', 'grid', 'list'].includes(rawMode)
    ? rawMode
    : DEFAULT_CATALOG_CONFIG.listMode
  const defaultView = listMode.startsWith('list') ? 'list' : 'grid'
  const allowViewSwitch = listMode === 'grid-list' || listMode === 'list-grid'
  const reviewsEnabled = isProductReviewsEnabled(storeConfig)

  return {
    gridPerPage,
    gridPerPageOptions,
    listPerPage,
    listPerPageOptions,
    listMode,
    defaultView,
    allowViewSwitch,
    reviewsEnabled
  }
}

export function buildCategoryLabelMap (categoryList = []) {
  const nodes = []

  function walk (list, parentPath) {
    if (!Array.isArray(list)) {
      return
    }
    list.forEach((cat) => {
      if (!cat || !cat.uid) {
        return
      }
      const name = formatPlainText(cat.name)
      const isRoot = name.toLowerCase() === 'default category'
      const nextPath = isRoot || !name ? parentPath : [...parentPath, name]
      if (!isRoot && name) {
        nodes.push({ uid: cat.uid, name, path: nextPath })
      }
      walk(cat.children, nextPath)
    })
  }

  walk(categoryList, [])

  const nameCounts = {}
  nodes.forEach((node) => {
    const key = node.name.toLowerCase()
    nameCounts[key] = (nameCounts[key] || 0) + 1
  })

  const labels = {}
  nodes.forEach((node) => {
    const isDuplicate = nameCounts[node.name.toLowerCase()] > 1
    if (isDuplicate && node.path.length > 1) {
      labels[node.uid] = node.path.slice(-2).join(' › ')
    } else {
      labels[node.uid] = node.name
    }
  })

  return labels
}

export const PRODUCT_SORT_OPTIONS = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
  { key: 'name_asc', label: 'Name: A to Z' },
  { key: 'name_desc', label: 'Name: Z to A' }
]

const SEARCH_PRODUCTS_QUERY = `
  query SearchProducts(
    $search: String
    $filter: ProductAttributeFilterInput
    $pageSize: Int
    $currentPage: Int
    $sort: ProductAttributeSortInput
  ) {
    storeConfig {
      grid_per_page
      grid_per_page_values
      list_per_page
      list_per_page_values
      list_mode
      product_reviews_enabled
    }
    categoryList {
      uid
      name
      children {
        uid
        name
        children {
          uid
          name
          children {
            uid
            name
          }
        }
      }
    }
    products(
      search: $search
      filter: $filter
      pageSize: $pageSize
      currentPage: $currentPage
      sort: $sort
    ) {
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
      aggregations {
        attribute_code
        label
        count
        options {
          label
          value
          count
        }
      }
      items {
        __typename
        uid
        sku
        name
        stock_status
        rating_summary
        review_count
        small_image {
          url
          label
        }
        image {
          url
          label
        }
        media_gallery {
          url
          label
          disabled
          position
        }
        short_description {
          html
        }
        description {
          html
        }
        price_range {
          minimum_price {
            final_price {
              value
              currency
            }
            regular_price {
              value
              currency
            }
            discount {
              amount_off
              percent_off
            }
          }
        }
      }
    }
  }
`

const PRODUCT_DETAIL_QUERY = `
  query GetProductDetail($sku: String!) {
    storeConfig {
      product_reviews_enabled
    }
    products(filter: { sku: { eq: $sku } }, pageSize: 1) {
      items {
        __typename
        uid
        sku
        name
        stock_status
        only_x_left_in_stock
        url_key
        meta_title
        meta_description
        rating_summary
        review_count
        categories {
          uid
          name
          url_path
        }
        small_image {
          url
          label
        }
        image {
          url
          label
        }
        media_gallery {
          url
          label
          disabled
          position
        }
        short_description {
          html
        }
        description {
          html
        }
        price_range {
          minimum_price {
            final_price {
              value
              currency
            }
            regular_price {
              value
              currency
            }
            discount {
              amount_off
              percent_off
            }
          }
          maximum_price {
            final_price {
              value
              currency
            }
          }
        }
        ... on PhysicalProductInterface {
          weight
        }
        ... on ConfigurableProduct {
          configurable_options {
            attribute_code
            label
            values {
              label
              value_index
            }
          }
        }
        custom_attributesV2 {
          items {
            code
            ... on AttributeValue {
              value
            }
            ... on AttributeSelectedOptions {
              selected_options {
                label
                value
              }
            }
          }
        }
        reviews(pageSize: 20, currentPage: 1) {
          items {
            average_rating
            nickname
            summary
            text
            created_at
            ratings_breakdown {
              name
              value
            }
          }
          page_info {
            current_page
            page_size
            total_pages
          }
        }
      }
    }
  }
`

const SKIPPED_ATTRIBUTE_CODES = new Set([
  'name',
  'description',
  'short_description',
  'price',
  'special_price',
  'image',
  'small_image',
  'thumbnail',
  'swatch_image',
  'media_gallery',
  'url_key',
  'meta_title',
  'meta_description'
])

const ACRONYMS = {
  id: 'ID',
  url: 'URL',
  sku: 'SKU',
  seo: 'SEO',
  gtin: 'GTIN',
  mpn: 'MPN',
  ean: 'EAN',
  upc: 'UPC',
  isbn: 'ISBN'
}

const FLAG_ATTRIBUTE_META = {
  new: { label: 'New', variant: 'info' },
  sale: { label: 'Sale', variant: 'negative' },
  eco_collection: { label: 'Eco Collection', variant: 'positive' },
  performance_fabric: { label: 'Performance Fabric', variant: 'indigo' },
  erin_recommends: { label: 'Erin Recommends', variant: 'purple' }
}

const PRODUCT_TYPE_LABELS = {
  ConfigurableProduct: 'Configurable',
  SimpleProduct: 'Simple',
  BundleProduct: 'Bundle',
  GroupedProduct: 'Grouped',
  VirtualProduct: 'Virtual',
  DownloadableProduct: 'Downloadable'
}

export function formatProductType (typename) {
  if (typeof typename !== 'string' || !typename.trim()) {
    return ''
  }
  const trimmed = typename.trim()
  if (PRODUCT_TYPE_LABELS[trimmed]) {
    return PRODUCT_TYPE_LABELS[trimmed]
  }
  return trimmed.replace(/Product$/, '')
}

export function formatAttributeLabel (code) {
  if (typeof code !== 'string' || !code.trim()) {
    return ''
  }
  return code
    .trim()
    .split('_')
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase()
      if (ACRONYMS[lower]) {
        return ACRONYMS[lower]
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join(' ')
}

function isTruthyFlag (value) {
  if (value === true || value === 1) {
    return true
  }
  const normalized = String(value || '').trim().toLowerCase()
  return normalized === 'yes' || normalized === 'true' || normalized === '1'
}

export function normalizeProductAttributes (product) {
  const rawItems = Array.isArray(product?.custom_attributesV2?.items)
    ? product.custom_attributesV2.items
    : []

  const attributes = []
  const flags = []
  let status = ''
  let weightUnit = ''

  rawItems.forEach((item) => {
    const code = item?.code
    if (!code) {
      return
    }

    let formattedValue = ''
    let rawValue = ''

    if (Array.isArray(item.selected_options) && item.selected_options.length > 0) {
      const labels = item.selected_options
        .map((opt) => formatPlainText(opt?.label || opt?.value || ''))
        .filter(Boolean)
      formattedValue = labels.join(', ')
      rawValue = formattedValue
    } else if (item.value !== undefined && item.value !== null) {
      rawValue = String(item.value).trim()
      formattedValue = formatPlainText(rawValue)
    }

    if (!formattedValue) {
      return
    }

    if (code === 'status') {
      status = formattedValue
    }
    if (code === 'goofre_weight_unit') {
      weightUnit = formattedValue
    }

    if (FLAG_ATTRIBUTE_META[code] && isTruthyFlag(rawValue)) {
      flags.push({
        code,
        label: FLAG_ATTRIBUTE_META[code].label,
        variant: FLAG_ATTRIBUTE_META[code].variant
      })
    }

    if (SKIPPED_ATTRIBUTE_CODES.has(code)) {
      return
    }

    attributes.push({
      code,
      label: formatAttributeLabel(code),
      value: formattedValue,
      rawValue
    })
  })

  if (typeof product?.weight === 'number' && !Number.isNaN(product.weight)) {
    const formattedWeight = weightUnit
      ? `${product.weight} ${weightUnit}`
      : String(product.weight)
    attributes.unshift({
      code: 'weight',
      label: 'Weight',
      value: formattedWeight,
      rawValue: String(product.weight)
    })
  }

  return { attributes, status, flags }
}

export function getSortInput (sortKey, search = '') {
  const hasSearch = typeof search === 'string' && search.trim().length > 0
  switch (sortKey) {
    case 'price_asc':
      return { price: 'ASC' }
    case 'price_desc':
      return { price: 'DESC' }
    case 'name_asc':
      return { name: 'ASC' }
    case 'name_desc':
      return { name: 'DESC' }
    case 'relevance':
    default:
      return hasSearch ? { relevance: 'DESC' } : undefined
  }
}

export function buildFilterInput (filters = {}) {
  if (!filters || typeof filters !== 'object') {
    return undefined
  }

  const input = {}
  Object.entries(filters).forEach(([code, rawValues]) => {
    const values = Array.isArray(rawValues)
      ? rawValues.map((v) => String(v).trim()).filter(Boolean)
      : []

    if (values.length === 0) {
      return
    }

    if (code === 'price') {
      const [from, to] = values[0].split('_')
      const range = {}
      if (from && from !== '*') {
        range.from = from
      }
      if (to && to !== '*') {
        range.to = to
      }
      if (Object.keys(range).length > 0) {
        input.price = range
      }
      return
    }

    input[code] = { in: values }
  })

  return Object.keys(input).length > 0 ? input : undefined
}

export async function searchProducts ({
  search = '',
  filters = {},
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  sort = 'relevance',
  meshUrl,
  store,
  fetchImpl
} = {}) {
  const trimmedSearch = typeof search === 'string' ? search.trim() : ''
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1
  const safePageSize = Number.isInteger(pageSize) && pageSize >= 1 ? pageSize : DEFAULT_PAGE_SIZE

  const variables = {
    search: trimmedSearch,
    pageSize: safePageSize,
    currentPage: safePage
  }

  const filterInput = buildFilterInput(filters)
  if (filterInput) {
    variables.filter = filterInput
  }

  const sortInput = getSortInput(sort, trimmedSearch)
  if (sortInput) {
    variables.sort = sortInput
  }

  const data = await executeMeshQuery(SEARCH_PRODUCTS_QUERY, variables, {
    meshUrl,
    store,
    fetchImpl,
    networkErrorMessage: 'Failed to reach the products service. Please try again.'
  })

  const catalogConfig = normalizeCatalogConfig(data?.storeConfig)
  const categoryLabels = buildCategoryLabelMap(data?.categoryList)
  const products = data?.products
  if (!products || typeof products !== 'object') {
    return {
      items: [],
      totalCount: 0,
      aggregations: [],
      catalogConfig,
      categoryLabels,
      pageInfo: {
        currentPage: safePage,
        pageSize: safePageSize,
        totalPages: 0
      }
    }
  }

  const items = Array.isArray(products.items) ? products.items.filter(Boolean) : []
  const aggregations = Array.isArray(products.aggregations) ? products.aggregations.filter(Boolean) : []
  const totalCount = typeof products.total_count === 'number' ? products.total_count : items.length
  const pageInfo = {
    currentPage: products.page_info?.current_page ?? safePage,
    pageSize: products.page_info?.page_size ?? safePageSize,
    totalPages: products.page_info?.total_pages ?? (totalCount > 0 ? Math.ceil(totalCount / safePageSize) : 0)
  }

  return { items, totalCount, pageInfo, aggregations, catalogConfig, categoryLabels }
}

export function isProductReviewsEnabled (storeConfig) {
  const raw = storeConfig?.product_reviews_enabled
  if (raw === undefined || raw === null) {
    return false
  }
  if (raw === true || raw === 1) {
    return true
  }
  const normalized = String(raw).trim().toLowerCase()
  return normalized === '1' || normalized === 'true' || normalized === 'yes'
}

const PRODUCT_DETAIL_FALLBACK_QUERY = `
  query GetProductDetailFallback($sku: String!) {
    storeConfig {
      product_reviews_enabled
    }
    products(filter: { sku: { eq: $sku } }, pageSize: 1) {
      items {
        __typename
        uid
        sku
        name
        stock_status
        only_x_left_in_stock
        url_key
        meta_title
        meta_description
        rating_summary
        review_count
        categories {
          uid
          name
          url_path
        }
        small_image {
          url
          label
        }
        image {
          url
          label
        }
        media_gallery {
          url
          label
          disabled
          position
        }
        short_description {
          html
        }
        description {
          html
        }
        price_range {
          minimum_price {
            final_price {
              value
              currency
            }
            regular_price {
              value
              currency
            }
            discount {
              amount_off
              percent_off
            }
          }
          maximum_price {
            final_price {
              value
              currency
            }
          }
        }
        ... on PhysicalProductInterface {
          weight
        }
        ... on ConfigurableProduct {
          configurable_options {
            attribute_code
            label
            values {
              label
              value_index
            }
          }
        }
        reviews(pageSize: 20, currentPage: 1) {
          items {
            average_rating
            nickname
            summary
            text
            created_at
            ratings_breakdown {
              name
              value
            }
          }
          page_info {
            current_page
            page_size
            total_pages
          }
        }
      }
    }
  }
`

export async function getProductDetail (sku, {
  meshUrl,
  store,
  fetchImpl
} = {}) {
  const trimmedSku = typeof sku === 'string' ? sku.trim() : ''
  if (!trimmedSku) {
    return null
  }

  let data
  let customAttributesUnavailable = false

  try {
    data = await executeMeshQuery(PRODUCT_DETAIL_QUERY, { sku: trimmedSku }, {
      meshUrl,
      store,
      fetchImpl,
      networkErrorMessage: 'Failed to load full product details. Please try again.'
    })
  } catch (err) {
    const message = String(err?.message || '').toLowerCase()
    const isServerResolverError = message.includes('internal server error') || message.includes('custom_attributes')
    if (!isServerResolverError) {
      throw err
    }

    data = await executeMeshQuery(PRODUCT_DETAIL_FALLBACK_QUERY, { sku: trimmedSku }, {
      meshUrl,
      store,
      fetchImpl,
      networkErrorMessage: 'Failed to load full product details. Please try again.'
    })
    customAttributesUnavailable = true
  }

  const items = Array.isArray(data?.products?.items) ? data.products.items.filter(Boolean) : []
  const product = items[0] || null
  if (!product) {
    return null
  }

  return {
    ...product,
    product_reviews_enabled: isProductReviewsEnabled(data?.storeConfig),
    ...(customAttributesUnavailable ? { custom_attributes_unavailable: true } : {})
  }
}
