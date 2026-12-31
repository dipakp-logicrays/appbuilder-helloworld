import {
  DEFAULT_MESH_URL,
  getDefaultMeshUrl,
  executeMeshQuery
} from '../web-src/src/api/meshClient'

describe('meshClient', () => {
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

  it('exports DEFAULT_MESH_URL and resolves trimmed process.env.API_MESH_URL or fallback', () => {
    expect(DEFAULT_MESH_URL).toBe('http://localhost:5000/graphql')
    expect(getDefaultMeshUrl()).toBe(DEFAULT_MESH_URL)

    process.env.API_MESH_URL = '   https://mesh.env.test/graphql   '
    expect(getDefaultMeshUrl()).toBe('https://mesh.env.test/graphql')

    process.env.API_MESH_URL = '   '
    expect(getDefaultMeshUrl()).toBe(DEFAULT_MESH_URL)
  })

  it('prefers explicit meshUrl option and sends Content-Type and store headers', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { ok: true } })
    })

    await executeMeshQuery('{ ping }', {}, {
      meshUrl: '  https://override.test/graphql  ',
      store: 'de'
    })

    expect(global.fetch).toHaveBeenCalledWith(
      'https://override.test/graphql',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          store: 'de'
        }
      })
    )
  })

  it('sends GraphQL query and variables via POST to the resolved endpoint', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { greeting: 'hi' } })
    })

    await executeMeshQuery('query Hi($name: String) { hi(name: $name) }', { name: 'Dipak' })

    const [url, init] = global.fetch.mock.calls[0]
    expect(url).toBe(DEFAULT_MESH_URL)
    expect(JSON.parse(init.body)).toEqual({
      query: 'query Hi($name: String) { hi(name: $name) }',
      variables: { name: 'Dipak' }
    })
  })

  it('returns unwrapped GraphQL data payload (or null when data is missing) on ok response', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { storeConfig: { store_code: 'default' } } })
    })
    await expect(executeMeshQuery('{ storeConfig { store_code } }')).resolves.toEqual({
      storeConfig: { store_code: 'default' }
    })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({})
    })
    await expect(executeMeshQuery('{ empty }')).resolves.toBeNull()
  })

  it('safely handles non-JSON HTTP error bodies without throwing SyntaxError', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => { throw new SyntaxError('Unexpected token <') }
    })

    await expect(executeMeshQuery('{ ping }')).rejects.toThrow('HTTP 502')
  })

  it('throws the first GraphQL error message when errors array is present', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ errors: [{ message: 'Invalid field' }, { message: 'Second error' }] })
    })

    await expect(executeMeshQuery('{ bad }')).rejects.toThrow('Invalid field')
  })

  it('normalizes fetch rejection using the configured networkErrorMessage', async () => {
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(
      executeMeshQuery('{ ping }', {}, { networkErrorMessage: 'Mesh offline.' })
    ).rejects.toThrow('Mesh offline.')
  })
})
