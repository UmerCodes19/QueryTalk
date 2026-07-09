# Tauri Desktop App (Optional)

QueryTalk can be packaged as a standalone desktop application using [Tauri v2](https://tauri.app/).

## Prerequisites

- [Rust](https://rustup.rs/) (latest stable)
- [Node.js](https://nodejs.org/) ≥ 18
- Platform-specific build tools:
  - **Windows**: Visual Studio Build Tools with "Desktop development with C++" workload
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Linux**: `webkit2gtk`, `libayatana-appindicator3`

## Setup

```bash
# From the project root
npm create tauri-app@latest desktop -- --template react-ts

# Or add Tauri to the existing frontend
cd frontend
npm install @tauri-apps/cli @tauri-apps/api
npx tauri init
```

## Development

```bash
cd frontend
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

This will produce a native installer in `src-tauri/target/release/bundle/`.

## Architecture Notes

- The Tauri app embeds the React frontend in a native WebView
- The Python backend would need to be bundled as a sidecar binary (using PyInstaller)
- Alternatively, use Tauri's Rust backend to handle DB/LLM operations directly
- For CORS with local services, configure Tauri's `allowlist` in `tauri.conf.json`
