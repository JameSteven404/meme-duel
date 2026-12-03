import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
// @ts-expect-error The Node CLI is JavaScript; the assertions exercise its public output.
import { readCanonicalTokens, scanSource } from '../../scripts/design-lint/sources.mjs';
// @ts-expect-error The Node CLI is JavaScript; the assertions exercise its public output.
import { lintProject } from '../../scripts/design-lint/project.mjs';

const sourceTokens = `:root {
  --md-space-8: .5rem;
  --md-font-body: 400 1rem/1.5rem sans-serif;
  --md-radius-control: .5rem;
  --md-stroke-divider: 1px;
  --md-color-paper: #eee;
  --md-shadow-menu: 0 4px 8px #000;
  --md-layer-menu: 30;
  --md-time-enter: 200ms;
  --md-ease-enter: cubic-bezier(.2, .75, .3, 1);
}`;
const tokens = readCanonicalTokens(sourceTokens);

describe('design-lint source checks', () => {
  it('reports hardcoded CSS in nested conditions, functions, shorthands, and fallbacks', () => {
    const result = scanSource('design/example.css', `@media (min-width: 700px) {
  .sample { margin: 9px calc(1rem + 3px); background: linear-gradient(red, #1234); }
  .sample { border-radius: 50%; box-shadow: inset 0 0 0 currentColor; z-index: 0; }
  .sample { animation: appear 1s ease-in; }
  .sample { padding: var(--md-space-8, 11px); color: var(--old-text); }
}`, tokens);
    expect(result.errors).toEqual([]);
    expect(result.diagnostics).toMatchObject([
      { rule: 'length', line: 1, column: 20 },
      { rule: 'length', line: 2, column: 21 },
      { rule: 'length', line: 2, column: 30 },
      { rule: 'length', line: 2, column: 37 },
      { rule: 'color', line: 2 }, { rule: 'color', line: 2 },
      { rule: 'radius', line: 3 }, { rule: 'shadow', line: 3 }, { rule: 'layer', line: 3 },
      { rule: 'duration', line: 4 }, { rule: 'easing', line: 4 },
      { rule: 'length', line: 5 }, { rule: 'color', line: 5 },
    ]);
  });

  it('checks token existence, ownership and role and preserves resets, file URLs and fluid geometry', () => {
    const result = scanSource('design/example.css', `.sample {
  --md-color-paper: white;
  padding: var(--md-space-8);
  font: var(--md-font-body);
  border: var(--md-stroke-divider) solid var(--md-color-paper);
  border-radius: calc(var(--md-radius-control) * 1.25);
  box-shadow: var(--md-shadow-menu);
  z-index: var(--md-space-8);
  transition: transform var(--md-time-enter) var(--md-ease-enter);
  outline-color: CanvasText;
  width: min(60%, 90vi);
  background-image: url("/img/200px.svg#fff");
  content: "#fff 232px";
  /* background: purple; width: 22px; */
  color: var(--md-color-unknown);
  opacity: 0;
}`, tokens);
    expect(result.errors).toEqual([]);
    expect(result.diagnostics).toMatchObject([
      { rule: 'color', line: 2 }, { rule: 'override', line: 2 },
      { rule: 'radius', line: 6 }, { rule: 'layer', line: 8 },
      { rule: 'color', line: 15 }, { rule: 'token', line: 15 },
    ]);
    expect(scanSource('design/tokens/tokens.css', sourceTokens, tokens, true).diagnostics).toEqual([]);
    expect(scanSource('design/tokens/tokens.css', `${sourceTokens}\nbutton { width: 29px; }`, tokens, true).diagnostics)
      .toMatchObject([{ rule: 'length' }]);
  });

  it('inspects stylesheet links, style blocks, markup attributes, inline JS and SVG paint', () => {
    const result = scanSource('design/example.html', `<!-- <div style="width:20px"> -->
<link rel="stylesheet" href="./sample.css" media="(min-width: 800px)">
<style> @import './base.css'; .a { color: rebeccapurple; } </style>
<span data-compare="a>b" style='height:12px'></span>
<svg><path d="M0 0 L12 12" stroke="blue" stroke-width="1" /></svg>
<script type="application/ld+json">{"size":"28px"}</script>
<script type="module">import './ui.ts'; node.style.zIndex='6';</script>`, tokens);
    expect(result.references).toEqual(['./sample.css', './base.css', './ui.ts']);
    expect(result.errors).toEqual([]);
    expect(result.diagnostics).toMatchObject([
      { rule: 'length', line: 2 }, { rule: 'color', line: 3 }, { rule: 'length', line: 4, column: 40 },
      { rule: 'color', line: 5 }, { rule: 'stroke', line: 5 }, { rule: 'layer', line: 7 },
    ]);
  });

  it('inspects TS templates, inline CSS writes and Web Animations without counting the same value twice', () => {
    const source = [
      '// Tiếng Việt 🧪. height:200px',
      'const title = "Ảnh gốc rộng 280px";',
      'const html = `<i style="left:${foo(/* } */ value)}px;color:navy"></i>`;',
      'const paint = "#aabbcc";',
      'node.style.cssText = `--w:${size}px;${rest}`;',
      'node.style["boxShadow"] = "0 0 6px blue";',
      'node.style.setProperty("--md-space-8", "13px");',
      'node.style.zIndex = 0;',
      'node.animate([{transform:"translateX(5px)",offset:0}], {duration:240, endDelay:20, easing:"ease-out"});',
      'node.animate([{transform:"none"}], {duration:parseFloat(css.getPropertyValue("--md-time-enter"))});',
      'Object.assign(node.style, { width: 22 });',
    ].join('\n');
    const result = scanSource('design/example.ts', source, tokens);
    expect(result.errors).toEqual([]);
    expect(result.diagnostics).toMatchObject([
      { rule: 'length', line: 3, column: 30 }, { rule: 'color', line: 3 },
      { rule: 'color', line: 4 }, { rule: 'length', line: 5 },
      { rule: 'length', line: 6 }, { rule: 'color', line: 6 },
      { rule: 'length', line: 7 }, { rule: 'override', line: 7 }, { rule: 'layer', line: 8 },
      { rule: 'length', line: 9 }, { rule: 'duration', line: 9 }, { rule: 'duration', line: 9 }, { rule: 'easing', line: 9 },
      { rule: 'length', line: 11 },
    ]);
  });

  it('reports syntax errors rather than treating a damaged source file as clean', () => {
    expect(scanSource('design/example.css', '\n.sample { color: red', tokens).errors).toHaveLength(1);
    expect(scanSource('design/example.ts', '\nconst =', tokens).errors).toHaveLength(1);
  });
});

it('counts unique source occurrences, the transitive impact on each page, and unlinked styles', () => {
  const root = mkdtempSync(join(tmpdir(), 'meme-duel-design-lint-'));
  try {
    function write(file: string, contents: string) {
      const parts = file.split('/');
      const name = parts.pop()!;
      const directory = join(root, ...parts);
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, name), contents);
    }
    write('design/tokens/tokens.css', sourceTokens);
    write('design/a.html', '<script type="module" src="./entry.ts"></script><link rel="stylesheet" href="./shared.css">');
    write('design/b.html', '<link rel="stylesheet" href="./shared.css">');
    write('design/entry.ts', "import './shared.css'; import './inline.js';");
    write('design/inline.ts', 'el.style.zIndex = 1;');
    write('design/shared.css', "@import './nested.css'; .sample { padding: 3px; }");
    write('design/nested.css', "@import './shared.css'; .sample { color: red; }");
    write('src/ui/orphan.ts', 'el.style.height = "16px";');
    const result = lintProject(root);
    expect(result).toMatchObject({ scannedFiles: 8, total: 4, unlinked: 1, errors: [], pages: [
      { file: 'design/a.html', files: 5, total: 3 }, { file: 'design/b.html', files: 3, total: 2 },
    ] });
    expect(lintProject(root, 'design/a.html')).toMatchObject({ scannedFiles: 5, total: 3, unlinked: 0 });
  } finally {
    const resolved = realpathSync(root);
    if (dirname(resolved) === realpathSync(tmpdir()) && basename(resolved).startsWith('meme-duel-design-lint-')) {
      rmSync(resolved, { recursive: true, force: true });
    }
  }
});
