#!/usr/bin/env node
// Enforces the layer dependency rule (design.md › Architecture).
//   node tools/check-deps.mjs [root=src/app]
// Files directly under root (app.ts, app.config.ts) are the composition root and may import anything.
// *.spec.ts files are skipped.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const ALLOWED = {
  domain: ['domain'],
  generation: ['generation', 'domain'],
  application: ['application', 'generation', 'domain'],
  infrastructure: ['infrastructure', 'application/ports'],
  ui: ['ui', 'application', 'domain'],
};
// bare package imports allowed per layer (prefix match)
const PACKAGES = { ui: ['@angular/', 'rxjs'] };

const root = resolve(process.argv[2] ?? 'src/app');
const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.ts') && !path.endsWith('.spec.ts') ? [path] : [];
  });

const layerOf = (path) => relative(root, path).split(sep)[0];
const modulePath = (path) => relative(root, path).split(sep).join('/').replace(/\.ts$/, '');

const errors = [];
for (const file of files(root)) {
  const layer = layerOf(file);
  if (!(layer in ALLOWED)) continue; // composition root or unknown folder
  for (const match of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const spec = match[1] ?? match[2] ?? match[3];
    const where = `${relative(process.cwd(), file)}: '${spec}'`;
    if (!spec.startsWith('.')) {
      if (!(PACKAGES[layer] ?? []).some((p) => spec.startsWith(p))) errors.push(`${where} (package not allowed in ${layer})`);
      continue;
    }
    const target = modulePath(resolve(dirname(file), spec));
    if (!ALLOWED[layer].some((ok) => target === ok || target.startsWith(ok + '/'))) {
      errors.push(`${where} (${layer} may not import ${target})`);
    }
  }
}

if (errors.length) {
  console.error(`Layer violations (${errors.length}):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('Layer dependencies OK');
