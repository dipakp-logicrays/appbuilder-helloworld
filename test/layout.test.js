/** @jest-environment jsdom */
import React from 'react'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import Header from '../web-src/src/components/layout/Header'
import Footer from '../web-src/src/components/layout/Footer'
import Layout from '../web-src/src/components/layout/Layout'

function renderWithRouter (ui, { initialEntries = ['/'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Provider theme={defaultTheme} colorScheme="light">
        {ui}
      </Provider>
    </MemoryRouter>
  )
}

describe('Shared Header, Footer, and Layout', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
    window.location.hash = ''
  })

  it('renders shared Header brand and multi-page navigation links (Home, Products, API Explorer, Newsletter)', () => {
    renderWithRouter(<Header />)

    expect(screen.getByText('HelloWorld App')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(within(nav).getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/products')
    expect(within(nav).getByRole('link', { name: 'API Explorer' })).toHaveAttribute('href', '/api-explorer')
    expect(within(nav).getByRole('button', { name: 'Newsletter' })).toBeInTheDocument()
  })

  it('marks active route link with aria-current="page" based on current location', () => {
    renderWithRouter(<Header />, { initialEntries: ['/products?q=short'] })

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('does not render obsolete single-page anchors (#overview, #action-demo, #features, #items) or href="#newsletter" in Header', () => {
    renderWithRouter(<Header />)

    const header = screen.getByRole('banner')
    expect(header.querySelector('a[href="#overview"]')).not.toBeInTheDocument()
    expect(header.querySelector('a[href="#action-demo"]')).not.toBeInTheDocument()
    expect(header.querySelector('a[href="#features"]')).not.toBeInTheDocument()
    expect(header.querySelector('a[href="#items"]')).not.toBeInTheDocument()
    expect(header.querySelector('a[href="#newsletter"]')).not.toBeInTheDocument()
  })

  it('scrolls to #newsletter without changing window.location.hash when Newsletter nav button is clicked', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/products?q=tee'
    const target = document.createElement('div')
    target.id = 'newsletter'
    target.scrollIntoView = jest.fn()
    document.body.appendChild(target)

    try {
      renderWithRouter(<Header />, { initialEntries: ['/products?q=tee'] })
      await user.click(screen.getByRole('button', { name: 'Newsletter' }))

      expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' })
      expect(window.location.hash).toBe('#/products?q=tee')
    } finally {
      document.body.removeChild(target)
    }
  })

  it('renders shared Footer with branding, docs links, and FooterNewsletter inside contentinfo landmark', () => {
    renderWithRouter(<Footer />)

    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByText('HelloWorld · Adobe App Builder')).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'React Spectrum' })).toBeInTheDocument()
    expect(footer.querySelector('#newsletter')).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Subscribe to our Newsletter' })).toBeInTheDocument()
  })

  it('toggles app-header-scrolled class when window scrolls past threshold', () => {
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true })
    renderWithRouter(<Header />)
    const header = screen.getByRole('banner')
    expect(header.className).not.toContain('app-header-scrolled')

    act(() => {
      window.scrollY = 120
      window.dispatchEvent(new Event('scroll'))
    })
    expect(header.className).toContain('app-header-scrolled')

    act(() => {
      window.scrollY = 0
      window.dispatchEvent(new Event('scroll'))
    })
    expect(header.className).not.toContain('app-header-scrolled')
  })

  it('renders Layout wrapping Provider, Header, main children, and Footer', () => {
    const { container } = render(
      <MemoryRouter>
        <Layout>
          <h1>Page Body</h1>
        </Layout>
      </MemoryRouter>
    )

    expect(container.querySelector('[class*="spectrum--light"]')).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByRole('heading', { name: 'Page Body' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
