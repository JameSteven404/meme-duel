export type Severity = 'high' | 'medium' | 'low';

export interface Finding {
  check: string;
  severity: Severity;
  target: string;
  detail: string;
}

export interface LayoutAudit {
  viewport: { width: number; height: number; dpr: number; documentWidth: number; scrollWidth: number };
  imagesMeasured: number;
  lazyImagesPending: number;
  findings: Finding[];
}

// Runs in the page. Keep any runtime dependencies inside the function.
export async function inspectLayout({ width, touch }: { width: number; touch: boolean }): Promise<LayoutAudit> {
  const findings: Finding[] = [];
  const root = document.scrollingElement ?? document.documentElement;
  const documentWidth = document.documentElement.clientWidth;
  const viewport = {
    width: innerWidth,
    height: innerHeight,
    dpr: devicePixelRatio,
    documentWidth,
    scrollWidth: root.scrollWidth,
  };
  const tolerance = 0.75;
  const fmt = (n: number) => Number(n.toFixed(2));
  const cssPx = (value: string) => value.endsWith('px') ? parseFloat(value) : 0;
  const offGrid = (n: number) => Math.abs(n - Math.round(n / 4) * 4) > tolerance;
  const styles = new WeakMap<HTMLElement, CSSStyleDeclaration>();
  const boxes = new WeakMap<HTMLElement, DOMRect>();
  const paths = new WeakMap<HTMLElement, string>();
  const nodes = Array.from(document.body.querySelectorAll('*')).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.matches('script, style, noscript, template')
      && el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }),
  );
  const style = (el: HTMLElement) => {
    let value = styles.get(el);
    if (!value) {
      value = getComputedStyle(el);
      styles.set(el, value);
    }
    return value;
  };
  const box = (el: HTMLElement) => {
    let value = boxes.get(el);
    if (!value) {
      value = el.getBoundingClientRect();
      boxes.set(el, value);
    }
    return value;
  };
  const selector = (el: HTMLElement): string => {
    if (el.id) return `#${CSS.escape(el.id)}`;
    if (el === document.body || !el.parentElement) return el.localName;
    let value = paths.get(el);
    if (!value) {
      const position = Array.prototype.indexOf.call(el.parentElement.children, el) + 1;
      const className = el.classList.item(0);
      const label = className ? `.${CSS.escape(className)}` : '';
      value = `${selector(el.parentElement)} > ${el.localName}${label}:nth-child(${position})`;
      paths.set(el, value);
    }
    return value;
  };
  const add = (check: string, severity: Severity, el: HTMLElement, detail: string) => {
    findings.push({ check, severity, target: selector(el), detail });
  };
  const clipped = (value: string) => value === 'hidden' || value === 'clip';

  if (Math.abs(documentWidth - width) > 1) {
    add('viewport', 'high', document.documentElement, `Viewport bố cục ${documentWidth} px, yêu cầu ${width} px (innerWidth ${innerWidth} px).`);
  }
  if (root.scrollWidth - documentWidth > 1) {
    add('horizontal-scroll', 'high', document.documentElement,
      `Tài liệu rộng ${root.scrollWidth} px trong ${documentWidth} px, dư ${root.scrollWidth - documentWidth} px.`);
  }

  function layoutSpacing(el: HTMLElement, css: CSSStyleDeclaration) {
    const flex = css.display.endsWith('flex');
    const grid = css.display.endsWith('grid');
    // The rendered card interior follows the proportional print frame in mm.
    if ((!flex && !grid) || css.writingMode !== 'horizontal-tb' || el.closest('.mc')) return;

    for (const property of ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap']) {
      const value = cssPx(css.getPropertyValue(property));
      if (offGrid(value)) {
        add('grid-4px', 'low', el,
          `${property} ${fmt(value)} px, cách mốc ${Math.round(value / 4) * 4} px gần nhất ${fmt(Math.abs(value - Math.round(value / 4) * 4))} px.`);
      }
    }

    const children = Array.from(el.children).flatMap((child) => {
      if (!(child instanceof HTMLElement) || !child.checkVisibility({ visibilityProperty: true })) return [];
      const childStyle = style(child);
      if (['fixed', 'absolute'].includes(childStyle.position) || childStyle.transform !== 'none') return [];
      const rect = box(child);
      return rect.width && rect.height ? [{ child, rect, kind: child.getAttribute('role') ?? child.localName }] : [];
    });
    if (children.length < 2 || css.transform !== 'none' || el.closest('svg')) return;
    const axes = grid ? [true, false] : [css.flexDirection.startsWith('row')];
    for (const horizontal of axes) {
      const start = horizontal ? 'left' : 'top';
      const end = horizontal ? 'right' : 'bottom';
      const near = horizontal ? 'top' : 'left';
      const far = horizontal ? 'bottom' : 'right';
      const gapProperty = horizontal ? css.columnGap : css.rowGap;
      // Group by a common cross-axis edge (or center for center-aligned flex).
      const anchor = (rect: DOMRect) => {
        if (!grid && css.alignItems === 'center') return (rect[near] + rect[far]) / 2;
        return !grid && css.alignItems.endsWith('end') ? rect[far] : rect[near];
      };
      children.sort((a, b) => anchor(a.rect) - anchor(b.rect));
      let index = 0;
      while (index < children.length) {
        const first = index++;
        while (index < children.length && anchor(children[index].rect) - anchor(children[first].rect) <= 1) index++;
        const track = children.slice(first, index).sort((a, b) => a.rect[start] - b.rect[start]);
        if (track.length < 2) continue;
        const gaps = track.slice(1).map((item, i) => item.rect[start] - track[i].rect[end]);
        if (gaps.some((gap) => gap < -1)) continue; // Overlapping hands and stacked cards.
        const axis = horizontal ? 'ngang' : 'dọc';
        const observed = gaps.find((gap) => offGrid(gap) && Math.abs(gap - cssPx(gapProperty)) > tolerance);
        if (observed !== undefined) {
          add('grid-4px', 'low', track[0].child,
            `Khe ${axis} trong nhóm ${fmt(observed)} px, mốc 4 px gần nhất ${Math.round(observed / 4) * 4} px.`);
        }
        if (track.length < 3 || track.some((item) => item.kind !== track[0].kind)) continue;
        const min = Math.min(...gaps);
        const max = Math.max(...gaps);
        if (max - min > 1) {
          add('uneven-spacing', 'low', track[0].child,
            `${track.length} phần tử cùng loại, khe ${axis} ${fmt(min)}–${fmt(max)} px, chênh ${fmt(max - min)} px.`);
        }
      }
    }
  }

  // clientWidth/Height alone miss inline text and include non-text descendants.
  // Measure fragments against the clipping ancestors' inner border boxes.
  const range = document.createRange();
  function textClipping(el: HTMLElement) {
    if (el.matches('select, option, textarea, canvas') || box(el).width === 0) return;
    const text = Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (!text.length) return;
    const limits: { host: HTMLElement; x: boolean; y: boolean; intentional: boolean }[] = [];
    for (let host: HTMLElement | null = el; host && host !== document.body; host = host.parentElement) {
      const css = style(host);
      if (css.display === 'inline' || css.display === 'contents') continue;
      const x = clipped(css.overflowX);
      const y = clipped(css.overflowY);
      if (!x && !y) continue;
      const rect = box(host);
      if (rect.width <= 1 && rect.height <= 1) return; // Visually hidden labels.
      limits.push({
        host,
        x,
        y,
        intentional: css.textOverflow === 'ellipsis' || Number(css.webkitLineClamp) > 0,
      });
    }
    const css = style(el);
    // Also catch an unbroken string spilling out of its own visible block.
    if (css.overflowX === 'visible' && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
      limits.unshift({ host: el, x: true, y: false, intentional: false });
    }
    if (!limits.length) return;
    const fragments = text.flatMap((node) => {
      range.selectNodeContents(node);
      return Array.from(range.getClientRects());
    });
    for (const { host, x, y, intentional } of limits) {
      const clip = box(host);
      const scaleX = clip.width / (host.offsetWidth || clip.width || 1);
      const scaleY = clip.height / (host.offsetHeight || clip.height || 1);
      const hostStyle = style(host);
      const margin = cssPx(hostStyle.getPropertyValue('overflow-clip-margin').match(/[\d.]+px$/)?.[0] ?? '');
      const marginX = hostStyle.overflowX === 'clip' ? margin * scaleX : 0;
      const marginY = hostStyle.overflowY === 'clip' ? margin * scaleY : 0;
      const left = clip.left + host.clientLeft * scaleX - marginX;
      const top = clip.top + host.clientTop * scaleY - marginY;
      const right = left + host.clientWidth * scaleX + 2 * marginX;
      const bottom = top + host.clientHeight * scaleY + 2 * marginY;
      const trim = host === el ? hostStyle.getPropertyValue('text-box-trim') : '';
      let overX = 0;
      let overY = 0;
      for (const fragment of fragments) {
        if (x) overX = Math.max(overX, left - fragment.left, fragment.right - right);
        if (y) {
          // Range rects include font metrics even where text-box trims the leading.
          if (trim !== 'trim-start' && trim !== 'trim-both') overY = Math.max(overY, top - fragment.top);
          if (trim !== 'trim-end' && trim !== 'trim-both') overY = Math.max(overY, fragment.bottom - bottom);
        }
      }
      if (overX > 1 || overY > 1) {
        add(intentional ? 'text-truncation' : 'text-overflow', intentional ? 'low' : 'medium', el,
          `Hộp chữ vượt ${fmt(overX)} px ngang, ${fmt(overY)} px dọc tại ${selector(host)}.`);
        break;
      }
    }
  }

  function touchTarget(el: HTMLElement) {
    if (!el.matches('a[href], button, input:not([type=hidden]), select, textarea, summary, [onclick], [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=radio], [role=switch], [role=slider], [role=combobox], [tabindex]')) return;
    if (el.matches(':disabled') || el.closest('[inert], [aria-disabled=true]') || style(el).pointerEvents === 'none') return;
    if (el.hasAttribute('tabindex') && !el.matches('[onclick], [role], a, button, input, select, textarea, summary')
      && style(el).cursor !== 'pointer') return;
    const rect = box(el);
    if (!rect.width || !rect.height || rect.width >= 44 && rect.height >= 44) return;
    if (el instanceof HTMLInputElement && Array.from(el.labels ?? []).some((label) =>
      label.checkVisibility({ visibilityProperty: true }) && box(label).width >= 44 && box(label).height >= 44)) return;
    add('touch-44px', 'medium', el,
      `Đích ${fmt(rect.width)} × ${fmt(rect.height)} CSS px, thiếu ${fmt(Math.max(0, 44 - rect.width))} × ${fmt(Math.max(0, 44 - rect.height))} px so với 44 × 44.`);
  }

  const intrinsic = new Map<string, Promise<{ width: number; height: number } | undefined>>();
  function sourcePixels(url: URL) {
    let size = intrinsic.get(url.href);
    if (!size) {
      size = new Promise((done) => {
        const image = new Image();
        const timer = setTimeout(() => done(undefined), 2000);
        image.onload = () => {
          clearTimeout(timer);
          done({ width: image.naturalWidth, height: image.naturalHeight });
        };
        image.onerror = () => {
          clearTimeout(timer);
          done(undefined);
        };
        image.src = url.href;
      });
      intrinsic.set(url.href, size);
    }
    return size;
  }

  let imagesMeasured = 0;
  let lazyImagesPending = 0;
  const isVector = (url: URL) => /\.svgz?$/i.test(url.pathname) || /^data:image\/svg\+xml[,;]/i.test(url.href);
  const isLocal = (url: URL) => url.origin === location.origin || ['data:', 'blob:'].includes(url.protocol);
  function measureRaster(el: HTMLElement, source: { width: number; height: number }, w: number, h: number, fit: string) {
    const needWidth = w * devicePixelRatio;
    const needHeight = h * devicePixelRatio;
    imagesMeasured++;
    if (needWidth > source.width + 1 || needHeight > source.height + 1) {
      add('image-upscale', 'medium', el,
        `Tệp ${source.width} × ${source.height} px, cần ${fmt(needWidth)} × ${fmt(needHeight)} px ở DPR ${devicePixelRatio} (${fmt(Math.max(needWidth / source.width, needHeight / source.height))}×, ${fit}).`);
    }
  }
  async function rasterImage(el: HTMLImageElement, css: CSSStyleDeclaration) {
    const src = el.currentSrc || el.getAttribute('src');
    if (!el.complete && el.loading === 'lazy') {
      lazyImagesPending++;
      return;
    }
    if (!src || src === location.href) return;
    if (!el.complete || !el.naturalWidth || !el.naturalHeight) {
      add('image-unavailable', 'medium', el, 'Ảnh chưa giải mã được khi đo.');
      return;
    }
    const url = new URL(src, location.href);
    if (isVector(url)) return;

    let source = { width: el.naturalWidth, height: el.naturalHeight };
    // naturalWidth is density-corrected with srcset/picture. Decode the chosen
    // same-origin file without descriptors to read its actual pixel size.
    if (el.srcset || el.parentElement?.localName === 'picture') {
      const original = isLocal(url) ? await sourcePixels(url) : undefined;
      if (!original) {
        add('image-density-review', 'low', el, 'Cần đọc kích thước pixel của tệp đã chọn trong srcset.');
        return;
      }
      source = original;
    }
    const rect = box(el);
    const scaleX = rect.width / (el.offsetWidth || rect.width || 1);
    const scaleY = rect.height / (el.offsetHeight || rect.height || 1);
    const contentWidth = rect.width - (cssPx(css.borderLeftWidth) + cssPx(css.borderRightWidth)
      + cssPx(css.paddingLeft) + cssPx(css.paddingRight)) * scaleX;
    const contentHeight = rect.height - (cssPx(css.borderTopWidth) + cssPx(css.borderBottomWidth)
      + cssPx(css.paddingTop) + cssPx(css.paddingBottom)) * scaleY;
    if (contentWidth <= 0 || contentHeight <= 0) return;
    let renderedWidth = contentWidth;
    let renderedHeight = contentHeight;
    if (css.objectFit !== 'fill') {
      const fitX = contentWidth / el.naturalWidth;
      const fitY = contentHeight / el.naturalHeight;
      const contain = Math.min(fitX, fitY);
      const fit = css.objectFit === 'cover' ? Math.max(fitX, fitY)
        : css.objectFit === 'none' ? 1 : css.objectFit === 'scale-down' ? Math.min(1, contain) : contain;
      renderedWidth = el.naturalWidth * fit;
      renderedHeight = el.naturalHeight * fit;
    }
    measureRaster(el, source, renderedWidth, renderedHeight, css.objectFit);
  }

  // CSS may put gradients and raster URLs in the same background. Split only
  // between layers, not within a gradient or a quoted URL.
  function layers(list: string) {
    const parts: string[] = [];
    let start = 0;
    let depth = 0;
    let quote = '';
    for (let i = 0; i < list.length; i++) {
      const char = list[i];
      if (char === '\\') i++;
      else if (quote) {
        if (char === quote) quote = '';
      } else if (char === '"' || char === "'") quote = char;
      else if (char === '(') depth++;
      else if (char === ')') depth--;
      else if (char === ',' && depth === 0) {
        parts.push(list.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(list.slice(start).trim());
    return parts;
  }
  async function rasterBackground(el: HTMLElement, css: CSSStyleDeclaration) {
    const sizes = layers(css.backgroundSize);
    const origins = layers(css.backgroundOrigin);
    const attachments = layers(css.backgroundAttachment);
    const rect = box(el);
    if (!rect.width || !rect.height) return;
    const length = (value: string, total: number) => {
      if (value.endsWith('%')) return total * parseFloat(value) / 100;
      return value.endsWith('px') ? cssPx(value) : null;
    };
    await Promise.all(layers(css.backgroundImage).map(async (layer, index) => {
      const match = /^url\(["']?(.*?)["']?\)$/.exec(layer);
      if (!match) {
        if (layer.includes('url(')) add('image-density-review', 'low', el, 'Cần đo riêng lớp nền dùng image-set hoặc ảnh pha trộn.');
        return;
      }
      const url = new URL(match[1], location.href);
      if (isVector(url)) return;
      const source = isLocal(url) ? await sourcePixels(url) : undefined;
      if (!source) {
        add('image-density-review', 'low', el, `Cần đo pixel của ảnh nền ở lớp ${index + 1}.`);
        return;
      }
      const origin = origins[index % origins.length];
      const fixed = attachments[index % attachments.length] === 'fixed';
      const scaleX = rect.width / (el.offsetWidth || rect.width);
      const scaleY = rect.height / (el.offsetHeight || rect.height);
      const paddingX = cssPx(css.paddingLeft) + cssPx(css.paddingRight);
      const paddingY = cssPx(css.paddingTop) + cssPx(css.paddingBottom);
      const baseWidth = fixed ? documentWidth : origin === 'border-box' ? el.offsetWidth
        : el.clientWidth - (origin === 'content-box' ? paddingX : 0);
      const baseHeight = fixed ? innerHeight : origin === 'border-box' ? el.offsetHeight
        : el.clientHeight - (origin === 'content-box' ? paddingY : 0);
      const size = sizes[index % sizes.length];
      if (size === 'cover' || size === 'contain') {
        const fit = Math[size === 'cover' ? 'max' : 'min'](baseWidth / source.width, baseHeight / source.height);
        measureRaster(el, source, source.width * fit * scaleX, source.height * fit * scaleY, `nền ${size}`);
        return;
      }
      const [widthValue, heightValue = 'auto'] = size.split(/\s+/);
      const w = length(widthValue, baseWidth);
      const h = length(heightValue, baseHeight);
      if ((w === null && widthValue !== 'auto') || (h === null && heightValue !== 'auto')) {
        add('image-density-review', 'low', el, `Cần đo ảnh nền có background-size ${size}.`);
        return;
      }
      const tileWidth = w ?? (h === null ? source.width : h * source.width / source.height);
      const tileHeight = h ?? (w === null ? source.height : w * source.height / source.width);
      measureRaster(el, source, tileWidth * scaleX, tileHeight * scaleY, `nền ${size}`);
    }));
  }

  const pending: Promise<void>[] = [];
  for (const el of nodes) {
    const css = style(el);
    layoutSpacing(el, css);
    textClipping(el);
    if (touch) touchTarget(el);
    if (el instanceof HTMLImageElement) pending.push(rasterImage(el, css));
    if (css.backgroundImage.includes('url(')) pending.push(rasterBackground(el, css));
  }
  await Promise.all(pending);
  return { viewport, findings, imagesMeasured, lazyImagesPending };
}
