export type MessageValues = { name: string; code: string; price: string; size?: string; colour?: string };

/** Fills in a template from the admin page. The values are used exactly as written. */
export function buildOrderMessage(template: string, values: MessageValues): string {
  const get = (key: string) => (Object.hasOwn(values, key) ? values[key as keyof MessageValues] ?? '' : '');
  return template
    .split(/\r?\n/)
    .map((line) => {
      // Drop a part such as "Size: {size}" when the product has no size.
      const kept = line.split(' | ').filter((part) =>
        [...part.matchAll(/\{(\w+)\}/g)].every((match) => get(match[1]) !== ''));
      return kept.length === 0 ? null : kept.join(' | ');
    })
    .filter((line): line is string => line !== null)
    .join('\n')
    .replace(/\{(\w+)\}/g, (_, key: string) => get(key));
}
