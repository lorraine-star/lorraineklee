import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config.ts';

export const reader = createReader(process.cwd(), keystaticConfig);

// Keystatic exposes markdoc content fields as an async function that resolves
// to the parsed AST. Resolve it and render to an HTML string for `set:html`.
export async function renderMarkdoc(field: unknown): Promise<string> {
  let value: unknown = field;
  if (typeof value === 'function') {
    value = await (value as () => Promise<unknown>)();
  }
  if (value && typeof value === 'object' && 'node' in value) {
    value = (value as { node: unknown }).node;
  }
  if (!value) return '';
  const input = value as Parameters<typeof Markdoc.transform>[0];
  return externalLinksToNewTab(
    Markdoc.renderers.html(Markdoc.transform(input))
  );
}

/**
 * Sends links to other sites to a new tab.
 *
 * Markdoc emits a bare <a href>, so an Amazon or YouTube link written in body
 * copy used to replace the page the reader was on. Links back to
 * lorraineklee.com, and anchors, mailto: and tel:, are left alone, as is any
 * anchor that already sets its own target.
 */
export function externalLinksToNewTab(html: string): string {
  return html.replace(/<a\s[^>]*>/g, (tag) => {
    if (/\starget=/.test(tag)) return tag;
    const href = tag.match(/\shref="([^"]*)"/)?.[1] ?? '';
    if (!/^https?:\/\//i.test(href)) return tag;
    if (/^https?:\/\/(www\.)?lorraineklee\.com/i.test(href)) return tag;
    return tag.replace(/>$/, ' target="_blank" rel="noopener noreferrer">');
  });
}
