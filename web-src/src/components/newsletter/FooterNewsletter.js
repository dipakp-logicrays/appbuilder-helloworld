import React, { useState } from 'react'
import {
  Button,
  Content,
  Flex,
  Form,
  Heading,
  InlineAlert,
  Text,
  TextField,
  View
} from '@adobe/react-spectrum'
import { isValidEmail, subscribeToNewsletter } from '../../api/newsletter'
import { InlineMessageSkeleton } from '../common/SkeletonLoaders'

const CLEAR_EMAIL_STATUSES = new Set(['SUBSCRIBED', 'UNCONFIRMED'])

const ALERT_HEADINGS = {
  positive: 'Subscription Confirmed',
  info: 'Confirmation Required',
  notice: 'Subscription Status',
  negative: 'Subscription Error'
}

export default function FooterNewsletter ({ meshUrl, store }) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [feedback, setFeedback] = useState(null)

  function handleEmailChange (nextValue) {
    setEmail(nextValue)
    if (validationError) {
      setValidationError('')
    }
    if (feedback) {
      setFeedback(null)
    }
  }

  async function handleSubmit (event) {
    event.preventDefault()
    setFeedback(null)

    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setValidationError('Please enter a valid email address.')
      return
    }

    setValidationError('')
    setLoading(true)
    try {
      const result = await subscribeToNewsletter(trimmedEmail, { meshUrl, store })
      setFeedback({
        variant: result.variant,
        message: result.message
      })
      if (CLEAR_EMAIL_STATUSES.has(result.status)) {
        setEmail('')
      }
    } catch (err) {
      setFeedback({
        variant: 'negative',
        message: err.message || 'Failed to reach the newsletter service. Please try again.'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View
      id="newsletter"
      width="100%"
      maxWidth="500px"
      UNSAFE_className="footer-newsletter-card"
    >
      <Flex direction="column" gap="size-175">
        <Flex direction="column" gap="size-50">
          <Heading level={3} margin={0} UNSAFE_className="section-heading">
            Subscribe to our Newsletter
          </Heading>
          <Text UNSAFE_className="muted-copy">
            Get product updates and news directly from Magento Open Source via Adobe API Mesh.
          </Text>
        </Flex>

        <Form validationBehavior="aria" onSubmit={handleSubmit}>
          <div className="newsletter-form-row">
            <TextField
              label="Email Address"
              type="email"
              value={email}
              onChange={handleEmailChange}
              width="100%"
              isDisabled={loading}
              isInvalid={Boolean(validationError)}
              errorMessage={validationError || undefined}
            />
            <Button
              type="submit"
              variant="accent"
              isDisabled={loading}
              UNSAFE_className="field-aligned-btn"
            >
              {loading ? 'Subscribing...' : 'Subscribe'}
            </Button>
          </div>
        </Form>

        {loading && !feedback && (
          <InlineMessageSkeleton label="Submitting newsletter subscription" />
        )}

        {feedback && (
          <InlineAlert variant={feedback.variant}>
            <Heading>{ALERT_HEADINGS[feedback.variant] || 'Subscription Status'}</Heading>
            <Content>{feedback.message}</Content>
          </InlineAlert>
        )}
      </Flex>
    </View>
  )
}
