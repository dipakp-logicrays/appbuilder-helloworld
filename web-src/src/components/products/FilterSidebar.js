import React, { useEffect, useMemo, useState } from 'react'
import { Button, Checkbox, Flex, Heading, Text, View } from '@adobe/react-spectrum'
import { formatPlainText, formatPrice } from '../../utils/formatters'
import { FilterSidebarSkeleton } from '../common/SkeletonLoaders'

const FILTER_PRIORITY = [
  'category_uid',
  'price',
  'color',
  'size',
  'material',
  'activity',
  'climate',
  'gender',
  'pattern',
  'style_general',
  'style_bottom',
  'style_bags'
]

const DEFAULT_EXPANDED = new Set(['category_uid', 'price', 'color', 'size'])
const MAX_INITIAL_OPTIONS = 8

const COLOR_HEX_MAP = {
  black: '#111827',
  blue: '#2563eb',
  brown: '#7c4a21',
  gray: '#6b7280',
  grey: '#6b7280',
  green: '#16a34a',
  lavender: '#a78bfa',
  orange: '#ea580c',
  purple: '#7c3aed',
  red: '#dc2626',
  white: '#ffffff',
  yellow: '#eab308',
  pink: '#ec4899',
  teal: '#0d9488',
  navy: '#1e3a8a',
  beige: '#d6c5a9',
  silver: '#cbd5e1',
  gold: '#d4af37'
}

const LIGHT_COLORS = new Set(['white', 'yellow', 'beige', 'silver', 'lavender'])

function formatFilterLabel (attributeCode, rawLabel, optValue, categoryLabels) {
  if (attributeCode === 'category_uid' && categoryLabels && categoryLabels[optValue]) {
    return categoryLabels[optValue]
  }
  if (attributeCode !== 'price') {
    return formatPlainText(rawLabel)
  }
  const [from, to] = String(rawLabel).split('-')
  const fromNum = Number(from)
  const toNum = Number(to)
  if (!Number.isNaN(fromNum) && !Number.isNaN(toNum)) {
    return `${formatPrice(fromNum, 'USD')} – ${formatPrice(toNum, 'USD')}`
  }
  return formatPlainText(rawLabel)
}

function getSwatchColor (label) {
  const key = String(label || '').trim().toLowerCase()
  return COLOR_HEX_MAP[key] || null
}

function parsePriceParts (rawRange) {
  if (!rawRange || typeof rawRange !== 'string') {
    return { min: '', max: '' }
  }
  const [from, to] = rawRange.split('_')
  return {
    min: from && from !== '*' ? from : '',
    max: to && to !== '*' ? to : ''
  }
}

export default function FilterSidebar ({
  aggregations = [],
  categoryLabels = {},
  selectedFilters = {},
  loading = false,
  isOpen = true,
  onClose,
  onToggleFilter,
  onApplyPriceRange,
  onClearAll
}) {
  const [expandedOptions, setExpandedOptions] = useState({})
  const [groupQueries, setGroupQueries] = useState({})
  const currentPriceRange = (selectedFilters.price || [])[0] || ''
  const [minPrice, setMinPrice] = useState(() => parsePriceParts(currentPriceRange).min)
  const [maxPrice, setMaxPrice] = useState(() => parsePriceParts(currentPriceRange).max)

  useEffect(() => {
    const parsed = parsePriceParts(currentPriceRange)
    setMinPrice(parsed.min)
    setMaxPrice(parsed.max)
  }, [currentPriceRange])

  useEffect(() => {
    if (!isOpen || !onClose) {
      return undefined
    }
    function handleKeyDown (event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const orderedAggregations = useMemo(() => {
    const valid = aggregations
      .filter((agg) => agg && agg.attribute_code && Array.isArray(agg.options))
      .map((agg) => {
        const activeValues = selectedFilters[agg.attribute_code] || []
        const options = agg.options.filter(
          (opt) => (opt.count || 0) > 0 || activeValues.includes(opt.value)
        )
        return { ...agg, options }
      })
      .filter((agg) => agg.options.length > 0)

    return valid.sort((a, b) => {
      const idxA = FILTER_PRIORITY.indexOf(a.attribute_code)
      const idxB = FILTER_PRIORITY.indexOf(b.attribute_code)
      const rankA = idxA === -1 ? 999 : idxA
      const rankB = idxB === -1 ? 999 : idxB
      return rankA - rankB
    })
  }, [aggregations, selectedFilters])

  const activeCount = useMemo(() => (
    Object.values(selectedFilters).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    )
  ), [selectedFilters])

  const isOnSaleActive = (selectedFilters.sale || []).includes('1')
  const isNewActive = (selectedFilters.new || []).includes('1')

  function toggleShowAll (code) {
    setExpandedOptions((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  function handleCustomPriceSubmit (event) {
    event.preventDefault()
    const cleanMin = minPrice.trim()
    const cleanMax = maxPrice.trim()
    if (!cleanMin && !cleanMax) {
      if (onApplyPriceRange) {
        onApplyPriceRange('')
      }
      return
    }
    const token = `${cleanMin || '*'}_${cleanMax || '*'}`
    if (onApplyPriceRange) {
      onApplyPriceRange(token)
    } else if (onToggleFilter) {
      onToggleFilter('price', token, true)
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <>
      {onClose && (
        <div
          className="filter-drawer-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        id="product-filters-panel"
        aria-label="Product Filters"
        className="surface-card filter-sidebar filter-drawer-open"
      >
        <div className="filter-sidebar-header">
          <Heading level={3} margin={0} UNSAFE_className="section-heading">
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </Heading>
          <Flex alignItems="center" gap="size-100">
            {activeCount > 0 && (
              <button
                type="button"
                className="filter-clear-link"
                disabled={loading}
                onClick={onClearAll}
              >
                Clear All
              </button>
            )}
            {onClose && (
              <button
                type="button"
                className="filter-close-btn"
                aria-label="Close filters"
                onClick={onClose}
              >
                ×
              </button>
            )}
          </Flex>
        </div>

        <div className="filter-sidebar-scroll">
          <View padding="size-200">
            <Flex direction="column" gap="size-200">
              <Flex direction="column" gap="size-100">
                <span className="filter-section-label">Quick Filters</span>
                <Flex gap="size-75" wrap>
                  <button
                    type="button"
                    className={`filter-quick-chip${isOnSaleActive ? ' is-active' : ''}`}
                    aria-pressed={isOnSaleActive}
                    disabled={loading}
                    onClick={() => onToggleFilter('sale', '1', true)}
                  >
                    On Sale
                  </button>
                  <button
                    type="button"
                    className={`filter-quick-chip${isNewActive ? ' is-active' : ''}`}
                    aria-pressed={isNewActive}
                    disabled={loading}
                    onClick={() => onToggleFilter('new', '1', true)}
                  >
                    New Arrivals
                  </button>
                </Flex>
              </Flex>

              {orderedAggregations.length === 0 ? (
                loading ? (
                  <FilterSidebarSkeleton groups={3} />
                ) : (
                  <Text UNSAFE_className="muted-copy">No filters available.</Text>
                )
              ) : (
                <Flex direction="column" gap="size-125">
                  {orderedAggregations.map((agg) => {
                    const code = agg.attribute_code
                    const selectedValues = selectedFilters[code] || []
                    const isColor = code === 'color'
                    const isSize = code === 'size'
                    const isPrice = code === 'price'
                    const searchValue = (groupQueries[code] || '').trim().toLowerCase()
                    const allowSearch = !isColor && !isSize && !isPrice && agg.options.length > MAX_INITIAL_OPTIONS

                    const filteredOptions = searchValue
                      ? agg.options.filter((opt) => (
                        formatFilterLabel(code, opt.label, opt.value, categoryLabels)
                          .toLowerCase()
                          .includes(searchValue)
                      ))
                      : agg.options

                    const showAll = Boolean(expandedOptions[code]) || Boolean(searchValue) || isColor || isSize
                    const visibleOptions = showAll
                      ? filteredOptions
                      : filteredOptions.slice(0, MAX_INITIAL_OPTIONS)
                    const hasMore = !isColor && !isSize && !searchValue && filteredOptions.length > MAX_INITIAL_OPTIONS
                    const defaultOpen = DEFAULT_EXPANDED.has(code) || selectedValues.length > 0

                    return (
                      <details
                        key={code}
                        className="filter-group"
                        open={defaultOpen}
                      >
                        <summary className="filter-group-summary">
                          <span>{formatPlainText(agg.label) || code}</span>
                          {selectedValues.length > 0 && (
                            <span className="filter-active-count">{selectedValues.length}</span>
                          )}
                        </summary>

                        <div className="filter-options-list">
                          {allowSearch && (
                            <input
                              type="search"
                              className="filter-search-input"
                              value={groupQueries[code] || ''}
                              onChange={(event) => {
                                const next = event.target.value
                                setGroupQueries((prev) => ({ ...prev, [code]: next }))
                              }}
                              aria-label={`Search ${formatPlainText(agg.label) || code}`}
                              placeholder={`Search ${formatPlainText(agg.label) || code}...`}
                            />
                          )}

                          {isColor && (
                            <div className="color-swatch-grid">
                              {visibleOptions.map((opt) => {
                                const isSelected = selectedValues.includes(opt.value)
                                const label = formatFilterLabel(code, opt.label, opt.value, categoryLabels)
                                const hex = getSwatchColor(label)
                                const isLight = LIGHT_COLORS.has(label.toLowerCase())
                                return (
                                  <button
                                    key={`${code}-${opt.value}`}
                                    type="button"
                                    className={`color-swatch-btn${isSelected ? ' is-active' : ''}`}
                                    aria-label={label}
                                    aria-pressed={isSelected}
                                    disabled={loading}
                                    onClick={() => onToggleFilter(code, opt.value, false)}
                                    title={`${label} (${opt.count})`}
                                  >
                                    <span
                                      className={`color-swatch-dot${isLight ? ' is-light' : ''}`}
                                      style={hex ? { backgroundColor: hex } : undefined}
                                      aria-hidden="true"
                                    >
                                      {isSelected ? '✓' : ''}
                                    </span>
                                    <span className="color-swatch-label">{label}</span>
                                  </button>
                                )
                              })}
                            </div>
                          )}

                          {isSize && (
                            <div className="size-pill-grid">
                              {visibleOptions.map((opt) => {
                                const isSelected = selectedValues.includes(opt.value)
                                const label = formatFilterLabel(code, opt.label, opt.value, categoryLabels)
                                return (
                                  <button
                                    key={`${code}-${opt.value}`}
                                    type="button"
                                    className={`size-pill-btn${isSelected ? ' is-active' : ''}`}
                                    aria-label={label}
                                    aria-pressed={isSelected}
                                    disabled={loading}
                                    onClick={() => onToggleFilter(code, opt.value, false)}
                                    title={`${label} (${opt.count})`}
                                  >
                                    {label}
                                  </button>
                                )
                              })}
                            </div>
                          )}

                          {!isColor && !isSize && (
                            <Flex direction="column" gap="size-50">
                              {visibleOptions.map((opt) => {
                                const isSelected = selectedValues.includes(opt.value)
                                const label = formatFilterLabel(code, opt.label, opt.value, categoryLabels)
                                return (
                                  <div key={`${code}-${opt.value}`} className="filter-option-row">
                                    <Checkbox
                                      isSelected={isSelected}
                                      isDisabled={loading}
                                      onChange={() => onToggleFilter(code, opt.value, isPrice)}
                                      UNSAFE_className="filter-checkbox"
                                    >
                                      {label}
                                    </Checkbox>
                                    <span className="filter-option-count">{opt.count}</span>
                                  </div>
                                )
                              })}

                              {filteredOptions.length === 0 && (
                                <Text UNSAFE_className="muted-copy">No matching options.</Text>
                              )}

                              {hasMore && (
                                <button
                                  type="button"
                                  className="filter-more-btn"
                                  onClick={() => toggleShowAll(code)}
                                >
                                  {showAll
                                    ? 'Show less'
                                    : `Show ${filteredOptions.length - MAX_INITIAL_OPTIONS} more`}
                                </button>
                              )}
                            </Flex>
                          )}

                          {isPrice && (
                            <form className="price-range-form" onSubmit={handleCustomPriceSubmit}>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                className="price-range-input"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                aria-label="Minimum price"
                                placeholder="Min $"
                              />
                              <span className="price-range-sep" aria-hidden="true">–</span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                className="price-range-input"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                aria-label="Maximum price"
                                placeholder="Max $"
                              />
                              <button
                                type="submit"
                                className="price-range-apply-btn"
                                disabled={loading}
                              >
                                Go
                              </button>
                            </form>
                          )}
                        </div>
                      </details>
                    )
                  })}
                </Flex>
              )}
            </Flex>
          </View>
        </div>

        {onClose && (
          <div className="filter-drawer-footer">
            <Button variant="secondary" isDisabled={loading || activeCount === 0} onPress={onClearAll}>
              Clear
            </Button>
            <Button variant="accent" onPress={onClose}>
              Show Results
            </Button>
          </div>
        )}
      </aside>
    </>
  )
}
