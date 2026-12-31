import React from 'react'
import { Flex, Heading, Text, View } from '@adobe/react-spectrum'

export default function HeroBanner ({
  id,
  eyebrow,
  title,
  description,
  children,
  compact = false
}) {
  return (
    <View
      id={id}
      elementType="section"
      borderRadius="large"
      padding={compact ? 'size-400' : 'size-600'}
      UNSAFE_className={`hero-banner${compact ? ' products-hero' : ''}`}
    >
      <Flex direction="column" gap={compact ? 'size-150' : 'size-250'} maxWidth="740px">
        {eyebrow && (
          <span className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
        <Heading
          level={1}
          margin={0}
          UNSAFE_className={compact ? 'products-hero-title' : 'hero-title'}
        >
          {title}
        </Heading>
        {description && (
          <Text UNSAFE_className="hero-copy">{description}</Text>
        )}
        {children}
      </Flex>
    </View>
  )
}
