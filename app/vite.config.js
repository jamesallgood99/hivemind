import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' lets the build run from any path, including GitHub Pages project sites.
// fs.allow lets the app import the shared core in ../core, the same file the MCP server uses.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { fs: { allow: ['..'] } },
});
