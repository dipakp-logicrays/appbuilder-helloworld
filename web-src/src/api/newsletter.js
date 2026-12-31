import { DEFAULT_MESH_URL, getDefaultMeshUrl, executeMeshQuery } from './meshClient'

export { DEFAULT_MESH_URL, getDefaultMeshUrl }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const SUBSCRIBE_MUTATION = `
  mutation Subscribe($email: String!) {
    subscribeEmailToNewsletter(email: $email) {
      status
    }
  }
`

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

  const data = await executeMeshQuery(
    SUBSCRIBE_MUTATION,
    { email: trimmedEmail },
    {
      meshUrl,
      store,
      fetchImpl,
      networkErrorMessage: 'Failed to reach the newsletter service. Please try again.'
    }
  )

  const status = data?.subscribeEmailToNewsletter?.status
  if (!status) {
    throw new Error('Newsletter service returned an unexpected response.')
  }

  const { variant, message } = getSubscriptionStatusMessage(status)
  return { status, message, variant }
}
