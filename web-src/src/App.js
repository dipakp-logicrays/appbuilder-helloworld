import React from 'react'
import {
  Badge,
  Button,
  Cell,
  Column,
  Divider,
  Flex,
  Grid,
  Heading,
  Link,
  Provider,
  Row,
  TableBody,
  TableHeader,
  TableView,
  Text,
  View,
  defaultTheme,
  minmax,
  repeat
} from '@adobe/react-spectrum'
import ActionDemo from './components/ActionDemo'
import FooterNewsletter from './components/FooterNewsletter'

const SAMPLE_METRICS = [
  { label: 'Active Actions', value: '2', note: 'hello & goodbye', color: '#1473e6' },
  { label: 'Environment', value: 'Stage', note: 'Adobe I/O Runtime', color: '#12805c' },
  { label: 'Frontend Stack', value: 'React Spectrum', note: 'React 18 · App Builder CDN', color: '#7c3aed' },
  { label: 'API Mesh Sources', value: '5', note: 'Magento, Runtime & REST', color: '#eb1000' }
]

const HERO_CHIPS = [
  'Adobe React Spectrum',
  'I/O Runtime (Node 22)',
  'API Mesh GraphQL',
  'Magento Open Source'
]

const FEATURES = [
  {
    tag: 'Backend',
    title: 'Serverless Runtime Actions',
    description: 'Write Node.js functions in actions/ and expose them as HTTPS endpoints with zero server management.'
  },
  {
    tag: 'UI',
    title: 'Adobe React Spectrum SPA',
    description: 'Build accessible React Spectrum interfaces inside web-src/ that deploy globally to Adobe CDN.'
  },
  {
    tag: 'Gateway',
    title: 'Unified API Mesh',
    description: 'Combine Magento Open Source GraphQL, Runtime actions, and third-party REST APIs behind one endpoint.'
  }
]

const SAMPLE_ITEMS = [
  { id: 'APP-101', name: 'Customer Welcome Banner', owner: 'Dipak Lr', status: 'Active', variant: 'positive', updated: 'Today' },
  { id: 'APP-102', name: 'Order Status Webhook', owner: 'Team Stage', status: 'Ready', variant: 'info', updated: 'Yesterday' },
  { id: 'APP-103', name: 'Catalog Sync Worker', owner: 'Team Stage', status: 'Draft', variant: 'yellow', updated: '2 days ago' }
]

export default function App ({ actionConfig }) {
  return (
    <Provider theme={defaultTheme} colorScheme="light">
      <View UNSAFE_className="spectrum-app-shell">
        <View
          elementType="header"
          paddingX="size-300"
          paddingY="size-175"
          UNSAFE_className="app-header"
        >
          <View maxWidth="1120px" marginX="auto">
            <Flex justifyContent="space-between" alignItems="center" wrap gap="size-200">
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

              <nav aria-label="Primary navigation" className="top-nav">
                <Flex gap="size-50" wrap>
                  <Link href="#overview" variant="secondary">Overview</Link>
                  <Link href="#action-demo" variant="secondary">Action Demo</Link>
                  <Link href="#features" variant="secondary">Features</Link>
                  <Link href="#items" variant="secondary">Sample Data</Link>
                  <Link href="#newsletter" variant="secondary">Newsletter</Link>
                </Flex>
              </nav>
            </Flex>
          </View>
        </View>

        <View elementType="main" paddingX="size-300" paddingY="size-450">
          <View maxWidth="1120px" marginX="auto">
            <Flex direction="column" gap="size-400">
              <View
                id="overview"
                elementType="section"
                borderRadius="large"
                padding="size-600"
                UNSAFE_className="hero-banner"
              >
                <Flex direction="column" gap="size-250" maxWidth="740px">
                  <span className="hero-eyebrow">
                    <span className="hero-eyebrow-dot" aria-hidden="true" />
                    Starter Template · Stage Workspace
                  </span>
                  <Heading level={1} margin={0} UNSAFE_className="hero-title">
                    Build fast serverless apps on{' '}
                    <span className="hero-gradient-text">Adobe App Builder</span>
                  </Heading>
                  <Text UNSAFE_className="hero-copy">
                    React Spectrum frontend in <code>web-src/</code> connected to Adobe I/O Runtime
                    actions (<code>hello</code> &amp; <code>goodbye</code>) and Magento Open Source via
                    Adobe API Mesh.
                  </Text>
                  <Flex gap="size-150" wrap marginTop="size-50">
                    <Button variant="accent" elementType="a" href="#action-demo">
                      Test Live Action
                    </Button>
                    <Button variant="overBackground" elementType="a" href="#newsletter">
                      Subscribe to Newsletter
                    </Button>
                  </Flex>
                  <Flex gap="size-100" wrap marginTop="size-100">
                    {HERO_CHIPS.map((chip) => (
                      <span key={chip} className="hero-chip">{chip}</span>
                    ))}
                  </Flex>
                </Flex>
              </View>

              <View elementType="section" aria-label="Project Summary">
                <Grid
                  columns={repeat('auto-fit', minmax('size-2400', '1fr'))}
                  gap="size-200"
                >
                  {SAMPLE_METRICS.map((item) => (
                    <View
                      key={item.label}
                      padding="size-250"
                      UNSAFE_className="surface-card surface-card-interactive"
                    >
                      <Flex direction="column" gap="size-75">
                        <Flex alignItems="center" justifyContent="space-between" gap="size-100">
                          <Text UNSAFE_className="muted-copy">{item.label}</Text>
                          <span
                            className="accent-dot"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                        </Flex>
                        <Heading level={2} margin={0} UNSAFE_className="metric-value">
                          {item.value}
                        </Heading>
                        <Text UNSAFE_className="muted-copy">{item.note}</Text>
                      </Flex>
                    </View>
                  ))}
                </Grid>
              </View>

              <ActionDemo actionConfig={actionConfig} />

              <View id="features" elementType="section">
                <Flex direction="column" gap="size-200">
                  <Flex direction="column" gap="size-50">
                    <Heading level={2} margin={0} UNSAFE_className="section-heading">
                      How This Starter Is Structured
                    </Heading>
                    <Text UNSAFE_className="muted-copy">
                      Designed for modern Adobe App Builder development with accessible Spectrum UI components.
                    </Text>
                  </Flex>
                  <Grid
                    columns={repeat('auto-fit', minmax('size-3000', '1fr'))}
                    gap="size-200"
                  >
                    {FEATURES.map((feature) => (
                      <View
                        key={feature.title}
                        padding="size-300"
                        UNSAFE_className="surface-card surface-card-interactive"
                      >
                        <Flex direction="column" gap="size-125">
                          <View>
                            <Badge variant="info">{feature.tag}</Badge>
                          </View>
                          <Heading level={3} margin={0} UNSAFE_className="section-heading">
                            {feature.title}
                          </Heading>
                          <Text UNSAFE_className="muted-copy">{feature.description}</Text>
                        </Flex>
                      </View>
                    ))}
                  </Grid>
                </Flex>
              </View>

              <View
                id="items"
                elementType="section"
                padding="size-350"
                UNSAFE_className="surface-card"
              >
                <Flex direction="column" gap="size-200">
                  <Flex direction="column" gap="size-50">
                    <Heading level={2} margin={0} UNSAFE_className="section-heading">
                      Sample Workspace Items
                    </Heading>
                    <Text UNSAFE_className="muted-copy">
                      Example dataset rendered with Adobe React Spectrum TableView.
                    </Text>
                  </Flex>

                  <TableView aria-label="Sample Workspace Items" density="regular" overflowMode="wrap">
                    <TableHeader>
                      <Column key="id">ID</Column>
                      <Column key="name" isRowHeader>Module</Column>
                      <Column key="owner">Owner</Column>
                      <Column key="status">Status</Column>
                      <Column key="updated">Updated</Column>
                    </TableHeader>
                    <TableBody>
                      {SAMPLE_ITEMS.map((item) => (
                        <Row key={item.id}>
                          <Cell><code>{item.id}</code></Cell>
                          <Cell>{item.name}</Cell>
                          <Cell>{item.owner}</Cell>
                          <Cell>
                            <Badge variant={item.variant}>{item.status}</Badge>
                          </Cell>
                          <Cell>{item.updated}</Cell>
                        </Row>
                      ))}
                    </TableBody>
                  </TableView>
                </Flex>
              </View>
            </Flex>
          </View>
        </View>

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

                <FooterNewsletter />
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
      </View>
    </Provider>
  )
}
