import {
  DEFAULT_MESH_URL,
  getDefaultMeshUrl,
  isValidEmail,
  getSubscriptionStatusMessage,
  subscribeToNewsletter
} from '../web-src/src/api/newsletter'

describe('newsletter API Mesh client', () => {
  const originalEnv = process.env.API_MESH_URL

  beforeEach(() => {
    delete process.env.API_MESH_URL
    global.fetch = jest.fn()
  })

  afterAll(() => {
    if (originalEnv === undefined) {
      delete process.env.API_MESH_URL
    } else {
      process.env.API_MESH_URL = originalEnv
    }
  })

  it('trims and validates email format rejecting empty and malformed addresses', () => {
    expect(isValidEmail('  user@example.com  ')).toBe(true)
    expect(isValidEmail('first.last+tag@sub.domain.org')).toBe(true)
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('   ')).toBe(false)
    expect(isValidEmail('not-an-email')).toBe(false)
    expect(isValidEmail('missing-domain@')).toBe(false)
    expect(isValidEmail('two@@example.com')).toBe(false)
    expect(isValidEmail('has space@example.com')).toBe(false)
    expect(isValidEmail(null)).toBe(false)
  })

  it('throws validation error and skips fetch when subscribeToNewsletter receives an invalid email', async () => {
    await expect(subscribeToNewsletter('invalid-email')).rejects.toThrow('Please enter a valid email address.')
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('calls default API Mesh URL http://localhost:5000/graphql when meshUrl and API_MESH_URL are omitted', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: { status: 'SUBSCRIBED' } } })
    })

    expect(getDefaultMeshUrl()).toBe(DEFAULT_MESH_URL)
    await subscribeToNewsletter('test@example.com')

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/graphql',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          store: 'default'
        }
      })
    )
  })

  it('uses process.env.API_MESH_URL when configured and prefers explicit meshUrl option', async () => {
    process.env.API_MESH_URL = '  https://mesh.example.com/graphql  '
    expect(getDefaultMeshUrl()).toBe('https://mesh.example.com/graphql')

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: { status: 'SUBSCRIBED' } } })
    })

    await subscribeToNewsletter('test@example.com')
    expect(global.fetch).toHaveBeenLastCalledWith('https://mesh.example.com/graphql', expect.any(Object))

    await subscribeToNewsletter('test@example.com', { meshUrl: 'https://override.example.com/graphql' })
    expect(global.fetch).toHaveBeenLastCalledWith('https://override.example.com/graphql', expect.any(Object))
  })

  it('uses custom meshUrl and store header when provided', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: { status: 'SUBSCRIBED' } } })
    })

    await subscribeToNewsletter('test@example.com', {
      meshUrl: 'https://custom.mesh.test/graphql',
      store: 'fr'
    })

    expect(global.fetch).toHaveBeenCalledWith(
      'https://custom.mesh.test/graphql',
      expect.objectContaining({
        headers: {
          'Content-Type': 'application/json',
          store: 'fr'
        }
      })
    )
  })

  it('sends subscribeEmailToNewsletter mutation with variables containing trimmed email', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: { status: 'SUBSCRIBED' } } })
    })

    await subscribeToNewsletter('  dipak@example.com  ')
    const [, requestInit] = global.fetch.mock.calls[0]
    const parsedBody = JSON.parse(requestInit.body)

    expect(parsedBody.query).toContain('subscribeEmailToNewsletter')
    expect(parsedBody.variables).toEqual({ email: 'dipak@example.com' })
  })

  it('returns normalized status SUBSCRIBED with positive variant and friendly confirmation message', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: { status: 'SUBSCRIBED' } } })
    })

    const result = await subscribeToNewsletter('dipak@example.com')
    expect(result).toEqual({
      status: 'SUBSCRIBED',
      variant: 'positive',
      message: 'You are subscribed to our newsletter!'
    })
  })

  it('maps UNCONFIRMED, NOT_ACTIVE, and UNSUBSCRIBED statuses to distinct user-friendly messages and InlineAlert variants', () => {
    const unconfirmed = getSubscriptionStatusMessage('UNCONFIRMED')
    const notActive = getSubscriptionStatusMessage('NOT_ACTIVE')
    const unsubscribed = getSubscriptionStatusMessage('UNSUBSCRIBED')
    const unknown = getSubscriptionStatusMessage('OTHER')

    expect(unconfirmed.variant).toBe('info')
    expect(notActive.variant).toBe('notice')
    expect(unsubscribed.variant).toBe('notice')
    expect(unknown.variant).toBe('negative')
    expect(new Set([unconfirmed.message, notActive.message, unsubscribed.message, unknown.message]).size).toBe(4)
  })

  it('throws a clear error when HTTP response is not ok including non-JSON error responses', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Backend failed' })
    })
    await expect(subscribeToNewsletter('dipak@example.com')).rejects.toThrow('Backend failed')

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => { throw new SyntaxError('Unexpected token <') }
    })
    await expect(subscribeToNewsletter('dipak@example.com')).rejects.toThrow('HTTP 502')
  })

  it('throws the first GraphQL error message when response contains errors array', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ errors: [{ message: 'Email address is invalid in Magento.' }] })
    })

    await expect(subscribeToNewsletter('dipak@example.com')).rejects.toThrow('Email address is invalid in Magento.')
  })

  it('throws a clear error when GraphQL response omits subscribeEmailToNewsletter.status', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { subscribeEmailToNewsletter: null } })
    })

    await expect(subscribeToNewsletter('dipak@example.com')).rejects.toThrow(
      'Newsletter service returned an unexpected response.'
    )
  })

  it('normalizes fetch network rejection into a user-friendly service unreachable error', async () => {
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(subscribeToNewsletter('dipak@example.com')).rejects.toThrow(
      'Failed to reach the newsletter service. Please try again.'
    )
  })
})
