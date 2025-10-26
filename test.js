/**
 * Test Suite for Cryptocurrency Portfolio Tracker
 * Simple, dependency-free testing framework
 */

const TestRunner = (() => {
  const results = {
    passed: 0,
    failed: 0,
    skipped: 0,
    tests: []
  };

  let currentSuite = null;

  /**
   * Assertion helpers
   */
  const assert = {
    equals: (actual, expected, message = '') => {
      if (actual !== expected) {
        throw new Error(
          message || `Expected ${JSON.stringify(expected)} but got ${JSON.stringify(actual)}`
        );
      }
    },

    notEquals: (actual, expected, message = '') => {
      if (actual === expected) {
        throw new Error(
          message || `Expected values to be different, but both were ${JSON.stringify(actual)}`
        );
      }
    },

    isTrue: (value, message = '') => {
      if (value !== true) {
        throw new Error(message || `Expected true but got ${value}`);
      }
    },

    isFalse: (value, message = '') => {
      if (value !== false) {
        throw new Error(message || `Expected false but got ${value}`);
      }
    },

    isNull: (value, message = '') => {
      if (value !== null) {
        throw new Error(message || `Expected null but got ${value}`);
      }
    },

    isNotNull: (value, message = '') => {
      if (value === null) {
        throw new Error(message || 'Expected value to not be null');
      }
    },

    isDefined: (value, message = '') => {
      if (value === undefined) {
        throw new Error(message || 'Expected value to be defined');
      }
    },

    isUndefined: (value, message = '') => {
      if (value !== undefined) {
        throw new Error(message || `Expected undefined but got ${value}`);
      }
    },

    isType: (value, type, message = '') => {
      if (typeof value !== type) {
        throw new Error(
          message || `Expected type ${type} but got ${typeof value}`
        );
      }
    },

    isArray: (value, message = '') => {
      if (!Array.isArray(value)) {
        throw new Error(message || 'Expected an array');
      }
    },

    isObject: (value, message = '') => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error(message || 'Expected an object');
      }
    },

    includes: (array, value, message = '') => {
      if (!array.includes(value)) {
        throw new Error(
          message || `Expected array to include ${JSON.stringify(value)}`
        );
      }
    },

    hasProperty: (object, property, message = '') => {
      if (!object.hasOwnProperty(property)) {
        throw new Error(
          message || `Expected object to have property "${property}"`
        );
      }
    },

    throws: (fn, expectedError = null, message = '') => {
      let thrown = false;
      let error = null;

      try {
        fn();
      } catch (e) {
        thrown = true;
        error = e;
      }

      if (!thrown) {
        throw new Error(message || 'Expected function to throw an error');
      }

      if (expectedError && !(error instanceof expectedError)) {
        throw new Error(
          message || `Expected ${expectedError.name} but got ${error.constructor.name}`
        );
      }
    },

    doesNotThrow: (fn, message = '') => {
      try {
        fn();
      } catch (e) {
        throw new Error(message || `Expected function not to throw, but got: ${e.message}`);
      }
    }
  };

  /**
   * Run a single test
   */
  const test = (name, fn, skip = false) => {
    if (skip) {
      results.skipped++;
      results.tests.push({
        suite: currentSuite,
        name,
        status: 'skipped',
        error: null,
        duration: 0
      });
      console.log(`%c⊘ ${currentSuite ? currentSuite + ' > ' : ''}${name}`, 'color: #ffc107');
      return;
    }

    const startTime = performance.now();
    try {
      fn(assert);
      const duration = (performance.now() - startTime).toFixed(2);

      results.passed++;
      results.tests.push({
        suite: currentSuite,
        name,
        status: 'passed',
        error: null,
        duration: parseFloat(duration)
      });

      console.log(
        `%c✓ ${currentSuite ? currentSuite + ' > ' : ''}${name}`,
        'color: #28a745; font-weight: bold',
        `(${duration}ms)`
      );
    } catch (error) {
      const duration = (performance.now() - startTime).toFixed(2);

      results.failed++;
      results.tests.push({
        suite: currentSuite,
        name,
        status: 'failed',
        error: error.message,
        duration: parseFloat(duration)
      });

      console.log(
        `%c✗ ${currentSuite ? currentSuite + ' > ' : ''}${name}`,
        'color: #dc3545; font-weight: bold',
        `(${duration}ms)`
      );
      console.error(`  Error: ${error.message}`);
      console.error(error.stack);
    }
  };

  /**
   * Group tests into a suite
   */
  const suite = (name, fn) => {
    console.log(`\n%c▸ ${name}`, 'color: #4a90e2; font-size: 14px; font-weight: bold');
    currentSuite = name;
    fn();
    currentSuite = null;
  };

  /**
   * Show test results summary
   */
  const showResults = () => {
    const total = results.passed + results.failed + results.skipped;
    const passRate = total > 0 ? ((results.passed / total) * 100).toFixed(1) : 0;

    console.log('\n' + '='.repeat(60));
    console.log('%c TEST RESULTS', 'font-size: 16px; font-weight: bold');
    console.log('='.repeat(60));

    console.table({
      'Total Tests': total,
      'Passed': `${results.passed} (${passRate}%)`,
      'Failed': results.failed,
      'Skipped': results.skipped
    });

    if (results.failed > 0) {
      console.log('\n%c FAILED TESTS:', 'color: #dc3545; font-weight: bold');
      results.tests
        .filter(t => t.status === 'failed')
        .forEach(t => {
          console.log(`  ✗ ${t.suite ? t.suite + ' > ' : ''}${t.name}`);
          console.log(`    ${t.error}`);
        });
    }

    // Performance summary
    const avgDuration = results.tests.reduce((sum, t) => sum + t.duration, 0) / total;
    console.log(`\n⏱️  Average test duration: ${avgDuration.toFixed(2)}ms`);

    return results;
  };

  /**
   * Clear results
   */
  const reset = () => {
    results.passed = 0;
    results.failed = 0;
    results.skipped = 0;
    results.tests = [];
  };

  return {
    test,
    suite,
    showResults,
    reset,
    assert,
    getResults: () => ({ ...results })
  };
})();

// =============================================================================
// UTILITY FUNCTION TESTS
// =============================================================================

TestRunner.suite('Utility Functions', () => {
  TestRunner.test('formatUSD formats currency correctly', (assert) => {
    assert.equals(formatUSD(1234.56), '$1,234.56');
    assert.equals(formatUSD(0), '$0.00');
    assert.equals(formatUSD(1000000), '$1,000,000.00');
  });

  TestRunner.test('formatCrypto formats with correct precision', (assert) => {
    assert.equals(formatCrypto(1.23456789), '1.23456789');
    assert.equals(formatCrypto(0.00000001), '0.00000001');
    assert.equals(formatCrypto(100), '100.00000000');
  });

  TestRunner.test('createElement creates element with text', (assert) => {
    const el = createElement('div', 'Hello', 'test-class');
    assert.equals(el.tagName, 'DIV');
    assert.equals(el.textContent, 'Hello');
    assert.equals(el.className, 'test-class');
  });
});

// =============================================================================
// LOCALSTORAGE TESTS
// =============================================================================

TestRunner.suite('localStorage Management', () => {
  // Clear localStorage before tests
  localStorage.removeItem(PORTFOLIO_STORAGE_KEY);

  TestRunner.test('savePortfolio saves to localStorage', (assert) => {
    const testPortfolio = { btc: 1.5, eth: 10 };
    savePortfolio(testPortfolio);

    const saved = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    assert.isNotNull(saved);

    const parsed = JSON.parse(saved);
    assert.equals(parsed.btc, 1.5);
    assert.equals(parsed.eth, 10);
  });

  TestRunner.test('loadPortfolio retrieves from localStorage', (assert) => {
    const testPortfolio = { btc: 2.0, eth: 5 };
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(testPortfolio));

    const loaded = loadPortfolio();
    assert.isObject(loaded);
    assert.equals(loaded.btc, 2.0);
    assert.equals(loaded.eth, 5);
  });

  TestRunner.test('loadPortfolio returns empty object if no data', (assert) => {
    localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    const loaded = loadPortfolio();
    assert.isObject(loaded);
    assert.equals(Object.keys(loaded).length, 0);
  });

  TestRunner.test('updateHolding updates specific cryptocurrency', (assert) => {
    const portfolio = { btc: 1.0 };
    savePortfolio(portfolio);

    updateHolding('btc', 2.5);

    const loaded = loadPortfolio();
    assert.equals(loaded.btc, 2.5);
  });

  TestRunner.test('updateHolding adds new cryptocurrency', (assert) => {
    const portfolio = { btc: 1.0 };
    savePortfolio(portfolio);

    updateHolding('eth', 5.0);

    const loaded = loadPortfolio();
    assert.equals(loaded.btc, 1.0);
    assert.equals(loaded.eth, 5.0);
  });

  TestRunner.test('updateHolding removes cryptocurrency when amount is 0', (assert) => {
    const portfolio = { btc: 1.0, eth: 2.0 };
    savePortfolio(portfolio);

    updateHolding('eth', 0);

    const loaded = loadPortfolio();
    assert.equals(loaded.btc, 1.0);
    assert.isUndefined(loaded.eth);
  });

  TestRunner.test('getHolding returns correct amount', (assert) => {
    const portfolio = { btc: 3.5 };
    savePortfolio(portfolio);

    const amount = getHolding('btc');
    assert.equals(amount, 3.5);
  });

  TestRunner.test('getHolding returns 0 for non-existent crypto', (assert) => {
    savePortfolio({});
    const amount = getHolding('doge');
    assert.equals(amount, 0);
  });

  TestRunner.test('clearPortfolio removes all data', (assert) => {
    const portfolio = { btc: 1.0, eth: 2.0 };
    savePortfolio(portfolio);

    const success = clearPortfolio();
    assert.isTrue(success);

    const loaded = loadPortfolio();
    assert.equals(Object.keys(loaded).length, 0);
  });
});

// =============================================================================
// PORTFOLIO CALCULATION TESTS
// =============================================================================

TestRunner.suite('Portfolio Calculations', () => {
  TestRunner.test('calculatePortfolioValue returns 0 when no data', (assert) => {
    clearPortfolio();
    const value = calculatePortfolioValue();
    assert.equals(value, 0);
  });

  TestRunner.test('getHoldingsCount returns correct count', (assert) => {
    const portfolio = { btc: 1.5, eth: 10, usdt: 0 };
    savePortfolio(portfolio);

    const count = getHoldingsCount();
    assert.equals(count, 2); // usdt is 0, so should not count
  });

  TestRunner.test('getHoldingsCount returns 0 for empty portfolio', (assert) => {
    clearPortfolio();
    const count = getHoldingsCount();
    assert.equals(count, 0);
  });
});

// =============================================================================
// CACHE TESTS
// =============================================================================

TestRunner.suite('API Caching', () => {
  TestRunner.test('isCacheValid returns false when no cache', (assert) => {
    cachedCryptoData = null;
    lastFetchTime = null;

    const valid = isCacheValid();
    assert.isFalse(valid);
  });

  TestRunner.test('isCacheValid returns true for fresh cache', (assert) => {
    cachedCryptoData = [{ symbol: 'btc' }];
    lastFetchTime = Date.now();

    const valid = isCacheValid();
    assert.isTrue(valid);
  });

  TestRunner.test('isCacheValid returns false for stale cache', (assert) => {
    cachedCryptoData = [{ symbol: 'btc' }];
    lastFetchTime = Date.now() - 70000; // 70 seconds ago (> 60s cache)

    const valid = isCacheValid();
    assert.isFalse(valid);
  });
});

// =============================================================================
// VALIDATION TESTS
// =============================================================================

TestRunner.suite('Input Validation', () => {
  TestRunner.test('parseFloat handles valid numbers', (assert) => {
    assert.equals(parseFloat('123.45'), 123.45);
    assert.equals(parseFloat('0.00000001'), 0.00000001);
  });

  TestRunner.test('parseFloat returns NaN for invalid input', (assert) => {
    assert.isTrue(isNaN(parseFloat('invalid')));
    assert.isTrue(isNaN(parseFloat('')));
  });

  TestRunner.test('Number validation works correctly', (assert) => {
    assert.isFalse(isNaN(100) || 100 <= 0);
    assert.isTrue(isNaN('text') || 100 <= 0);
    assert.isTrue(!isNaN(-5) && -5 <= 0);
  });
});

// =============================================================================
// DOM MANIPULATION TESTS
// =============================================================================

TestRunner.suite('DOM Manipulation', () => {
  TestRunner.test('createElement creates valid element', (assert) => {
    const el = createElement('span', 'Test', 'my-class');
    assert.equals(el.nodeType, 1); // ELEMENT_NODE
    assert.equals(el.tagName, 'SPAN');
    assert.equals(el.textContent, 'Test');
    assert.equals(el.className, 'my-class');
  });

  TestRunner.test('createElement handles empty values', (assert) => {
    const el = createElement('div');
    assert.equals(el.textContent, '');
    assert.equals(el.className, '');
  });

  TestRunner.test('createTextNode creates text node', (assert) => {
    const node = createTextNode('Hello World');
    assert.equals(node.nodeType, 3); // TEXT_NODE
    assert.equals(node.textContent, 'Hello World');
  });
});

// =============================================================================
// EXPORT/IMPORT TESTS
// =============================================================================

TestRunner.suite('Export/Import Functions', () => {
  TestRunner.test('Export data structure is correct', (assert) => {
    const portfolio = { btc: 1.0, eth: 2.0 };
    savePortfolio(portfolio);

    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      portfolio: loadPortfolio(),
      totalValue: 0,
      holdingsCount: getHoldingsCount()
    };

    assert.hasProperty(exportData, 'version');
    assert.hasProperty(exportData, 'exportDate');
    assert.hasProperty(exportData, 'portfolio');
    assert.hasProperty(exportData, 'totalValue');
    assert.hasProperty(exportData, 'holdingsCount');

    assert.equals(exportData.version, '1.0');
    assert.isObject(exportData.portfolio);
  });

  TestRunner.test('Import validation checks for portfolio property', (assert) => {
    const invalidData = {
      version: '1.0',
      exportDate: new Date().toISOString()
      // Missing portfolio property
    };

    assert.isFalse(invalidData.hasOwnProperty('portfolio'));
  });

  TestRunner.test('Import validation accepts valid data', (assert) => {
    const validData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      portfolio: { btc: 1.0 }
    };

    assert.isTrue(validData.hasOwnProperty('portfolio'));
    assert.isObject(validData.portfolio);
  });
});

// =============================================================================
// EDGE CASES AND ERROR HANDLING
// =============================================================================

TestRunner.suite('Edge Cases', () => {
  TestRunner.test('Handles very small cryptocurrency amounts', (assert) => {
    const smallAmount = 0.00000001;
    const formatted = formatCrypto(smallAmount);
    assert.equals(formatted, '0.00000001');
  });

  TestRunner.test('Handles very large USD amounts', (assert) => {
    const largeAmount = 9999999999.99;
    const formatted = formatUSD(largeAmount);
    assert.equals(formatted, '$9,999,999,999.99');
  });

  TestRunner.test('Handles zero values correctly', (assert) => {
    assert.equals(formatUSD(0), '$0.00');
    assert.equals(formatCrypto(0), '0.00000000');
  });

  TestRunner.test('Handles negative values', (assert) => {
    assert.equals(formatUSD(-100), '-$100.00');
  });

  TestRunner.test('localStorage handles special characters', (assert) => {
    const portfolio = { 'crypto-with-dash': 1.0 };
    assert.doesNotThrow(() => {
      savePortfolio(portfolio);
      loadPortfolio();
    });
  });
});

// =============================================================================
// PERFORMANCE TESTS
// =============================================================================

TestRunner.suite('Performance', () => {
  TestRunner.test('formatUSD is fast', (assert) => {
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      formatUSD(12345.67);
    }
    const duration = performance.now() - start;
    assert.isTrue(duration < 100, `Performance test failed: ${duration}ms for 1000 iterations`);
  });

  TestRunner.test('localStorage operations are fast', (assert) => {
    const start = performance.now();
    for (let i = 0; i < 100; i++) {
      savePortfolio({ btc: i });
      loadPortfolio();
    }
    const duration = performance.now() - start;
    assert.isTrue(duration < 200, `Performance test failed: ${duration}ms for 100 iterations`);
  });
});

// =============================================================================
// RUN ALL TESTS
// =============================================================================

// Export test runner for use in browser
if (typeof window !== 'undefined') {
  window.TestRunner = TestRunner;
}

// Export for Node.js if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TestRunner;
}
