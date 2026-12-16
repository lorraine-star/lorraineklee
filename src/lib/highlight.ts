/**
 * Pulls one or more phrases out of a testimonial so the strongest few words
 * carry a yellow marker swipe (see `mark` in src/styles/editorial/tokens.css).
 *
 * Each phrase is matched against the quote instead of being stored as its own
 * piece of copy, so an editor cannot put emphasis on words the person never
 * said. A phrase that does not appear in the quote is ignored rather than
 * raising, because the quote matters more than the emphasis.
 */
const escapeHtml = (s: string): string =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Curly and straight quotes and apostrophes are mixed freely when testimonials
// are pasted in, so both sides are flattened before matching.
const normalise = (s: string): string =>
	s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

export const markQuote = (
	quote: string,
	highlight?: string | null | readonly (string | null | undefined)[]
): string => {
	const phrases = (Array.isArray(highlight) ? highlight : [highlight])
		.map((p) => (p ?? '').trim())
		.filter(Boolean) as string[];
	if (phrases.length === 0) return escapeHtml(quote);

	const haystack = normalise(quote).toLowerCase();

	// Longest first, so a phrase that contains another does not get split by it.
	// Each span is recorded, then overlaps are dropped — a quote that lists the
	// same words twice would otherwise produce nested <mark> elements.
	const spans: { start: number; end: number }[] = [];
	for (const phrase of [...phrases].sort((a, b) => b.length - a.length)) {
		const at = haystack.indexOf(normalise(phrase).toLowerCase());
		if (at < 0) continue;
		const span = { start: at, end: at + phrase.length };
		if (spans.some((s) => span.start < s.end && s.start < span.end)) continue;
		spans.push(span);
	}
	if (spans.length === 0) return escapeHtml(quote);

	spans.sort((a, b) => a.start - b.start);
	let out = '';
	let cursor = 0;
	for (const { start, end } of spans) {
		out += escapeHtml(quote.slice(cursor, start));
		out += '<mark>' + escapeHtml(quote.slice(start, end)) + '</mark>';
		cursor = end;
	}
	return out + escapeHtml(quote.slice(cursor));
};

/** React flavour: the same split, returned as nodes instead of a string. */
export const splitQuote = (
	quote: string,
	highlight?: string | null
): { before: string; mark: string; after: string } => {
	const phrase = (highlight ?? '').trim();
	if (!phrase) return { before: quote, mark: '', after: '' };
	const at = normalise(quote)
		.toLowerCase()
		.indexOf(normalise(phrase).toLowerCase());
	if (at < 0) return { before: quote, mark: '', after: '' };
	return {
		before: quote.slice(0, at),
		mark: quote.slice(at, at + phrase.length),
		after: quote.slice(at + phrase.length),
	};
};
