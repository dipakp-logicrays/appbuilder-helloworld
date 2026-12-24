# Hello World — Adobe App Builder Starter

A clean, beginner-friendly **Adobe App Builder** project containing:
- **Frontend webpage (`web-src/`):** A React 18 single-page app with a starter layout, dummy dashboard cards/table, and an interactive **Live Runtime Action Demo**.
- **Backend serverless action (`actions/hello/index.js`):** An Adobe I/O Runtime Node.js web action that accepts `name` and returns a JSON greeting.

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
│   └── utils.js             # Shared action helper utilities (errorResponse, stringParameters, etc.)
├── web-src/
│   ├── index.html           # HTML entry point
│   └── src/
│       ├── index.js         # React root mount
│       ├── App.js           # Webpage layout, dummy content & live action caller
│       ├── styles.css       # Page design & responsive layout styles
│       └── config.json      # Auto-generated action URLs (written by `aio app build`/`run`)
├── test/
│   ├── hello.test.js        # Unit tests for the `hello` action
│   └── utils.test.js        # Unit tests for `actions/utils.js`
├── app.config.yaml          # App Builder manifest (declares `actions`, `web`, and `hello` action)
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
npm test      # Runs Jest unit tests (`test/hello.test.js` and `test/utils.test.js`)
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

To remove deployed actions and static assets later:
```bash
aio app undeploy
```

---

### Step 6: Where to See Your Deployed App & Logs

After running `aio app deploy` (or `aio app run`), check output in these places:

1. **Live Frontend Website (Adobe CDN)**
   - Printed by `aio app deploy`, and stored in `.aio` under `workspace.app_url`:
     `https://4467363-668copperantlion-stage.adobeio-static.net`
   - *(Note: App Builder static CDN apps may require Experience Cloud Shell / org session depending on workspace settings; check the exact URLs printed by `aio app deploy`.)*

2. **Live Backend Action URL (Adobe I/O Runtime)**
   - Test with `curl` or browser:
     ```bash
     curl -X POST https://4467363-668copperantlion-stage.adobeioruntime.net/api/v1/web/helloworld/hello \
       -H "Content-Type: application/json" \
       -d '{"name":"App Builder"}'
     ```

3. **Adobe Developer Console (Portal)**
   - Open [Adobe Developer Console](https://developer.adobe.com/console)
   - Select Organization: **`developer.a147-gmail.com`**
   - Open Project: **`First App`** -> Workspace: **`Stage`**
   - Here you can view your Runtime namespace (`4467363-668copperantlion-stage`), credentials, enabled services, and deployment/app configuration.

4. **CLI Logs, Activations & Project Info**
   ```bash
   aio app info                          # Inspect project, workspace, actions, and URLs
   aio app logs                          # View Runtime action logs
   aio rt activation list                # List recent serverless action invocations
   aio rt activation get <activationId>  # Inspect full result & logs for one invocation
   ```
