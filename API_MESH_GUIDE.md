# Adobe API Mesh — Complete Step-by-Step Guide

A structured, beginner-friendly guide to **Adobe API Mesh for Adobe Developer App Builder** in this `helloworld` project — from overview and installation to local testing, adding new GraphQL/REST APIs, using the schema helper script, and troubleshooting.

---

## Table of Contents

1. [What Is Adobe API Mesh? (Overview)](#1-what-is-adobe-api-mesh-overview)
2. [Prerequisites](#2-prerequisites)
3. [Installation & Setup](#3-installation--setup)
4. [Understanding `mesh.json` & Embedded Schemas](#4-understanding-meshjson--embedded-schemas)
5. [Sources Configured in This Project](#5-sources-configured-in-this-project)
6. [Running & Testing Locally](#6-running--testing-locally)
7. [Adding Your Own API Source (Step-by-Step)](#7-adding-your-own-api-source-step-by-step)
8. [Deploying to Adobe's Edge (Remote)](#8-deploying-to-adobes-edge-remote)
9. [Troubleshooting](#9-troubleshooting)
10. [Quick Command Reference](#10-quick-command-reference)
11. [Official Documentation & Useful Links](#11-official-documentation--useful-links)

---

## 1. What Is Adobe API Mesh? (Overview)

Think of **API Mesh** as a **single smart gateway** (like a waiter in a restaurant) sitting between your frontend app and all your backend APIs.

Instead of your React/App Builder frontend calling 4–5 different REST and GraphQL URLs one by one, it sends **one GraphQL request** to API Mesh. API Mesh calls the required backends in parallel, combines the results, and returns **one clean JSON response** containing only the fields you asked for.

```mermaid
flowchart LR
    UI["App Builder UI / GraphiQL"] -- "1 GraphQL request" --> Mesh["API Mesh (localhost:5000/graphql)"]
    Mesh -- "POST /hello, /goodbye" --> RT["Adobe I/O Runtime"]
    Mesh -- "POST /m248/pub/graphql" --> M2["Local Magento 2.4.8"]
    Mesh -- "GET/POST REST" --> JP["JSONPlaceholder"]
    Mesh -- "GraphQL / REST" --> C["Countries APIs"]
```

### Why use API Mesh in Adobe App Builder?

- **One endpoint for everything:** Combine Adobe I/O Runtime actions, Adobe Commerce/Magento, third-party REST APIs, and GraphQL APIs behind one URL.
- **No over-fetching:** Request only the exact fields your UI needs.
- **Parallel execution:** Multiple sources in one query are fetched at the same time.
- **Clean frontend code:** Your React app talks to one GraphQL endpoint instead of juggling many API base URLs and response formats.

### Key FAQs for Beginners

- **Do I need Magento / Adobe Commerce credentials to use API Mesh?**  
  **No.** API Mesh works with *any* GraphQL, OpenAPI/Swagger, or plain REST/JSON API (including this project's `hello`/`goodbye` actions and public test APIs).
- **Magento has hundreds of GraphQL queries — do I need to write schemas for all of them?**  
  **No.** When an API is already GraphQL (like Magento `/graphql` or the Countries GraphQL API), API Mesh **automatically introspects (downloads) the entire schema** on startup. You only write manual JSON schemas for plain REST APIs without OpenAPI specs.

### Handler Types at a Glance

| API Type | Handler Key | Manual Schema Needed? |
| --- | --- | --- |
| **GraphQL API** (e.g., Magento `/graphql`, Countries API) | `graphql` | **No** — auto-introspected |
| **REST API with OpenAPI / Swagger** (`.json` / `.yaml`) | `openapi` | **No** — generated from the OpenAPI spec |
| **Plain REST / JSON API** (no OpenAPI spec, e.g., Runtime actions, JSONPlaceholder) | `JsonSchema` | **Yes** — describe request/response using JSON Schema |

---

## 2. Prerequisites

- **Node.js** `>= 20` (tested on `v22.24.0`)
- **Adobe I/O CLI** (`@adobe/aio-cli`, tested on `12.0.0`)
- **Adobe Developer Console** account with this App Builder project linked (`First App` → `Stage`)
- Deployed web actions in `helloworld` (configured in [app.config.yaml](app.config.yaml) and [web-src/src/config.json](web-src/src/config.json))
- *(Optional, for Magento testing)* Magento Open Source GraphQL endpoint configured via `MAGENTO_GRAPHQL_ENDPOINT` in `.env` (currently `https://magedemo.logicrayslabs.com/graphql`; local `http://localhost/m248/pub/graphql` also works for local-only runs)

---

## 3. Installation & Setup

### Step 1: Install project dependencies

```bash
npm install
```

This repository already includes:
- `graphql-import-node` (required in `devDependencies` so local `aio api-mesh:run` can load schemas)
- `"overrides": { "typescript": "5" }` in [package.json](package.json) (prevents `eslint-plugin-jest` from pulling in TypeScript `6.0.x`, which triggers `TS5107` inside `ts-node`)

*(If setting up a brand-new project from scratch, run `npm install --save-dev graphql-import-node` and add `"overrides": { "typescript": "5" }` if TypeScript 6 is installed transitively.)*

### Step 2: Install the API Mesh CLI plugin

```bash
aio plugins:install @adobe/aio-cli-plugin-api-mesh
```

Verify installation:

```bash
aio plugins
```

Expected output (version may be newer):

```text
@adobe/aio-cli-plugin-api-mesh 5.9.2
```

> **Tip (nvm users):** Run `aio plugins` under the same Node.js version where you installed the plugin.

### Step 3: Enable API Mesh in Adobe Developer Console

1. Open [Adobe Developer Console](https://developer.adobe.com/console).
2. Select your project (e.g., **First App**) and workspace (**Stage**).
3. Click **Add service → API**.
4. Select **API Mesh for Adobe Developer App Builder** and save.

### Step 4: Log in and confirm your active workspace

```bash
aio login
aio where
```

---

## 4. Understanding `mesh.json` & Embedded Schemas

All API Mesh configuration in this project lives in a single self-contained file: [mesh.json](mesh.json).

### Structure Reference

| Key | Purpose |
| --- | --- |
| `meshConfig` | Root configuration object for Adobe API Mesh. |
| `sources` | List of backend APIs combined into your single GraphQL endpoint. |
| `sources[].name` | Unique friendly name for each source (e.g., `HelloWorldActions`, `MagentoGraphQL`). |
| `handler.graphql` | Connects an existing GraphQL API (`endpoint` + optional `operationHeaders`). |
| `handler.JsonSchema` | Connects a plain REST/JSON API. **Must be capitalized exactly as `JsonSchema`.** |
| `baseUrl` | Shared base URL for a `JsonSchema` source. |
| `operationHeaders` | HTTP headers sent to the backend (supports forwarding client headers like `{context.headers['store']}`). |
| `operations` | Maps each REST endpoint (`path`, `method`) to a GraphQL `Query` or `Mutation` field. |
| `argTypeMap` | Explicitly types path/query arguments (e.g., `integer`, `string`, `nullable: false`). |
| `requestTypeName` / `responseTypeName` | Clean, unique GraphQL type names so sources never collide. |
| `files` | Virtual schema files embedded directly inside `mesh.json`. |

### What are `path`, `content`, and the backslashes (`\"`) in `files`?

Each object in `meshConfig.files` looks like this:

```json
{
  "path": "./schemas/countryInfo.json",
  "content": "{\"$schema\":\"http://json-schema.org/draft-07/schema#\",\"title\":\"CountryInfo\",\"type\":\"object\"}"
}
```

- **`path`**: A **virtual** file label inside `mesh.json` — it just needs to match what you put in `requestSchema` / `responseSchema`.
  - **Filename rule:** Every schema filename must be **less than 25 characters** (max `24`, e.g., `jpCreatePostInput.json` passes; `createPlaceholderPostInput.json` fails).
- **`content`**: The JSON Schema turned into a **single escaped JSON string**. Because `mesh.json` is itself JSON, inner quotes `"` must be escaped as `\"`. Never type backslashes manually — use [`bin/generate-api-mesh-schema`](bin/generate-api-mesh-schema) (see [Section 7.2](#72-add-a-plain-rest--json-api-using-bin-generate-api-mesh-schema)).

### Where are schema files actually located?

There is **no `./schemas/` folder** checked into the project root:
- **Source of truth (always edit here):** Embedded inside [mesh.json](mesh.json) under `meshConfig.files`.
- **Temporary extracted copies (created at runtime):** When you run `aio api-mesh:run mesh.json`, the plugin extracts them automatically under:
  ```text
  .mesh/tenantFiles/testMesh-<hash>/schemas/<filename>.json
  ```
  *(The `.mesh/`, `testMesh/`, `.wrangler/`, `testMesh.txt`, and `wrangler.toml` artifacts are temporary and gitignored in [.gitignore](.gitignore).)*

---

## 5. Sources Configured in This Project

[mesh.json](mesh.json) currently stitches **5 sources** into one endpoint (`http://localhost:5000/graphql`):

| Source Name | Type / Handler | Backend URL | Auth / Creds Needed? |
| --- | --- | --- | --- |
| `HelloWorldActions` | REST (`JsonSchema`) | `https://4467363-668copperantlion-stage.adobeio-static.net/api/v1/web/helloworld` | No (`require-adobe-auth: false`) |
| `MagentoGraphQL` | GraphQL (`graphql`) | `{{env.MAGENTO_GRAPHQL_ENDPOINT}}` (`https://magedemo.logicrayslabs.com/graphql`) | Optional (`Store` & `Authorization` headers forwarded) |
| `JsonPlaceholder` | REST (`JsonSchema`) | `https://jsonplaceholder.typicode.com` | No |
| `CountriesAPI` | GraphQL (`graphql`) | `https://countries.trevorblades.com/` | No |
| `CountryInfoREST` | REST (`JsonSchema`) | `https://date.nager.at/api/v3` | No |

---

## 6. Running & Testing Locally

### Start the Local Server

```bash
aio api-mesh:run mesh.json
```

Useful variants:

```bash
# Clean rebuild after editing mesh.json
rm -rf testMesh
aio api-mesh:run mesh.json

# Run on a custom port (default is 5000)
aio api-mesh:run mesh.json --port 9000
```

Once running, open **Yoga GraphiQL** in your browser at:

```text
http://localhost:5000/graphql
```

> Click the **Documentation Explorer** (book icon on the top-left of GraphiQL) to browse every Query, Mutation, argument, and return field generated across all 5 sources.

### Quick Test: All 5 Sources in One GraphQL Query

```graphql
query {
  hello(input: { name: "Dipak" }) {
    message
    timestamp
  }
  storeConfig {
    store_name
  }
  post(id: 1) {
    id
    title
  }
  country(code: "IN") {
    code
    name
    capital
    currency
    emoji
  }
  countryInfo(code: "IN") {
    commonName
    officialName
    region
    borders {
      countryCode
      commonName
    }
  }
}
```

### 6.1 Testing `HelloWorldActions` (Adobe I/O Runtime)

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

Via `curl`:

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"query { hello(input: { name: \"Dipak\" }) { message runtime timestamp } goodbye(input: { name: \"Dipak\" }) { message runtime timestamp } }"}'
```

### 6.2 Testing `MagentoGraphQL` (Local Magento 2.4.8)

Make sure your configured `MAGENTO_GRAPHQL_ENDPOINT` in `.env` (currently `https://magedemo.logicrayslabs.com/graphql`) is reachable before starting API Mesh. All 5 source URLs in [mesh.json](mesh.json) use `{{env.*}}` placeholders — see [.env.example](.env.example).

#### Store Config, Products & Categories

```graphql
query {
  storeConfig {
    store_code
    store_name
    base_url
    newsletter_enabled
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

Via `curl`:

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ storeConfig { store_code store_name base_url } products(search: \"\", pageSize: 3) { total_count items { sku name } } }"}'
```

#### Passing `Store` & `Authorization` Headers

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

#### Newsletter Subscription Mutation (`subscribeEmailToNewsletter`)

Core Magento 2 does **not** include a dedicated REST endpoint for guest newsletter subscriptions (`vendor/magento/module-newsletter/etc/` has no `webapi.xml`), so the built-in GraphQL mutation `subscribeEmailToNewsletter` is the recommended approach — already exposed through API Mesh:

```graphql
mutation {
  subscribeEmailToNewsletter(email: "test@example.com") {
    status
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

*(You can also test this directly from the React Spectrum **`FooterNewsletter`** form inside the shared page footer across both `#/` and `#/products` by running `aio app run` while API Mesh is running. The Products page (`#/products`) uses the shared [meshClient.js](web-src/src/api/meshClient.js) and [products.js](web-src/src/api/products.js) helpers to search, sort, paginate, and inspect Magento products. Set `API_MESH_URL` in `.env` to override the default `http://localhost:5000/graphql` endpoint.)*

### 6.3 Testing `JsonPlaceholder` (Public REST API)

| Operation | Type | Underlying REST Call |
| --- | --- | --- |
| `posts` | Query | `GET /posts` |
| `post(id: Int!)` | Query | `GET /posts/{id}` |
| `commentsByPost(postId: Int!)` | Query | `GET /comments?postId={postId}` |
| `users` | Query | `GET /users` |
| `user(id: Int!)` | Query | `GET /users/{id}` |
| `todos` | Query | `GET /todos` |
| `createPost(input: CreatePlaceholderPostInput)` | Mutation | `POST /posts` |

#### List & Detail Queries

```graphql
query {
  posts {
    id
    title
  }
  post(id: 1) {
    id
    title
    body
  }
  commentsByPost(postId: 1) {
    id
    name
    email
  }
  users {
    id
    name
    email
  }
  user(id: 1) {
    id
    name
    company {
      name
    }
  }
  todos {
    id
    title
    completed
  }
}
```

#### Mutation (`createPost`)

```graphql
mutation {
  createPost(input: {
    title: "Hello from API Mesh"
    body: "Testing JSONPlaceholder POST through GraphQL"
    userId: 1
  }) {
    id
    title
    body
    userId
  }
}
```

*(JSONPlaceholder simulates writes — `createPost` returns `id: 101` without permanently storing data.)*

Via `curl`:

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"query { post(id: 1) { id title } user(id: 1) { id name company { name } } }"}'

curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { createPost(input: { title: \"Hello Mesh\", body: \"Test body\", userId: 1 }) { id title body userId } }"}'
```

### 6.4 Testing `CountriesAPI` & `CountryInfoREST`

Compare the **GraphQL** source (`country`) and the **REST** source (`countryInfo`) side by side:

```graphql
query {
  country(code: "IN") {
    code
    name
    capital
    currency
    emoji
  }
  countryInfo(code: "IN") {
    commonName
    officialName
    region
    borders {
      countryCode
      commonName
    }
  }
}
```

### 6.5 Validate `mesh.json` Without Starting the Server

```bash
node -e "const fs = require('fs'); const m = JSON.parse(fs.readFileSync('mesh.json','utf8')); m.meshConfig.files.forEach(f => JSON.parse(f.content)); console.log('Valid mesh.json | Sources:', m.meshConfig.sources.map(s => s.name).join(', '));"
```

---

## 7. Adding Your Own API Source (Step-by-Step)

### 7.1 Add a GraphQL API (No Schema Needed)

Example using the free Countries GraphQL API:

1. Add this block to `meshConfig.sources` in [mesh.json](mesh.json):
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
2. Restart `aio api-mesh:run mesh.json` — all queries and mutations are auto-imported.

### 7.2 Add a Plain REST / JSON API Using `bin/generate-api-mesh-schema`

Example using the free Country Info REST API (`https://date.nager.at/api/v3/CountryInfo/IN`):

**Step 1 — Call the REST API to see its real JSON response:**

```bash
curl -s "https://date.nager.at/api/v3/CountryInfo/IN"
```

**Step 2 — Convert the JSON response into a JSON Schema (draft-07):**  
Paste the response into [`https://transform.tools/json-to-json-schema`](https://transform.tools/json-to-json-schema) and save the output in your project root as `countryInfo.json` *(filename must be `< 25` characters)*.

**Step 3 — Clean up the schema (recommended):**
- Rename `"title"` from `"Generated schema for Root"` to a unique name (e.g., `"CountryInfo"`).
- Whole numbers: use `"integer"` (`Int` in GraphQL). Decimals like `1.5`: keep `"number"` (`Float` in GraphQL).
- Remove `"required"` if an API sometimes omits a field.

**Step 4 — Run the helper script to generate the escaped `files` entry:**

```bash
bin/generate-api-mesh-schema countryInfo.json
```

The script validates your JSON, checks the `< 25` character filename limit, reminds you if `"title"` is still the default, and prints:
- The ready-to-paste `{ "path": "./schemas/countryInfo.json", "content": "..." }` object for `meshConfig.files`
- The matching `"responseSchema": "./schemas/countryInfo.json"` line for your `operation`

**Step 5 — Paste both into [mesh.json](mesh.json):**

Inside `meshConfig.sources`:

```json
{
  "name": "CountryInfoREST",
  "handler": {
    "JsonSchema": {
      "baseUrl": "https://date.nager.at/api/v3",
      "operations": [
        {
          "type": "Query",
          "field": "countryInfo",
          "path": "/CountryInfo/{args.code}",
          "method": "GET",
          "argTypeMap": {
            "code": {
              "type": "string",
              "nullable": false
            }
          },
          "responseSchema": "./schemas/countryInfo.json",
          "responseTypeName": "CountryInfo"
        }
      ]
    }
  }
}
```

Inside `meshConfig.files`: paste the exact JSON block printed by `bin/generate-api-mesh-schema`. *(You can delete the temporary `countryInfo.json` file afterwards.)*

**Step 6 — Restart API Mesh and test at `http://localhost:5000/graphql`:**

```bash
aio api-mesh:run mesh.json
```

> **Path & query parameter tips:** Use `{args.paramName}` in `path` (e.g., `/CountryInfo/{args.code}` or `/comments?postId={args.postId}`) and declare strict types in `argTypeMap`.

### 7.3 Add a REST API With OpenAPI / Swagger

If the REST API provides an OpenAPI `.json` or `.yaml` spec, you do not need `JsonSchema` or `files` — use the `openapi` handler and point `source` at the spec URL/file.

---

## 8. Deploying to Adobe's Edge (Remote)

Remote deployment builds on Adobe's infrastructure and provides a hosted GraphQL URL:

```bash
aio api-mesh:create mesh.json
aio api-mesh:status
aio api-mesh:describe
```

For subsequent updates (only **one mesh per workspace** is allowed):

```bash
aio api-mesh:update mesh.json
```

> **Important (`env` & `localhost` caveat):** Pass `--env .env` when running `aio api-mesh:create` / `update` so all `{{env.*}}` placeholders resolve. If you point `MAGENTO_GRAPHQL_ENDPOINT` to a local URL like `http://localhost/m248/pub/graphql`, that works only for **local** `aio api-mesh:run` — Adobe's cloud edge requires a publicly reachable HTTPS URL.

---

## 9. Troubleshooting

| Error | Cause | Fix |
| --- | --- | --- |
| `Command api-mesh not found` | Plugin missing under the active Node version | Run `aio plugins` and `aio plugins:install @adobe/aio-cli-plugin-api-mesh` |
| `Cannot find module 'graphql-import-node/register'` | Missing local preload dependency | Run `npm install` (or `npm install --save-dev graphql-import-node`) |
| `error TS5107: Option 'moduleResolution=node10' is deprecated` | Transitive `typescript@6.0.x` picked up by `ts-node` | Fixed via `"overrides": { "typescript": "5" }` in [package.json](package.json). Run `npm install` to apply. |
| `Mesh file names must be less than 25 characters` | Schema filename in `meshConfig.files` is `>= 25` chars | Rename it shorter (use `bin/generate-api-mesh-schema` to verify automatically) |
| `Address already in use: 127.0.0.1:5000` | Another `aio api-mesh:run` process is already running | Stop the other terminal with `Ctrl+C`, or pass `--port 9000` |
| `Forbidden` on `aio api-mesh:create` | Stale login/cache, existing mesh, wrong `cli.env`, or unentitled org | Follow the checklist below |

### Checklist for `Forbidden` on `aio api-mesh:create`

1. Refresh login and bypass cached workspace context:
   ```bash
   aio logout
   aio login
   aio api-mesh:create mesh.json --ignoreCache
   ```
2. Check if a mesh already exists in the workspace:
   ```bash
   aio api-mesh:describe --ignoreCache
   ```
3. Check `cli.env` (should be unset or `prod` for `developer.adobe.com`):
   ```bash
   aio config get cli.env
   ```
4. Inspect the raw response:
   ```bash
   DEBUG=* aio api-mesh:create mesh.json --ignoreCache
   ```
5. **Organization entitlement:** Even if Developer Console lets you add the **API Mesh** service to a workspace, personal or trial orgs often receive `403 Forbidden` when provisioning a hosted mesh. Hosted API Mesh requires an entitled enterprise/partner organization with the proper role/product profile in [Adobe Admin Console](https://adminconsole.adobe.com/). Local testing via `aio api-mesh:run mesh.json` still works regardless.

---

## 10. Quick Command Reference

| Task | Command |
| --- | --- |
| Check installed plugins | `aio plugins` |
| Log in to Adobe | `aio login` |
| Show active org/project/workspace | `aio where` |
| Generate `meshConfig.files` entry from schema | `bin/generate-api-mesh-schema <schema-file.json>` |
| Validate `mesh.json` & embedded schemas | `node -e "const m=JSON.parse(require('fs').readFileSync('mesh.json','utf8'));m.meshConfig.files.forEach(f=>JSON.parse(f.content));console.log('OK')"` |
| Run mesh locally | `aio api-mesh:run mesh.json` |
| Clean rebuild & run locally | `rm -rf testMesh && aio api-mesh:run mesh.json` |
| Run mesh on custom port | `aio api-mesh:run mesh.json --port 9000` |
| Create remote mesh | `aio api-mesh:create mesh.json` |
| Update remote mesh | `aio api-mesh:update mesh.json` |
| Check remote mesh build status | `aio api-mesh:status` |
| Get hosted mesh URL | `aio api-mesh:describe` |
| Delete remote mesh | `aio api-mesh:delete` |

---

## 11. Official Documentation & Useful Links

### Adobe API Mesh & App Builder
- [Adobe API Mesh Documentation Home](https://developer.adobe.com/graphql-mesh-gateway/)
- [API Mesh Overview](https://developer.adobe.com/graphql-mesh-gateway/mesh/)
- [Getting Started / Basic Mesh Guide](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/)
- [Create a Mesh](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/create-mesh)
- [Source Handlers Overview](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/handlers/)
- [GraphQL Handler](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/handlers/graphql)
- [JSON Schema Handler](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/handlers/json-schema)
- [OpenAPI Handler](https://developer.adobe.com/graphql-mesh-gateway/mesh/basic/handlers/openapi)
- [Advanced API Mesh Features](https://developer.adobe.com/graphql-mesh-gateway/mesh/advanced/)
- [Adobe API Mesh CLI Plugin (GitHub)](https://github.com/adobe/aio-cli-plugin-api-mesh)
- [Adobe Developer App Builder Overview](https://developer.adobe.com/app-builder/docs/overview/)
- [Adobe Developer Console](https://developer.adobe.com/console)
- [Adobe Admin Console](https://adminconsole.adobe.com/)

### Adobe Commerce / Magento 2 GraphQL
- [Adobe Commerce GraphQL Developer Guide](https://developer.adobe.com/commerce/webapi/graphql/)
- [`subscribeEmailToNewsletter` Mutation Reference](https://developer.adobe.com/commerce/webapi/graphql/schema/customer/mutations/subscribe-email-to-newsletter/)

### GraphQL Mesh & Schema Tools
- [GraphQL Mesh Documentation](https://www.graphql-mesh.com/docs/getting-started/overview)
- [JSON to JSON Schema Converter (`transform.tools`)](https://transform.tools/json-to-json-schema)
- [JSONPlaceholder Test REST API](https://jsonplaceholder.typicode.com/)
- [Countries Free GraphQL API](https://countries.trevorblades.com/)
- [Nager.Date Country Info REST API](https://date.nager.at/api/v3/CountryInfo/IN)
