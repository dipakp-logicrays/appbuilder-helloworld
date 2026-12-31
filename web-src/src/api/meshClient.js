export const DEFAULT_MESH_URL = 'http://localhost:5000/graphql'

export function getDefaultMeshUrl () {
  // Exact static member access so Parcel v2 can inline process.env.API_MESH_URL at build time.
  const configured = process.env.API_MESH_URL
  return configured && configured.trim() ? configured.trim() : DEFAULT_MESH_URL
}

export async function executeMeshQuery (
  query,
  variables = {},
  {
    meshUrl,
    store = 'default',
    fetchImpl = fetch,
    networkErrorMessage = 'Failed to reach the API Mesh service. Please try again.'
  } = {}
) {
  const endpoint = (typeof meshUrl === 'string' && meshUrl.trim())
    ? meshUrl.trim()
    : getDefaultMeshUrl()

  let res
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        store
      },
      body: JSON.stringify({ query, variables })
    })
  } catch {
    throw new Error(networkErrorMessage)
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    throw new Error(data?.errors?.[0]?.message || data?.error || `HTTP ${res.status}`)
  }

  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    throw new Error(data.errors[0].message || 'GraphQL error returned by API Mesh.')
  }

  return data?.data ?? null
}
