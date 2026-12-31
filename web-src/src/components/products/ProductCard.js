import React, { useState } from 'react'
import { Button, Flex, Heading, Text, View } from '@adobe/react-spectrum'
import { formatPlainText, formatPrice } from '../../utils/formatters'
import ProductMedia from '../common/ProductMedia'
import StockBadge from '../common/StockBadge'

function getSecondaryImageUrl (product, primaryUrl) {
  if (!Array.isArray(product?.media_gallery)) {
    return ''
  }
  const candidate = product.media_gallery
    .filter((item) => item && !item.disabled && item.url && item.url !== primaryUrl)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0]
  return candidate?.url || ''
}

function formatCompactRating (percent) {
  if (typeof percent !== 'number' || Number.isNaN(percent)) {
    return ''
  }
  return (Math.max(0, Math.min(100, percent)) / 20).toFixed(1)
}

export default function ProductCard ({
  product,
  onSelectProduct,
  layout = 'grid',
  showRatings = false
}) {
  const [hovered, setHovered] = useState(false)
  const isList = layout === 'list'
  const primaryImageUrl = product?.small_image?.url || product?.image?.url || ''
  const secondaryImageUrl = !isList ? getSecondaryImageUrl(product, primaryImageUrl) : ''
  const imageUrl = hovered && secondaryImageUrl ? secondaryImageUrl : primaryImageUrl
  const name = formatPlainText(product?.name) || 'Untitled Product'
  const imageAlt = formatPlainText(product?.small_image?.label || product?.name) || name
  const sku = product?.sku || '—'
  const shortDesc = isList
    ? formatPlainText(product?.short_description?.html || product?.description?.html)
    : ''
  const snippet = shortDesc.length > 160 ? `${shortDesc.slice(0, 157)}…` : shortDesc
  const priceInfo = product?.price_range?.minimum_price
  const finalPrice = priceInfo?.final_price
  const regularPrice = priceInfo?.regular_price
  const discount = priceInfo?.discount
  const hasDiscount = (
    typeof regularPrice?.value === 'number' &&
    typeof finalPrice?.value === 'number' &&
    regularPrice.value > finalPrice.value
  )
  const reviewCount = typeof product?.review_count === 'number' ? product.review_count : 0
  const ratingValue = formatCompactRating(product?.rating_summary)
  const showRatingRow = showRatings && reviewCount > 0 && Boolean(ratingValue)

  const handleSelect = () => {
    if (onSelectProduct) {
      onSelectProduct(product)
    }
  }

  return (
    <View
      elementType="article"
      UNSAFE_className={`surface-card surface-card-interactive product-card${isList ? ' product-card-list' : ''}`}
    >
      <button
        type="button"
        className={`product-card-media-trigger${isList ? ' product-list-media-trigger' : ''}`}
        onClick={handleSelect}
        onMouseEnter={() => secondaryImageUrl && setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        aria-label={`View details for ${name}`}
      >
        <ProductMedia
          src={imageUrl}
          alt={imageAlt}
          wrapperClassName={isList ? 'product-list-media-wrap' : 'product-card-media-wrap'}
          badge={hasDiscount && discount?.percent_off > 0 ? (
            <span className="product-discount-pill">-{Math.round(discount.percent_off)}%</span>
          ) : null}
        />
      </button>

      <Flex
        direction="column"
        gap="size-100"
        flex
        UNSAFE_className={`product-card-body${isList ? ' product-list-body' : ''}`}
      >
        <Flex justifyContent="space-between" alignItems="center" gap="size-100" wrap>
          <Text UNSAFE_className="product-sku">SKU: {sku}</Text>
          <StockBadge status={product?.stock_status} />
        </Flex>

        <Heading level={3} margin={0} UNSAFE_className={`product-card-title${isList ? '' : ' product-card-title-clamp'}`}>
          <button
            type="button"
            className="product-card-title-trigger"
            onClick={handleSelect}
          >
            {name}
          </button>
        </Heading>

        {showRatingRow && (
          <div className="product-card-rating" aria-label={`Rated ${ratingValue} out of 5 from ${reviewCount} reviews`}>
            <span className="product-card-star" aria-hidden="true">★</span>
            <span className="product-card-rating-score">{ratingValue}</span>
            <span className="product-card-rating-count">({reviewCount})</span>
          </div>
        )}

        {isList && snippet && (
          <Text UNSAFE_className="product-list-snippet">{snippet}</Text>
        )}

        <div className={isList ? 'product-list-actions' : 'product-card-footer'}>
          <Flex alignItems="baseline" gap="size-100" wrap UNSAFE_className="product-price-row">
            <Text UNSAFE_className="product-price-final">
              {formatPrice(finalPrice?.value, finalPrice?.currency) || 'Price unavailable'}
            </Text>
            {hasDiscount && (
              <Text UNSAFE_className="product-price-regular">
                {formatPrice(regularPrice?.value, regularPrice?.currency)}
              </Text>
            )}
          </Flex>

          <Button
            variant="secondary"
            width={isList ? undefined : '100%'}
            onPress={handleSelect}
          >
            View Details
          </Button>
        </div>
      </Flex>
    </View>
  )
}
