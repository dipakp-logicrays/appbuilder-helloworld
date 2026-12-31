/** @jest-environment jsdom */
import React from 'react'
import { render, screen, within } from '@testing-library/react'
import App from '../web-src/src/App'

jest.mock('../web-src/src/config.json', () => ({}), { virtual: true })

describe('App (React Spectrum UI)', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
  })

  it('wraps App root in React Spectrum Provider with defaultTheme and colorScheme light', () => {
    const { container } = render(<App actionConfig={{}} />)
    expect(container.querySelector('[class*="spectrum--light"]')).toBeInTheDocument()
  })

  it('renders header brand, navigation links (including #newsletter), hero section, metrics cards, features, and sample TableView with aria-label', () => {
    render(<App actionConfig={{}} />)

    expect(screen.getByText('HelloWorld App')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '#overview')
    expect(within(nav).getByRole('link', { name: 'Action Demo' })).toHaveAttribute('href', '#action-demo')
    expect(within(nav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#features')
    expect(within(nav).getByRole('link', { name: 'Sample Data' })).toHaveAttribute('href', '#items')
    expect(within(nav).getByRole('link', { name: 'Newsletter' })).toHaveAttribute('href', '#newsletter')

    expect(screen.getByRole('heading', { name: /Build fast serverless apps on Adobe App Builder/i })).toBeInTheDocument()
    expect(screen.getByText('Active Actions')).toBeInTheDocument()
    expect(screen.getByText('How This Starter Is Structured')).toBeInTheDocument()
    expect(screen.getByRole('grid', { name: 'Sample Workspace Items' })).toBeInTheDocument()
  })

  it('renders ActionDemo inside main content', () => {
    render(<App actionConfig={{}} />)
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { name: 'Live Runtime Action Demo' })).toBeInTheDocument()
  })

  it('renders exactly one newsletter subscription form inside the footer contentinfo landmark with id="newsletter"', () => {
    render(<App actionConfig={{}} />)
    const footer = screen.getByRole('contentinfo')

    expect(footer.querySelector('#newsletter')).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Subscribe to our Newsletter' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Subscribe' })).toHaveLength(1)
  })

  it('removes the old mid-page newsletter demo card with raw endpoint input', () => {
    render(<App actionConfig={{}} />)
    const main = screen.getByRole('main')

    expect(within(main).queryByText(/Newsletter Signup \(via API Mesh\)/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/API Mesh Endpoint/i)).not.toBeInTheDocument()
  })

  it('renders footer branding alongside the FooterNewsletter form', () => {
    render(<App actionConfig={{}} />)
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByText('HelloWorld · Adobe App Builder')).toBeInTheDocument()
    expect(within(footer).getByLabelText('Email Address')).toBeInTheDocument()
  })
})
