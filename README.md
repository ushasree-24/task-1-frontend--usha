# B2B Multi-Tenant Logistics System - Client Dashboard

This folder houses the decoupled frontend application for DecodeLabs' B2B Logistics and Automated Inventory Dashboard. It is built as a static client website powered by Vite.

---

## 🛠️ Tech Stack & Tooling

* **Framework**: Vanilla HTML5, Vanilla CSS3, and modern ES6 JavaScript.
* **Tooling & Dev Server**: Vite (hot module reloading, assets compiling, build bundler).
* **Typography**: Google Fonts (Outfit, JetBrains Mono).
* **Design Aesthetic**: Sleek Mocha Mousse and Ethereal Blue styling with interactive glassmorphism, responsive grid layout, status indicators, and live console logs terminal.

---

## 📂 Project Structure

* **`index.html`**: Root analytical dashboard panel.
* **`login.html`**: Manual login and tenant registration views with animated sliding panels.
* **`src/css/`**: Styling stylesheets:
  - `style.css`: Dashboard analytical controls layout.
  - `login.css`: Visual configurations for login/register credentials card.
* **`src/js/`**: Client controllers:
  - `app.js`: Local storage session check, role swapping simulation, database fetch requests, and CRUD operations.
* **`public/`**: Directory for static assets.

---

## ⚙️ Environment Configuration

During development, the frontend queries the Express REST API backend server at `http://localhost:3000/api/v1`. This is specified inside:
- **`src/js/app.js`**:
  ```javascript
  const API_BASE = 'http://localhost:3000/api/v1';
  ```
- **`login.html`**:
  ```javascript
  const API_BASE = 'http://localhost:3000/api/v1';
  ```

---

## 🚀 Running locally

To start the Vite server and view the client interface:

### 1. Install Node Modules
```bash
npm install
```

### 2. Launch Dev Portal
```bash
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** in your web browser.

### 3. Build Production Bundles
```bash
npm run build
```

---

## ☁️ Offline Simulation Sandbox (Fallback)
If the Node/Express backend database server is offline or unreachable, the dashboard automatically boots into **Simulation Fallback Mode** (Mock Sandbox). An option to bypass credentials and use local mockup memory database data is enabled on the login screen, preserving full client functionality.
