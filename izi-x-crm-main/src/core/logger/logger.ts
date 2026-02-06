import { LogLevel } from './types';

/**
 * Logger service with colored console styling
 *
 * Features:
 * - Log levels (DEBUG, INFO, WARN, ERROR)
 * - Colored styling in browser console
 * - Context (component/service/feature)
 * - Timestamp
 * - Automatic disabling in production (via import.meta.env.DEV)
 */
class Logger {
  private readonly enabled: boolean;
  private currentLevel: LogLevel = LogLevel.DEBUG;

  /**
   * Styles for different log levels
   */
  private readonly styles = {
    debug: 'color: #9CA3AF; font-weight: normal;',
    info: 'color: #3B82F6; font-weight: bold;',
    warn: 'color: #F59E0B; font-weight: bold;',
    error: 'color: #EF4444; font-weight: bold;',
    timestamp: 'color: #10B981; font-weight: normal;',
    context: 'color: #6B7280; font-style: italic;',
    separator: 'color: #9CA3AF;',
  };

  /**
   * Icons for log levels
   */
  private readonly icons = {
    debug: '🐛',
    info: 'ℹ️',
    warn: '⚠️',
    error: '❌',
  };

  constructor() {
    this.enabled = import.meta.env.DEV;
  }

  /**
   * Log DEBUG level message
   * @param message - Message to log
   * @param context - Context (component/service/feature)
   * @param data - Additional data
   */
  debug(message: string, context?: string, ...data: unknown[]): void {
    if (!this.enabled || this.currentLevel > LogLevel.DEBUG) {
      return;
    }

    this.log(LogLevel.DEBUG, message, context, ...data);
  }

  /**
   * Log INFO level message
   * @param message - Message to log
   * @param context - Context (component/service/feature)
   * @param data - Additional data
   */
  info(message: string, context?: string, ...data: unknown[]): void {
    if (!this.enabled || this.currentLevel > LogLevel.INFO) {
      return;
    }

    this.log(LogLevel.INFO, message, context, ...data);
  }

  /**
   * Log WARN level message
   * @param message - Message to log
   * @param context - Context (component/service/feature)
   * @param data - Additional data
   */
  warn(message: string, context?: string, ...data: unknown[]): void {
    if (!this.enabled || this.currentLevel > LogLevel.WARN) {
      return;
    }

    this.log(LogLevel.WARN, message, context, ...data);
  }

  /**
   * Log ERROR level message
   * @param message - Message to log
   * @param context - Context (component/service/feature)
   * @param error - Error object (optional)
   * @param data - Additional data
   */
  error(message: string, context?: string, error?: Error, ...data: unknown[]): void {
    if (!this.enabled || this.currentLevel > LogLevel.ERROR) {
      return;
    }

    this.log(LogLevel.ERROR, message, context, error, ...data);
  }

  /**
   * Internal logging method with formatting
   * @param level - Log level
   * @param message - Message to log
   * @param context - Context (component/service/feature)
   * @param data - Additional data
   */
  private log(level: LogLevel, message: string, context?: string, ...data: unknown[]): void {
    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level] as keyof typeof this.icons;
    const icon = this.icons[levelName.toLowerCase() as keyof typeof this.icons];
    const style = this.styles[levelName.toLowerCase() as keyof typeof this.styles];

    // Build styled message
    const parts: string[] = [];
    const styles: string[] = [];

    // Icon and level
    parts.push(`%c${icon} [${levelName}]`);
    styles.push(style);

    // Timestamp
    parts.push(`%c${timestamp}`);
    styles.push(this.styles.timestamp);

    // Context (if provided)
    if (context) {
      parts.push(`%c[${context}]`);
      styles.push(this.styles.context);
    }

    // Separator
    parts.push(`%c→`);
    styles.push(this.styles.separator);

    // Message
    parts.push(`%c${message}`);
    styles.push(style);

    // Output to console with appropriate method
    const consoleMethod = this.getConsoleMethod(level);

    if (data.length > 0) {
      consoleMethod(parts.join(' '), ...styles, ...data);
    } else {
      consoleMethod(parts.join(' '), ...styles);
    }
  }

  /**
   * Get console method for log level
   * @param level - Log level
   * @returns Console method for corresponding level
   */
  private getConsoleMethod(level: LogLevel): typeof console.debug {
    switch (level) {
      case LogLevel.DEBUG:
        return console.debug;

      case LogLevel.INFO:
        return console.info;

      case LogLevel.WARN:
        return console.warn;

      case LogLevel.ERROR:
        return console.error;

      default:
        return console.log;
    }
  }
}

/**
 * Singleton logger instance
 * Use this throughout the application
 */
export const logger = new Logger();
