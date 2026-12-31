# Hello World — Adobe App Builder Starter

A clean, beginner-friendly **Adobe App Builder** project containing:
- **Frontend webpage (`web-src/`):** A multi-page **React 18 + Adobe React Spectrum** app (`react-router-dom` `HashRouter`) built for **App Builder CDN**, with shared **`Header`**, **`Footer`** (including **`FooterNewsletter`**), and **`Layout`** components:
  - **Home (`#/`):** Hero, project metrics, interactive **`ActionDemo`** (`hello` & `goodbye`), feature cards, and sample `TableView`.
  - **Products (`#/products`):** Live **Magento Open Source** product catalog via API Mesh GraphQL with search, sort (`Relevance`, `Price`, `Name`), responsive product card grid, URL-synced pagination (`12`/page), and a React Spectrum **`ProductDetailModal`**.
- **Backend serverless actions (`actions/`):** Adobe I/O Runtime Node.js web actions (`actions/hello/index.js` and `actions/goodbye/index.js`) that accept `name` and return a JSON greeting.
- **Adobe API Mesh (`mesh.json`):** A single local GraphQL endpoint (`http://localhost:5000/graphql`) stitching 5 sources together — your App Builder Runtime actions, local Magento 2.4.8 GraphQL, JSONPlaceholder REST, Countries GraphQL, and Country Info REST. See the full handbook in [API_MESH_GUIDE.md](API_MESH_GUIDE.md).

---

## Adobe App Builder – Trial Access & Getting Started

To access the Adobe App Builder trial using a personal Adobe account:

1. **Submit Trial Request:** [https://developer.adobe.com/app-builder/trial/](https://developer.adobe.com/app-builder/trial/)
2. **Login to Adobe Developer Console:** [https://developer.adobe.com/console](https://developer.adobe.com/console)
3. Once logged in, select **Create project from template → App Builder** to create a new project.

> **Important:** Do **not** use your company email address to register for the trial. Use a personal email account, such as Gmail.

- **Getting Started Documentation:** [https://developer.adobe.com/developer-console/docs/guides/getting-started](https://developer.adobe.com/developer-console/docs/guides/getting-started)

---

## Project Structure

```text
helloworld/
├── actions/
│   ├── hello/index.js       # Sample Adobe I/O Runtime web action (`helloworld/hello`)
│   ├── goodbye/index.js     # Sample Adobe I/O Runtime web action (`helloworld/goodbye`)
│   └── utils.js             # Shared action helper utilities (errorResponse, stringParameters, etc.)
├── bin/
│   └── generate-api-mesh-schema # Executable helper to build meshConfig.files entries from JSON Schema
├── web-src/
│   ├── index.html           # HTML entry point
│   └── src/
│       ├── index.js         # React root mount
│       ├── App.js           # HashRouter routes (`/` → HomePage, `/products` → ProductsPage)
│       ├── api/
│       │   ├── meshClient.js # Shared API Mesh GraphQL client (env URL, store header, errors)
│       │   ├── newsletter.js # API Mesh mutation client for subscribeEmailToNewsletter
│       │   └── products.js   # Magento products GraphQL query & sort helper
│       ├── utils/
│       │   └── formatters.js # Pure-JS XSS-safe HTML/entity stripping & currency formatting
│       ├── components/
│       │   ├── common/             # Cross-page reusable UI primitives
│       │   │   ├── BrandLogo.js    # Gradient Adobe emblem mark
│       │   │   ├── HeroBanner.js   # Reusable Spectrum gradient hero section
│       │   │   ├── PaginationBar.js # Reusable Prev/Next pagination bar
│       │   │   ├── ProductMedia.js # Lazy image with error fallback placeholder
│       │   │   └── StockBadge.js   # Stock status Badge mapper
│       │   ├── layout/             # Shared site shell
│       │   │   ├── Header.js       # Multi-page top header (Home, Products, Newsletter)
│       │   │   ├── Footer.js       # Shared footer wrapping FooterNewsletter
│       │   │   └── Layout.js       # Spectrum Provider + Header + main + Footer
│       │   ├── actions/
│       │   │   └── ActionDemo.js   # React Spectrum Runtime action demo (hello & goodbye)
│       │   ├── newsletter/
│       │   │   └── FooterNewsletter.js # React Spectrum footer newsletter signup form
│       │   └── products/
│       │       ├── ProductCard.js      # Responsive product card
│       │       └── ProductDetailModal.js # React Spectrum Dialog modal for product details
│       ├── pages/
│       │   ├── HomePage.js         # Home route (`#/`)
│       │   └── ProductsPage.js     # Product search/sort/pagination page (`#/products`)
│       ├── styles.css       # Modern Spectrum theme polish, grid & modal styles
│       └── config.json      # Auto-generated action URLs (written by `aio app build`/`run`)
├── test/
│   ├── __mocks__/styleMock.js   # CSS stub for Jest
│   ├── setupTests.js            # Guarded jsdom polyfills & jest-dom setup
│   ├── hello.test.js            # Unit tests for the `hello` action
│   ├── goodbye.test.js          # Unit tests for the `goodbye` action
│   ├── utils.test.js            # Unit tests for `actions/utils.js`
│   ├── meshClient.test.js       # Unit tests for shared API Mesh GraphQL client
│   ├── newsletter.test.js       # Unit tests for API Mesh newsletter client
│   ├── products.test.js         # Unit tests for Magento products helper & HTML decoding
│   ├── spectrumSetup.test.js    # React Spectrum Jest smoke test
│   ├── layout.test.js           # Tests for shared Header, Footer & Layout
│   ├── actionDemo.test.js       # Component tests for ActionDemo
│   ├── footerNewsletter.test.js # Component tests for FooterNewsletter
│   ├── productComponents.test.js # Tests for ProductCard & ProductDetailModal
│   ├── productsPage.test.js     # Integration tests for ProductsPage
│   └── app.test.js              # Multi-page HashRouter & shared shell tests
├── app.config.yaml          # App Builder manifest (declares `actions`, `web`, `hello` & `goodbye`)
├── mesh.json                # Adobe API Mesh configuration (5 stitched GraphQL/REST sources)
├── API_MESH_GUIDE.md        # Step-by-step API Mesh install, setup, usage & troubleshooting guide
├── package.json             # Dependencies and npm scripts (`dev`, `build`, `deploy`, `test`, `lint`)
├── jest.config.js           # Jest unit test configuration
├── eslint.config.js         # ESLint configuration
├── .babelrc                 # Babel JSX plugin for Parcel web builds
├── .aio                     # Linked Adobe Developer Console project/workspace metadata
└── .env                     # Local Adobe I/O Runtime credentials (do not commit)
```

---

## Step-by-Step Guide

### Step 1: Install Dependencies
```bash
cd /var/www/html/appbuilder-practice/helloworld
npm install
```

---

### Step 2: Run Locally & Check Output

You have two local development commands:

#### Option A — Fast Full-Local Mode (`aio app dev`)
Runs **both** the React webpage and the `hello` Node.js action locally on your machine:
```bash
aio app dev
```
- Open the printed local URL in your browser (usually **`https://localhost:9080`**, or another port if `9080` is already in use).
- On the first visit, click **Advanced -> Accept the Risk and Continue** to trust the local self-signed HTTPS certificate.
- In the **Live Runtime Action Demo** card on the page, type a name and click **Invoke Action** to see the live JSON response from `actions/hello/index.js`.
- You can also test the local action directly with `curl` (replace `9080` with the printed port if different):
  ```bash
  curl -k -X POST https://localhost:9080/api/v1/web/helloworld/hello \
    -H "Content-Type: application/json" \
    -d '{"name":"Dipak"}'
  ```

#### Option B — Local UI + Remote Runtime Mode (`aio app run`)
Serves the frontend locally on `https://localhost:9080` while deploying `actions/hello/index.js` to your Adobe I/O Runtime **Stage** workspace:
```bash
aio app run
```
*(Press `Ctrl + C` in the terminal to stop either dev server.)*

---

### Step 3: Run Tests & Linter
```bash
npm test      # Runs Jest tests (Node actions/utils + jsdom React Spectrum UI)
npm run lint  # Runs ESLint on `actions/`, `web-src/src/`, and `test/`
```

---

### Step 4: Build for Production
```bash
aio app build
# or: npm run build
```
This bundles:
- Backend action zip/files into `dist/application/actions/`
- Frontend static assets into `dist/application/web-prod/`
- Action endpoint map into `web-src/src/config.json`

---

### Step 5: Deploy to Adobe Cloud
```bash
aio app deploy
# or: npm run deploy
```
This deploys your `hello` action to **Adobe I/O Runtime** and uploads your `web-src/` frontend bundle to **Adobe CDN** for your linked **Stage** workspace.

> **Troubleshooting `experience.adobe.com/#/custom-apps/` redirect error:**
> If `aio app dev` or `aio app run` opens `https://experience.adobe.com/?devMode=true#/custom-apps/?localDevUrl=...` and redirects with *"You don't have access to the linked application for that organization"*, that is because personal **App Builder Trial** orgs often do not include the **Experience Cloud Shell (`dx/excshell/1`)** entitlement.
> - Use the direct local URL (`https://localhost:9080` or the port printed in your terminal) for local testing.
> - Or check [Adobe Admin Console](https://adminconsole.adobe.com) under your org (**Products**) to confirm whether an App Builder / Experience Cloud product profile is assigned to your user.

To remove deployed actions and static assets later:
```bash
aio app undeploy
```

---

### Step 6: Where to See Your Deployed App & Links

After running `aio app deploy`, you can inspect your deployed application and logs here:

1. **Live Frontend Website (Adobe CDN)**
   - [https://4467363-668copperantlion-stage.adobeio-static.net](https://4467363-668copperantlion-stage.adobeio-static.net)
   - *(Also stored in `.aio` under `workspace.app_url` and printed in your terminal at the end of `aio app deploy`.)*

2. **Live Backend Action URL (Adobe I/O Runtime)**
   - Endpoint: `https://4467363-668copperantlion-stage.adobeioruntime.net/api/v1/web/helloworld/hello`
   - Test with `curl`:
     ```bash
     curl -X POST https://4467363-668copperantlion-stage.adobeioruntime.net/api/v1/web/helloworld/hello \
       -H "Content-Type: application/json" \
       -d '{"name":"App Builder"}'
     ```

3. **Adobe Developer Console & Admin Console (Portals)**
   - **Developer Console:** [https://developer.adobe.com/console](https://developer.adobe.com/console) -> Organization **`developer.a147-gmail.com`** -> Project **`First App`** -> Workspace **`Stage`** (view Runtime namespace `4467363-668copperantlion-stage`, credentials, and deployed services).
   - **Admin Console:** [https://adminconsole.adobe.com](https://adminconsole.adobe.com) -> Check **Products** and user roles/product profiles for your organization.

4. **CLI Logs, Activations & Project Info**
   ```bash
   aio app info                          # Inspect project, workspace, actions, and URLs
   aio app logs                          # View Runtime action logs
   aio rt activation list                # List recent serverless action invocations
   aio rt activation get <activationId>  # Inspect full result & logs for one invocation
   ```

---

## Adobe API Mesh Support

This project includes a complete **Adobe API Mesh** setup in [mesh.json](mesh.json), exposing **5 sources** through a single local GraphQL endpoint (`http://localhost:5000/graphql`):

| Source | Handler | Backend |
| --- | --- | --- |
| `HelloWorldActions` | `JsonSchema` | `helloworld/hello` & `helloworld/goodbye` Runtime actions |
| `MagentoGraphQL` | `graphql` | `{{env.MAGENTO_GRAPHQL_ENDPOINT}}` (`https://magedemo.logicrayslabs.com/graphql`) |
| `JsonPlaceholder` | `JsonSchema` | `https://jsonplaceholder.typicode.com` |
| `CountriesAPI` | `graphql` | `https://countries.trevorblades.com/` |
| `CountryInfoREST` | `JsonSchema` | `https://date.nager.at/api/v3/CountryInfo/{code}` |

### Quick Start (Local API Mesh)

1. Install the plugin (one-time):
   ```bash
   aio plugins:install @adobe/aio-cli-plugin-api-mesh
   ```
2. Start the local API Mesh server:
   ```bash
   aio api-mesh:run mesh.json
   ```
   *(TypeScript is pinned to `5.x` via `overrides` in `package.json`, and `graphql-import-node` is installed in `devDependencies`, so no extra env vars are needed.)*
3. Open **`http://localhost:5000/graphql`** in your browser to run queries/mutations across all 5 sources (including Magento's `products` catalog search and `subscribeEmailToNewsletter`, powering the **`#/products`** page and the shared **`FooterNewsletter`** form).
   - **Frontend endpoint config:** Set `API_MESH_URL` in `.env` (defaults to `http://localhost:5000/graphql`; Parcel inlines it at build time, so rebuild after changing it).
   - **All `mesh.json` URLs use `{{env.*}}`:** Copy values from `.env.example` into `.env` (e.g., `MAGENTO_GRAPHQL_ENDPOINT`, `HELLOWORLD_ACTIONS_BASE_URL`, `JSONPLACEHOLDER_BASE_URL`, `COUNTRIES_GRAPHQL_ENDPOINT`, `COUNTRYINFO_BASE_URL`).

### Schema Helper Script

To add a new plain REST/JSON API schema yourself (after converting a sample response via [`transform.tools/json-to-json-schema`](https://transform.tools/json-to-json-schema)):

```bash
bin/generate-api-mesh-schema mySchema.json
```

It validates your JSON, checks API Mesh's `< 25` character filename rule, and prints the ready-to-paste `meshConfig.files` block.

### Full Guide & Remote Deploy Note

- Read **[API_MESH_GUIDE.md](API_MESH_GUIDE.md)** for the complete 11-section handbook (overview, install, `mesh.json` structure, Magento & REST examples, troubleshooting, and official Adobe doc links).
- **Note on Trial Orgs:** Local testing (`aio api-mesh:run mesh.json`) works fully. Remote edge deployment (`aio api-mesh:create mesh.json`) currently returns `403 Forbidden` on personal trial org `developer.a147-gmail.com` until Adobe enables hosted API Mesh provisioning for the org — see the troubleshooting section in [API_MESH_GUIDE.md](API_MESH_GUIDE.md).
