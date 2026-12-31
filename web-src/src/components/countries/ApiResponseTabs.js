import React, { useState } from 'react'
import {
  Badge,
  Flex,
  Item,
  TabList,
  TabPanels,
  Tabs,
  Text,
  View
} from '@adobe/react-spectrum'
import CopyButton from '../common/CopyButton'
import { CodeResponseSkeleton } from '../common/SkeletonLoaders'

export default function ApiResponseTabs ({
  operation,
  data,
  rawJson,
  query = '',
  variables = {},
  elapsedMs,
  loading = false,
  error = '',
  children
}) {
  const [selectedTab, setSelectedTab] = useState('visual')
  const jsonText = rawJson !== undefined
    ? rawJson
    : (data !== null && data !== undefined ? JSON.stringify(data, null, 2) : '')
  const variablesText = JSON.stringify(variables || {}, null, 2)
  const showElapsed = typeof elapsedMs === 'number' && !Number.isNaN(elapsedMs)

  return (
    <View padding="size-300" UNSAFE_className="surface-card">
      <Flex direction="column" gap="size-200">
        <Flex justifyContent="space-between" alignItems="center" wrap gap="size-125">
          <Flex alignItems="center" gap="size-100" wrap>
            {operation?.source && (
              <Badge variant={operation.badgeVariant || 'info'}>{operation.source}</Badge>
            )}
            {showElapsed && (
              <Badge variant="neutral">{elapsedMs} ms</Badge>
            )}
            {error && (
              <Badge variant="negative">Request Failed</Badge>
            )}
          </Flex>
          {operation?.description && (
            <Text UNSAFE_className="muted-copy">{operation.description}</Text>
          )}
        </Flex>

        <Tabs
          aria-label="API response tabs"
          selectedKey={selectedTab}
          onSelectionChange={(key) => setSelectedTab(String(key))}
        >
          <TabList>
            <Item key="visual">Visual View</Item>
            <Item key="json">Raw JSON</Item>
            <Item key="query">GraphQL Query</Item>
          </TabList>

          <TabPanels>
            <Item key="visual">
              <View paddingTop="size-200">
                {children}
              </View>
            </Item>

            <Item key="json">
              <View paddingTop="size-200">
                {loading ? (
                  <CodeResponseSkeleton label="Loading JSON response" />
                ) : (
                  <View overflow="hidden" UNSAFE_className="code-result-box">
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      wrap
                      gap="size-100"
                      UNSAFE_className="code-result-meta"
                    >
                      <Flex alignItems="center" gap="size-150">
                        <span className="terminal-dots" aria-hidden="true">
                          <span className="terminal-dot red" />
                          <span className="terminal-dot yellow" />
                          <span className="terminal-dot green" />
                        </span>
                        <Text>{showElapsed ? `JSON Response (${elapsedMs} ms)` : 'JSON Response'}</Text>
                      </Flex>
                      <CopyButton text={jsonText} label="Copy JSON" />
                    </Flex>
                    <pre className="code-result-pre">
                      {jsonText || (error ? '// Request failed — check the GraphQL Query tab to inspect what was sent.' : '// No JSON response yet.')}
                    </pre>
                  </View>
                )}
              </View>
            </Item>

            <Item key="query">
              <View paddingTop="size-200">
                <Flex direction="column" gap="size-175">
                  <View overflow="hidden" UNSAFE_className="code-result-box">
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      wrap
                      gap="size-100"
                      UNSAFE_className="code-result-meta"
                    >
                      <Text>Query sent to Adobe API Mesh</Text>
                      <CopyButton text={query} label="Copy Query" />
                    </Flex>
                    <pre className="code-result-pre">
                      {query || '// Select an API option to preview the GraphQL query.'}
                    </pre>
                  </View>

                  <View overflow="hidden" UNSAFE_className="code-result-box">
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      wrap
                      gap="size-100"
                      UNSAFE_className="code-result-meta"
                    >
                      <Text>Variables</Text>
                      <CopyButton text={variablesText} label="Copy Variables" />
                    </Flex>
                    <pre className="code-result-pre">{variablesText}</pre>
                  </View>
                </Flex>
              </View>
            </Item>
          </TabPanels>
        </Tabs>
      </Flex>
    </View>
  )
}
