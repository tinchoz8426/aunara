import { test as base, expect } from '@playwright/test';

const DEMO = '/aunara/?hora=11:00&clima=sol';
const SUPABASE = '/supabase/';

// Junta los errores de cada página y, al terminar, no tiene que haber ninguno.
// Lo de afuera (letra, clima) se contesta acá: la prueba no depende de internet.
const test = base.extend({
  context: async ({ context }, use) => {
    const errors = [];
    await context.route((url) => url.hostname !== 'localhost', (route) => route.fulfill({
      status: 200, contentType: route.request().resourceType() === 'stylesheet' ? 'text/css' : 'application/json', body: route.request().resourceType() === 'stylesheet' ? '' : '{}',
      headers: { 'access-control-allow-origin': '*' },
    }));
    context.on('weberror', (e) => errors.push(String(e.error())));
    context.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    context.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await use(context);
    expect(errors, 'errores en la consola').toEqual([]);
  },
});

const enter = async (page, name) => {
  await page.goto(DEMO);
  await page.locator('.demo-person', { hasText: name }).click();
  await expect(page.locator('.topbar .user')).toContainText(name);
};
const section = (page, name) => page.locator('.topbar nav button', { hasText: name });

test('la demo abre y se entra con un clic', async ({ page }) => {
  await enter(page, 'Ana');
  // La oficina se dibujó: hay muchos colores distintos, no una pantalla vacía
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('.office-full canvas');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const colors = new Set();
    for (let i = 0; i < px.length; i += 404) colors.add(`${px[i]},${px[i + 1]},${px[i + 2]}`);
    return colors.size;
  })).toBeGreaterThan(50);
  await page.locator('.topbar').getByRole('button', { name: 'Salir' }).click();
  await expect(page.locator('form.login')).toBeVisible();
});

test('abren todas las secciones, y Empleados es sólo para admins', async ({ page, context }) => {
  await enter(page, 'Ana');
  for (const [name, inside] of [['Mi personaje', 'main'], ['Mi escritorio', 'main'], ['Ayuda', 'main'], ['Empleados', '.admin-form']]) {
    await section(page, name).click();
    await expect(page.locator(`.sections > main:not(.office-full)${inside === 'main' ? '' : ` ${inside}`}`)).toBeVisible();
  }
  const leo = await context.newPage();
  await enter(leo, 'Leo');
  await expect(section(leo, 'Empleados')).toHaveCount(0);
});

test('dos personas se ven y se escriben en vivo', async ({ page, context }) => {
  await enter(page, 'Ana');
  const leo = await context.newPage();
  await enter(leo, 'Leo');
  await expect(page.getByRole('button', { name: /Equipo 2\// })).toBeVisible();
  for (const p of [page, leo]) await p.getByRole('button', { name: /Chat/ }).first().click();
  const box = leo.getByPlaceholder(/Escribí al general/);
  await box.fill('hola desde la prueba');
  await box.press('Enter');
  await expect(page.getByText('hola desde la prueba').first()).toBeVisible();
});

test('la versión con Supabase arranca y pide entrar', async ({ page }) => {
  await page.goto(SUPABASE);
  await expect(page.getByRole('button', { name: 'Entrar con Microsoft' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
});
