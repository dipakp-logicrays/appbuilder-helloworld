import React, { useEffect, useState } from 'react'
import {
  Badge,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Heading,
  Text
} from '@adobe/react-spectrum'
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

export default function ProductDetailModal ({ product, onDismiss }) {
  const imageUrl = product?.image?.url || product?.small_image?.url || ''
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [imageUrl])

  const name = formatPlainText(product?.name) || 'Product Details'
  const imageAlt = formatPlainText(product?.image?.label || product?.small_image?.label || product?.name) || name
  const shortDesc = formatPlainText(product?.short_description?.html)
  const fullDesc = formatPlainText(product?.description?.html)
  const description = fullDesc || shortDesc || 'No description available for this product.'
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
    <DialogContainer isDismissable onDismiss={onDismiss} type="modal">
      {product ? (
        <Dialog size="L">
          <Heading>{name}</Heading>
          <Divider />
          <Content>
            <div className="product-modal-grid">
              <div className="product-modal-media-wrap">
                {imageUrl && !imgFailed ? (
                  <img
                    src={imageUrl}
                    alt={imageAlt}
                    className="product-modal-media"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div className="product-card-placeholder" aria-label="No product image">
                    <span>No Image</span>
                  </div>
                )}
              </div>

              <Flex direction="column" gap="size-175">
                <Flex alignItems="center" gap="size-125" wrap>
                  <Badge variant={stock.variant}>{stock.label}</Badge>
                  <Text UNSAFE_className="product-sku">SKU: {sku}</Text>
                </Flex>

                <Flex alignItems="baseline" gap="size-125" wrap>
                  <Text UNSAFE_className="product-modal-price">
                    {formatPrice(finalPrice?.value, finalPrice?.currency) || 'Price unavailable'}
                  </Text>
                  {hasDiscount && (
                    <Text UNSAFE_className="product-price-regular">
                      {formatPrice(regularPrice?.value, regularPrice?.currency)}
                    </Text>
                  )}
                  {hasDiscount && discount?.percent_off > 0 && (
                    <Badge variant="positive">Save {Math.round(discount.percent_off)}%</Badge>
                  )}
                </Flex>

                <Divider size="S" />

                <Text UNSAFE_className="product-modal-description">{description}</Text>
              </Flex>
            </div>
          </Content>
          <ButtonGroup>
            <Button variant="primary" onPress={onDismiss}>Close</Button>
          </ButtonGroup>
        </Dialog>
      ) : null}
    </DialogContainer>
  )
}
