/**
 * Advanced Console Logger Utility
 * Provides structured logging with levels, timestamps, and performance monitoring
 */

const Logger = (() => {
  // Configuration
  const config = {
    enabled: true,
    minLevel: 'debug', // debug, info, warn, error
    showTimestamp: true,
    showPerformance: true,
    colors: {
      debug: '#6c757d',
      info: '#0dcaf0',
      success: '#28a745',
      warn: '#ffc107',
      error: '#dc3545',
      perf: '#9c27b0'
    }
  };

  // Log levels
  const levels = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3
  };

  // Performance tracking
  const performanceData = {
    apiCalls: [],
    domUpdates: [],
    localStorage: [],
    calculations: []
  };

  // Statistics
  const stats = {
    totalLogs: 0,
    errorCount: 0,
    warnCount: 0,
    apiCallCount: 0,
    cacheHits: 0,
    cacheMisses: 0
  };

  /**
   * Get formatted timestamp
   */
  const getTimestamp = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  };

  /**
   * Check if log level should be displayed
   */
  const shouldLog = (level) => {
    if (!config.enabled) return false;
    return levels[level] >= levels[config.minLevel];
  };

  /**
   * Format log message with metadata
   */
  const formatMessage = (level, message, data) => {
    const parts = [];

    if (config.showTimestamp) {
      parts.push(`[${getTimestamp()}]`);
    }

    parts.push(`[${level.toUpperCase()}]`);
    parts.push(message);

    return parts.join(' ');
  };

  /**
   * Base logging function
   */
  const log = (level, emoji, message, data = null, color = null) => {
    if (!shouldLog(level)) return;

    stats.totalLogs++;
    if (level === 'error') stats.errorCount++;
    if (level === 'warn') stats.warnCount++;

    const formattedMessage = formatMessage(level, message, data);
    const logColor = color || config.colors[level] || '#000';

    console.log(
      `%c${emoji} ${formattedMessage}`,
      `color: ${logColor}; font-weight: bold;`,
      data || ''
    );
  };

  /**
   * Public logging methods
   */
  return {
    // Basic logging
    debug: (message, data = null) => {
      log('debug', '🔍', message, data);
    },

    info: (message, data = null) => {
      log('info', 'ℹ️', message, data);
    },

    success: (message, data = null) => {
      log('info', '✅', message, data, config.colors.success);
    },

    warn: (message, data = null) => {
      log('warn', '⚠️', message, data);
    },

    error: (message, data = null) => {
      log('error', '❌', message, data);
    },

    // Specialized logging
    api: (action, details = null) => {
      stats.apiCallCount++;
      log('info', '🌐', `API: ${action}`, details, config.colors.info);
    },

    cache: (hit, details = null) => {
      if (hit) {
        stats.cacheHits++;
        log('debug', '💾', `Cache HIT: ${details}`, null, config.colors.success);
      } else {
        stats.cacheMisses++;
        log('debug', '🔄', `Cache MISS: ${details}`, null, config.colors.warn);
      }
    },

    storage: (action, key, size = null) => {
      const sizeInfo = size ? ` (${size} bytes)` : '';
      log('debug', '💿', `localStorage ${action}: ${key}${sizeInfo}`, null);
      performanceData.localStorage.push({
        timestamp: Date.now(),
        action,
        key,
        size
      });
    },

    dom: (action, details = null) => {
      log('debug', '🎨', `DOM: ${action}`, details);
      performanceData.domUpdates.push({
        timestamp: Date.now(),
        action,
        details
      });
    },

    user: (action, details = null) => {
      log('info', '👤', `User: ${action}`, details, '#e91e63');
    },

    // Performance monitoring
    perf: {
      start: (label) => {
        performance.mark(`${label}-start`);
        log('debug', '⏱️', `Performance: ${label} started`, null, config.colors.perf);
      },

      end: (label, logResult = true) => {
        try {
          performance.mark(`${label}-end`);
          performance.measure(label, `${label}-start`, `${label}-end`);

          const measure = performance.getEntriesByName(label)[0];
          const duration = measure.duration.toFixed(2);

          if (logResult) {
            log('info', '⏱️', `Performance: ${label} completed in ${duration}ms`, null, config.colors.perf);
          }

          // Store performance data
          const category = label.includes('api') ? 'apiCalls' :
                          label.includes('dom') ? 'domUpdates' :
                          label.includes('calc') ? 'calculations' :
                          'other';

          if (performanceData[category]) {
            performanceData[category].push({
              label,
              duration: parseFloat(duration),
              timestamp: Date.now()
            });
          }

          // Cleanup
          performance.clearMarks(`${label}-start`);
          performance.clearMarks(`${label}-end`);
          performance.clearMeasures(label);

          return duration;
        } catch (error) {
          log('warn', '⚠️', `Performance: Could not measure ${label}`, error.message);
        }
      }
    },

    // Group logging
    group: (title) => {
      console.group(`📦 ${title}`);
    },

    groupEnd: () => {
      console.groupEnd();
    },

    // Table logging for structured data
    table: (data, title = null) => {
      if (title) {
        log('info', '📊', title, null);
      }
      console.table(data);
    },

    // Statistics and monitoring
    getStats: () => {
      return { ...stats };
    },

    getPerformanceData: () => {
      return { ...performanceData };
    },

    showStats: () => {
      console.group('📊 Logger Statistics');
      console.table({
        'Total Logs': stats.totalLogs,
        'Errors': stats.errorCount,
        'Warnings': stats.warnCount,
        'API Calls': stats.apiCallCount,
        'Cache Hits': stats.cacheHits,
        'Cache Misses': stats.cacheMisses,
        'Cache Hit Rate': stats.apiCallCount > 0
          ? `${((stats.cacheHits / (stats.cacheHits + stats.cacheMisses)) * 100).toFixed(1)}%`
          : 'N/A'
      });
      console.groupEnd();
    },

    showPerformance: () => {
      console.group('⚡ Performance Summary');

      Object.entries(performanceData).forEach(([category, data]) => {
        if (data.length > 0) {
          const avg = data.reduce((sum, item) => sum + (item.duration || 0), 0) / data.length;
          const max = Math.max(...data.map(item => item.duration || 0));
          const min = Math.min(...data.map(item => item.duration || 0));

          console.log(`\n${category.toUpperCase()}:`);
          console.table({
            'Count': data.length,
            'Average (ms)': avg.toFixed(2),
            'Min (ms)': min.toFixed(2),
            'Max (ms)': max.toFixed(2)
          });
        }
      });

      console.groupEnd();
    },

    // Get localStorage size
    getLocalStorageSize: () => {
      let total = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          total += localStorage[key].length + key.length;
        }
      }
      return total;
    },

    showLocalStorageInfo: () => {
      const size = Logger.getLocalStorageSize();
      const quota = 5 * 1024 * 1024; // 5MB typical quota
      const percentage = ((size / quota) * 100).toFixed(2);

      console.group('💿 localStorage Info');
      console.table({
        'Used (bytes)': size.toLocaleString(),
        'Used (KB)': (size / 1024).toFixed(2),
        'Quota (MB)': '~5',
        'Usage': `${percentage}%`
      });

      // Show all keys
      const keys = Object.keys(localStorage);
      if (keys.length > 0) {
        console.log('\nStored Keys:');
        keys.forEach(key => {
          const itemSize = localStorage[key].length;
          console.log(`  ${key}: ${itemSize} bytes`);
        });
      }

      console.groupEnd();
    },

    // Dashboard - show all monitoring info
    dashboard: () => {
      console.clear();
      console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #4a90e2');
      console.log('%c  🚀 CRYPTOCURRENCY PORTFOLIO TRACKER - MONITORING DASHBOARD', 'color: #4a90e2; font-size: 16px; font-weight: bold;');
      console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #4a90e2');
      console.log('');

      Logger.showStats();
      console.log('');
      Logger.showPerformance();
      console.log('');
      Logger.showLocalStorageInfo();
      console.log('');

      console.log('%c💡 TIP: Use Logger.help() to see available commands', 'color: #ffc107; font-style: italic;');
      console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #4a90e2');
    },

    // Help - show available commands
    help: () => {
      console.group('📖 Logger Commands');
      console.log('%cBasic Logging:', 'font-weight: bold; text-decoration: underline;');
      console.log('  Logger.debug(message, data)   - Debug information');
      console.log('  Logger.info(message, data)    - General information');
      console.log('  Logger.success(message, data) - Success messages');
      console.log('  Logger.warn(message, data)    - Warnings');
      console.log('  Logger.error(message, data)   - Errors');
      console.log('');
      console.log('%cSpecialized Logging:', 'font-weight: bold; text-decoration: underline;');
      console.log('  Logger.api(action, details)   - API calls');
      console.log('  Logger.cache(hit, details)    - Cache hits/misses');
      console.log('  Logger.storage(action, key)   - localStorage operations');
      console.log('  Logger.dom(action, details)   - DOM updates');
      console.log('  Logger.user(action, details)  - User interactions');
      console.log('');
      console.log('%cPerformance:', 'font-weight: bold; text-decoration: underline;');
      console.log('  Logger.perf.start(label)      - Start performance timer');
      console.log('  Logger.perf.end(label)        - End performance timer');
      console.log('');
      console.log('%cMonitoring:', 'font-weight: bold; text-decoration: underline;');
      console.log('  Logger.showStats()            - Show logging statistics');
      console.log('  Logger.showPerformance()      - Show performance data');
      console.log('  Logger.showLocalStorageInfo() - Show localStorage usage');
      console.log('  Logger.dashboard()            - Show full dashboard');
      console.log('');
      console.log('%cUtilities:', 'font-weight: bold; text-decoration: underline;');
      console.log('  Logger.group(title)           - Start log group');
      console.log('  Logger.groupEnd()             - End log group');
      console.log('  Logger.table(data, title)     - Display data as table');
      console.log('  Logger.help()                 - Show this help');
      console.groupEnd();
    },

    // Configuration
    setLevel: (level) => {
      if (levels[level] !== undefined) {
        config.minLevel = level;
        log('info', '⚙️', `Log level set to: ${level}`, null);
      }
    },

    enable: () => {
      config.enabled = true;
      console.log('✅ Logger enabled');
    },

    disable: () => {
      config.enabled = false;
      console.log('🔇 Logger disabled');
    }
  };
})();

// Make Logger available globally
if (typeof window !== 'undefined') {
  window.Logger = Logger;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Logger;
}
