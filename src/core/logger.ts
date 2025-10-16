/**
 * Cassie Logger Utility
 *
 * Provides a standardized logger for all parts of the extension.
 */

export interface Logger {
  log(...args: any[]): void;
  warn(...args: any[]): void;
  error(...args: any[]): void;
}

/**
 * Creates a new logger instance with a specific context name.
 * @param context The context name to be prefixed to all log messages (e.g., 'Background', 'Popup', plugin ID).
 * @returns A logger object with log, warn, and error methods.
 */
export function createLogger(context: string): Logger {
  return {
    log: (...args: any[]) => console.log(`[Cassie:${context}]`, ...args),
    warn: (...args: any[]) => console.warn(`[Cassie:${context}]`, ...args),
    error: (...args: any[]) => console.error(`[Cassie:${context}]`, ...args),
  };
}