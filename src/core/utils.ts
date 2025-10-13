/**
 * Shared utility functions used across the extension.
 */

/**
 * Escapes HTML characters in a string to prevent XSS attacks.
 * @param text The string to escape.
 * @returns The escaped string.
 */
export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}