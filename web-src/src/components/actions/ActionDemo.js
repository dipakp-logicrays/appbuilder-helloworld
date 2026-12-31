import React, { useState } from 'react'
import {
  Button,
  Content,
  Flex,
  Form,
  Heading,
  InlineAlert,
  Item,
  Picker,
  StatusLight,
  Text,
  TextField,
  View
} from '@adobe/react-spectrum'
import defaultActionConfig from '../../config.json'
import { CodeResponseSkeleton } from '../common/SkeletonLoaders'

function resolveActionUrl (actionConfig, actionName) {
  if (!actionConfig || typeof actionConfig !== 'object') {
    return ''
  }
  return actionConfig[`helloworld/${actionName}`] || actionConfig[actionName] || ''
}

export default function ActionDemo ({ actionConfig = defaultActionConfig }) {
  const [name, setName] = useState('Dipak')
  const [selectedAction, setSelectedAction] = useState('hello')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [error, setError] = useState('')

  const actionUrl = resolveActionUrl(actionConfig, selectedAction)

  function handleActionChange (nextKey) {
    setSelectedAction(String(nextKey))
    setError('')
    setResponse(null)
  }

  async function handleInvoke (event) {
    event.preventDefault()
    setError('')
    setResponse(null)

    if (!actionUrl) {
      setError(`URL for helloworld/${selectedAction} not generated yet. Run \`aio app run\` or \`aio app build\` to populate config.json.`)
      return
    }

    setLoading(true)
    const startedAt = performance.now()
    try {
      const res = await fetch(actionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      })

      let data = null
      try {
        data = await res.json()
      } catch {
        data = null
      }

      const elapsedMs = Math.round(performance.now() - startedAt)
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`)
      }
      setResponse({ ...(data || {}), elapsedMs })
    } catch (err) {
      setError(err.message || 'Failed to call Runtime action.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View
      id="action-demo"
      elementType="section"
      padding="size-350"
      UNSAFE_className="surface-card"
    >
      <Flex direction="column" gap="size-250">
        <Flex justifyContent="space-between" alignItems="start" wrap gap="size-150">
          <Flex direction="column" gap="size-50">
            <Heading level={2} margin={0} UNSAFE_className="section-heading">
              Live Runtime Action Demo
            </Heading>
            <Text UNSAFE_className="muted-copy">
              Calls your <code>helloworld/{selectedAction}</code> Adobe I/O Runtime web action and renders the JSON output.
            </Text>
          </Flex>
          <StatusLight variant={actionUrl ? 'positive' : 'notice'}>
            {actionUrl ? 'Action Configured' : 'Local Preview'}
          </StatusLight>
        </Flex>

        <Form validationBehavior="aria" onSubmit={handleInvoke}>
          <div className="action-demo-form-row">
            <Picker
              label="Runtime Action"
              selectedKey={selectedAction}
              onSelectionChange={handleActionChange}
              width="100%"
              isDisabled={loading}
            >
              <Item key="hello">helloworld/hello</Item>
              <Item key="goodbye">helloworld/goodbye</Item>
            </Picker>

            <TextField
              label="Your Name"
              value={name}
              onChange={setName}
              width="100%"
              isDisabled={loading}
            />

            <Button
              type="submit"
              variant="accent"
              isDisabled={loading}
              UNSAFE_className="field-aligned-btn"
            >
              {loading ? 'Calling...' : 'Invoke Action'}
            </Button>
          </div>
        </Form>

        {loading && !response && (
          <CodeResponseSkeleton label="Calling Runtime action" />
        )}

        {error && (
          <InlineAlert variant="negative">
            <Heading>Invocation Error</Heading>
            <Content>{error}</Content>
          </InlineAlert>
        )}

        {response && (
          <View overflow="hidden" UNSAFE_className="code-result-box">
            <Flex
              justifyContent="space-between"
              alignItems="center"
              UNSAFE_className="code-result-meta"
            >
              <Flex alignItems="center" gap="size-150">
                <span className="terminal-dots" aria-hidden="true">
                  <span className="terminal-dot red" />
                  <span className="terminal-dot yellow" />
                  <span className="terminal-dot green" />
                </span>
                <Text>Response ({response.elapsedMs} ms)</Text>
              </Flex>
              <Text>{response.runtime}</Text>
            </Flex>
            <pre className="code-result-pre">{JSON.stringify(response, null, 2)}</pre>
          </View>
        )}
      </Flex>
    </View>
  )
}
