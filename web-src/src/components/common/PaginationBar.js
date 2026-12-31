import React from 'react'
import { Button, Flex, Text, View } from '@adobe/react-spectrum'

export function buildPageItems (currentPage, totalPages) {
  if (!Number.isInteger(totalPages) || totalPages <= 0) {
    return []
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const safeCurrent = Math.max(1, Math.min(totalPages, currentPage || 1))
  const pages = new Set([1, totalPages, safeCurrent])
  pages.add(Math.max(1, safeCurrent - 1))
  pages.add(Math.min(totalPages, safeCurrent + 1))

  if (safeCurrent <= 3) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  } else if (safeCurrent >= totalPages - 2) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
    pages.add(totalPages - 3)
  }

  const sorted = Array.from(pages).sort((a, b) => a - b)
  const items = []
  for (let i = 0; i < sorted.length; i++) {
    const pageNum = sorted[i]
    if (i > 0 && pageNum - sorted[i - 1] > 1) {
      items.push(`ellipsis-${sorted[i - 1]}`)
    }
    items.push(pageNum)
  }
  return items
}

export default function PaginationBar ({
  currentPage,
  totalPages,
  loading = false,
  onPageChange
}) {
  const isPrevDisabled = loading || currentPage <= 1
  const isNextDisabled = loading || totalPages === 0 || currentPage >= totalPages
  const pageItems = buildPageItems(currentPage, totalPages)

  return (
    <View padding="size-200" UNSAFE_className="surface-card">
      <nav aria-label="Pagination">
        <Flex
          justifyContent="space-between"
          alignItems="center"
          wrap
          gap="size-150"
          UNSAFE_className="pagination-bar"
        >
          <Button
            variant="secondary"
            isDisabled={isPrevDisabled}
            onPress={() => onPageChange(currentPage - 1)}
          >
            Previous
          </Button>

          {pageItems.length > 0 ? (
            <Flex alignItems="center" gap="size-75" wrap UNSAFE_className="pagination-pages">
              {pageItems.map((item) => {
                if (typeof item === 'string') {
                  return (
                    <span key={item} className="pagination-ellipsis" aria-hidden="true">
                      …
                    </span>
                  )
                }
                const isActive = item === currentPage
                return (
                  <button
                    key={item}
                    type="button"
                    className={`pagination-page-btn${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={isActive ? `Page ${item}, current page` : `Go to page ${item}`}
                    disabled={loading || isActive}
                    onClick={() => onPageChange(item)}
                  >
                    {item}
                  </button>
                )
              })}
            </Flex>
          ) : (
            <Text UNSAFE_className="muted-copy">
              Page {currentPage} of {totalPages || 1}
            </Text>
          )}

          <Flex alignItems="center" gap="size-150">
            {pageItems.length > 0 && (
              <Text UNSAFE_className="muted-copy pagination-summary">
                Page {currentPage} of {totalPages}
              </Text>
            )}
            <Button
              variant="secondary"
              isDisabled={isNextDisabled}
              onPress={() => onPageChange(currentPage + 1)}
            >
              Next
            </Button>
          </Flex>
        </Flex>
      </nav>
    </View>
  )
}
