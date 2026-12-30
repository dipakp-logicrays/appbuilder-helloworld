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

In this repository, `eslint-plugin-jest` pulls in **TypeScript 6.0.3** transitively, which causes `ts-node` inside the API Mesh plugin to fail with:

```text
error TS5107: Option 'moduleResolution=node10' is deprecated and will stop functioning in TypeScript 7.0.
```

Remove any stale `testMesh/` folder and run with `TS_NODE_COMPILER_OPTIONS`:

```bash
rm -rf testMesh
TS_NODE_COMPILER_OPTIONS='{"ignoreDeprecations":"6.0"}' aio api-mesh:run mesh.json
```

Alternative if you hit any other TS 6 diagnostic:

```bash
rm -rf testMesh
TS_NODE_IGNORE_DIAGNOSTICS=5107 aio api-mesh:run mesh.json
```

To use a custom port instead of `5000`:

```bash
TS_NODE_COMPILER_OPTIONS='{"ignoreDeprecations":"6.0"}' aio api-mesh:run mesh.json --port 9000
```

Once started, the local GraphQL endpoint and **Yoga GraphiQL** playground are available at:

```text
http://localhost:5000/graphql
```

> **Note:** `aio api-mesh:run` generates a temporary `testMesh/` directory in your project root. Avoid committing `testMesh/` to Git.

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
| `error TS5107: Option 'moduleResolution=node10' is deprecated` | Transitive `typescript@6.0.3` picked up by `ts-node` | Run with `TS_NODE_COMPILER_OPTIONS='{"ignoreDeprecations":"6.0"}'` (or `TS_NODE_IGNORE_DIAGNOSTICS=5107`) |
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

## Quick Command Reference

| Task | Command |
| --- | --- |
| Check installed plugins | `aio plugins` |
| Log in to Adobe | `aio login` |
| Show active org/project/workspace | `aio where` |
| Run mesh locally | `rm -rf testMesh && TS_NODE_COMPILER_OPTIONS='{"ignoreDeprecations":"6.0"}' aio api-mesh:run mesh.json` |
| Create remote mesh | `aio api-mesh:create mesh.json` |
| Update remote mesh | `aio api-mesh:update mesh.json` |
| Check mesh build status | `aio api-mesh:status` |
| Get hosted mesh URL | `aio api-mesh:describe` |
| Delete remote mesh | `aio api-mesh:delete` |
