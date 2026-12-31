import React from 'react'
import { Flex, Text, View } from '@adobe/react-spectrum'
import { Link as RouterLink, useLocation } from 'react-router-dom'

export default function Header () {
  const { pathname } = useLocation()

  function handleNewsletterScroll () {
    document.getElementById('newsletter')?.scrollIntoView({ behavior: 'smooth' })
  }

  const isHome = pathname === '/'
  const isProducts = pathname.startsWith('/products')

  return (
    <View
      elementType="header"
      paddingX="size-300"
      paddingY="size-175"
      UNSAFE_className="app-header"
    >
      <View maxWidth="1120px" marginX="auto">
        <Flex justifyContent="space-between" alignItems="center" wrap gap="size-200">
          <RouterLink to="/" className="brand-home-link">
            <Flex alignItems="center" gap="size-150">
              <View
                width="size-450"
                height="size-450"
                borderRadius="medium"
                UNSAFE_className="brand-badge"
              >
                <Flex width="100%" height="100%" alignItems="center" justifyContent="center">
                  <Text UNSAFE_className="brand-badge-letter">A</Text>
                </Flex>
              </View>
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
