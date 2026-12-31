import React from 'react'
import { Divider, Flex, Heading, Text, View } from '@adobe/react-spectrum'
import FooterNewsletter from './FooterNewsletter'

export default function Footer ({ meshUrl, store }) {
  return (
    <View
      elementType="footer"
      paddingX="size-300"
      paddingY="size-500"
      marginTop="size-400"
      UNSAFE_className="app-footer"
    >
      <View maxWidth="1120px" marginX="auto">
        <Flex direction="column" gap="size-350">
          <Flex
            justifyContent="space-between"
            alignItems="start"
            wrap
            gap="size-400"
          >
            <Flex direction="column" gap="size-175" maxWidth="380px">
              <Flex alignItems="center" gap="size-125">
                <View
                  width="size-400"
                  height="size-400"
                  borderRadius="medium"
                  UNSAFE_className="brand-badge"
                >
                  <Flex width="100%" height="100%" alignItems="center" justifyContent="center">
                    <Text UNSAFE_className="brand-badge-letter">A</Text>
                  </Flex>
                </View>
                <Heading level={3} margin={0} UNSAFE_className="section-heading">
                  HelloWorld · Adobe App Builder
                </Heading>
              </Flex>
              <Text UNSAFE_className="muted-copy">
                Modern React Spectrum frontend hosted on Adobe CDN, powered by Adobe I/O Runtime
                actions and API Mesh for Magento Open Source.
              </Text>
              <Flex gap="size-200" wrap UNSAFE_className="footer-links">
                <a href="https://react-spectrum.adobe.com/" target="_blank" rel="noreferrer">
                  React Spectrum
                </a>
                <a href="https://developer.adobe.com/app-builder/docs/overview/" target="_blank" rel="noreferrer">
                  App Builder Docs
                </a>
                <a href="https://developer.adobe.com/graphql-mesh-gateway/" target="_blank" rel="noreferrer">
                  API Mesh Docs
                </a>
              </Flex>
            </Flex>

            <FooterNewsletter meshUrl={meshUrl} store={store} />
          </Flex>

          <Divider size="S" />

          <Flex justifyContent="space-between" alignItems="center" wrap gap="size-150">
            <Text UNSAFE_className="muted-copy">
              HelloWorld · Adobe App Builder Practice
            </Text>
            <Text UNSAFE_className="muted-copy">
              Built with React 18 &amp; Adobe React Spectrum
            </Text>
          </Flex>
        </Flex>
      </View>
    </View>
  )
}
