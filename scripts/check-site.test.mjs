import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, win32 } from 'node:path';
import test from 'node:test';
import { checkSite, isPublicPath } from './check-site.mjs';

function site(t) {
  const dir = mkdtempSync(join(tmpdir(), 'docs-build-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, '_astro'));
  writeFileSync(join(dir, 'index.html'), '<html>Guide</html>');
  return dir;
}

test('publishes generated pages and Astro assets', t => {
  const dir = site(t);
  writeFileSync(join(dir, '_astro/app.js'), 'export {}');
  checkSite(dir);
});

for (const name of ['.env', 'settings.py', 'package.json', '_astro/a.js.map', '_astro/.env.js']) {
  test('rejects ' + name, t => {
    const dir = site(t);
    writeFileSync(join(dir, name), 'test');
    assert.throws(() => checkSite(dir), /Unexpected public file/);
  });
}

test('rejects links even with an allowed asset name', t => {
  const dir = site(t);
  symlinkSync('../index.html', join(dir, '_astro/app.js'));
  assert.throws(() => checkSite(dir), /Unexpected public file/);
});

for (const [name, content] of [
  ['_astro/app.js', '//# sourceMappingURL=data:application/json,{}'],
  ['_astro/app.js', '//# sourceMappingURL=DATA:application/json,{}'],
  ['_astro/app.css', '/*# sourceMappingURL = data:application/json,{} */'],
  ['_astro/app.js', '-----BEGIN PRIVATE KEY-----'],
  ['sitemap-12.xml', '-----BEGIN RSA PRIVATE KEY-----'],
  ['favicon.png', '-----BEGIN PRIVATE KEY-----'],
]) {
  test('blocks embedded build data in ' + name + ' ' + content, t => {
    const dir = site(t);
    writeFileSync(join(dir, name), content);
    assert.throws(() => checkSite(dir), /Embedded map or private key/);
  });
}

test('checks nested Windows build paths with the same rules as URL paths', () => {
  assert.equal(isPublicPath(win32.join('_astro', 'app.js')), true);
  assert.equal(isPublicPath(win32.join('processing', 'status', 'index.html')), true);
  assert.equal(isPublicPath(win32.join('pagefind', 'fragment', 'page.pf_fragment')), true);
  assert.equal(isPublicPath(win32.join('_astro', '.hidden.js')), false);
  assert.equal(isPublicPath(win32.join('_astro', 'app.js.map')), false);
});
