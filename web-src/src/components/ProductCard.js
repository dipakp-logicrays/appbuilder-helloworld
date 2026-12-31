import React, { useEffect, useState } from 'react'
import { Badge, Button, Flex, Heading, Text, View } from '@adobe/react-spectrum'
import { formatPlainText, formatPrice } from '../api/products'

function getStockBadge (stockStatus) {
  if (stockStatus === 'IN_STOCK') {
    return { variant: 'positive', label: 'In Stock' }
  }
  if (stockStatus === 'OUT_OF_STOCK') {
    return { variant: 'negative', label: 'Out of Stock' }
  }
  return { variant: 'neutral', label: stockStatus ? formatPlainText(stockStatus) : 'Unknown' }
}

export default function ProductCard ({ product, onSelectProduct }) {
  const imageUrl = product?.small_image?.url || product?.image?.url || ''
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [imageUrl])

  const name = formatPlainText(product?.name) || 'Untitled Product'
  const imageAlt = formatPlainText(product?.small_image?.label || product?.name) || name
  const sku = product?.sku || '—'
  const priceInfo = product?.price_range?.minimum_price
  const finalPrice = priceInfo?.final_price
  const regularPrice = priceInfo?.regular_price
  const discount = priceInfo?.discount
  const hasDiscount = (
    typeof regularPrice?.value === 'number' &&
    typeof finalPrice?.value === 'number' &&
    regularPrice.value > finalPrice.value
  )
  const stock = getStockBadge(product?.stock_status)

  return (
    <View
      elementType="article"
      UNSAFE_className="surface-card surface-card-interactive product-card"
    >
      <div className="product-card-media-wrap">
        {imageUrl && !imgFailed ? (
          <img
            src={imageUrl}
            alt={imageAlt}
            className="product-card-media"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="product-card-placeholder" aria-label="No product image">
            <span>No Image</span>
          </div>
        )}
        {hasDiscount && discount?.percent_off > 0 && (
          <span className="product-discount-pill">-{Math.round(discount.percent_off)}%</span>
        )}
      </div>

      <Flex direction="column" gap="size-100" flex UNSAFE_className="product-card-body">
        <Flex justifyContent="space-between" alignItems="center" gap="size-100">
          <Text UNSAFE_className="product-sku">SKU: {sku}</Text>
          <Badge variant={stock.variant}>{stock.label}</Badge>
        </Flex>

        <Heading level={3} margin={0} UNSAFE_className="product-card-title">
          {name}
        </Heading>

        <div className="product-card-footer">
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
            width="100%"
            onPress={() => onSelectProduct && onSelectProduct(product)}
          >
            View Details
          </Button>
        </div>
      </Flex>
    </View>
  )
}
