// Arma la página dos veces (demo y Supabase) y las sirve para las pruebas: la demo en /aunara/, como en
// GitHub Pages, y la de Supabase en /supabase/. Lo que no existe da 404, para que se note si falta un archivo.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SITE = join(ROOT, '.pruebas/sitio');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

const make = async (name, env) => {
  Object.assign(process.env, env); // tienen prioridad sobre el .env de cada uno
  await build({ root: ROOT, base: `/${name}/`, logLevel: 'error', build: { outDir: join(SITE, name), emptyOutDir: true } });
};
await make('aunara', { VITE_BACKEND: 'demo' });
await make('supabase', {
  VITE_BACKEND: 'supabase', VITE_SUPABASE_URL: 'http://supabase.invalid', VITE_SUPABASE_ANON_KEY: 'prueba', VITE_SUPABASE_MICROSOFT: 'true',
  VITE_SUPABASE_GOOGLE: 'true',
});

createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (path.endsWith('/')) path += 'index.html';
  const file = join(SITE, path);
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end('No existe');
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(Number(process.argv[2]), 'localhost');
