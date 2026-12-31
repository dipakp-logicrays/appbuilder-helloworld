import React from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import HomePage from './pages/HomePage'
import ProductsPage from './pages/ProductsPage'
import ApiExplorerPage from './pages/ApiExplorerPage'

export default function App ({ actionConfig, meshUrl, store }) {
  return (
    <HashRouter>
      <Layout meshUrl={meshUrl} store={store}>
        <Routes>
          <Route path="/" element={<HomePage actionConfig={actionConfig} />} />
          <Route path="/products" element={<ProductsPage meshUrl={meshUrl} store={store} />} />
          <Route path="/api-explorer" element={<ApiExplorerPage meshUrl={meshUrl} store={store} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  )
}
