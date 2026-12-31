import React from 'react'
import { Flex, Text, View } from '@adobe/react-spectrum'

export default function BrandLogo ({ letter = 'A', size = 'size-450' }) {
  return (
    <View
      width={size}
      height={size}
      borderRadius="medium"
      UNSAFE_className="brand-badge"
      aria-hidden="true"
    >
      <Flex width="100%" height="100%" alignItems="center" justifyContent="center">
        <Text UNSAFE_className="brand-badge-letter">{letter}</Text>
      </Flex>
    </View>
  )
}
