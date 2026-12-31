import React from 'react'
import { Provider, View, defaultTheme } from '@adobe/react-spectrum'
import Header from './Header'
import Footer from './Footer'

export default function Layout ({ children, meshUrl, store }) {
  return (
    <Provider theme={defaultTheme} colorScheme="light">
      <View UNSAFE_className="spectrum-app-shell">
        <Header />
        <View elementType="main" paddingX="size-300" paddingY="size-450">
          <View maxWidth="1120px" marginX="auto">
            {children}
          </View>
        </View>
        <Footer meshUrl={meshUrl} store={store} />
      </View>
    </Provider>
  )
}
