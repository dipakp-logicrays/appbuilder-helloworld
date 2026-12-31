/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import FilterSidebar from '../web-src/src/components/products/FilterSidebar'

const SAMPLE_AGGREGATIONS = [
  {
    attribute_code: 'color',
    label: 'Color',
    count: 2,
    options: [
      { label: 'Blue', value: '50', count: 22 },
      { label: 'Black', value: '49', count: 14 },
      { label: 'Hidden', value: '99', count: 0 }
    ]
  },
  {
    attribute_code: 'price',
    label: 'Price',
    count: 2,
    options: [
      { label: '20-30', value: '20_30', count: 10 },
      { label: '30-40', value: '30_40', count: 8 }
    ]
  }
]

function renderSidebar (props = {}) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      <FilterSidebar
        aggregations={SAMPLE_AGGREGATIONS}
        selectedFilters={{}}
        onToggleFilter={jest.fn()}
        onClearAll={jest.fn()}
        {...props}
      />
    </Provider>
  )
}

describe('FilterSidebar', () => {
  it('renders GraphQL aggregation groups and hides zero-count options', () => {
    renderSidebar()

    expect(screen.getByRole('complementary', { name: 'Product Filters' })).toBeInTheDocument()
    expect(screen.getByText('Color')).toBeInTheDocument()
    expect(screen.getByText('Price')).toBeInTheDocument()
    expect(screen.getByLabelText('Blue')).toBeInTheDocument()
    expect(screen.getByLabelText('$20.00 – $30.00')).toBeInTheDocument()
    expect(screen.queryByLabelText('Hidden')).not.toBeInTheDocument()
  })

  it('calls onToggleFilter with multi-select for attributes and single-select for price', async () => {
    const user = userEvent.setup()
    const onToggleFilter = jest.fn()
    renderSidebar({ onToggleFilter })

    await user.click(screen.getByLabelText('Blue'))
    expect(onToggleFilter).toHaveBeenCalledWith('color', '50', false)

    await user.click(screen.getByLabelText('$20.00 – $30.00'))
    expect(onToggleFilter).toHaveBeenCalledWith('price', '20_30', true)
  })

  it('shows active count and calls onClearAll when Clear All is pressed', async () => {
    const user = userEvent.setup()
    const onClearAll = jest.fn()
    renderSidebar({
      selectedFilters: { color: ['50'], price: ['20_30'] },
      onClearAll
    })

    expect(screen.getByRole('heading', { name: 'Filters (2)' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear All' }))
    expect(onClearAll).toHaveBeenCalledTimes(1)
  })

  it('supports quick filters (On Sale / New Arrivals), custom price range, and Escape close', async () => {
    const user = userEvent.setup()
    const onToggleFilter = jest.fn()
    const onApplyPriceRange = jest.fn()
    const onClose = jest.fn()

    renderSidebar({ onToggleFilter, onApplyPriceRange, onClose })

    await user.click(screen.getByRole('button', { name: 'On Sale' }))
    expect(onToggleFilter).toHaveBeenCalledWith('sale', '1', true)

    await user.click(screen.getByRole('button', { name: 'New Arrivals' }))
    expect(onToggleFilter).toHaveBeenCalledWith('new', '1', true)

    await user.type(screen.getByLabelText('Minimum price'), '15')
    await user.type(screen.getByLabelText('Maximum price'), '60')
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onApplyPriceRange).toHaveBeenCalledWith('15_60')

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders FilterSidebarSkeleton when loading with no aggregations yet', () => {
    renderSidebar({ aggregations: [], loading: true })
    expect(screen.getByRole('status', { name: 'Loading filters' })).toHaveAttribute('aria-busy', 'true')
  })
})
