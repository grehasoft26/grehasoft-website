/**
 * Dependency-free HTML sanitizer for WordPress / ACF WYSIWYG rich-text content.
 *
 * Strips dangerous elements (including their inner content), HTML comments, inline event handlers,
 * styles, and unsafe URL protocols (`javascript:`, `vbscript:`, `data:`), while preserving safe
 * semantic rich-text tags (paragraphs, headings, lists, links, emphasis, tables, blockquotes).
 */

const STRIP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'svg',
  'math',
  'template',
  'noscript',
  'meta',
  'link',
  'base',
]);

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'ins',
  'mark',
  'small',
  'sub',
  'sup',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'a',
  'span',
  'div',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'figure',
  'figcaption',
]);

const VOID_TAGS = new Set(['br', 'hr']);

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function isSafeHref(rawHref: string): boolean {
  const decoded = decodeEntities(rawHref).replace(/[\u0000-\u001F\u007F\s]+/g, '').trim();
  if (!decoded) return false;
  if (decoded.startsWith('/') || decoded.startsWith('#') || decoded.startsWith('?')) {
    return !decoded.startsWith('//');
  }
  const colonIdx = decoded.indexOf(':');
  if (colonIdx === -1) return true; // relative path without leading slash
  const protocol = decoded.slice(0, colonIdx + 1).toLowerCase();
  return protocol === 'http:' || protocol === 'https:' || protocol === 'mailto:' || protocol === 'tel:';
}

function sanitizeAnchorAttrs(rawAttrs: string): string {
  const attrRegex = /([a-z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi;
  let href: string | undefined;
  let title: string | undefined;
  let targetBlank = false;
  let rel: string | undefined;

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const name = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    if (name.startsWith('on')) continue;
    if (name === 'href' && isSafeHref(val)) {
      href = val;
    } else if (name === 'title' && val) {
      title = val;
    } else if (name === 'target' && val.toLowerCase() === '_blank') {
      targetBlank = true;
    } else if (name === 'rel' && val) {
      rel = val;
    }
  }

  const parts: string[] = [];
  if (href) parts.push(`href="${escapeAttr(href)}"`);
  if (title) parts.push(`title="${escapeAttr(title)}"`);
  if (targetBlank) {
    parts.push('target="_blank"');
    const tokens = new Set((rel || '').split(/\s+/).filter(Boolean).map((t) => t.toLowerCase()));
    tokens.add('noopener');
    tokens.add('noreferrer');
    parts.push(`rel="${escapeAttr(Array.from(tokens).join(' '))}"`);
  } else if (rel) {
    parts.push(`rel="${escapeAttr(rel)}"`);
  }
  return parts.length ? ` ${parts.join(' ')}` : '';
}

/** Sanitize WordPress / ACF WYSIWYG HTML before rendering via `dangerouslySetInnerHTML`. */
export function sanitizeRichTextHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';

  // 1. Remove HTML comments.
  let out = html.replace(/<!--[\s\S]*?-->/g, '');

  // 2. Remove dangerous elements together with their contents (paired and unclosed).
  for (const tag of STRIP_WITH_CONTENT) {
    const paired = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi');
    const unpaired = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi');
    out = out.replace(paired, '').replace(unpaired, '');
  }

  // 3. Filter remaining tags against the allowlist and scrub all attributes except safe <a> attrs.
  out = out.replace(/<(\/?)([a-z0-9-]+)([^>]*)>/gi, (_, closingSlash: string, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (closingSlash) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }
    if (VOID_TAGS.has(tag)) return `<${tag} />`;
    if (tag === 'a') return `<a${sanitizeAnchorAttrs(rawAttrs)}>`;
    return `<${tag}>`;
  });

  return out.trim();
}
