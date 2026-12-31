import React, { useEffect, useState } from 'react'
import { Flex, Text, View } from '@adobe/react-spectrum'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import BrandLogo from '../common/BrandLogo'

export default function Header () {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll () {
      setScrolled(window.scrollY > 16)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  function handleNewsletterScroll () {
    document.getElementById('newsletter')?.scrollIntoView({ behavior: 'smooth' })
  }

  const isHome = pathname === '/'
  const isProducts = pathname.startsWith('/products')
  const isExplorer = pathname.startsWith('/api-explorer')

  return (
    <View
      elementType="header"
      paddingX="size-300"
      paddingY="size-175"
      UNSAFE_className={`app-header${scrolled ? ' app-header-scrolled' : ''}`}
    >
      <View maxWidth="1120px" marginX="auto">
        <Flex justifyContent="space-between" alignItems="center" wrap gap="size-200">
          <RouterLink to="/" className="brand-home-link">
            <Flex alignItems="center" gap="size-150">
              <BrandLogo size="size-450" />
              <View>
                <Text UNSAFE_className="brand-title">HelloWorld App</Text>
                <Text UNSAFE_className="brand-sub">Adobe App Builder · React Spectrum</Text>
              </View>
            </Flex>
          </RouterLink>

          <nav aria-label="Primary navigation" className="top-nav">
            <Flex gap="size-50" wrap alignItems="center">
              <RouterLink to="/" aria-current={isHome ? 'page' : undefined}>
                Home
              </RouterLink>
              <RouterLink to="/products" aria-current={isProducts ? 'page' : undefined}>
                Products
              </RouterLink>
              <RouterLink to="/api-explorer" aria-current={isExplorer ? 'page' : undefined}>
                API Explorer
              </RouterLink>
              <button
                type="button"
                className="nav-link-btn"
                onClick={handleNewsletterScroll}
              >
                Newsletter
              </button>
            </Flex>
          </nav>
        </Flex>
      </View>
    </View>
  )
}
