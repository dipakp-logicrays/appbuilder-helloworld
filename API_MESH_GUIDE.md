# Adobe API Mesh — Install, Setup & Local Testing Guide

A step-by-step guide to installing, configuring, running, and testing **Adobe API Mesh for Adobe Developer App Builder** in this `helloworld` project.

> **Do you need Magento / Adobe Commerce credentials?**  
> **No.** API Mesh can wrap *any* GraphQL, OpenAPI/REST, or JSON Schema endpoint. This guide wraps your existing `helloworld/hello` and `helloworld/goodbye` Adobe I/O Runtime actions with zero Magento credentials required.

---

## Prerequisites

- **Node.js** `>= 20` (tested with `v22.24.0`)
- **Adobe I/O CLI** (`@adobe/aio-cli`, tested with `12.0.0`)
- **Adobe Developer Console** account with this App Builder project linked (`First App` → `Stage`)
- Deployed web actions in `helloworld` (already configured in [app.config.yaml](app.config.yaml) and [web-src/src/config.json](web-src/src/config.json))

---

## Step 1: Install the API Mesh CLI Plugin

Install `@adobe/aio-cli-plugin-api-mesh`:

```bash
aio plugins:install @adobe/aio-cli-plugin-api-mesh
```

Verify the plugin is installed:

```bash
aio plugins
```

Expected output (version may be newer):

```text
@adobe/aio-cli-plugin-api-mesh 5.9.2
```

> **Tip (nvm users):** Make sure you run `aio plugins` under the same Node.js version you used to install the plugin.

---

## Step 2: Enable API Mesh in Adobe Developer Console

1. Open [Adobe Developer Console](https://developer.adobe.com/console).
2. Select your project (e.g., **First App**) and workspace (**Stage**).
3. Click **Add service → API**.
4. Select **API Mesh for Adobe Developer App Builder** and finish adding it.

Then verify your CLI session and target workspace:

```bash
aio login
aio where
```

---

## Step 3: Create `mesh.json`

This project includes a self-contained [mesh.json](mesh.json) that exposes both Runtime web actions (`hello` and `goodbye`) as GraphQL queries using the `JsonSchema` handler.

Key rules:
- Use exact casing **`JsonSchema`** (capital `J` and `S`) — other casings cause a configuration error.
- Keep request/response schemas embedded inside the root `files` array so `mesh.json` stays self-contained for both local runs and remote deploys.
- `requestTypeName` and `responseTypeName` give clean, predictable GraphQL type names.

```json
{
  "meshConfig": {
    "sources": [
      {
        "name": "HelloWorldActions",
        "handler": {
          "JsonSchema": {
            "baseUrl": "https://4467363-668copperantlion-stage.adobeio-static.net/api/v1/web/helloworld",
            "operationHeaders": {
              "Content-Type": "application/json"
            },
            "operations": [
              {
                "type": "Query",
                "field": "hello",
                "path": "/hello",
                "method": "POST",
                "requestSchema": "./schemas/nameRequest.json",
                "requestTypeName": "HelloWorldInput",
                "responseSchema": "./schemas/messageResponse.json",
                "responseTypeName": "HelloWorldResponse"
              },
              {
                "type": "Query",
                "field": "goodbye",
                "path": "/goodbye",
                "method": "POST",
                "requestSchema": "./schemas/nameRequest.json",
                "requestTypeName": "HelloWorldInput",
                "responseSchema": "./schemas/messageResponse.json",
                "responseTypeName": "HelloWorldResponse"
              }
            ]
          }
        }
      }
    ],
    "files": [
      {
        "path": "./schemas/nameRequest.json",
        "content": "{\"$schema\":\"http://json-schema.org/draft-07/schema#\",\"title\":\"HelloWorldInput\",\"type\":\"object\",\"properties\":{\"name\":{\"type\":\"string\"}}}"
      },
      {
        "path": "./schemas/messageResponse.json",
        "content": "{\"$schema\":\"http://json-schema.org/draft-07/schema#\",\"title\":\"HelloWorldResponse\",\"type\":\"object\",\"properties\":{\"message\":{\"type\":\"string\"},\"runtime\":{\"type\":\"string\"},\"timestamp\":{\"type\":\"string\"}}}"
      }
    ]
  }
}
```

*(If your Runtime namespace URL is different, copy your `baseUrl` from `web-src/src/config.json` without the trailing `/hello` or `/goodbye`.)*

---

## Step 4: Install Local Build Prerequisite (`graphql-import-node`)

When running `aio api-mesh:run` locally with plugin `5.9.2`, Node may fail with:

```text
Cannot find module 'graphql-import-node/register'
```

Install `graphql-import-node` as a dev dependency:

```bash
npm install --save-dev graphql-import-node
```

---

## Step 5: Run API Mesh Locally

This project pins TypeScript to `5.x` via `"overrides": { "typescript": "5" }` in [package.json](package.json) (so `eslint-plugin-jest` does not pull in TypeScript `6.0.x`, which triggers `TS5107` inside `ts-node`).

That means you can run API Mesh directly with a single command:

```bash
aio api-mesh:run mesh.json
```

If you ever want a clean rebuild after changing schemas or sources:

```bash
rm -rf testMesh
aio api-mesh:run mesh.json
```

To use a custom port instead of `5000`:

```bash
aio api-mesh:run mesh.json --port 9000
```

Once started, the local GraphQL endpoint and **Yoga GraphiQL** playground are available at:

```text
http://localhost:5000/graphql
```

> **Note:** `aio api-mesh:run` generates temporary local folders/files (`testMesh/`, `.mesh/`, `.wrangler/`, `testMesh.txt`, `wrangler.toml`) which are already gitignored in [.gitignore](.gitignore).

---

## Step 6: Test Your Local API Mesh

### Option A: Test in Yoga GraphiQL (Browser)

1. Open `http://localhost:5000/graphql`.
2. Paste and run this query (calls **both** Runtime actions in a single request):

```graphql
query {
  hello(input: { name: "Dipak" }) {
    message
    runtime
    timestamp
  }
  goodbye(input: { name: "Dipak" }) {
    message
    runtime
    timestamp
  }
}
```

Expected response shape:

```json
{
  "data": {
    "hello": {
      "message": "Hello, Dipak!",
      "runtime": "Adobe I/O Runtime (Node.js)",
      "timestamp": "2026-12-30T06:55:42.358Z"
    },
    "goodbye": {
      "message": "Goodbye, Dipak!",
      "runtime": "Adobe I/O Runtime (Node.js)",
      "timestamp": "2026-12-30T06:55:42.333Z"
    }
  }
}
```

*(Notice both timestamps are milliseconds apart — API Mesh calls both endpoints in parallel.)*

### Option B: Test with `curl` (Terminal)

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"query { hello(input: { name: \"Dipak\" }) { message runtime timestamp } goodbye(input: { name: \"Dipak\" }) { message runtime timestamp } }"}'
```

### Option C: Test Validating `mesh.json` Without Starting the Server

```bash
node -e "const fs = require('fs'); const m = JSON.parse(fs.readFileSync('mesh.json','utf8')); m.meshConfig.files.forEach(f => JSON.parse(f.content)); console.log('mesh.json and embedded schemas are valid');"
```

---

## Step 7: Deploy to Adobe's Edge (Stage Workspace)

Remote deployment builds on Adobe's infrastructure (so it is not affected by local TypeScript 6.0.3 issues).

```bash
aio api-mesh:create mesh.json
aio api-mesh:status
aio api-mesh:describe
```

After creation succeeds, `aio api-mesh:describe` prints your hosted GraphQL endpoint URL.

For later changes to `mesh.json`, use `update` instead of `create` (only **one mesh per workspace** is allowed):

```bash
aio api-mesh:update mesh.json
```

---

## Troubleshooting

| Error | Cause | Fix |
| --- | --- | --- |
| `Command api-mesh not found` | Plugin not installed under the active Node version | Run `aio plugins` and `aio plugins:install @adobe/aio-cli-plugin-api-mesh` |
| `Cannot find module 'graphql-import-node/register'` | Missing local preload module during `api-mesh:run` | Run `npm install --save-dev graphql-import-node` |
| `error TS5107: Option 'moduleResolution=node10' is deprecated` | Transitive `typescript@6.0.3` picked up by `ts-node` | Already fixed in this repo via `"overrides": { "typescript": "5" }` in [package.json](package.json). Run `npm install` if you still have TypeScript 6 locally. |
| `Forbidden` on `aio api-mesh:create` | Stale CLI auth/cache, existing mesh, wrong `cli.env`, or missing org entitlement/product profile | Follow the checklist below |

### Checklist for `Forbidden` on `aio api-mesh:create`

1. Refresh login and clear cached workspace context:
   ```bash
   aio logout
   aio login
   aio api-mesh:create mesh.json --ignoreCache
   ```
2. Check whether a mesh already exists in the workspace:
   ```bash
   aio api-mesh:describe --ignoreCache
   ```
3. Verify CLI environment (should be unset or `prod` for `developer.adobe.com`):
   ```bash
   aio config get cli.env
   ```
4. Inspect the raw error response:
   ```bash
   DEBUG=* aio api-mesh:create mesh.json --ignoreCache
   ```
5. **Account/Org entitlement:** Even if Developer Console lets you add the **API Mesh** service entry to a workspace, personal or trial organizations may return `403 Forbidden` when provisioning a hosted mesh. Hosted API Mesh requires an entitled enterprise/partner organization (with App Builder / Adobe Commerce API Mesh enabled and the appropriate Developer role / product profile assigned in [Adobe Admin Console](https://adminconsole.adobe.com/)). Local testing via `aio api-mesh:run mesh.json` still works regardless.

---

## Optional: Add a Second API Source (No Magento Needed)

To test multi-source GraphQL stitching locally, add a public GraphQL API inside `meshConfig.sources` in `mesh.json`:

```json
{
  "name": "CountriesAPI",
  "handler": {
    "graphql": {
      "endpoint": "https://countries.trevorblades.com/"
    }
  }
}
```

Restart `aio api-mesh:run mesh.json` and query both `hello` and `countries` in the same request:

```graphql
query {
  hello(input: { name: "Dipak" }) {
    message
  }
  countries {
    code
    name
    capital
  }
}
```

---

## Local Magento 2.4.8 GraphQL Integration

[mesh.json](mesh.json) connects your local Magento 2.4.8 instance (`http://localhost/m248/pub/` → GraphQL endpoint `http://localhost/m248/pub/graphql`) as the `MagentoGraphQL` source using the `graphql` handler:

```json
{
  "name": "MagentoGraphQL",
  "handler": {
    "graphql": {
      "endpoint": "http://localhost/m248/pub/graphql",
      "operationHeaders": {
        "Content-Type": "application/json",
        "Store": "{context.headers['store']}",
        "Authorization": "{context.headers['authorization']}"
      }
    }
  }
}
```

### How All Magento GraphQLs Work Through One Endpoint

Because Magento is already a GraphQL API, using the `graphql` handler tells API Mesh to **automatically introspect the entire Magento schema**. You do **not** need to list Magento queries or mutations one by one — every Magento operation (`storeConfig`, `products`, `categories`, `customer`, `createEmptyCart`, `addProductsToCart`, `generateCustomerToken`, etc.) is exposed through the single API Mesh endpoint:

```text
http://localhost:5000/graphql
```

`operationHeaders` forwards these headers automatically when sent by your client:
- `Store` — for multi-store views (e.g. `default`, `fr`, etc.)
- `Authorization` — for authenticated customer/admin queries (e.g. `Bearer <token>`)

### Start API Mesh With Magento

```bash
aio api-mesh:run mesh.json
```

*(Make sure your local Magento server at `http://localhost/m248/pub/graphql` is running before starting the mesh so schema introspection succeeds.)*

### Example 1: Combined Query (HelloWorld Action + Magento 2.4.8)

Run at `http://localhost:5000/graphql`:

```graphql
query {
  hello(input: { name: "Dipak" }) {
    message
    timestamp
  }
  storeConfig {
    store_code
    store_name
    base_url
  }
  products(search: "", pageSize: 5) {
    total_count
    items {
      sku
      name
    }
  }
  categories(filters: {}) {
    items {
      id
      name
    }
  }
}
```

### Example 2: Magento Store & Product Search via `curl`

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ storeConfig { store_code store_name base_url } products(search: \"\", pageSize: 3) { total_count items { sku name } } }"}'
```

### Example 3: Passing Magento Headers (Store View & Customer Token)

In Yoga GraphiQL, open the **Headers** tab at the bottom and add:

```json
{
  "store": "default",
  "authorization": "Bearer YOUR_CUSTOMER_TOKEN"
}
```

Then run an authenticated query:

```graphql
query {
  customer {
    firstname
    lastname
    email
  }
}
```

Or via `curl`:

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -H "store: default" \
  -H "authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -d '{"query":"{ customer { firstname lastname email } }"}'
```

### Example 4: Subscribe Email to Newsletter (Mutation)

Core Magento 2 does **not** include a dedicated REST endpoint for guest newsletter subscriptions (`vendor/magento/module-newsletter/etc/` has no `webapi.xml`), so the built-in GraphQL mutation `subscribeEmailToNewsletter` is the recommended way — and it is already exposed through your API Mesh at `http://localhost:5000/graphql` with no extra `mesh.json` changes.

Check whether newsletters are enabled:

```graphql
query {
  storeConfig {
    newsletter_enabled
  }
}
```

Subscribe an email (works for both guests and logged-in customers):

```graphql
mutation {
  subscribeEmailToNewsletter(email: "test@example.com") {
    status
  }
}
```

Expected response:

```json
{
  "data": {
    "subscribeEmailToNewsletter": {
      "status": "SUBSCRIBED"
    }
  }
}
```

Possible `status` values: `SUBSCRIBED`, `NOT_ACTIVE`, `UNSUBSCRIBED`, `UNCONFIRMED`.

Via `curl`:

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -H "store: default" \
  -d '{"query":"mutation { subscribeEmailToNewsletter(email: \"test@example.com\") { status } }"}'
```

> **Important:** `http://localhost/m248/pub/graphql` works for **local** `aio api-mesh:run`. If you later deploy to Adobe's cloud edge (`aio api-mesh:create`), replace `localhost` with a publicly reachable HTTPS URL (staging/production Magento or a tunnel).

---

## Quick Command Reference

| Task | Command |
| --- | --- |
| Check installed plugins | `aio plugins` |
| Log in to Adobe | `aio login` |
| Show active org/project/workspace | `aio where` |
| Run mesh locally | `aio api-mesh:run mesh.json` |
| Create remote mesh | `aio api-mesh:create mesh.json` |
| Update remote mesh | `aio api-mesh:update mesh.json` |
| Check mesh build status | `aio api-mesh:status` |
| Get hosted mesh URL | `aio api-mesh:describe` |
| Delete remote mesh | `aio api-mesh:delete` |
