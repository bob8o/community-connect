import { defineConfig } from 'vite';

// NOTE: `@vitejs/plugin.react` is intentionally NOT imported here. Vite bundles
// this config into a temporary module next to this file and leaves bare
// specifiers unresolved; in this environment the ESM linker cannot resolve
// `@vitejs/plugin.react` from that temporary module (ERR_MODULE_NOT_FOUND,
// node.exe cannot stat files under frontend/node_modules/@vitejs/). Vite's
// built-in esbuild transform handles JSX in .jsx files natively, so the plugin
// is only required for React Fast Refresh during `vite` dev. If Fast Refresh
// is desired, add the plugin back once module resolution from node_modules is
// fixed in this environment.
//
// The API base URL is configurable via the VITE_API_URL environment variable
// (Vite only exposes variables prefixed with VITE_). Set it in .env or on your
// hosting platform, e.g. VITE_API_URL=https://api.communityconnect.example.org.
// When omitted, requests go to '/api' and Vite's dev proxy forwards them to
// the backend running on http://localhost:5000.
export default defineConfig({
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
