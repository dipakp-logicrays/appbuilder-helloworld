import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Button,
  Content,
  Flex,
  Heading,
  InlineAlert,
  Item,
  Picker,
  Text,
  View
} from '@adobe/react-spectrum'
import {
  DEFAULT_CATALOG_CONFIG,
  PRODUCT_SORT_OPTIONS,
  searchProducts
} from '../api/products'
import { formatPlainText, formatPrice } from '../utils/formatters'
import HeroBanner from '../components/common/HeroBanner'
import PaginationBar from '../components/common/PaginationBar'
import { ProductGridSkeleton, SkeletonBlock } from '../components/common/SkeletonLoaders'
import FilterSidebar from '../components/products/FilterSidebar'
import ProductCard from '../components/products/ProductCard'
import ProductDetailModal from '../components/products/ProductDetailModal'

const VALID_SORT_KEYS = new Set(PRODUCT_SORT_OPTIONS.map((opt) => opt.key))
const FILTER_PARAM_PREFIX = 'f_'

function parsePositiveInt (raw) {
  const num = Number.parseInt(raw || '', 10)
  return Number.isInteger(num) && num >= 1 ? num : null
}

function parsePageParam (raw) {
  return parsePositiveInt(raw) || 1
}

function parseSortParam (raw) {
  return VALID_SORT_KEYS.has(raw) ? raw : 'relevance'
}

function parseViewParam (raw) {
  if (raw === 'grid' || raw === 'list') {
    return raw
  }
  return null
}

function FilterIcon () {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <line x1="2" y1="4" x2="14" y2="4" />
      <line x1="4.5" y1="8" x2="11.5" y2="8" />
      <line x1="7" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function GridIcon () {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="1.5" y="1.5" width="5" height="5" rx="1" />
      <rect x="9.5" y="1.5" width="5" height="5" rx="1" />
      <rect x="1.5" y="9.5" width="5" height="5" rx="1" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
    </svg>
  )
}

function ListIcon () {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="2" rx="1" />
      <rect x="1.5" y="7" width="13" height="2" rx="1" />
      <rect x="1.5" y="11.5" width="13" height="2" rx="1" />
    </svg>
  )
}

function SearchIcon () {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" />
      <line x1="10.5" y1="10.5" x2="14" y2="14" />
    </svg>
  )
}

function parseFiltersFromParams (searchParams) {
  const filters = {}
  for (const [key, value] of searchParams.entries()) {
    if (!key.startsWith(FILTER_PARAM_PREFIX)) {
      continue
    }
    const code = key.slice(FILTER_PARAM_PREFIX.length)
    const values = value.split(',').map((v) => v.trim()).filter(Boolean)
    if (code && values.length > 0) {
      filters[code] = values
    }
  }
  return filters
}

function resolveFilterOptionLabel (aggregations, categoryLabels, code, value) {
  if (code === 'sale' && value === '1') {
    return 'On Sale'
  }
  if (code === 'new' && value === '1') {
    return 'New Arrivals'
  }
  if (code === 'category_uid' && categoryLabels?.[value]) {
    return `Category: ${categoryLabels[value]}`
  }

  const agg = aggregations.find((a) => a.attribute_code === code)
  const groupName = agg?.label ? formatPlainText(agg.label) : code
  const opt = agg?.options?.find((o) => o.value === value)

  if (code === 'price') {
    const raw = opt ? String(opt.label).replace('-', '_') : value
    const [from, to] = raw.split('_')
    const fromNum = from && from !== '*' ? Number(from) : null
    const toNum = to && to !== '*' ? Number(to) : null
    if (fromNum !== null && !Number.isNaN(fromNum) && toNum !== null && !Number.isNaN(toNum)) {
      return `Price: ${formatPrice(fromNum, 'USD')} – ${formatPrice(toNum, 'USD')}`
    }
    if (fromNum !== null && !Number.isNaN(fromNum)) {
      return `Price: ${formatPrice(fromNum, 'USD')}+`
    }
    if (toNum !== null && !Number.isNaN(toNum)) {
      return `Price: Up to ${formatPrice(toNum, 'USD')}`
    }
  }

  if (!opt) {
    return `${groupName}: ${value}`
  }
  return `${groupName}: ${formatPlainText(opt.label)}`
}

export default function ProductsPage ({ meshUrl, store }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [catalogConfig, setCatalogConfig] = useState(DEFAULT_CATALOG_CONFIG)
  const [categoryLabels, setCategoryLabels] = useState({})
  const [filterOpen, setFilterOpen] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

  const committedQuery = searchParams.get('q') || ''
  const currentPage = parsePageParam(searchParams.get('page'))
  const currentSort = parseSortParam(searchParams.get('sort'))
  const requestedView = parseViewParam(searchParams.get('view'))
  const requestedPageSize = parsePositiveInt(searchParams.get('pageSize'))

  const viewMode = catalogConfig.allowViewSwitch
    ? (requestedView || catalogConfig.defaultView)
    : catalogConfig.defaultView
  const pageSizeOptions = viewMode === 'list'
    ? catalogConfig.listPerPageOptions
    : catalogConfig.gridPerPageOptions
  const defaultPageSizeForMode = viewMode === 'list'
    ? catalogConfig.listPerPage
    : catalogConfig.gridPerPage
  const effectivePageSize = requestedPageSize && pageSizeOptions.includes(requestedPageSize)
    ? requestedPageSize
    : defaultPageSizeForMode

  const filtersKey = searchParams.toString()
  const selectedFilters = useMemo(
    () => parseFiltersFromParams(searchParams),
    [filtersKey]
  )

  const [searchInput, setSearchInput] = useState(committedQuery)
  const [retryKey, setRetryKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [aggregations, setAggregations] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [selectedProduct, setSelectedProduct] = useState(null)

  useEffect(() => {
    setSearchInput(committedQuery)
  }, [committedQuery])

  useEffect(() => {
    function handleScroll () {
      setShowBackToTop((window.scrollY || 0) > 480)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    searchProducts({
      search: committedQuery,
      filters: selectedFilters,
      page: currentPage,
      pageSize: effectivePageSize,
      sort: currentSort,
      meshUrl,
      store
    })
      .then((result) => {
        if (!active) {
          return
        }
        setItems(result.items)
        setTotalCount(result.totalCount)
        setTotalPages(result.pageInfo.totalPages)
        if (Array.isArray(result.aggregations) && result.aggregations.length > 0) {
          setAggregations(result.aggregations)
        }
        if (result.catalogConfig) {
          setCatalogConfig(result.catalogConfig)
        }
        if (result.categoryLabels && Object.keys(result.categoryLabels).length > 0) {
          setCategoryLabels(result.categoryLabels)
        }
      })
      .catch((err) => {
        if (!active) {
          return
        }
        setItems([])
        setTotalCount(0)
        setTotalPages(0)
        setError(err.message || 'Failed to load products.')
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [committedQuery, filtersKey, currentPage, effectivePageSize, currentSort, meshUrl, store, retryKey])

  function updateParams ({
    q,
    page,
    sort,
    filters = selectedFilters,
    view = requestedView,
    pageSize = requestedPageSize
  }) {
    const next = new URLSearchParams()
    const trimmedQ = typeof q === 'string' ? q.trim() : ''
    if (trimmedQ) {
      next.set('q', trimmedQ)
    }
    if (page && page > 1) {
      next.set('page', String(page))
    }
    if (sort && sort !== 'relevance') {
      next.set('sort', sort)
    }
    const targetView = view || catalogConfig.defaultView
    if (targetView && targetView !== catalogConfig.defaultView) {
      next.set('view', targetView)
    }
    const modeDefaultSize = targetView === 'list'
      ? catalogConfig.listPerPage
      : catalogConfig.gridPerPage
    if (pageSize && pageSize !== modeDefaultSize) {
      next.set('pageSize', String(pageSize))
    }
    Object.entries(filters || {}).forEach(([code, values]) => {
      if (Array.isArray(values) && values.length > 0) {
        next.set(`${FILTER_PARAM_PREFIX}${code}`, values.join(','))
      }
    })
    setSearchParams(next)
  }

  function handleViewChange (nextView) {
    if (nextView === viewMode) {
      return
    }
    const nextOptions = nextView === 'list'
      ? catalogConfig.listPerPageOptions
      : catalogConfig.gridPerPageOptions
    const nextDefault = nextView === 'list'
      ? catalogConfig.listPerPage
      : catalogConfig.gridPerPage
    const nextSize = nextOptions.includes(effectivePageSize) ? effectivePageSize : nextDefault
    updateParams({
      q: committedQuery,
      page: 1,
      sort: currentSort,
      view: nextView,
      pageSize: nextSize
    })
  }

  function handlePageSizeChange (nextKey) {
    const nextSize = parsePositiveInt(String(nextKey))
    if (!nextSize) {
      return
    }
    updateParams({
      q: committedQuery,
      page: 1,
      sort: currentSort,
      view: viewMode,
      pageSize: nextSize
    })
  }

  function handleSearchSubmit (event) {
    event.preventDefault()
    updateParams({ q: searchInput, page: 1, sort: currentSort })
  }

  function handleClear () {
    setSearchInput('')
    updateParams({ q: '', page: 1, sort: currentSort })
  }

  function handleToggleFilter (code, value, singleSelect = false) {
    const current = selectedFilters[code] || []
    let nextValues
    if (singleSelect) {
      nextValues = current.includes(value) ? [] : [value]
    } else {
      nextValues = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
    }

    const nextFilters = { ...selectedFilters }
    if (nextValues.length > 0) {
      nextFilters[code] = nextValues
    } else {
      delete nextFilters[code]
    }
    updateParams({ q: committedQuery, page: 1, sort: currentSort, filters: nextFilters })
  }

  function handleApplyPriceRange (token) {
    const nextFilters = { ...selectedFilters }
    if (token) {
      nextFilters.price = [token]
    } else {
      delete nextFilters.price
    }
    updateParams({ q: committedQuery, page: 1, sort: currentSort, filters: nextFilters })
  }

  function handleClearAllFilters () {
    updateParams({ q: committedQuery, page: 1, sort: currentSort, filters: {} })
  }

  function handleSortChange (nextKey) {
    updateParams({ q: committedQuery, page: 1, sort: String(nextKey) })
  }

  function handlePageChange (nextPage) {
    updateParams({ q: committedQuery, page: nextPage, sort: currentSort })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  const activeChips = useMemo(() => {
    const chips = []
    Object.entries(selectedFilters).forEach(([code, values]) => {
      values.forEach((value) => {
        chips.push({
          code,
          value,
          label: resolveFilterOptionLabel(aggregations, categoryLabels, code, value)
        })
      })
    })
    return chips
  }, [selectedFilters, aggregations, categoryLabels])

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * effectivePageSize + 1
  const rangeEnd = Math.min(totalCount, currentPage * effectivePageSize)
  const resultSummary = committedQuery
    ? `Showing ${rangeStart}–${rangeEnd} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'} for "${committedQuery}"`
    : totalCount > 0
      ? `Showing ${rangeStart}–${rangeEnd} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`
      : '0 products available'

  return (
    <Flex direction="column" gap="size-250">
      <HeroBanner
        compact
        eyebrow="Magento Open Source · Adobe API Mesh"
        title="Product Catalog"
        description="Search, filter, sort, and inspect live products fetched via GraphQL through your single API Mesh endpoint."
      />

      <div className="surface-card products-command-bar">
        <button
          type="button"
          className={`filter-toggle-btn${filterOpen || activeChips.length > 0 ? ' is-active' : ''}`}
          aria-expanded={filterOpen}
          aria-controls="product-filters-panel"
          onClick={() => setFilterOpen((open) => !open)}
        >
          <FilterIcon />
          <span>Filter</span>
          {activeChips.length > 0 && (
            <span className="filter-toggle-badge">{activeChips.length}</span>
          )}
        </button>

        <form className="command-search-form" onSubmit={handleSearchSubmit}>
          <div className="command-search-wrap">
            <span className="command-search-icon"><SearchIcon /></span>
            <input
              type="search"
              className="command-search-input"
              aria-label="Search Products"
              placeholder="Search products, SKU, brand..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {(searchInput || committedQuery) && (
              <button
                type="button"
                className="command-search-clear"
                aria-label="Clear"
                disabled={loading}
                onClick={handleClear}
              >
                ×
              </button>
            )}
          </div>
          <button
            type="submit"
            className="command-search-submit"
            disabled={loading}
          >
            Search
          </button>
        </form>

        <div className="command-right-controls">
          <Picker
            label="Sort By"
            labelPosition="side"
            selectedKey={currentSort}
            onSelectionChange={handleSortChange}
            isDisabled={loading}
            width="210px"
            UNSAFE_className="command-picker"
          >
            {PRODUCT_SORT_OPTIONS.map((option) => (
              <Item key={option.key}>{option.label}</Item>
            ))}
          </Picker>

          <Picker
            label="Show"
            labelPosition="side"
            selectedKey={String(effectivePageSize)}
            onSelectionChange={handlePageSizeChange}
            isDisabled={loading}
            width="124px"
            UNSAFE_className="command-picker"
          >
            {pageSizeOptions.map((size) => (
              <Item key={String(size)}>{String(size)}</Item>
            ))}
          </Picker>

          {catalogConfig.allowViewSwitch && (
            <div className="view-mode-toggle" role="group" aria-label="Product layout">
              <button
                type="button"
                className={`view-mode-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                disabled={loading}
                onClick={() => handleViewChange('grid')}
              >
                <GridIcon />
                <span className="view-mode-label">Grid</span>
              </button>
              <button
                type="button"
                className={`view-mode-btn${viewMode === 'list' ? ' is-active' : ''}`}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                disabled={loading}
                onClick={() => handleViewChange('list')}
              >
                <ListIcon />
                <span className="view-mode-label">List</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="products-meta-strip">
        <Flex gap="size-100" wrap alignItems="center" flex={1}>
          {activeChips.map((chip) => (
            <button
              key={`${chip.code}-${chip.value}`}
              type="button"
              className="active-filter-chip"
              onClick={() => handleToggleFilter(chip.code, chip.value, chip.code === 'price' || chip.code === 'sale' || chip.code === 'new')}
              aria-label={`Remove filter ${chip.label}`}
            >
              <span>{chip.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
          {activeChips.length > 0 && (
            <button
              type="button"
              className="filter-more-btn"
              onClick={handleClearAllFilters}
            >
              Clear all
            </button>
          )}
        </Flex>

        <Flex alignItems="center" gap="size-150" wrap>
          {loading ? (
            <SkeletonBlock width="180px" height="14px" />
          ) : (
            <Text UNSAFE_className="muted-copy">{resultSummary}</Text>
          )}
          {!loading && totalPages > 0 && (
            <Text UNSAFE_className="muted-copy">
              Page {currentPage} of {totalPages}
            </Text>
          )}
        </Flex>
      </div>

      <div className={`products-layout${filterOpen ? ' is-filter-open' : ' is-filter-closed'}`}>
        <FilterSidebar
          aggregations={aggregations}
          categoryLabels={categoryLabels}
          selectedFilters={selectedFilters}
          loading={loading}
          isOpen={filterOpen}
          onClose={() => setFilterOpen(false)}
          onToggleFilter={handleToggleFilter}
          onApplyPriceRange={handleApplyPriceRange}
          onClearAll={handleClearAllFilters}
        />

        <Flex direction="column" gap="size-250" UNSAFE_className="products-main">
          {error && (
            <InlineAlert variant="negative">
              <Heading>Unable to Load Products</Heading>
              <Content>
                <Flex direction="column" gap="size-150" alignItems="start">
                  <Text>{error}</Text>
                  <Button variant="secondary" onPress={() => setRetryKey((k) => k + 1)}>
                    Retry
                  </Button>
                </Flex>
              </Content>
            </InlineAlert>
          )}

          {loading && (
            <ProductGridSkeleton count={effectivePageSize} layout={viewMode} />
          )}

          {!loading && !error && items.length === 0 && (
            <View padding="size-500" UNSAFE_className="surface-card">
              <Flex direction="column" alignItems="center" gap="size-150">
                <Heading level={3} margin={0}>No products found</Heading>
                <Text UNSAFE_className="muted-copy">
                  {committedQuery || activeChips.length > 0
                    ? 'Try adjusting your search term or clearing selected filters.'
                    : 'No products are currently available from the catalog.'}
                </Text>
                {(committedQuery || activeChips.length > 0) && (
                  <Button
                    variant="secondary"
                    onPress={() => {
                      setSearchInput('')
                      updateParams({ q: '', page: 1, sort: currentSort, filters: {} })
                    }}
                  >
                    Reset search &amp; filters
                  </Button>
                )}
              </Flex>
            </View>
          )}

          {!loading && !error && items.length > 0 && (
            <>
              <div className={viewMode === 'list' ? 'products-list' : 'products-grid'}>
                {items.map((product) => (
                  <ProductCard
                    key={product.uid || product.sku}
                    product={product}
                    layout={viewMode}
                    showRatings={catalogConfig.reviewsEnabled}
                    onSelectProduct={setSelectedProduct}
                  />
                ))}
              </div>

              <PaginationBar
                currentPage={currentPage}
                totalPages={totalPages}
                loading={loading}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </Flex>
      </div>

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top-btn"
          aria-label="Back to top"
          onClick={() => window.scrollTo?.({ top: 0, behavior: 'smooth' })}
        >
          ↑ Top
        </button>
      )}

      <ProductDetailModal
        product={selectedProduct}
        meshUrl={meshUrl}
        store={store}
        onDismiss={() => setSelectedProduct(null)}
      />
    </Flex>
  )
}
