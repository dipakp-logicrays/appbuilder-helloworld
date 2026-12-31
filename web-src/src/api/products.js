import { executeMeshQuery } from './meshClient'

export const DEFAULT_PAGE_SIZE = 12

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
    $pageSize: Int
    $currentPage: Int
    $sort: ProductAttributeSortInput
  ) {
    products(
      search: $search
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
      items {
        uid
        sku
        name
        stock_status
        small_image {
          url
          label
        }
        image {
          url
          label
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

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: '\'',
  nbsp: ' ',
  trade: '™',
  reg: '®',
  copy: '©',
  bull: '•',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  times: '×',
  deg: '°'
}

export function formatPlainText (html) {
  if (typeof html !== 'string' || html.length === 0) {
    return ''
  }

  const withoutBlocks = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|div|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, '')

  const decoded = withoutBlocks.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const code = Number.parseInt(entity.slice(2), 16)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
      }
      if (entity.startsWith('#')) {
        const code = Number.parseInt(entity.slice(1), 10)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
      }
      const lower = entity.toLowerCase()
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : match
    }
  )

  return decoded.replace(/\s+/g, ' ').trim()
}

export function formatPrice (value, currency = 'USD') {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return ''
  }
  const safeCurrency = typeof currency === 'string' && currency.trim() ? currency.trim() : 'USD'
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency
    }).format(value)
  } catch {
    return `${safeCurrency} ${value.toFixed(2)}`
  }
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

export async function searchProducts ({
  search = '',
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

  const products = data?.products
  if (!products || typeof products !== 'object') {
    return {
      items: [],
      totalCount: 0,
      pageInfo: {
        currentPage: safePage,
        pageSize: safePageSize,
        totalPages: 0
      }
    }
  }

  const items = Array.isArray(products.items) ? products.items.filter(Boolean) : []
  const totalCount = typeof products.total_count === 'number' ? products.total_count : items.length
  const pageInfo = {
    currentPage: products.page_info?.current_page ?? safePage,
    pageSize: products.page_info?.page_size ?? safePageSize,
    totalPages: products.page_info?.total_pages ?? (totalCount > 0 ? Math.ceil(totalCount / safePageSize) : 0)
  }

  return { items, totalCount, pageInfo }
}
