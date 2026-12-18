import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [react()],
  // La versión de package.json, para mostrarla en la pantalla de entrada.
  define: { __APP_VERSION__: JSON.stringify(version) },
});
