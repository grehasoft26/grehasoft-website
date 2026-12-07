/**
 * JSON-LD parsing and serialization shared by every page.
 *
 * ACF `schema_json` is free text typed into WordPress, so it is parsed and checked here before it reaches a
 * `<script type="application/ld+json">` tag: malformed or non-schema values are logged and not rendered, and every
 * value is re-serialized with the characters that could end the script tag escaped.
 */

/** One JSON-LD object (a node, or a container with `@graph`). */
export type JsonLdNode = Record<string, unknown>;
/** What one JSON-LD script tag holds: an object, or an array of objects. */
export type JsonLdDocument = JsonLdNode | JsonLdNode[];

export const isPlainObject = (value: unknown): value is JsonLdNode =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A schema object: has an `@type`, or is a container with an `@graph` array. */
const isSchemaObject = (value: unknown): value is JsonLdNode =>
  isPlainObject(value) && ('@type' in value || Array.isArray(value['@graph']));

/** True for a JSON-LD object, or a non-empty array of them. */
export function isJsonLdDocument(value: unknown): value is JsonLdDocument {
  if (Array.isArray(value)) return value.length > 0 && value.every(isSchemaObject);
  return isSchemaObject(value);
}

/**
 * Parses JSON-LD from ACF (a JSON string) or an already-parsed value.
 *
 * Returns null, without throwing, for null, empty, malformed or non-schema input; anything other than null/empty is
 * logged with `source` so a broken CMS field is visible in the server log instead of breaking the page. A valid value
 * is returned unchanged (a deep copy), so every stored property and value is kept.
 */
export function parseJsonLd(input: unknown, source = 'JSON-LD'): JsonLdDocument | null {
  if (input === null || input === undefined || input === false) return null;

  let value: unknown;
  if (typeof input === 'string') {
    const text = input.replace(/^﻿/, '').trim();
    if (!text) return null;
    try {
      value = JSON.parse(text);
    } catch (error) {
      console.warn(`[schema] ${source}: schema JSON is not valid JSON and was not rendered (${(error as Error).message}).`);
      return null;
    }
  } else if (typeof input === 'object') {
    try {
      value = JSON.parse(JSON.stringify(input));
    } catch {
      console.warn(`[schema] ${source}: schema value could not be copied and was not rendered.`);
      return null;
    }
  } else {
    console.warn(`[schema] ${source}: expected a JSON string or object, got ${typeof input}; not rendered.`);
    return null;
  }

  if (!isJsonLdDocument(value)) {
    console.warn(`[schema] ${source}: schema JSON has no "@type" or "@graph" object; not rendered.`);
    return null;
  }
  return value;
}

/**
 * Serializes JSON-LD for a script tag. `<`, `>` and `&` are written as unicode escapes, so no value can close the
 * script tag (`</script>`) or open a comment, and U+2028/U+2029 are escaped as well. The JSON value is unchanged.
 */
export function serializeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
