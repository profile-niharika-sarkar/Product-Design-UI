/**
 * Runs in the page. Redraws an element as SVG made of plain shapes and real text, which Figma opens as
 * editable layers. Covers what these screens use: fills, straight gradients, borders, radii, icons, text and clipping.
 */
export function toSvg(target) {
  const origin = target.getBoundingClientRect();
  const defs = [];
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = (value) => String(Math.round(value * 100) / 100);

  const paint = (attribute, colour) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    if (!a) return '';
    const hex = `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
    return ` ${attribute}="${hex}"${a < 255 ? ` ${attribute}-opacity="${n(a / 255)}"` : ''}`;
  };

  const family = (style) => escape(style.fontFamily.split(',')[0].replace(/['"]/g, '').replace(' Variable', ''));
  const font = (style) =>
    `font-family="${family(style)}" font-size="${parseFloat(style.fontSize)}" font-weight="${style.fontWeight}"${style.letterSpacing === 'normal' ? '' : ` letter-spacing="${n(parseFloat(style.letterSpacing))}"`}${paint('fill', style.color)}`;
  const ascent = (style) => {
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return pen.measureText('x').fontBoundingBoxAscent;
  };

  const text = (node) => {
    const style = getComputedStyle(node.parentElement);
    const lines = [];
    const range = document.createRange();
    for (let i = 0; i < node.data.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (!box || !box.width) continue;
      const last = lines.at(-1);
      if (last && Math.abs(last.top - box.top) < 2) last.text += node.data[i];
      else lines.push({ top: box.top, left: box.left, text: node.data[i] });
    }
    const capital = style.textTransform === 'capitalize' || getComputedStyle(node.parentElement, '::first-letter').textTransform === 'uppercase';
    if (capital && lines[0] && !node.previousSibling) lines[0].text = lines[0].text[0].toUpperCase() + lines[0].text.slice(1);
    return lines
      .filter((line) => line.text.trim())
      .map((line) => `<text xml:space="preserve" x="${n(line.left - origin.left)}" y="${n(line.top - origin.top + ascent(style))}" ${font(style)}>${escape(line.text.trimEnd())}</text>`)
      .join('');
  };

  const box = (style, r) => {
    const x = r.left - origin.left;
    const y = r.top - origin.top;
    const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
    const rect = (inset, attributes) =>
      `<rect x="${n(x + inset)}" y="${n(y + inset)}" width="${n(r.width - inset * 2)}" height="${n(r.height - inset * 2)}"${radius ? ` rx="${n(Math.max(radius - inset, 0))}"` : ''}${attributes}/>`;
    let out = '';
    const fill = paint('fill', style.backgroundColor);
    if (fill) out += rect(0, fill);
    const [, stops] = style.backgroundImage.match(/^linear-gradient\((.*)\)$/) ?? [];
    if (stops) {
      const parts = stops.split(/,(?![^(]*\))/).map((part) => part.trim());
      const down = !/deg|^to /.test(parts[0]);
      const colours = down ? parts : parts.slice(1);
      const across = /right|90deg/.test(parts[0]);
      const id = `fill-${defs.length}`;
      defs.push(
        `<linearGradient id="${id}" x1="0" y1="0" x2="${down ? 0 : 1}" y2="${across ? 0 : 1}">${colours
          .map((part, i) => {
            const at = part.match(/\s([\d.]+)%$/);
            const colour = part.replace(/\s[\d.]+%$/, '');
            return `<stop offset="${at ? n(at[1] / 100) : n(i / (colours.length - 1))}"${paint('stop-color', colour).replace('stop-color-opacity', 'stop-opacity') || ' stop-opacity="0"'}/>`;
          })
          .join('')}</linearGradient>`,
      );
      out += rect(0, ` fill="url(#${id})"`);
    }
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((side) => [parseFloat(style[`border${side}Width`]), style[`border${side}Color`]]);
    if (sides.every(([width, colour]) => width && width === sides[0][0] && colour === sides[0][1])) {
      const [width, colour] = sides[0];
      const stroke = paint('stroke', colour);
      if (stroke) out += rect(width / 2, ` fill="none"${stroke} stroke-width="${width}"`);
    } else {
      const ends = [
        [x, y, r.width, sides[0][0]],
        [x + r.width - sides[1][0], y, sides[1][0], r.height],
        [x, y + r.height - sides[2][0], r.width, sides[2][0]],
        [x, y, sides[3][0], r.height],
      ];
      sides.forEach(([width, colour], i) => {
        const edge = width && paint('fill', colour);
        if (edge) out += `<rect x="${n(ends[i][0])}" y="${n(ends[i][1])}" width="${n(ends[i][2])}" height="${n(ends[i][3])}"${edge}/>`;
      });
    }
    return out;
  };

  const shapes = ['d', 'x', 'y', 'dx', 'dy', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'points', 'transform', 'offset', 'gradientUnits', 'fill-rule', 'clip-rule', 'text-anchor'];
  const graphic = (svg, r) => {
    const id = (value) => value.replace(/[^\w-]/g, '_');
    const copy = (node) => {
      if (node.nodeType !== 1) return node.nodeType === 3 ? escape(node.data) : '';
      const tag = node.tagName;
      if (tag === 'clipPath' || tag === 'title' || tag === 'desc') return '';
      const style = getComputedStyle(node);
      if (style.display === 'none' && !/^(defs|linearGradient|stop)$/.test(tag)) return '';
      let attributes = node.id && /Gradient/.test(tag) ? ` id="${id(node.id)}"` : '';
      for (const name of shapes) if (node.hasAttribute(name)) attributes += ` ${name}="${escape(node.getAttribute(name))}"`;
      if (tag === 'stop') attributes += paint('stop-color', style.stopColor);
      else if (!/^(g|defs|linearGradient)$/.test(tag)) {
        const fill = style.fill.match(/url\("?#(.*?)"?\)/);
        attributes += fill ? ` fill="url(#${id(fill[1])})"` : style.fill === 'none' ? ' fill="none"' : paint('fill', style.fill) || ' fill="none"';
        if (style.stroke !== 'none') attributes += `${/url\(/.test(style.stroke) ? ` stroke="url(#${id(style.stroke.match(/#(.*?)"?\)/)[1])})"` : paint('stroke', style.stroke)} stroke-width="${parseFloat(style.strokeWidth)}" stroke-linecap="${style.strokeLinecap}" stroke-linejoin="${style.strokeLinejoin}"`;
        if (style.opacity !== '1') attributes += ` opacity="${style.opacity}"`;
        if (style.strokeDasharray !== 'none' && !node.hasAttribute('pathLength')) attributes += ` stroke-dasharray="${style.strokeDasharray.replace(/px/g, '')}"`;
        if (tag === 'text' || tag === 'tspan') attributes += ` font-family="${family(style)}" font-size="${parseFloat(style.fontSize)}" font-weight="${style.fontWeight}"`;
      }
      return `<${tag}${attributes}>${[...node.childNodes].map(copy).join('')}</${tag}>`;
    };
    const view = svg.viewBox.baseVal;
    const scale = view?.width ? Math.min(r.width / view.width, r.height / view.height) : 1;
    return `<g transform="translate(${n(r.left - origin.left + (view?.width ? (r.width - view.width * scale) / 2 : 0))} ${n(r.top - origin.top + (view?.height ? (r.height - view.height * scale) / 2 : 0))}) scale(${n(scale * 100) / 100}) translate(${-(view?.x ?? 0)} ${-(view?.y ?? 0)})">${[...svg.childNodes].map(copy).join('')}</g>`;
  };

  const walk = (element) => {
    const style = getComputedStyle(element);
    const r = element.getBoundingClientRect();
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0' || !(element.checkVisibility() || style.display === 'contents')) return '';
    if (style.display !== 'contents' && (r.width <= 1 || r.height <= 1) && style.position === 'absolute') return ''; // For screen readers only.
    if (r.bottom < origin.top || r.top > origin.bottom) return '';
    if (element.tagName === 'svg') return graphic(element, r);

    let inside = box(style, r);
    if (/^(INPUT|TEXTAREA)$/.test(element.tagName)) {
      const value = element.value || element.placeholder;
      const faint = !element.value && paint('fill', getComputedStyle(element, '::placeholder').color);
      const left = r.left - origin.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
      const size = parseFloat(style.fontSize);
      if (value) inside += `<text x="${n(left)}" y="${n(r.top - origin.top + Math.min(r.height / 2, 28) + size * 0.36)}" ${font(style).replace(/ fill=".*$/, '')}${faint || paint('fill', style.color)}>${escape(value)}</text>`;
    } else for (const child of element.childNodes) inside += child.nodeType === 3 ? text(child) : child.nodeType === 1 ? walk(child) : '';
    if (!inside) return '';

    const clips = /hidden|auto|scroll|clip/.test(style.overflowX + style.overflowY) && (element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1);
    if (clips) {
      const id = `clip-${defs.length}`;
      defs.push(`<clipPath id="${id}"><rect x="${n(r.left - origin.left)}" y="${n(r.top - origin.top)}" width="${n(r.width)}" height="${n(r.height)}"/></clipPath>`);
      inside = `<g clip-path="url(#${id})">${inside}</g>`;
    }
    const name = element.dataset.layer ?? element.getAttribute('aria-label') ?? (/^(SECTION|ARTICLE|HEADER|NAV|ASIDE|MAIN|FIGURE|UL|OL|BUTTON|A|LI|H[1-4])$/.test(element.tagName) ? element.innerText.split('\n')[0].slice(0, 40) || element.tagName.toLowerCase() : null);
    return name ? `<g id="${escape(name)}">${inside}</g>` : inside;
  };

  const body = walk(target);
  const size = `width="${n(origin.width)}" height="${n(origin.height)}"`;
  const ground = `<rect ${size}${paint('fill', getComputedStyle(document.body).backgroundColor)}/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="0 0 ${n(origin.width)} ${n(origin.height)}"><defs>${defs.join('')}</defs>${ground}${body}</svg>`;
}
