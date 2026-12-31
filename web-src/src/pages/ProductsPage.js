import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Button,
  Content,
  Flex,
  Form,
  Heading,
  InlineAlert,
  Item,
  Picker,
  ProgressCircle,
  Text,
  TextField,
  View
} from '@adobe/react-spectrum'
import { DEFAULT_PAGE_SIZE, PRODUCT_SORT_OPTIONS, searchProducts } from '../api/products'
import ProductCard from '../components/ProductCard'
import ProductDetailModal from '../components/ProductDetailModal'

const VALID_SORT_KEYS = new Set(PRODUCT_SORT_OPTIONS.map((opt) => opt.key))

function parsePageParam (raw) {
  const num = Number.parseInt(raw || '', 10)
  return Number.isInteger(num) && num >= 1 ? num : 1
}

function parseSortParam (raw) {
  return VALID_SORT_KEYS.has(raw) ? raw : 'relevance'
}

export default function ProductsPage ({ meshUrl, store }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const committedQuery = searchParams.get('q') || ''
  const currentPage = parsePageParam(searchParams.get('page'))
  const currentSort = parseSortParam(searchParams.get('sort'))

  const [searchInput, setSearchInput] = useState(committedQuery)
  const [retryKey, setRetryKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [selectedProduct, setSelectedProduct] = useState(null)

  useEffect(() => {
    setSearchInput(committedQuery)
  }, [committedQuery])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    searchProducts({
      search: committedQuery,
      page: currentPage,
      pageSize: DEFAULT_PAGE_SIZE,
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
  }, [committedQuery, currentPage, currentSort, meshUrl, store, retryKey])

  function updateParams ({ q, page, sort }) {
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
    setSearchParams(next)
  }

  function handleSearchSubmit (event) {
    event.preventDefault()
    updateParams({ q: searchInput, page: 1, sort: currentSort })
  }

  function handleClear () {
    setSearchInput('')
    updateParams({ q: '', page: 1, sort: currentSort })
  }

  function handleSortChange (nextKey) {
    updateParams({ q: committedQuery, page: 1, sort: String(nextKey) })
  }

  function handlePageChange (nextPage) {
    updateParams({ q: committedQuery, page: nextPage, sort: currentSort })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  const isPrevDisabled = loading || currentPage <= 1
  const isNextDisabled = loading || totalPages === 0 || currentPage >= totalPages

  return (
    <Flex direction="column" gap="size-300">
      <View
        elementType="section"
        borderRadius="large"
        padding="size-400"
        UNSAFE_className="hero-banner products-hero"
      >
        <Flex direction="column" gap="size-150" maxWidth="720px">
          <span className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Magento Open Source · Adobe API Mesh
          </span>
          <Heading level={1} margin={0} UNSAFE_className="products-hero-title">
            Product Catalog
          </Heading>
          <Text UNSAFE_className="hero-copy">
            Search, sort, and inspect live products fetched via GraphQL through your single API Mesh endpoint.
          </Text>
        </Flex>
      </View>

      <View elementType="section" padding="size-300" UNSAFE_className="surface-card">
        <Form validationBehavior="aria" onSubmit={handleSearchSubmit}>
          <div className="products-toolbar">
            <TextField
              label="Search Products"
              value={searchInput}
              onChange={setSearchInput}
              width="100%"
            />

            <Picker
              label="Sort By"
              selectedKey={currentSort}
              onSelectionChange={handleSortChange}
              width="100%"
              isDisabled={loading}
            >
              {PRODUCT_SORT_OPTIONS.map((option) => (
                <Item key={option.key}>{option.label}</Item>
              ))}
            </Picker>

            <Flex gap="size-100" alignItems="center" UNSAFE_className="field-aligned-btn-group">
              <Button type="submit" variant="accent" isDisabled={loading}>
                Search
              </Button>
              {(searchInput || committedQuery) && (
                <Button variant="secondary" isDisabled={loading} onPress={handleClear}>
                  Clear
                </Button>
              )}
            </Flex>
          </div>
        </Form>
      </View>

      <Flex justifyContent="space-between" alignItems="center" wrap gap="size-150">
        <Text UNSAFE_className="muted-copy">
          {loading
            ? 'Loading products...'
            : committedQuery
              ? `${totalCount} ${totalCount === 1 ? 'product' : 'products'} found for "${committedQuery}"`
              : `${totalCount} ${totalCount === 1 ? 'product' : 'products'} available`}
        </Text>
        {!loading && totalPages > 0 && (
          <Text UNSAFE_className="muted-copy">
            Page {currentPage} of {totalPages}
          </Text>
        )}
      </Flex>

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
        <View paddingY="size-600">
          <Flex direction="column" alignItems="center" justifyContent="center" gap="size-150">
            <ProgressCircle aria-label="Loading products" isIndeterminate size="L" />
            <Text UNSAFE_className="muted-copy">Fetching products from API Mesh...</Text>
          </Flex>
        </View>
      )}

      {!loading && !error && items.length === 0 && (
        <View padding="size-500" UNSAFE_className="surface-card">
          <Flex direction="column" alignItems="center" gap="size-150">
            <Heading level={3} margin={0}>No products found</Heading>
            <Text UNSAFE_className="muted-copy">
              {committedQuery
                ? `Try a different search term than "${committedQuery}".`
                : 'No products are currently available from the catalog.'}
            </Text>
            {committedQuery && (
              <Button variant="secondary" onPress={handleClear}>Clear search</Button>
            )}
          </Flex>
        </View>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="products-grid">
            {items.map((product) => (
              <ProductCard
                key={product.uid || product.sku}
                product={product}
                onSelectProduct={setSelectedProduct}
              />
            ))}
          </div>

          <View padding="size-200" UNSAFE_className="surface-card">
            <Flex justifyContent="space-between" alignItems="center" wrap gap="size-150" UNSAFE_className="pagination-bar">
              <Button
                variant="secondary"
                isDisabled={isPrevDisabled}
                onPress={() => handlePageChange(currentPage - 1)}
              >
                Previous
              </Button>
              <Text UNSAFE_className="muted-copy">
                Page {currentPage} of {totalPages || 1}
              </Text>
              <Button
                variant="secondary"
                isDisabled={isNextDisabled}
                onPress={() => handlePageChange(currentPage + 1)}
              >
                Next
              </Button>
            </Flex>
          </View>
        </>
      )}

      <ProductDetailModal
        product={selectedProduct}
        onDismiss={() => setSelectedProduct(null)}
      />
    </Flex>
  )
}
