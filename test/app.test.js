/** @jest-environment jsdom */
import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../web-src/src/App'

jest.mock('../web-src/src/config.json', () => ({}), { virtual: true })

describe('App (multi-page HashRouter with React Spectrum UI)', () => {
  beforeEach(() => {
    window.location.hash = ''
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          continents: [],
          countryInfo: null,
          products: {
            total_count: 0,
            page_info: { current_page: 1, page_size: 12, total_pages: 0 },
            items: []
          }
        }
      })
    })
  })

  it('wraps App root in React Spectrum Provider with defaultTheme and colorScheme light', () => {
    const { container } = render(<App actionConfig={{}} />)
    expect(container.querySelector('[class*="spectrum--light"]')).toBeInTheDocument()
  })

  it('renders HomePage on default route with shared Header and Footer containing single FooterNewsletter', () => {
    render(<App actionConfig={{}} />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Build fast serverless apps on/i })).toBeInTheDocument()

    const footer = screen.getByRole('contentinfo')
    expect(footer.querySelector('#newsletter')).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Subscribe to our Newsletter' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Subscribe' })).toHaveLength(1)
  })

  it('navigates from HomePage to ProductsPage via Header Products link while keeping same shared Header and Footer', async () => {
    const user = userEvent.setup()
    render(<App actionConfig={{}} />)

    await user.click(screen.getByRole('link', { name: 'Products' }))

    expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo').querySelector('#newsletter')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Subscribe' })).toHaveLength(1)
  })

  it('updates header navigation links to multi-page routes with active aria-current state', async () => {
    const user = userEvent.setup()
    render(<App actionConfig={{}} />)

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Products' })).not.toHaveAttribute('aria-current')

    await user.click(within(nav).getByRole('link', { name: 'Products' }))
    expect(within(nav).getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('navigates to API Explorer via Header API Explorer link with active aria-current state', async () => {
    const user = userEvent.setup()
    render(<App actionConfig={{}} />)

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'API Explorer' }))

    expect(await screen.findByRole('heading', { name: 'Country API Explorer' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'API Explorer' })).toHaveAttribute('aria-current', 'page')
  })

  it('redirects unknown hash routes back to HomePage', () => {
    window.location.hash = '#/does-not-exist'
    render(<App actionConfig={{}} />)

    expect(screen.getByRole('heading', { name: /Build fast serverless apps on/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders ActionDemo and sample TableView inside HomePage main landmark', () => {
    render(<App actionConfig={{}} />)
    const main = screen.getByRole('main')

    expect(within(main).getByRole('heading', { name: 'Live Runtime Action Demo' })).toBeInTheDocument()
    expect(within(main).getByRole('grid', { name: 'Sample Workspace Items' })).toBeInTheDocument()
  })
})
