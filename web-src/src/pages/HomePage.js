import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Badge,
  Button,
  Cell,
  Column,
  Flex,
  Grid,
  Heading,
  Row,
  TableBody,
  TableHeader,
  TableView,
  Text,
  View,
  minmax,
  repeat
} from '@adobe/react-spectrum'
import ActionDemo from '../components/ActionDemo'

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

export default function HomePage ({ actionConfig }) {
  const navigate = useNavigate()

  function scrollToSection (id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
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
            <Button variant="accent" onPress={() => navigate('/products')}>
              Browse Products
            </Button>
            <Button variant="overBackground" onPress={() => scrollToSection('action-demo')}>
              Test Live Action
            </Button>
            <Button variant="overBackground" onPress={() => scrollToSection('newsletter')}>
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
  )
}
