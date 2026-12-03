import { createRequire } from 'node:module';
import { parseSync } from 'vite';
import { checkValue, colorLiteral, isVisualProperty, isZero, mask } from './rules.mjs';

// Resolve the same CSS parser Vite uses without relying on npm hoisting a transitive dependency.
const require = createRequire(import.meta.url);
const postcss = createRequire(require.resolve('vite'))('postcss');
const standaloneDimension = /^\s*[-+]?(?:\d+\.?\d*|\.\d+|\uE000+)(?:px|r?em|r?ch|r?lh|pt|pc|cm|mm|in|ms|s)\s*$/i;
const cssImport = /^(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s)]+))/i;
const cssAttribute = /^(?:fill|stroke|stroke-width|stop-color|flood-color|lighting-color|color)$/;

export function readCanonicalTokens(source) {
  const tokens = new Set();
  postcss.parse(source).walkDecls(/^--md-/, declaration => tokens.add(declaration.prop));
  if (!tokens.size) throw new Error('Không tìm thấy token --md- trong tệp chuẩn');
  return tokens;
}

export function scanSource(file, source, tokens, canonical = false) {
  const references = new Set();
  const issues = new Map();
  const parseErrors = new Set();
  const report = (rule, offset, message) => {
    const key = `${rule}:${offset}`;
    if (!issues.has(key)) issues.set(key, { rule, offset, message });
  };
  const lint = (property, value, offset, canonicalValue = false) => checkValue(property, value, offset, tokens, report, { canonical: canonicalValue });

  function css(text, offset, inline = false, embedded = false) {
    // A template may splice in whole declarations between two semicolons.
    const fragment = text.replace(/(^|;)\s*\uE000+(?=\s*(?:;|$))/g, part => part[0] === ';' ? `;${mask(part.slice(1))}` : mask(part));
    const prefix = inline ? 'x{' : '';
    const code = `${prefix}${fragment}${inline ? '}' : ''}`;
    const base = offset - prefix.length;
    try {
      const root = postcss.parse(code);
      root.walkDecls(decl => {
        const start = base + decl.source.start.offset + decl.prop.length + decl.raws.between.length;
        const sourceValue = canonical && (decl.prop.startsWith('--md-') || decl.parent.name === 'font-face');
        lint(decl.prop.toLowerCase(), decl.raws.value?.raw ?? decl.value, start, sourceValue);
      });
      root.walkAtRules(rule => {
        const name = rule.name.toLowerCase();
        if (name === 'import') {
          const [, quoted, single, plain] = cssImport.exec(rule.params) ?? [];
          if (quoted || single || plain) references.add(quoted ?? single ?? plain);
        }
        if (name === 'media' || name === 'container' || name === 'custom-media' || name === 'supports') {
          const breakpoint = canonical && name === 'media' && /^\(min-width:\s*[^)]+\)$/.test(rule.params);
          lint(`@${name}`, rule.params, base + rule.source.start.offset + 1 + rule.name.length + rule.raws.afterName.length, breakpoint);
        }
      });
    } catch (error) {
      if (error.name !== 'CssSyntaxError') throw error;
      if (!embedded || !text.includes('\uE000')) {
        parseErrors.add(`CSS ${position(source, base + (error.input?.offset ?? prefix.length))}: ${error.reason}`);
      } else {
        // A generated selector/property can be incomplete at source time. Inspect the values that survived.
        for (const match of fragment.matchAll(/(?:^|[;{])\s*(--[\w-]+|[\w-]+)\s*:\s*([^;}]+)/dg)) {
          lint(match[1].toLowerCase(), match[2], offset + match.indices[2][0]);
        }
      }
    }
  }

  function html(text, base, embedded = false) {
    const tags = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>/dgi;
    for (let tag; (tag = tags.exec(text));) {
      if (!tag[2] || tag[1]) continue;
      const name = tag[2].toLowerCase();
      const attributes = new Map();
      const attributeBase = base + tag.indices[3][0];
      for (const attr of tag[3].matchAll(/([^\s\/="'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/dg)) {
        const key = attr[1].toLowerCase();
        const part = [2, 3, 4].find(index => attr[index] !== undefined);
        if (part === undefined) continue;
        const value = attr[part];
        const offset = attributeBase + attr.indices[part][0];
        attributes.set(key, value);
        if (key === 'style') css(value, offset, true, embedded);
        if (key === 'media' && /^(?:link|style|source)$/.test(name)) lint('@media', value, offset);
        if (cssAttribute.test(key)) lint(key, value, offset);
      }
      if (name === 'link' && /(?:^|\s)stylesheet(?:\s|$)/i.test(attributes.get('rel') ?? '') && attributes.has('href')) {
        references.add(attributes.get('href'));
      }
      if (name !== 'style' && name !== 'script') continue;
      const end = new RegExp(`</${name}\\s*>`, 'ig');
      end.lastIndex = tags.lastIndex;
      const close = end.exec(text);
      const content = text.slice(tags.lastIndex, close?.index ?? text.length);
      if (name === 'style') css(content, base + tags.lastIndex, false, embedded);
      else if (attributes.has('src')) references.add(attributes.get('src'));
      else if (/^(?:module|(?:text|application)\/(?:javascript|ecmascript))?$/i.test(attributes.get('type') ?? '')) {
        js(content, base + tags.lastIndex, 'inline.js', embedded);
      }
      tags.lastIndex = close ? end.lastIndex : text.length;
    }
  }

  function js(text, base, path, embedded = false) {
    const parsed = parseSync(path, text);
    if (parsed.errors.length) {
      if (!embedded) {
        for (const error of parsed.errors) {
          const location = error.labels?.[0]?.start ?? 0;
          parseErrors.add(`TS/JS ${position(source, base + location)}: ${error.message}`);
        }
      }
      return;
    }

    function staticText(expression) {
      const node = unwrap(expression);
      if (node?.type === 'Literal' && typeof node.value === 'string') {
        const raw = text.slice(node.start + 1, node.end - 1);
        return { value: raw.replace(/\\(?=["'])/g, ' '), offset: base + node.start + 1 };
      }
      if (node?.type !== 'TemplateLiteral') return null;
      let cursor = node.start + 1;
      let value = '';
      for (let index = 0; index < node.expressions.length; index++) {
        // Each Oxc quasi spans its opening and closing delimiters as well as its text.
        const start = node.quasis[index].end - 2;
        const end = node.quasis[index + 1].start + 1;
        value += text.slice(cursor, start) + text.slice(start, end).replace(/[^\r\n]/g, '\uE000');
        cursor = end;
      }
      value += text.slice(cursor, node.end - 1);
      return { value, offset: base + node.start + 1 };
    }

    function styleValue(property, expression) {
      const node = unwrap(expression);
      if (!node) return;
      const normalized = cssName(property);
      const literal = staticText(node);
      if (normalized === 'css-text') {
        if (literal) css(literal.value, literal.offset, true, true);
        return;
      }
      if (literal) {
        lint(normalized, literal.value, literal.offset);
        return;
      }
      const numeric = numberValue(node);
      if (numeric !== null) {
        const duration = /(?:animation|transition)-(?:duration|delay)$/.test(normalized);
        const absoluteSize = /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|(?:top|right|bottom|left)|font-size|(?:row-|column-)?gap|(?:margin|padding|inset)(?:-[\w-]+)?)$/;
        const value = duration ? `${numeric}ms` : absoluteSize.test(normalized) && !isZero(numeric) ? `${numeric}px` : numeric;
        if (isVisualProperty(normalized)) lint(normalized, value, base + node.start);
        return;
      }
      // Web Animations accepts a number after reading a CSS token. Only accept direct reads
      // and common numeric conversions, so an arbitrary helper's name cannot bypass the audit.
      const name = readToken(node);
      if (name) lint(normalized, `var(${name})`, base + node.start);
      else if (!/^(?:opacity|offset)$/.test(normalized)) lint(normalized, '\uE000', base + node.start);
    }

    function inspectObject(node, mapProperty = property => property) {
      if (node?.type !== 'ObjectExpression') return;
      for (const entry of node.properties) {
        if (entry.type !== 'Property') continue;
        const property = mapProperty(keyName(entry.key));
        if (!property || (property !== 'cssText' && !isVisualProperty(cssName(property)))) continue;
        if (entry.value.type === 'ArrayExpression') entry.value.elements.forEach(value => styleValue(property, value));
        else styleValue(property, entry.value);
      }
    }

    walk(parsed.program, node => {
      if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type)
        && node.importKind !== 'type' && node.exportKind !== 'type' && node.source?.value) references.add(node.source.value);
      if (node.type === 'ImportExpression' && typeof node.source.value === 'string') references.add(node.source.value);
      if (node.type === 'NewExpression' && node.callee.name === 'URL' && node.arguments[1]?.object?.type === 'MetaProperty'
        && typeof node.arguments[0]?.value === 'string') references.add(node.arguments[0].value);

      if (node.type === 'AssignmentExpression' && memberName(node.left.object) === 'style') {
        const property = memberName(node.left);
        if (property) styleValue(property, node.right);
      }
      if (node.type === 'AssignmentExpression' && memberName(node.left) === 'style') styleValue('cssText', node.right);

      if (node.type === 'CallExpression') {
        const method = memberName(node.callee);
        const [first, second] = node.arguments;
        if (method === 'setProperty' && memberName(node.callee.object) === 'style' && keyName(first)?.startsWith('--')) {
          styleValue(keyName(first), second);
        }
        if (method === 'setAttribute' && keyName(first) === 'style') styleValue('cssText', second);
        if (method === 'setAttribute' && cssAttribute.test(keyName(first) ?? '')) styleValue(keyName(first), second);
        if (method === 'insertRule' || method === 'replaceSync') {
          const literal = staticText(first);
          if (literal) css(literal.value, literal.offset, false, true);
        }
        if (method === 'assign' && node.callee.object?.name === 'Object' && memberName(first) === 'style') {
          node.arguments.slice(1).forEach(value => inspectObject(unwrap(value)));
        }
        if (method === 'animate') {
          const frames = unwrap(first);
          if (frames?.type === 'ArrayExpression') frames.elements.forEach(frame => inspectObject(unwrap(frame), animationProperty));
          else inspectObject(frames, animationProperty);
          const options = unwrap(second);
          if (options?.type === 'ObjectExpression') inspectObject(options, animationProperty);
          else if (options) styleValue('animation-duration', options);
        }
      }

      if (node.type === 'JSXAttribute' && node.name.name === 'style') inspectObject(unwrap(node.value?.expression));
      if (node.type === 'Literal' || node.type === 'TemplateLiteral') {
        const literal = staticText(node);
        if (!literal) return;
        const { value, offset } = literal;
        if (/<[a-z][\w:-]*(?:\s|\/?>)/i.test(value)) html(value, offset, true);
        const firstProperty = /^\s*([\w-]+)\s*:/.exec(value)?.[1];
        if (firstProperty && isVisualProperty(firstProperty) && !value.includes('://')) css(value, offset, true, true);
        if (colorLiteral(value)) lint('color', value, offset);
        if (standaloneDimension.test(value)) lint('dimension', value, offset);
      }
    });
  }

  if (file.endsWith('.css')) css(source, 0);
  else if (file.endsWith('.html')) html(source, 0);
  else js(source, 0, file);

  const diagnostics = [...issues.values()].sort((a, b) => a.offset - b.offset || a.rule.localeCompare(b.rule));
  return { references: [...references], diagnostics: diagnostics.map(({ offset, ...issue }) => {
    const [line, column] = coordinates(source, offset);
    return { ...issue, file, line, column };
  }), errors: [...parseErrors] };
}

function coordinates(source, offset) {
  const before = source.slice(0, Math.max(0, offset));
  return [(before.match(/\n/g) ?? []).length + 1, before.length - before.lastIndexOf('\n')];
}

function position(source, offset) {
  return coordinates(source, offset).join(':');
}

function walk(value, visit) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { for (const entry of value) walk(entry, visit); return; }
  if (typeof value.type !== 'string') return;
  visit(value);
  for (const child of Object.values(value)) walk(child, visit);
}

function unwrap(node) {
  while (/^(?:TSAsExpression|TSTypeAssertion|TSSatisfiesExpression|TSNonNullExpression|ParenthesizedExpression)$/.test(node?.type ?? '')) node = node.expression;
  return node;
}

function keyName(node) {
  if (node?.type === 'Identifier') return node.name;
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  return null;
}

function memberName(node) {
  return node?.type === 'MemberExpression' ? keyName(node.property) : null;
}

function cssName(property) {
  if (property.startsWith('--')) return property;
  return property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
}

function animationProperty(property) {
  if (property === 'duration') return 'animation-duration';
  if (property === 'delay' || property === 'endDelay') return 'animation-delay';
  if (property === 'easing') return 'animation-timing-function';
  return property;
}

function numberValue(node) {
  if (node.type === 'Literal' && typeof node.value === 'number') return String(node.value);
  if (node.type === 'UnaryExpression' && ['+', '-'].includes(node.operator) && typeof node.argument.value === 'number') {
    return `${node.operator}${node.argument.value}`;
  }
  return null;
}

function readToken(node) {
  if (node?.type !== 'CallExpression') return null;
  if (memberName(node.callee) === 'getPropertyValue' && node.arguments[0]?.type === 'Literal') {
    return typeof node.arguments[0].value === 'string' && node.arguments[0].value.startsWith('--md-') ? node.arguments[0].value : null;
  }
  if (['Number', 'parseFloat', 'parseInt'].includes(keyName(node.callee) ?? memberName(node.callee))) return readToken(node.arguments[0]);
  return null;
}
