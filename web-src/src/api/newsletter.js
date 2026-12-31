export const DEFAULT_MESH_URL = 'http://localhost:5000/graphql'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const SUBSCRIBE_MUTATION = `
  mutation Subscribe($email: String!) {
    subscribeEmailToNewsletter(email: $email) {
      status
    }
  }
`

export function getDefaultMeshUrl () {
  // Exact static member access so Parcel v2 can inline process.env.API_MESH_URL at build time.
  const configured = process.env.API_MESH_URL
  return configured && configured.trim() ? configured.trim() : DEFAULT_MESH_URL
}

export function isValidEmail (email) {
  if (typeof email !== 'string') {
    return false
  }
  const trimmed = email.trim()
  return trimmed.length > 0 && EMAIL_PATTERN.test(trimmed)
}

export function getSubscriptionStatusMessage (status) {
  switch (status) {
    case 'SUBSCRIBED':
      return {
        variant: 'positive',
        message: 'You are subscribed to our newsletter!'
      }
    case 'UNCONFIRMED':
      return {
        variant: 'info',
        message: 'Please check your inbox to confirm your newsletter subscription.'
      }
    case 'NOT_ACTIVE':
      return {
        variant: 'notice',
        message: 'This subscription is currently inactive.'
      }
    case 'UNSUBSCRIBED':
      return {
        variant: 'notice',
        message: 'This email address is currently unsubscribed from the newsletter.'
      }
    default:
      return {
        variant: 'negative',
        message: 'Unable to determine your newsletter subscription status. Please try again.'
      }
  }
}

export async function subscribeToNewsletter (
  email,
  { meshUrl, store = 'default', fetchImpl = fetch } = {}
) {
  const trimmedEmail = typeof email === 'string' ? email.trim() : ''
  if (!isValidEmail(trimmedEmail)) {
    throw new Error('Please enter a valid email address.')
  }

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
      body: JSON.stringify({
        query: SUBSCRIBE_MUTATION,
        variables: { email: trimmedEmail }
      })
    })
  } catch {
    throw new Error('Failed to reach the newsletter service. Please try again.')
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

  const status = data?.data?.subscribeEmailToNewsletter?.status
  if (!status) {
    throw new Error('Newsletter service returned an unexpected response.')
  }

  const { variant, message } = getSubscriptionStatusMessage(status)
  return { status, message, variant }
}
