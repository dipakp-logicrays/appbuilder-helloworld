import React from 'react'
import { Badge } from '@adobe/react-spectrum'
import { formatPlainText } from '../../utils/formatters'

export default function StockBadge ({ status }) {
  if (status === 'IN_STOCK') {
    return <Badge variant="positive">In Stock</Badge>
  }
  if (status === 'OUT_OF_STOCK') {
    return <Badge variant="negative">Out of Stock</Badge>
  }
  return <Badge variant="neutral">{status ? formatPlainText(status) : 'Unknown'}</Badge>
}
