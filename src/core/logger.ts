/**
 * Cassie Logger - Provides consistent logging with filterable prefix
 *
 * Format: [cassie.{module|plugin.id}.{function}]
 * Example: [cassie.background.initialize]
 * Example: [cassie.plugin.green-border.initialize]
 *
 * Usage: In Chrome DevTools console, filter by "[cassie" to see only Cassie logs
 */

/**
 * Creates a prefixed logger for a specific module or plugin
 * @param context The context (e.g., "background", "content", "popup", or "plugin.{id}")
 */
function createLogger(context: string) {
  const makePrefix = (fn?: string) => {
    const parts = ['cassie', context];
    if (fn) parts.push(fn);
    return `[${parts.join('.')}]`;
  };

  return {
    log: (fn: string, ...args: any[]) => {
      console.log(makePrefix(fn), ...args);
    },

    info: (fn: string, ...args: any[]) => {
      console.info(makePrefix(fn), ...args);
    },

    warn: (fn: string, ...args: any[]) => {
      console.warn(makePrefix(fn), ...args);
    },

    error: (fn: string, ...args: any[]) => {
      console.error(makePrefix(fn), ...args);
    },

    debug: (fn: string, ...args: any[]) => {
      console.debug(makePrefix(fn), ...args);
    },

    group: (fn: string) => {
      console.group(makePrefix(fn));
    },

    groupEnd: () => {
      console.groupEnd();
    },
  };
}

// Export factory function for creating loggers
export { createLogger };
