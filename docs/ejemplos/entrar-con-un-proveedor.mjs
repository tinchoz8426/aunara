// Ejemplo: "Entrar con Microsoft" y "Entrar con Google" en un servidor propio, con Node y Express.
//
// Es la parte de login de un backend propio (ver docs/BACKEND.md, sección 7). El adaptador de la página sólo
// manda a la persona a GET /auth/microsoft o /auth/google: todo lo demás pasa acá, en el servidor.
//
//   npm install express express-session openid-client
//   node entrar-con-un-proveedor.mjs
//
// Variables de entorno (van en el servidor, nunca en el .env de la página ni con prefijo VITE_):
//   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET   para Microsoft: del registro de la aplicación en Microsoft Entra
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET         para Google: del cliente creado en Google Cloud
//   GOOGLE_DOMAIN                                  optativa: tuempresa.com, para aceptar sólo cuentas de ese Google Workspace
//   SESSION_SECRET                                 un texto largo al azar
//   API_URL    la dirección de este servidor, por ejemplo https://api.tuempresa.com
//   PAGE_URL   la dirección de AUNARA, por ejemplo https://oficina.tuempresa.com/
//
// Completá las de Microsoft, las de Google o las de los dos.
// La URI de redirección que se carga en cada uno es API_URL + /auth/microsoft/callback o /auth/google/callback
import express from 'express';
import session from 'express-session';
import * as oidc from 'openid-client';

const { SESSION_SECRET, API_URL, PAGE_URL, GOOGLE_DOMAIN, PORT = 3000 } = process.env;
const need = (...names) => {
  for (const name of names) if (!process.env[name]) throw new Error(`Falta la variable ${name}`);
};
need('SESSION_SECRET', 'API_URL', 'PAGE_URL');

// ---- Empleados: reemplazá esto por tu base de datos ----
// accounts guarda, la primera vez que cada uno entra con un proveedor, su identificador: { microsoft: '...', google: '...' }
const employees = [
  { id: '1', email: 'ana@tuempresa.com', role: 'admin', accounts: {} },
  { id: '2', email: 'leo@tuempresa.com', role: 'employee', accounts: {} },
];
const findByAccount = async (provider, id) => employees.find((e) => e.accounts[provider] === id) ?? null;
const findByEmail = async (email) => employees.find((e) => e.email.toLowerCase() === email.toLowerCase()) ?? null;
const findById = async (id) => employees.find((e) => e.id === id) ?? null;
const saveAccount = async (employee, provider, id) => { employee.accounts[provider] = id; };

// ---- Proveedores ----
// id: el dato que identifica a la persona y no cambia nunca
// allowed: ¿es una cuenta de las que aceptamos?
// ownsEmail: ¿el proveedor asegura que ese email es suyo?
const PROVIDERS = {};
const add = async (name, issuer, clientId, secret, rules) => {
  const config = await oidc.discovery(new URL(issuer), clientId, secret, undefined, {
    execute: issuer.startsWith('http:') ? [oidc.allowInsecureRequests] : [], // sólo para probar en tu computadora
  });
  PROVIDERS[name] = { config, ...rules };
};
if (process.env.MS_CLIENT_ID) {
  need('MS_TENANT_ID', 'MS_CLIENT_SECRET');
  // El ID de tu organización, no "common": así sólo entran cuentas de tu empresa
  const issuer = process.env.MS_ISSUER ?? `https://login.microsoftonline.com/${process.env.MS_TENANT_ID}/v2.0`;
  await add('microsoft', issuer, process.env.MS_CLIENT_ID, process.env.MS_CLIENT_SECRET, {
    id: (c) => c.oid,
    allowed: () => true,
    ownsEmail: (c) => ![false, 0, '0', 'false'].includes(c.xms_edov),
  });
}
if (process.env.GOOGLE_CLIENT_ID) {
  need('GOOGLE_CLIENT_SECRET');
  await add('google', process.env.GOOGLE_ISSUER ?? 'https://accounts.google.com', process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, {
    id: (c) => c.sub,
    // hd es el dominio del Google Workspace de la persona. Se mira en el token, que viene firmado, y no en el email
    allowed: (c) => !GOOGLE_DOMAIN || c.hd === GOOGLE_DOMAIN,
    // Google sólo responde por los emails que administra: los de Gmail y los de un Workspace (traen hd)
    ownsEmail: (c) => c.email_verified === true && (Boolean(c.hd) || /@gmail\.com$/i.test(c.email)),
  });
}
if (!Object.keys(PROVIDERS).length) throw new Error('Completá las variables de Microsoft o las de Google');

const local = new URL(API_URL).protocol === 'http:'; // sólo para probar en tu computadora

const app = express();
app.set('trust proxy', 1);
app.use(session({
  // Para usarlo en serio hace falta un "store" (Redis, tu base...): el de fábrica pierde las sesiones al reiniciar
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  // lax: la cookie viaja al volver del proveedor. La página y la API tienen que ser del mismo dominio (oficina.x.com y api.x.com)
  cookie: { httpOnly: true, sameSite: 'lax', secure: !local, maxAge: 12 * 3600 * 1000 },
}));
// La página está en otra dirección: dejarla llamar con la cookie. Sólo a ella, nunca "*"
app.use((req, res, next) => {
  res.set({ 'Access-Control-Allow-Origin': new URL(PAGE_URL).origin, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE', Vary: 'Origin' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const backToPage = (res, error) => {
  const url = new URL(PAGE_URL);
  if (error) url.searchParams.set('login_error', error);
  res.redirect(url.href);
};

const providerOf = (req) => (Object.hasOwn(PROVIDERS, req.params.provider) ? PROVIDERS[req.params.provider] : null);

// 1. La página manda acá a quien toca "Entrar con..."
app.get('/auth/:provider', async (req, res, next) => {
  const provider = providerOf(req);
  const name = req.params.provider;
  if (!provider) return next(); // /auth/me está más abajo
  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  req.session.login = { provider: name, verifier, state, nonce };
  res.redirect(oidc.buildAuthorizationUrl(provider.config, {
    redirect_uri: `${API_URL}/auth/${name}/callback`,
    scope: 'openid profile email',
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state,
    nonce,
    prompt: 'select_account',
  }).href);
});

// 2. El proveedor devuelve a la persona acá
app.get('/auth/:provider/callback', async (req, res) => {
  const provider = providerOf(req);
  const name = req.params.provider;
  const login = req.session.login;
  delete req.session.login; // sirve una sola vez
  if (!provider || login?.provider !== name) return backToPage(res, 'failed');

  let claims;
  try {
    // Comprueba el state, el nonce, quién emitió el token y que sea para tu aplicación
    const tokens = await oidc.authorizationCodeGrant(provider.config, new URL(req.originalUrl, API_URL), {
      pkceCodeVerifier: login.verifier,
      expectedState: login.state,
      expectedNonce: login.nonce,
      idTokenExpected: true,
    });
    claims = tokens.claims();
  } catch (err) {
    console.warn(`No se pudo entrar con ${name}:`, err.message);
    return backToPage(res, 'failed');
  }

  // El identificador de la persona no cambia nunca. El email puede cambiar o pasar a otro:
  // se usa una sola vez, para encontrar al empleado que cargó el admin.
  const id = provider.id(claims);
  if (!id) return backToPage(res, 'failed');
  if (!provider.allowed(claims)) return backToPage(res, 'not_registered');
  let employee = await findByAccount(name, id);
  if (!employee && claims.email && provider.ownsEmail(claims)) {
    const match = await findByEmail(claims.email);
    if (match && !match.accounts[name]) {
      await saveAccount(match, name, id);
      employee = match;
    }
  }
  if (!employee) return backToPage(res, 'not_registered'); // no se crea a nadie solo

  // Sesión nueva al entrar, para que no sirva una que otro haya preparado antes
  req.session.regenerate((err) => {
    if (err) return backToPage(res, 'failed');
    req.session.userId = employee.id;
    req.session.save((failed) => backToPage(res, failed ? 'failed' : undefined));
  });
});

// 3. auth.session() del contrato: quién está conectado
app.get('/auth/me', async (req, res) => {
  const employee = req.session.userId ? await findById(req.session.userId) : null;
  res.json(employee && { id: employee.id, email: employee.email });
});

app.post('/auth/logout', (req, res) => req.session.destroy(() => res.json(null)));

app.listen(PORT, () => console.log(`Login listo en ${API_URL}`));
