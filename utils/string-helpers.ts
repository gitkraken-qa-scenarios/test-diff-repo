/**
 * Truncates a string to a maximum length and appends an ellipsis if needed.
 */
export function truncate(value: string, maxLength: number, ellipsis = '...'): string {
  if (value.length <= maxLength) return value;
  return value.slice(0, maxLength - ellipsis.length) + ellipsis;
}

/**
 * Converts a camelCase or PascalCase string to kebab-case.
 * Example: "myVariableName" -> "my-variable-name"
 */
export function toKebabCase(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Converts a kebab-case or snake_case string to camelCase.
 * Example: "my-variable-name" -> "myVariableName"
 */
export function toCamelCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_](.)/g, (_, char: string) => char.toUpperCase());
}

/**
 * Pads a string to a target length, aligning left or right.
 */
export function pad(
  value: string,
  targetLength: number,
  fillChar = ' ',
  align: 'left' | 'right' = 'right'
): string {
  if (value.length >= targetLength) return value;
  const padding = fillChar.repeat(targetLength - value.length);
  return align === 'right' ? padding + value : value + padding;
}

/**
 * Strips all whitespace from the start and end, and collapses internal
 * sequences of whitespace to a single space.
 */
export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/**
 * Generates a simple URL-safe slug from a display string.
 * Example: "Hello World! 123" -> "hello-world-123"
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Returns true if the string contains only ASCII-printable characters.
 */
export function isAsciiPrintable(value: string): boolean {
  return /^[\x20-\x7E]*$/.test(value);
}

/**
 * Masks all but the last N characters of a string with a fill character.
 * Useful for displaying partial secrets or card numbers.
 *
 * Example: maskSecret("4111111111111234", 4) -> "************1234"
 */
export function maskSecret(value: string, visibleSuffix = 4, mask = '*'): string {
  if (value.length <= visibleSuffix) return value;
  return mask.repeat(value.length - visibleSuffix) + value.slice(-visibleSuffix);
}
