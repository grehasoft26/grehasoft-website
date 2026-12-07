import { isPlainObject, type JsonLdDocument, type JsonLdNode } from './serialize';

/** The `@type` of a node as a list (`"Service"` and `["Service"]` both give `["Service"]`). */
export const typesOf = (node: JsonLdNode): string[] =>
  ([] as unknown[]).concat(node['@type'] ?? []).filter((t): t is string => typeof t === 'string');

export const hasType = (node: JsonLdNode, type: string) => typesOf(node).includes(type);

/** The top-level nodes of a document: each object, or each object in its `@graph`. */
export function graphNodes(doc: JsonLdDocument | null | undefined): JsonLdNode[] {
  if (!doc) return [];
  return ([] as JsonLdNode[]).concat(doc).flatMap((item) => {
    const graph = Array.isArray(item['@graph']) ? item['@graph'].filter(isPlainObject) : [];
    return '@type' in item ? [item, ...graph] : graph;
  });
}

/**
 * Maps every top-level node of a document (objects and `@graph` members). Returning null removes the node; a
 * container whose `@graph` ends up empty is removed, and the whole document becomes null when nothing is left.
 * Non-object `@graph` entries and the container's own keys (`@context` …) are kept as they are.
 */
export function mapGraphNodes(
  doc: JsonLdDocument | null,
  fn: (node: JsonLdNode) => JsonLdNode | null,
): JsonLdDocument | null {
  if (!doc) return null;

  const mapItem = (item: JsonLdNode): JsonLdNode | null => {
    if (!Array.isArray(item['@graph'])) return fn(item);
    const graph = item['@graph']
      .map((member) => (isPlainObject(member) ? fn(member) : member))
      .filter((member) => member !== null);
    if (graph.length === 0) {
      if (!('@type' in item)) return null;
      const { '@graph': _graph, ...rest } = item;
      return fn(rest);
    }
    return { ...item, '@graph': graph };
  };

  if (Array.isArray(doc)) {
    const items = doc.map(mapItem).filter((item): item is JsonLdNode => item !== null);
    return items.length ? items : null;
  }
  return mapItem(doc);
}

/** Deep structural equality for JSON values. */
export function jsonEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => jsonEqual(v, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => k in b && jsonEqual(a[k], b[k]));
  }
  return false;
}
