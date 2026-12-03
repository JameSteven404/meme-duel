import { readdirSync, readFileSync } from 'node:fs';
import { extname, posix, resolve } from 'node:path';
import { readCanonicalTokens, scanSource } from './sources.mjs';

export const tokenFile = 'design/tokens/tokens.css';
const uiExtension = /\.(?:css|html|[cm]?[jt]sx?)$/i;
const ignoredDirectories = new Set(['node_modules', 'shots', 'dist', 'dist-pages']);

function sources(root, directory, extension = uiExtension) {
  return readdirSync(resolve(root, directory), { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('.') && !ignoredDirectories.has(entry.name))
    .flatMap(entry => {
      const file = posix.join(directory, entry.name);
      if (entry.isDirectory()) return sources(root, file, extension);
      return entry.isFile() && extension.test(file) && !file.endsWith('.d.ts') ? [file] : [];
    });
}

function dependency(parent, reference, knownFiles) {
  if (!reference || /^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(reference)) return null;
  const path = reference.split(/[?#]/)[0];
  const candidates = path.startsWith('/')
    ? [posix.join('design', path), path.slice(1)]
    : [posix.join(posix.dirname(parent), path)];
  for (const candidate of candidates) {
    const ext = extname(candidate);
    const stem = ext === '.js' || ext === '.jsx' ? candidate.slice(0, -ext.length) : candidate;
    const paths = [candidate, `${stem}.ts`, `${stem}.tsx`, `${stem}.js`, `${stem}.mjs`, `${stem}/index.ts`, `${stem}/index.js`];
    const match = paths.find(file => knownFiles.has(file));
    if (match) return match;
  }
  return null;
}

export function lintProject(root, scope = '') {
  const tokens = readCanonicalTokens(readFileSync(resolve(root, tokenFile), 'utf8'));
  const design = sources(root, 'design');
  const ui = sources(root, 'src', /\.(?:css|html)$/i).concat(sources(root, 'src/ui'));
  const topLevel = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(?:html|css)$/.test(entry.name)).map(entry => entry.name);
  const files = new Set([...design, ...ui, ...topLevel].sort());
  const own = file => !scope || file === scope || file.startsWith(`${scope}/`);
  const sourcesByFile = new Map();
  for (const file of files) {
    const source = readFileSync(resolve(root, file), 'utf8');
    const scanned = scanSource(file, source, tokens, file === tokenFile);
    sourcesByFile.set(file, scanned);
  }

  function reachable(file, seen = new Set()) {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const reference of sourcesByFile.get(file).references) {
      const target = dependency(file, reference, files);
      if (target) reachable(target, seen);
    }
    return seen;
  }

  const linked = new Set();
  const pages = [];
  for (const file of files) {
    if (!file.endsWith('.html')) continue;
    const linkedFiles = [...reachable(file)];
    linkedFiles.forEach(path => linked.add(path));
    if (!own(file)) continue;
    const total = linkedFiles.reduce((sum, path) => sum + sourcesByFile.get(path).diagnostics.length, 0);
    pages.push({ file, files: linkedFiles.length, total });
  }

  const selection = new Set();
  for (const file of files) if (own(file)) reachable(file, selection);
  const included = [...files].filter(file => selection.has(file));
  const errors = included.flatMap(file => sourcesByFile.get(file).errors.map(message => ({ file, message })));
  const diagnostics = included.flatMap(file => sourcesByFile.get(file).diagnostics);
  const countsByRule = {};
  for (const issue of diagnostics) countsByRule[issue.rule] = (countsByRule[issue.rule] ?? 0) + 1;
  return {
    scannedFiles: included.length, tokenCount: tokens.size, total: diagnostics.length,
    unlinked: diagnostics.filter(issue => !linked.has(issue.file)).length,
    countsByRule, pages, diagnostics, errors,
  };
}
