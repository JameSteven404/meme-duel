const number = String.raw`[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?`;
const quantity = String.raw`(?<![\w.#-])(?:${number}|\uE000+)`;
const length = new RegExp(`${quantity}(?:r?em|r?ex|r?ch|r?cap|r?ic|r?lh|px|pt|pc|cm|mm|in|q)(?![\\w-])`, 'gi');
const time = new RegExp(`${quantity}(?:ms|s)(?![\\w-])`, 'gi');
const hex = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])/gi;
const colorFunction = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk|contrast-color)\(/gi;
const easing = /(?<![\w-])(?:ease(?:-in-out|-in|-out)?|step-start|step-end|linear)(?![\w-])|(?<![\w-])(?:cubic-bezier|steps)\(/gi;
const variable = /\bvar\(\s*(--[\w-]+)/gi;
const reset = /^(?:auto|none|normal|inherit|initial|unset|revert(?:-layer)?)$/i;
const zero = /^[+-]?(?:0+(?:\.0*)?|\.0+)$/;

// CSS Color 4 named colors. System colors, transparent and currentColor are CSS keywords.
const namedColors = new Set(`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond
blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan
darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet
deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite
gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush
lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen
linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy
oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip
peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle
tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/));

const colorProperty = /(?:^|-)color$|^(?:color|background|background-image|fill|stroke|accent-color|border(?:-(?:block|inline)(?:-(?:start|end))?|-(?:top|right|bottom|left))?|outline|box-shadow|text-shadow|filter|column-rule|text-decoration)$/;
const strokeProperty = /^(?:border(?:-(?:block|inline)(?:-(?:start|end))?|-(?:top|right|bottom|left))?(?:-width)?|outline(?:-width)?|column-rule(?:-width)?|stroke-width)$/;
const typeProperty = /^(?:font(?:-size|-weight|-family)?|line-height|letter-spacing)$/;
const shorthandMotion = /^(-webkit-)?(?:transition|animation)$/;
const spaceProperty = /^(?:(?:row-|column-)?gap|(?:scroll-)?(?:padding|margin)(?:-[\w-]+)?)$/;

function requiredToken(property) {
  if (/^border[\w-]*-radius$/.test(property)) return ['radius', 'radius'];
  if (property === 'corner-shape') return ['radius', 'corner'];
  if (/^(?:box|text)-shadow$/.test(property)) return ['shadow', 'shadow'];
  if (property === 'z-index') return ['layer', 'layer'];
  if (/(?:animation|transition)-(?:duration|delay)$/.test(property)) return ['duration', 'time'];
  if (/(?:animation|transition)-timing-function$/.test(property)) return ['easing', 'ease'];
  if (strokeProperty.test(property)) return ['stroke', 'stroke'];
  if (typeProperty.test(property)) return ['type', property === 'letter-spacing' ? 'track' : 'font'];
  return null;
}

export function isVisualProperty(property) {
  return colorProperty.test(property) || Boolean(requiredToken(property)) || shorthandMotion.test(property) || spaceProperty.test(property)
    || /^(?:--[\w-]+|(?:min-|max-)?(?:width|height|inline-size|block-size)|inset(?:-[\w-]+)?|(?:top|left|right|bottom)|transform(?:-origin)?|translate|clip-path|perspective|grid-template(?:-columns|-rows)?|text-indent|mask(?:-image)?|backdrop-filter)$/.test(property);
}

export function mask(text) {
  return text.replace(/[^\r\n]/g, ' ');
}

function cssCode(value) {
  // Measure tokens in code; URLs, quoted text and comments have their own syntax.
  return value.replace(/\/\*[\s\S]*?\*\/|\burl\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\\.|[^)\\])*)\s*\)/gi, mask);
}

export function colorLiteral(value) {
  return /^(?:#[\da-f]{3}(?:[\da-f]{1}|[\da-f]{3}|[\da-f]{5})?|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\([^<>]*\))$/i.test(value.trim());
}

export function checkValue(property, value, offset, tokens, report, options = {}) {
  const code = cssCode(value);
  const unquoted = code.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, mask);
  const trimmed = unquoted.trim();
  const vars = [...unquoted.matchAll(variable)];
  const hasToken = prefix => vars.some(([, name]) => name.startsWith(`--md-${prefix}-`) && tokens.has(name));
  const first = offset + (unquoted.search(/\S/) < 0 ? 0 : unquoted.search(/\S/));
  const add = (rule, at, reason) => report(rule, at, `${property}: ${reason}`);

  for (const match of vars) {
    const name = match[1];
    if (name.toLowerCase().startsWith('--md-') && !tokens.has(name)) add('token', offset + match.index, `token không tồn tại ${name}`);
  }
  if (options.canonical) return;
  if (property.startsWith('--md-')) add('override', first, 'chỉ khai báo trong design/tokens/tokens.css');

  let literals = 0;
  const flag = (rule, match, kind) => {
    literals++;
    add(rule, offset + match.index, `${kind} ${match[0].replace(/\uE000+/g, '⟨tính động⟩')} cần token`);
  };
  for (const match of unquoted.matchAll(length)) flag('length', match, 'độ dài');
  for (const match of unquoted.matchAll(time)) flag('duration', match, 'thời lượng');
  for (const match of unquoted.matchAll(hex)) flag('color', match, 'màu');
  for (const match of unquoted.matchAll(colorFunction)) flag('color', match, 'màu');

  const hasColor = colorProperty.test(property);
  if (hasColor || property.startsWith('--')) {
    for (const match of unquoted.matchAll(/(?<![\w#-])[a-z]+(?![\w(-])/gi)) {
      if (namedColors.has(match[0].toLowerCase())) flag('color', match, 'màu định danh');
    }
  }

  const motion = shorthandMotion.test(property) || /(?:animation|transition)-timing-function$/.test(property);
  if (motion) for (const match of unquoted.matchAll(easing)) flag('easing', match, 'easing');
  const dropShadow = /\bdrop-shadow\(/i.exec(unquoted);
  if (dropShadow) flag('shadow', dropShadow, 'bóng');

  if (!value.trim() || reset.test(trimmed) || (trimmed === '0' && strokeProperty.test(property))) return;

  const required = requiredToken(property);
  if (required && !literals && !hasToken(required[1])) {
    add(required[0], first, `dùng var(--md-${required[1]}-…)`);
  }
  if (required && ['radius', 'layer', 'duration'].includes(required[0])
    && (/(?:\*|\/)\s*[-+.\d]/.test(unquoted) || /\bcalc\([^)]*\d\s*\*/.test(unquoted))) {
    add(required[0], first, 'giá trị suy ra ngoài thang, dùng vai trò có sẵn');
  }
  if (!required && shorthandMotion.test(property) && vars.length && !literals && !hasToken('time') && !hasToken('ease')) {
    add('duration', first, 'dùng var(--md-time-…) và var(--md-ease-…)');
  }

  const paintKeyword = /^(?:transparent|currentcolor|context-fill|context-stroke|canvas(?:text)?|linktext|visitedtext|activetext|buttonface|buttontext|buttonborder|field(?:text)?|highlight(?:text)?|mark(?:text)?|graytext|selecteditem(?:text)?)$/i;
  const colorOnly = /(?:^|-)color$|^(?:fill|stroke)$/;
  if (colorOnly.test(property) && !literals && !hasToken('color') && !paintKeyword.test(trimmed)) {
    add('color', first, 'dùng var(--md-color-…)');
  }
  if (strokeProperty.test(property) && vars.length && !literals && vars.some(([, name]) => /^--(?!md-)/.test(name))) {
    if (hasToken('stroke') && !hasToken('color')) add('color', first, 'viền có màu nên dùng var(--md-color-…)');
  }
  if (/^(?:background|background-image)$/.test(property) && !literals && vars.some(([, name]) => !name.startsWith('--md-'))
    && !hasToken('color') && !/\b(?:url|image-set)\(/i.test(value)) {
    add('color', first, 'dùng màu nền từ var(--md-color-…)');
  }
  if (spaceProperty.test(property) && !literals && !hasToken('space') && !hasToken('grid')
    && !/^(?:0\s*)+$/.test(trimmed) && vars.some(([, name]) => !name.startsWith('--md-'))) {
    add('length', first, 'dùng var(--md-space-…) hoặc token lưới');
  }
}

export function isZero(value) {
  return zero.test(value);
}
