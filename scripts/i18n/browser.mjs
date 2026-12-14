import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

export async function checkBrowser(root) {
  const { chromium } = createRequire(import.meta.url)(process.env.I18N_PLAYWRIGHT);
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + sep)) return res.writeHead(403).end();
    const types = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.json': 'application/json',
    };
    try {
      const data = await readFile(file);
      res
        .writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' })
        .end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.setDefaultTimeout(12000);
      await page.route('**/*', (r) => (r.request().url().startsWith(origin) ? r.continue() : r.abort()));
      await page.goto(origin + '/posts/atencion-del-espectador/');
      const link = page.locator('#language-switcher a[hreflang="en"]');
      assert.ok(await link.isVisible());
      await link.focus();
      await page.keyboard.press('Enter');
      await page.waitForURL('**/en/posts/atencion-del-espectador/');
      await page.waitForSelector('html[lang="en-US"]');
      await page.waitForSelector('html.swup-enabled');
      await page.evaluate(() => {
        window.pilotDocument = true;
      });
      if (width < 768) await page.locator('#mobile-menu-toggle').click();
      await page.locator('header a[href="/en/posts/"]:visible').first().click();
      await page.waitForURL('**/en/posts/');
      await page.waitForSelector('#language-switcher a[href="/posts/"]');
      assert.equal(await page.evaluate(() => window.pilotDocument), true);
      await page.locator('main a[href="/posts/film/"]').first().click();
      await page.waitForURL('**/posts/film/');
      await page.locator('header a[hreflang="es"][href="/es/posts/film/"]').click();
      await page.waitForURL('**/es/posts/film/');
      await page.waitForSelector('html[lang="es-CO"]');
      await page.waitForSelector('main a[href="/es/posts/film/#cine"]', { state: 'attached' });
      await page.goto(origin + '/en/posts/2/');
      await page.locator('main a[rel="prev"]').click();
      await page.waitForURL('**/en/posts/');
      await page.waitForSelector('header a[hreflang="es"][href="/posts/"]');
      await page.keyboard.press('Control+k');
      await page.locator('#command-palette-input').fill('The gaze');
      await page
        .locator('#command-palette-search-results a[href="/en/posts/atencion-del-espectador/"]')
        .first()
        .waitFor();
      await page.keyboard.press('Escape');
      await page.goto(origin + '/en/contact/');
      await page.getByRole('button', { name: 'Send message' }).waitFor();
      await page.locator('form[data-no-swup] input[type=email][required]').waitFor();
      await page.locator('form textarea[maxlength="4000"]').waitFor();
      await page.goto(origin + '/posts/film/');
      await page
        .locator('#linked-mentions-content a[href="/en/posts/atencion-del-espectador/"]')
        .first()
        .waitFor({ state: 'attached' });
      await page.close();
    }
  } finally {
    await browser?.close();
    server.close();
  }
}
