import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The fonts and icons are shipped under licences that must travel with them. */
function shipLicences(): Plugin {
  const folders = ['src/styles/fonts', 'src/styles/mockup'];
  return {
    name: 't-flow:ship-licences',
    apply: 'build',
    generateBundle() {
      for (const folder of folders) {
        for (const file of readdirSync(here(folder))) {
          if (!file.startsWith('LICENSE')) continue;
          this.emitFile({
            type: 'asset',
            fileName: `licenses/${file}`,
            source: readFileSync(here(`${folder}/${file}`)),
          });
        }
      }
    },
  };
}

/**
 * A running T-Flow server to develop against: `T_FLOW_URL=http://127.0.0.1:4317 npm run dev`. Open
 * that T-Flow with its key first: the browser then has the cookie that its API asks for.
 */
const server = process.env.T_FLOW_URL;

export default defineConfig({
  plugins: [react(), shipLicences()],
  resolve: {
    // The contract is read from its source, so the app builds without building it first.
    alias: { '@t-flow/contract': here('../contract/src/index.ts') },
  },
  build: {
    // One script: the app is small, and is served from the machine it runs on.
    chunkSizeWarningLimit: 800,
  },
  server: {
    proxy: server ? { '/api': server, '/puppet': server } : undefined,
  },
});
