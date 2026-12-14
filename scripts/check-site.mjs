import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pages = /^(?:[a-z0-9_-]+\/)*(?:index|404)\.html$/;
const assets = /^_astro\/[\w.-]+\.(?:js|css|png|webp|svg|woff2)$/;
const search = /^pagefind\/(?:[\w-]+\/)*[\w.-]+\.(?:js|css|pagefind|pf_fragment|pf_index|pf_meta)$/;
const other = /^(?:favicon\.png|sitemap-(?:index|\d+)\.xml|pagefind\/pagefind-entry\.json)$/;

export function checkSite(root) {
  if (!lstatSync(root).isDirectory() || !lstatSync(join(root, 'index.html')).isFile()) {
    throw new Error('Missing static site or index.html');
  }
  for (const file of readdirSync(root, { recursive: true })) {
    const path = join(root, file);
    const stat = lstatSync(path);
    if (stat.isDirectory()) continue;
    if (!stat.isFile() || /(^|\/)\./.test(file) ||
        ![pages, assets, search, other].some(pattern => pattern.test(file))) {
      throw new Error('Unexpected public file: ' + file);
    }
    if (/\.(?:js|css|html|json|svg)$/.test(file) &&
        /sourceMappingURL=data:|-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/.test(readFileSync(path, 'utf8'))) {
      throw new Error('Embedded map or private key in ' + file);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) checkSite('site');
