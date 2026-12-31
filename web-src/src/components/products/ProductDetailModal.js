import React, { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Header,
  Heading,
  InlineAlert,
  Item,
  TabList,
  TabPanels,
  Tabs,
  Text,
  View
} from '@adobe/react-spectrum'
import {
  formatProductType,
  getProductDetail,
  normalizeProductAttributes
} from '../../api/products'
import { formatPlainText, formatPrice } from '../../utils/formatters'
import ProductMedia from '../common/ProductMedia'
import { AttributeRowsSkeleton, SkeletonBlock } from '../common/SkeletonLoaders'
import StockBadge from '../common/StockBadge'

function buildGallery (product) {
  const rawGallery = Array.isArray(product?.media_gallery)
    ? product.media_gallery
      .filter((item) => item && !item.disabled && item.url)
      .slice()
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    : []

  if (rawGallery.length > 0) {
    return rawGallery
  }

  const fallback = []
  const primaryUrl = product?.image?.url || product?.small_image?.url
  if (primaryUrl) {
    fallback.push({
      url: primaryUrl,
      label: product?.image?.label || product?.small_image?.label || product?.name || 'Product image'
    })
  }
  return fallback
}

function getStatusBadgeVariant (status) {
  const normalized = String(status || '').trim().toLowerCase()
  if (normalized === 'enabled' || normalized === 'active') {
    return 'positive'
  }
  if (normalized === 'disabled' || normalized === 'inactive') {
    return 'negative'
  }
  return 'neutral'
}

function formatStarRating (percent) {
  if (typeof percent !== 'number' || Number.isNaN(percent)) {
    return null
  }
  const clamped = Math.max(0, Math.min(100, percent))
  const outOfFive = clamped / 20
  const filled = Math.round(outOfFive)
  return {
    outOfFive: outOfFive.toFixed(1),
    percent: Math.round(clamped),
    starsText: `${'★'.repeat(filled)}${'☆'.repeat(5 - filled)}`
  }
}

function formatReviewDate (dateStr) {
  if (typeof dateStr !== 'string' || !dateStr.trim()) {
    return ''
  }
  const isoCandidate = dateStr.trim().replace(' ', 'T')
  const parsed = new Date(isoCandidate)
  if (Number.isNaN(parsed.getTime())) {
    return dateStr.trim()
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(parsed)
}

export default function ProductDetailModal ({ product, meshUrl, store, onDismiss }) {
  const sku = product?.sku || ''
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    setActiveImageIndex(0)
    setActiveTab('overview')
    setDetail(null)
    setDetailError('')

    if (!sku) {
      setDetailLoading(false)
      return undefined
    }

    let active = true
    setDetailLoading(true)

    getProductDetail(sku, { meshUrl, store })
      .then((result) => {
        if (!active) {
          return
        }
        if (result) {
          setDetail(result)
        }
      })
      .catch((err) => {
        if (!active) {
          return
        }
        setDetailError(err?.message || 'Could not load extended product details.')
      })
      .finally(() => {
        if (active) {
          setDetailLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [sku, meshUrl, store])

  const merged = useMemo(
    () => (detail ? { ...product, ...detail } : product),
    [product, detail]
  )

  const gallery = useMemo(() => buildGallery(merged), [merged])
  const safeImageIndex = activeImageIndex < gallery.length ? activeImageIndex : 0
  const activeImage = gallery[safeImageIndex]

  const { attributes, status, flags } = useMemo(
    () => normalizeProductAttributes(merged),
    [merged]
  )

  const name = formatPlainText(merged?.name) || 'Product Details'
  const imageUrl = activeImage?.url || ''
  const imageAlt = formatPlainText(activeImage?.label || merged?.name) || name
  const shortDesc = formatPlainText(merged?.short_description?.html)
  const fullDesc = formatPlainText(merged?.description?.html)
  const description = fullDesc || shortDesc || 'No description available for this product.'
  const displaySku = merged?.sku || '—'
  const productType = formatProductType(merged?.__typename)
  const categories = Array.isArray(merged?.categories) ? merged.categories.filter(Boolean) : []
  const configurableOptions = Array.isArray(merged?.configurable_options)
    ? merged.configurable_options.filter(Boolean)
    : []

  const minPrice = merged?.price_range?.minimum_price
  const maxFinalPrice = merged?.price_range?.maximum_price?.final_price
  const finalPrice = minPrice?.final_price
  const regularPrice = minPrice?.regular_price
  const discount = minPrice?.discount
  const hasDiscount = (
    typeof regularPrice?.value === 'number' &&
    typeof finalPrice?.value === 'number' &&
    regularPrice.value > finalPrice.value
  )
  const hasPriceRange = (
    typeof maxFinalPrice?.value === 'number' &&
    typeof finalPrice?.value === 'number' &&
    maxFinalPrice.value > finalPrice.value
  )

  const formattedMinPrice = formatPrice(finalPrice?.value, finalPrice?.currency)
  const formattedMaxPrice = formatPrice(maxFinalPrice?.value, maxFinalPrice?.currency)
  const priceDisplay = hasPriceRange
    ? `${formattedMinPrice} – ${formattedMaxPrice}`
    : formattedMinPrice || 'Price unavailable'

  const reviewsEnabled = merged?.product_reviews_enabled === true
  const reviewItems = Array.isArray(merged?.reviews?.items)
    ? merged.reviews.items.filter(Boolean)
    : []
  const reviewCount = typeof merged?.review_count === 'number' ? merged.review_count : reviewItems.length
  const totalReviewCount = Math.max(reviewCount, reviewItems.length)
  const ratingSummary = typeof merged?.rating_summary === 'number' ? merged.rating_summary : null
  const summaryRating = formatStarRating(ratingSummary)
  const showReviewsTab = reviewsEnabled && totalReviewCount > 0 && reviewItems.length > 0

  const lowStockCount = typeof merged?.only_x_left_in_stock === 'number' && merged.only_x_left_in_stock > 0
    ? merged.only_x_left_in_stock
    : null

  const weightAttr = attributes.find((attr) => attr.code === 'weight')

  const coreSpecRows = [
    { code: 'sku', label: 'SKU', value: displaySku },
    { code: 'product_type', label: 'Product Type', value: productType || '—' },
    { code: 'uid', label: 'UID', value: merged?.uid || '—' },
    { code: 'stock_status', label: 'Stock Status', value: merged?.stock_status || '—' }
  ]
  if (lowStockCount !== null) {
    coreSpecRows.push({
      code: 'only_x_left_in_stock',
      label: 'Only X Left in Stock',
      value: String(lowStockCount)
    })
  }
  const allSpecRows = [...coreSpecRows, ...attributes]

  const categoryPaths = categories
    .map((cat) => cat.url_path)
    .filter(Boolean)

  const tabItems = [
    { key: 'overview', label: 'Overview' },
    { key: 'attributes', label: `Attributes (${allSpecRows.length})` },
    { key: 'seo', label: 'SEO & Meta' }
  ]
  if (showReviewsTab) {
    tabItems.push({ key: 'reviews', label: `Reviews & Ratings (${totalReviewCount})` })
  }

  const resolvedTab = tabItems.some((item) => item.key === activeTab) ? activeTab : 'overview'

  function renderTabPanel (key) {
    if (key === 'overview') {
      return (
        <View paddingTop="size-250">
          <div className="product-modal-grid">
            <Flex direction="column" gap="size-150">
              <ProductMedia
                src={imageUrl}
                alt={imageAlt}
                wrapperClassName="product-modal-media-wrap"
                imgClassName="product-modal-media"
                loading="eager"
              />
              {gallery.length > 1 && (
                <div className="product-gallery-thumbs" role="group" aria-label="Product images">
                  {gallery.map((item, index) => {
                    const thumbAlt = formatPlainText(item.label || `${name} image ${index + 1}`)
                    const isActive = index === safeImageIndex
                    return (
                      <button
                        key={`${item.url}-${index}`}
                        type="button"
                        className={`product-gallery-thumb${isActive ? ' is-active' : ''}`}
                        onClick={() => setActiveImageIndex(index)}
                        aria-label={`View image ${index + 1}: ${thumbAlt}`}
                        aria-pressed={isActive}
                      >
                        <img src={item.url} alt="" />
                      </button>
                    )
                  })}
                </div>
              )}
            </Flex>

            <Flex direction="column" gap="size-200">
              <Flex alignItems="baseline" gap="size-125" wrap>
                <Text UNSAFE_className="product-modal-price">{priceDisplay}</Text>
                {hasDiscount && (
                  <Text UNSAFE_className="product-price-regular">
                    {formatPrice(regularPrice?.value, regularPrice?.currency)}
                  </Text>
                )}
                {hasDiscount && discount?.amount_off > 0 && (
                  <Badge variant="positive">
                    Off {formatPrice(discount.amount_off, finalPrice?.currency)}
                  </Badge>
                )}
              </Flex>

              <div className="product-quick-facts">
                <div>
                  <span className="product-fact-label">SKU</span>
                  <span className="product-fact-value">{displaySku}</span>
                </div>
                <div>
                  <span className="product-fact-label">Type</span>
                  <span className="product-fact-value">{productType || '—'}</span>
                </div>
                <div>
                  <span className="product-fact-label">Weight</span>
                  <span className="product-fact-value">{weightAttr ? weightAttr.value : '—'}</span>
                </div>
                <div>
                  <span className="product-fact-label">Categories</span>
                  <span className="product-fact-value">{categories.length > 0 ? categories.length : '—'}</span>
                </div>
              </div>

              {shortDesc && shortDesc !== fullDesc && (
                <Text UNSAFE_className="product-modal-short-desc">{shortDesc}</Text>
              )}

              <Divider size="S" />

              <Flex direction="column" gap="size-75">
                <Text UNSAFE_className="product-subsection-title">Description</Text>
                <Text UNSAFE_className="product-modal-description">{description}</Text>
              </Flex>

              {configurableOptions.length > 0 && (
                <Flex direction="column" gap="size-125">
                  <Divider size="S" />
                  <Text UNSAFE_className="product-subsection-title">Available Options</Text>
                  {configurableOptions.map((option) => (
                    <Flex key={option.attribute_code} direction="column" gap="size-75">
                      <Text UNSAFE_className="product-option-label">
                        {formatPlainText(option.label || option.attribute_code)}
                      </Text>
                      <Flex gap="size-75" wrap>
                        {(option.values || []).map((optVal) => (
                          <span
                            key={`${option.attribute_code}-${optVal.value_index}`}
                            className="product-option-chip"
                          >
                            {formatPlainText(optVal.label)}
                          </span>
                        ))}
                      </Flex>
                    </Flex>
                  ))}
                </Flex>
              )}

              {categories.length > 0 && (
                <Flex direction="column" gap="size-75">
                  <Divider size="S" />
                  <Text UNSAFE_className="product-subsection-title">Categories</Text>
                  <Flex gap="size-75" wrap>
                    {categories.map((cat) => (
                      <Badge key={cat.uid || cat.name} variant="neutral">
                        {formatPlainText(cat.name)}
                      </Badge>
                    ))}
                  </Flex>
                </Flex>
              )}
            </Flex>
          </div>
        </View>
      )
    }

    if (key === 'attributes') {
      return (
        <View paddingTop="size-250">
          <Flex direction="column" gap="size-150">
            {merged?.custom_attributes_unavailable && (
              <InlineAlert variant="info">
                <Heading>Partial Attributes</Heading>
                <Content>
                  Some custom attributes for this SKU could not be returned by Magento (null attribute value). Standard catalog fields, SEO metadata, and reviews are loaded normally.
                </Content>
              </InlineAlert>
            )}

            {detailLoading ? (
              <SkeletonBlock width="240px" height="14px" />
            ) : (
              <Text UNSAFE_className="muted-copy">
                {`Showing ${allSpecRows.length} catalog and custom attributes.`}
              </Text>
            )}

            <div className="product-attributes-scroll">
              <table className="product-attributes-table">
                <thead>
                  <tr>
                    <th scope="col">Attribute</th>
                    <th scope="col">Code</th>
                    <th scope="col">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {allSpecRows.map((row) => (
                    <tr key={row.code}>
                      <th scope="row">{row.label}</th>
                      <td><code>{row.code}</code></td>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                  {detailLoading && <AttributeRowsSkeleton rows={5} />}
                </tbody>
              </table>
            </div>
          </Flex>
        </View>
      )
    }

    if (key === 'seo') {
      return (
        <View paddingTop="size-250">
          <div className="product-attributes-scroll">
            <table className="product-attributes-table">
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">URL Key</th>
                  <td>{merged?.url_key ? <code>{merged.url_key}</code> : '—'}</td>
                </tr>
                <tr>
                  <th scope="row">Meta Title</th>
                  <td>{formatPlainText(merged?.meta_title) || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">Meta Description</th>
                  <td>{formatPlainText(merged?.meta_description) || '—'}</td>
                </tr>
                {reviewsEnabled && (
                  <>
                    <tr>
                      <th scope="row">Rating Summary</th>
                      <td>{ratingSummary !== null ? `${ratingSummary}%` : '—'}</td>
                    </tr>
                    <tr>
                      <th scope="row">Review Count</th>
                      <td>{String(reviewCount)}</td>
                    </tr>
                  </>
                )}
                <tr>
                  <th scope="row">Category Paths</th>
                  <td>{categoryPaths.length > 0 ? categoryPaths.join(', ') : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </View>
      )
    }

    return (
      <View paddingTop="size-250">
        <Flex direction="column" gap="size-200">
          <div className="product-review-summary">
            <Flex alignItems="center" gap="size-200" wrap>
              {summaryRating && (
                <Text UNSAFE_className="product-review-score">{summaryRating.outOfFive} / 5</Text>
              )}
              <Flex direction="column" gap="size-50">
                {summaryRating && (
                  <span
                    className="product-review-stars"
                    aria-label={`${summaryRating.outOfFive} out of 5 stars`}
                  >
                    {summaryRating.starsText}
                  </span>
                )}
                <Text UNSAFE_className="muted-copy">
                  Based on {totalReviewCount} {totalReviewCount === 1 ? 'review' : 'reviews'}
                </Text>
              </Flex>
              {summaryRating && (
                <Badge variant="seafoam">{summaryRating.percent}% average</Badge>
              )}
            </Flex>
          </div>

          <Flex direction="column" gap="size-150">
            {reviewItems.map((review, index) => {
              const itemRating = formatStarRating(review?.average_rating)
              const breakdown = Array.isArray(review?.ratings_breakdown)
                ? review.ratings_breakdown.filter((entry) => entry && entry.name)
                : []
              const formattedDate = formatReviewDate(review?.created_at)
              return (
                <article
                  key={`${review?.nickname || 'reviewer'}-${review?.created_at || index}-${index}`}
                  className="product-review-card"
                >
                  <Flex justifyContent="space-between" alignItems="center" wrap gap="size-100">
                    <Flex alignItems="center" gap="size-125" wrap>
                      <Text UNSAFE_className="product-review-author">
                        {formatPlainText(review?.nickname) || 'Anonymous'}
                      </Text>
                      {formattedDate && (
                        <Text UNSAFE_className="product-review-date">{formattedDate}</Text>
                      )}
                    </Flex>
                    {itemRating && (
                      <Flex alignItems="center" gap="size-75">
                        <span
                          className="product-review-stars product-review-stars-sm"
                          aria-label={`${itemRating.outOfFive} out of 5 stars`}
                        >
                          {itemRating.starsText}
                        </span>
                        <Badge variant="neutral">{itemRating.percent}%</Badge>
                      </Flex>
                    )}
                  </Flex>

                  {review?.summary && (
                    <Text UNSAFE_className="product-review-title">
                      {formatPlainText(review.summary)}
                    </Text>
                  )}

                  {review?.text && (
                    <Text UNSAFE_className="product-review-body">
                      {formatPlainText(review.text)}
                    </Text>
                  )}

                  {breakdown.length > 0 && (
                    <Flex gap="size-75" wrap>
                      {breakdown.map((entry) => (
                        <Badge key={`${entry.name}-${entry.value}`} variant="info">
                          {formatPlainText(entry.name)}: {formatPlainText(String(entry.value))}/5
                        </Badge>
                      ))}
                    </Flex>
                  )}
                </article>
              )
            })}
          </Flex>
        </Flex>
      </View>
    )
  }

  return (
    <DialogContainer isDismissable onDismiss={onDismiss} type="modal">
      {product ? (
        <Dialog size="L" UNSAFE_className="product-detail-dialog">
          <Heading>{name}</Heading>
          <Header>
            <Flex alignItems="center" gap="size-150" wrap>
              <Text UNSAFE_className="product-sku">SKU: {displaySku}</Text>
              {detailLoading && (
                <span
                  className="detail-loading-skeleton"
                  role="status"
                  aria-busy="true"
                  aria-label="Loading full product details"
                >
                  <SkeletonBlock width="84px" height="18px" radius="999px" />
                </span>
              )}
            </Flex>
          </Header>
          <Divider />
          <Content UNSAFE_className="product-detail-content">
            <Flex direction="column" gap="size-200">
              {detailError && (
                <InlineAlert variant="notice">
                  <Heading>Limited Preview</Heading>
                  <Content>{detailError}</Content>
                </InlineAlert>
              )}

              <Flex gap="size-100" wrap alignItems="center" UNSAFE_className="product-badge-strip">
                <StockBadge status={merged?.stock_status} />
                {lowStockCount !== null && (
                  <Badge variant="yellow">Only {lowStockCount} left</Badge>
                )}
                {status && (
                  <Badge variant={getStatusBadgeVariant(status)}>Status: {status}</Badge>
                )}
                {productType && (
                  <Badge variant="info">{productType}</Badge>
                )}
                {hasDiscount && discount?.percent_off > 0 && (
                  <Badge variant="positive">Save {Math.round(discount.percent_off)}%</Badge>
                )}
                {reviewsEnabled && totalReviewCount > 0 && (
                  <Badge variant="seafoam">
                    {ratingSummary !== null ? `Rating ${ratingSummary}%` : 'Reviewed'} ({totalReviewCount} {totalReviewCount === 1 ? 'review' : 'reviews'})
                  </Badge>
                )}
                {flags.map((flag) => (
                  <Badge key={flag.code} variant={flag.variant}>{flag.label}</Badge>
                ))}
              </Flex>

              <Tabs
                aria-label="Product details tabs"
                selectedKey={resolvedTab}
                onSelectionChange={(key) => setActiveTab(String(key))}
                UNSAFE_className="product-detail-tabs"
              >
                <TabList>
                  {tabItems.map((tab) => (
                    <Item key={tab.key}>{tab.label}</Item>
                  ))}
                </TabList>

                <TabPanels>
                  {tabItems.map((tab) => (
                    <Item key={tab.key}>
                      {renderTabPanel(tab.key)}
                    </Item>
                  ))}
                </TabPanels>
              </Tabs>
            </Flex>
          </Content>
          <ButtonGroup>
            <Button variant="primary" onPress={onDismiss}>Close</Button>
          </ButtonGroup>
        </Dialog>
      ) : null}
    </DialogContainer>
  )
}
