// Pruebas en un navegador de verdad: npm test (la primera vez, antes: npx playwright install chromium)
import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/pagina',
  outputDir: '.pruebas/resultados',
  timeout: 30_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 900 },
    locale: 'es-AR',
    screenshot: 'only-on-failure',
    channel: process.env.PRUEBAS_NAVEGADOR, // por ejemplo "chrome", para usar el que ya tenés instalado
  },
  // Arma las dos páginas (demo y Supabase) y las sirve como las vería la gente
  webServer: {
    command: `node tests/pagina/servir.mjs ${PORT}`,
    url: `http://localhost:${PORT}/supabase/`,
    timeout: 60_000,
  },
});
