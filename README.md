# SignalRise: Social Media Campaign Manager

SignalRise is a premium, glassmorphic campaign manager designed for targeted outreach to **Activists**, **Investigative Journalists**, **Non-profits**, **Lawyers**, and **Protesters** across six major social networks: **Facebook**, **Instagram**, **Threads**, **X (Twitter)**, **Reddit**, and **TikTok**.

## Key Features

1. **Overview Dashboard**
   - Live metrics (Total Campaigns, Dispatched Messages, Targets Reach, Active Tunnels).
   - Dynamic HTML5 bar chart displaying target distribution by social network.
   - Persona composition SVG ring chart (percentage breakdown of roles).
   - Recent campaigns log list.

2. **Target Directory**
   - Advanced search (name, handle, bios) and categorization filters (Role/Platform).
   - Modal for inspecting profile details, updating status (Active, Contacted, DND), or deleting entries.
   - Register Profile modal to add new contacts.
   - CSV Export & Import functionalities.

3. **Campaign Builder & Transmission Simulator**
   - Campaign composition form (Name, select audiences, select channels).
   - Fenced message editor supporting dynamic token tags (`{name}`, `{username}`, `{role}`, `{platform}`).
   - Cyber-themed Command Line Interface (CLI) logging transmission handshake phases, proxy verifications, rate limiting bypass checks, and transmission status codes (Success/Failed).
   - Real-time simulation settings (Speed control: 1x, 2x, 4x Turbo; Stop/Halt buttons; progress loaders).

4. **Connection Node Settings (API Credentials)**
   - API stubs and toggles for Facebook, Instagram, Threads, X, Reddit, and TikTok.
   - Connecting nodes can be enabled/disabled. Disabling channels causes campaign streams to skip matches on those networks.
   - Connection validation test tool.

---

## Technical Stack & Architecture

- **Core**: Vanilla HTML5, CSS3, and JavaScript (ES6+).
- **Styling**: Premium, responsive glassmorphic aesthetic (`backdrop-filter`), Outfit & Plus Jakarta Sans typography, custom hover glows, custom scrollbars, and keyframe text pulse/active dot animations.
- **Persistence**: Auto-seeding database wrapper utilizing browser `localStorage` for targets, campaigns, settings, and logs. Runs completely client-side without databases setup required.
- **Simulations**: Asynchronous worker simulator using sleep queues, mimicking socket connection overheads, authorization checks, payload dispatch, and remote handshake validation.

---

## How to Run the Application

You can execute the application by opening the `index.html` file in any modern web browser.

### Option A: Direct Browser File Launch
Simply double-click or drag-and-drop the file:
`C:\Users\HP\.gemini\antigravity-ide\scratch\social-media-campaign-manager\index.html` into your web browser.

### Option B: Local Dev HTTP Server (Recommended)
To run a local web server (to ensure fonts and stubs render with native Origin constraints), execute the following in your shell:

**Python HTTP Server:**
```bash
python -m http.server 8000 --directory C:\Users\HP\.gemini\antigravity-ide\scratch\social-media-campaign-manager
```
Then visit: `http://localhost:8000`

**Node.js http-server:**
```bash
npx http-server C:\Users\HP\.gemini\antigravity-ide\scratch\social-media-campaign-manager -p 8000
```
Then visit: `http://localhost:8000`
