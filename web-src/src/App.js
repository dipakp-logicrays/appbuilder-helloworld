import React, { useState } from 'react'
import actionConfig from './config.json'

const SAMPLE_METRICS = [
  { label: 'Active Actions', value: '2', note: 'hello & goodbye' },
  { label: 'Environment', value: 'Stage', note: 'Adobe I/O Runtime' },
  { label: 'Frontend Stack', value: 'React 18', note: 'Parcel Static Bundle' },
  { label: 'Avg Response', value: '42 ms', note: 'Sample telemetry' }
]

const FEATURES = [
  {
    tag: 'Backend',
    title: 'Serverless Runtime Actions',
    description: 'Write Node.js functions in actions/ and expose them as HTTPS endpoints with zero server management.'
  },
  {
    tag: 'Frontend',
    title: 'Static CDN Single-Page App',
    description: 'Build fast React interfaces inside web-src/ that deploy globally alongside your Adobe I/O Runtime actions.'
  },
  {
    tag: 'Workflow',
    title: 'One-Command Local Dev',
    description: 'Run aio app run to preview hot-reloading UI changes and test live serverless actions from localhost.'
  }
]

const SAMPLE_ITEMS = [
  { id: 'APP-101', name: 'Customer Welcome Banner', owner: 'Dipak Lr', status: 'Active', updated: 'Today' },
  { id: 'APP-102', name: 'Order Status Webhook', owner: 'Team Stage', status: 'Ready', updated: 'Yesterday' },
  { id: 'APP-103', name: 'Catalog Sync Worker', owner: 'Team Stage', status: 'Draft', updated: '2 days ago' }
]

const DEFAULT_MESH_URL = 'http://localhost:5000/graphql'

function resolveActionUrl (actionName) {
  if (!actionConfig || typeof actionConfig !== 'object') {
    return ''
  }
  return actionConfig[`helloworld/${actionName}`] || actionConfig[actionName] || ''
}

export default function App () {
  const [name, setName] = useState('Dipak')
  const [selectedAction, setSelectedAction] = useState('hello')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [error, setError] = useState('')
  const [meshUrl, setMeshUrl] = useState(DEFAULT_MESH_URL)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterLoading, setNewsletterLoading] = useState(false)
  const [newsletterResponse, setNewsletterResponse] = useState(null)
  const [newsletterError, setNewsletterError] = useState('')

  const actionUrl = resolveActionUrl(selectedAction)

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
      const data = await res.json()
      const elapsedMs = Math.round(performance.now() - startedAt)
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`)
      }
      setResponse({ ...data, elapsedMs })
    } catch (err) {
      setError(err.message || 'Failed to call Runtime action.')
    } finally {
      setLoading(false)
    }
  }

  async function handleNewsletterSubscribe (event) {
    event.preventDefault()
    setNewsletterError('')
    setNewsletterResponse(null)

    const trimmedEmail = newsletterEmail.trim()
    if (!trimmedEmail) {
      setNewsletterError('Please enter an email address.')
      return
    }

    setNewsletterLoading(true)
    const startedAt = performance.now()
    try {
      const res = await fetch(meshUrl.trim() || DEFAULT_MESH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          store: 'default'
        },
        body: JSON.stringify({
          query: `
            mutation Subscribe($email: String!) {
              subscribeEmailToNewsletter(email: $email) {
                status
              }
            }
          `,
          variables: { email: trimmedEmail }
        })
      })
      const data = await res.json()
      const elapsedMs = Math.round(performance.now() - startedAt)
      if (!res.ok) {
        throw new Error(data?.errors?.[0]?.message || data?.error || `HTTP ${res.status}`)
      }
      if (Array.isArray(data?.errors) && data.errors.length > 0) {
        throw new Error(data.errors[0].message || 'GraphQL error returned by API Mesh.')
      }
      setNewsletterResponse({ ...data, elapsedMs })
    } catch (err) {
      setNewsletterError(err.message || 'Failed to reach API Mesh endpoint.')
    } finally {
      setNewsletterLoading(false)
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <span className="brand-badge">A</span>
            <div>
              <div className="brand-title">HelloWorld App</div>
              <div className="brand-sub">Adobe App Builder First Project</div>
            </div>
          </div>
          <nav className="nav">
            <a href="#overview">Overview</a>
            <a href="#action-demo">Action Demo</a>
            <a href="#newsletter">Newsletter</a>
            <a href="#features">Features</a>
            <a href="#items">Sample Data</a>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <section id="overview" className="hero">
          <span className="pill">Starter Template · Stage Workspace</span>
          <h1>Build fast serverless apps on Adobe App Builder</h1>
          <p className="hero-copy">
            This is a clean starter webpage combining a React frontend in <code>web-src/</code> with
            Node.js Adobe I/O Runtime actions in <code>actions/hello/index.js</code> and{' '}
            <code>actions/goodbye/index.js</code>.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#action-demo">Test Live Action</a>
            <a className="btn btn-secondary" href="#items">View Sample Layout</a>
          </div>
        </section>

        <section className="metrics-grid" aria-label="Project Summary">
          {SAMPLE_METRICS.map((item) => (
            <article key={item.label} className="card metric-card">
              <div className="metric-label">{item.label}</div>
              <div className="metric-value">{item.value}</div>
              <div className="metric-note">{item.note}</div>
            </article>
          ))}
        </section>

        <section id="action-demo" className="card demo-card">
          <div className="section-head">
            <div>
              <h2>Live Runtime Action Demo</h2>
              <p className="muted">
                Calls your <code>helloworld/{selectedAction}</code> Adobe I/O Runtime web action and renders the JSON output.
              </p>
            </div>
            <span className={`status-dot ${actionUrl ? 'online' : 'offline'}`}>
              {actionUrl ? 'Action Configured' : 'Local Preview'}
            </span>
          </div>

          <form className="demo-form" onSubmit={handleInvoke}>
            <label className="field-label" htmlFor="name-input">Your Name</label>
            <div className="input-row">
              <select
                id="action-select"
                aria-label="Runtime Action"
                className="text-input"
                value={selectedAction}
                onChange={(e) => {
                  setSelectedAction(e.target.value)
                  setError('')
                  setResponse(null)
                }}
                style={{ maxWidth: '200px' }}
              >
                <option value="hello">helloworld/hello</option>
                <option value="goodbye">helloworld/goodbye</option>
              </select>
              <input
                id="name-input"
                type="text"
                className="text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a name..."
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Calling...' : 'Invoke Action'}
              </button>
            </div>
          </form>

          {error && <div className="alert alert-error">{error}</div>}

          {response && (
            <div className="result-box">
              <div className="result-meta">
                <span>Response ({response.elapsedMs} ms)</span>
                <span>{response.runtime}</span>
              </div>
              <pre>{JSON.stringify(response, null, 2)}</pre>
            </div>
          )}
        </section>

        <section id="newsletter" className="card demo-card">
          <div className="section-head">
            <div>
              <h2>Newsletter Signup (via API Mesh)</h2>
              <p className="muted">
                Calls Magento&apos;s <code>subscribeEmailToNewsletter</code> mutation through your single API Mesh endpoint.
              </p>
            </div>
            <span className="status-dot online">GraphQL Mesh</span>
          </div>

          <form className="demo-form" onSubmit={handleNewsletterSubscribe}>
            <label className="field-label" htmlFor="mesh-url-input">API Mesh Endpoint</label>
            <input
              id="mesh-url-input"
              type="url"
              className="text-input"
              value={meshUrl}
              onChange={(e) => setMeshUrl(e.target.value)}
              placeholder={DEFAULT_MESH_URL}
            />

            <label className="field-label" htmlFor="newsletter-email-input">Email Address</label>
            <div className="input-row">
              <input
                id="newsletter-email-input"
                type="email"
                className="text-input"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="test@example.com"
                required
              />
              <button type="submit" className="btn btn-primary" disabled={newsletterLoading}>
                {newsletterLoading ? 'Subscribing...' : 'Subscribe'}
              </button>
            </div>
          </form>

          {newsletterError && <div className="alert alert-error">{newsletterError}</div>}

          {newsletterResponse && (
            <>
              <div className="alert alert-success">
                Subscription status:{' '}
                <strong>
                  {newsletterResponse?.data?.subscribeEmailToNewsletter?.status || 'UNKNOWN'}
                </strong>
              </div>
              <div className="result-box">
                <div className="result-meta">
                  <span>Response ({newsletterResponse.elapsedMs} ms)</span>
                  <span>subscribeEmailToNewsletter</span>
                </div>
                <pre>{JSON.stringify(newsletterResponse, null, 2)}</pre>
              </div>
            </>
          )}
        </section>

        <section id="features">
          <h2 className="section-title">How This Starter Is Structured</h2>
          <div className="features-grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="card feature-card">
                <span className="feature-tag">{feature.tag}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="items" className="card table-card">
          <div className="section-head">
            <div>
              <h2>Sample Workspace Items</h2>
              <p className="muted">Dummy dataset demonstrating a clean card &amp; table layout.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Module</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_ITEMS.map((item) => (
                  <tr key={item.id}>
                    <td><code>{item.id}</code></td>
                    <td>{item.name}</td>
                    <td>{item.owner}</td>
                    <td>
                      <span className={`badge badge-${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="muted">{item.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>HelloWorld · Adobe App Builder Practice</span>
          <span>Edit <code>web-src/src/App.js</code> to customize this page</span>
        </div>
      </footer>
    </div>
  )
}
