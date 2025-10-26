/**
 * Cryptocurrency Portfolio Tracker
 * Modern JavaScript implementation with best practices
 */

// ============================================================================
// CONSTANTS AND CONFIGURATION
// ============================================================================

const API_URL = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false';
const CACHE_DURATION = 60000; // 60 seconds
const PORTFOLIO_STORAGE_KEY = 'cryptoPortfolio';
const CRYPTO_PRECISION = 8; // Decimal places for crypto amounts

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

let cachedCryptoData = null;
let lastFetchTime = null;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format number as USD currency
 */
const formatUSD = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

/**
 * Format cryptocurrency amount with appropriate precision
 */
const formatCrypto = (amount, decimals = CRYPTO_PRECISION) => {
  return parseFloat(amount).toFixed(decimals);
};

/**
 * Safely create text node to prevent XSS
 */
const createTextNode = (text) => {
  return document.createTextNode(text);
};

/**
 * Safely create element with text content
 */
const createElement = (tag, textContent = '', className = '') => {
  const element = document.createElement(tag);
  if (textContent) {
    element.textContent = textContent;
  }
  if (className) {
    element.className = className;
  }
  return element;
};

// ============================================================================
// LOCALSTORAGE MANAGEMENT
// ============================================================================

/**
 * Save portfolio to localStorage
 */
const savePortfolio = (portfolio) => {
  try {
    const jsonString = JSON.stringify(portfolio);
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, jsonString);
    Logger.storage('SAVE', PORTFOLIO_STORAGE_KEY, jsonString.length);
  } catch (error) {
    Logger.error('Failed to save portfolio', error);
    alert('Warning: Could not save portfolio data. Your browser storage may be full.');
  }
};

/**
 * Load portfolio from localStorage
 */
const loadPortfolio = () => {
  try {
    const portfolioData = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (portfolioData) {
      const portfolio = JSON.parse(portfolioData);
      Logger.storage('LOAD', PORTFOLIO_STORAGE_KEY, portfolioData.length);
      return portfolio;
    }
  } catch (error) {
    Logger.error('Failed to load portfolio', error);
  }
  return {};
};

/**
 * Update a specific cryptocurrency holding
 */
const updateHolding = (symbol, amount) => {
  const portfolio = loadPortfolio();
  if (amount === 0) {
    delete portfolio[symbol]; // Remove if zero
  } else {
    portfolio[symbol] = amount;
  }
  savePortfolio(portfolio);
};

/**
 * Get holding for a specific cryptocurrency
 */
const getHolding = (symbol) => {
  const portfolio = loadPortfolio();
  return portfolio[symbol] || 0;
};

/**
 * Clear entire portfolio
 */
const clearPortfolio = () => {
  try {
    localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    Logger.storage('CLEAR', PORTFOLIO_STORAGE_KEY);
    return true;
  } catch (error) {
    Logger.error('Failed to clear portfolio', error);
    return false;
  }
};

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Check if cached data is still valid
 */
const isCacheValid = () => {
  if (!cachedCryptoData || !lastFetchTime) {
    return false;
  }
  return (Date.now() - lastFetchTime) < CACHE_DURATION;
};

/**
 * Fetch cryptocurrency data from CoinGecko API
 */
const fetchCryptoData = async () => {
  Logger.perf.start('api-fetch');

  try {
    Logger.api('Fetching cryptocurrency data from CoinGecko');

    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      throw new Error('No cryptocurrency data received from API');
    }

    // Cache the data
    cachedCryptoData = data;
    lastFetchTime = Date.now();

    const duration = Logger.perf.end('api-fetch');
    Logger.success(`Fetched ${data.length} cryptocurrencies in ${duration}ms`);

    return data;

  } catch (error) {
    Logger.perf.end('api-fetch', false);
    Logger.error('Failed to fetch cryptocurrency data', error);

    // Use cached data as fallback
    if (cachedCryptoData) {
      Logger.warn('Using cached data due to API error');
      return cachedCryptoData;
    }

    throw error;
  }
};

/**
 * Get cryptocurrency data (from cache or fetch new)
 */
const getCryptoData = async () => {
  if (isCacheValid()) {
    Logger.cache(true, 'Cryptocurrency data');
    return cachedCryptoData;
  }
  Logger.cache(false, 'Cryptocurrency data - fetching new');
  return await fetchCryptoData();
};

// ============================================================================
// PORTFOLIO CALCULATIONS
// ============================================================================

/**
 * Calculate total portfolio value in USD
 */
const calculatePortfolioValue = () => {
  if (!cachedCryptoData) return 0;

  const portfolio = loadPortfolio();
  let totalValue = 0;

  Object.entries(portfolio).forEach(([symbol, amount]) => {
    const crypto = cachedCryptoData.find(c => c.symbol === symbol);
    if (crypto) {
      totalValue += crypto.current_price * amount;
    }
  });

  return totalValue;
};

/**
 * Get number of non-zero holdings
 */
const getHoldingsCount = () => {
  const portfolio = loadPortfolio();
  return Object.values(portfolio).filter(amount => amount > 0).length;
};

/**
 * Update portfolio statistics display
 */
const updatePortfolioStats = () => {
  const totalValue = calculatePortfolioValue();
  const holdingsCount = getHoldingsCount();

  const totalValueElement = document.getElementById('totalValue');
  const holdingsCountElement = document.getElementById('holdingsCount');

  if (totalValueElement) {
    totalValueElement.textContent = formatUSD(totalValue);
  }

  if (holdingsCountElement) {
    holdingsCountElement.textContent = holdingsCount;
  }
};

// ============================================================================
// DOM MANIPULATION FUNCTIONS
// ============================================================================

/**
 * Show loading state in table
 */
const showLoadingState = () => {
  const tbody = document.getElementById('cryptoTableBody');
  const select = document.getElementById('cryptoSelect');

  if (tbody) {
    tbody.innerHTML = '';
    const row = tbody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.className = 'loading';
    cell.textContent = 'Loading cryptocurrency data';
  }

  if (select) {
    select.innerHTML = '';
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Loading...';
    select.appendChild(option);
  }
};

/**
 * Show error state in table
 */
const showErrorState = (message) => {
  const tbody = document.getElementById('cryptoTableBody');

  if (tbody) {
    tbody.innerHTML = '';
    const row = tbody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.className = 'error-message';
    cell.textContent = `Error: ${message}. Please check your internet connection and refresh the page.`;
  }
};

/**
 * Populate cryptocurrency table with data
 * Using safe DOM manipulation to prevent XSS
 */
const populateTable = (cryptoData) => {
  Logger.perf.start('dom-populate-table');

  const tbody = document.getElementById('cryptoTableBody');
  if (!tbody) return;

  // Clear existing rows
  tbody.innerHTML = '';

  const portfolio = loadPortfolio();

  cryptoData.forEach(crypto => {
    const row = tbody.insertRow();
    row.dataset.symbol = crypto.symbol;

    // Cryptocurrency name
    const nameCell = row.insertCell();
    nameCell.textContent = `${crypto.name} (${crypto.symbol.toUpperCase()})`;

    // Price
    const priceCell = row.insertCell();
    priceCell.textContent = formatUSD(crypto.current_price);

    // 24h Change with color coding
    const changeCell = row.insertCell();
    const change = crypto.price_change_percentage_24h || 0;
    changeCell.textContent = `${change.toFixed(2)}%`;

    if (change < 0) {
      changeCell.className = 'price-negative';
    } else if (change > 0) {
      changeCell.className = 'price-positive';
    } else {
      changeCell.className = 'price-neutral';
    }

    // Holdings
    const holdingCell = row.insertCell();
    const holding = portfolio[crypto.symbol] || 0;
    holdingCell.textContent = holding > 0 ? formatCrypto(holding) : '0';
    holdingCell.dataset.holding = holding;

    // Value in USD
    const valueCell = row.insertCell();
    const value = holding * crypto.current_price;
    valueCell.textContent = value > 0 ? formatUSD(value) : '$0.00';
  });

  const duration = Logger.perf.end('dom-populate-table');
  Logger.dom(`Populated table with ${cryptoData.length} rows in ${duration}ms`);
};

/**
 * Populate cryptocurrency dropdown
 */
const populateDropdown = (cryptoData) => {
  const select = document.getElementById('cryptoSelect');
  if (!select) return;

  // Clear existing options
  select.innerHTML = '';

  // Add default option
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Select a cryptocurrency...';
  select.appendChild(defaultOption);

  // Add cryptocurrency options
  cryptoData.forEach(crypto => {
    const option = document.createElement('option');
    option.value = crypto.symbol;
    option.textContent = `${crypto.name} (${crypto.symbol.toUpperCase()})`;
    select.appendChild(option);
  });

  Logger.dom(`Populated dropdown with ${cryptoData.length} options`);
};

/**
 * Initialize and load cryptocurrency data
 */
const initializeCryptoData = async () => {
  Logger.perf.start('app-initialization');

  try {
    Logger.info('Initializing cryptocurrency data');
    showLoadingState();

    const cryptoData = await fetchCryptoData();

    populateTable(cryptoData);
    populateDropdown(cryptoData);
    updatePortfolioStats();

    // Restore message if portfolio exists
    const portfolioSize = getHoldingsCount();
    if (portfolioSize > 0) {
      Logger.success(`Restored portfolio with ${portfolioSize} holdings`);
    }

    const duration = Logger.perf.end('app-initialization');
    Logger.success(`Application initialized in ${duration}ms`);

  } catch (error) {
    Logger.perf.end('app-initialization', false);
    Logger.error('Failed to initialize application', error);
    showErrorState(error.message);
    alert('Failed to load cryptocurrency data. Please check your internet connection and refresh the page.');
  }
};

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Calculate cryptocurrency amount based on USD input
 */
const handleCalculateCrypto = async () => {
  const amountUSDInput = document.getElementById('amountUSD');
  const cryptoSelect = document.getElementById('cryptoSelect');
  const amountDisplay = document.getElementById('amountToHolding');

  if (!amountUSDInput || !cryptoSelect || !amountDisplay) return;

  Logger.perf.start('calc-crypto');

  try {
    const usdAmount = parseFloat(amountUSDInput.value);
    const selectedSymbol = cryptoSelect.value;

    // Validate inputs
    if (!selectedSymbol) {
      amountDisplay.textContent = 'Please select a cryptocurrency';
      Logger.perf.end('calc-crypto', false);
      return;
    }

    if (isNaN(usdAmount) || usdAmount <= 0) {
      amountDisplay.textContent = 'Please enter a valid amount';
      Logger.perf.end('calc-crypto', false);
      return;
    }

    // Get current data
    const cryptoData = await getCryptoData();
    const selectedCrypto = cryptoData.find(c => c.symbol === selectedSymbol);

    if (!selectedCrypto) {
      amountDisplay.textContent = 'Error: Cryptocurrency not found';
      Logger.perf.end('calc-crypto', false);
      return;
    }

    // Calculate amount
    const cryptoAmount = usdAmount / selectedCrypto.current_price;
    amountDisplay.textContent = `${formatCrypto(cryptoAmount)} ${selectedSymbol.toUpperCase()}`;

    const duration = Logger.perf.end('calc-crypto');
    Logger.debug(`Calculated ${formatCrypto(cryptoAmount)} ${selectedSymbol.toUpperCase()} from ${formatUSD(usdAmount)} in ${duration}ms`);

  } catch (error) {
    Logger.perf.end('calc-crypto', false);
    Logger.error('Failed to calculate crypto amount', error);
    amountDisplay.textContent = 'Error calculating amount';
  }
};

/**
 * Handle form submission to add to portfolio
 */
const handleAddToPortfolio = (event) => {
  event.preventDefault();

  Logger.perf.start('add-to-portfolio');

  try {
    const cryptoSelect = document.getElementById('cryptoSelect');
    const amountUSDInput = document.getElementById('amountUSD');
    const amountDisplay = document.getElementById('amountToHolding');

    if (!cryptoSelect || !amountUSDInput || !amountDisplay) return;

    const selectedSymbol = cryptoSelect.value;
    const displayText = amountDisplay.textContent;

    // Validate selection
    if (!selectedSymbol) {
      alert('Please select a cryptocurrency!');
      Logger.perf.end('add-to-portfolio', false);
      return;
    }

    // Validate calculated amount
    if (!displayText || displayText.includes('Please') || displayText.includes('Error')) {
      alert('Please enter a valid USD amount to calculate!');
      Logger.perf.end('add-to-portfolio', false);
      return;
    }

    // Extract amount from display (e.g., "0.00123456 BTC" -> 0.00123456)
    const amountMatch = displayText.match(/^([\d.]+)/);
    if (!amountMatch) {
      alert('Invalid amount calculated. Please try again.');
      Logger.perf.end('add-to-portfolio', false);
      return;
    }

    const amountToAdd = parseFloat(amountMatch[1]);

    if (isNaN(amountToAdd) || amountToAdd <= 0) {
      alert('Invalid amount calculated. Please try again.');
      Logger.perf.end('add-to-portfolio', false);
      return;
    }

    // Get current holding and add new amount
    const currentHolding = getHolding(selectedSymbol);
    const newHolding = parseFloat(formatCrypto(currentHolding + amountToAdd));

    // Update storage
    updateHolding(selectedSymbol, newHolding);

    // Update UI
    const row = document.querySelector(`tr[data-symbol="${selectedSymbol}"]`);
    if (row) {
      const holdingCell = row.cells[3];
      const valueCell = row.cells[4];

      holdingCell.textContent = formatCrypto(newHolding);
      holdingCell.dataset.holding = newHolding;

      // Update value
      const crypto = cachedCryptoData.find(c => c.symbol === selectedSymbol);
      if (crypto) {
        const value = newHolding * crypto.current_price;
        valueCell.textContent = formatUSD(value);
      }
    }

    // Update statistics
    updatePortfolioStats();

    // Clear form
    amountUSDInput.value = '';
    amountDisplay.textContent = 'Enter an amount to calculate';
    cryptoSelect.value = '';

    const duration = Logger.perf.end('add-to-portfolio');
    Logger.user(`Added ${formatCrypto(amountToAdd)} ${selectedSymbol.toUpperCase()} to portfolio (${duration}ms)`);

    // Success feedback
    alert(`✓ Successfully added ${formatCrypto(amountToAdd)} ${selectedSymbol.toUpperCase()} to your portfolio!\n\nYour portfolio is automatically saved.`);

  } catch (error) {
    Logger.perf.end('add-to-portfolio', false);
    Logger.error('Failed to add to portfolio', error);
    alert('An error occurred while adding to your portfolio. Please try again.');
  }
};

/**
 * Handle clear portfolio button
 */
const handleClearPortfolio = () => {
  const confirmed = confirm('Are you sure you want to clear your entire portfolio?\n\nThis action cannot be undone!');

  if (!confirmed) {
    Logger.user('Cancelled portfolio clear');
    return;
  }

  Logger.perf.start('clear-portfolio');

  try {
    const success = clearPortfolio();

    if (success) {
      // Reset all holdings in the table
      const tbody = document.getElementById('cryptoTableBody');
      if (tbody) {
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
          const holdingCell = row.cells[3];
          const valueCell = row.cells[4];
          if (holdingCell && valueCell) {
            holdingCell.textContent = '0';
            holdingCell.dataset.holding = '0';
            valueCell.textContent = '$0.00';
          }
        });
      }

      // Update statistics
      updatePortfolioStats();

      // Clear form
      const amountUSDInput = document.getElementById('amountUSD');
      const amountDisplay = document.getElementById('amountToHolding');
      if (amountUSDInput) amountUSDInput.value = '';
      if (amountDisplay) amountDisplay.textContent = 'Enter an amount to calculate';

      const duration = Logger.perf.end('clear-portfolio');
      Logger.user(`Cleared entire portfolio (${duration}ms)`);

      alert('✓ Portfolio cleared successfully!');
    } else {
      Logger.perf.end('clear-portfolio', false);
      alert('Failed to clear portfolio. Please try again.');
    }

  } catch (error) {
    Logger.perf.end('clear-portfolio', false);
    Logger.error('Failed to clear portfolio', error);
    alert('An error occurred while clearing your portfolio. Please try again.');
  }
};

/**
 * Export portfolio to JSON file
 */
const handleExportPortfolio = () => {
  Logger.perf.start('export-portfolio');

  try {
    const portfolio = loadPortfolio();

    if (Object.keys(portfolio).length === 0) {
      alert('Your portfolio is empty. Add some cryptocurrencies before exporting.');
      Logger.perf.end('export-portfolio', false);
      return;
    }

    // Create export data with metadata
    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      portfolio: portfolio,
      totalValue: calculatePortfolioValue(),
      holdingsCount: getHoldingsCount()
    };

    // Convert to JSON
    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crypto-portfolio-${new Date().toISOString().split('T')[0]}.json`;

    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up
    URL.revokeObjectURL(url);

    const duration = Logger.perf.end('export-portfolio');
    Logger.user(`Exported portfolio with ${getHoldingsCount()} holdings (${jsonString.length} bytes, ${duration}ms)`);

    alert('✓ Portfolio exported successfully!');

  } catch (error) {
    Logger.perf.end('export-portfolio', false);
    Logger.error('Failed to export portfolio', error);
    alert('Failed to export portfolio. Please try again.');
  }
};

/**
 * Import portfolio from JSON file
 */
const handleImportPortfolio = () => {
  const fileInput = document.getElementById('importFileInput');
  if (!fileInput) return;

  // Trigger file selection
  fileInput.click();
};

/**
 * Process imported portfolio file
 */
const handleFileSelect = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  Logger.perf.start('import-portfolio');
  Logger.user(`Importing portfolio from file: ${file.name} (${file.size} bytes)`);

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const importData = JSON.parse(e.target.result);

      // Validate import data
      if (!importData.portfolio) {
        throw new Error('Invalid portfolio file format');
      }

      const holdingsCount = Object.keys(importData.portfolio).length;

      // Confirm before importing
      const confirmed = confirm(
        `Import Portfolio?\n\n` +
        `Holdings: ${holdingsCount}\n` +
        `Export Date: ${new Date(importData.exportDate).toLocaleString()}\n\n` +
        `This will replace your current portfolio!`
      );

      if (!confirmed) {
        Logger.user('Cancelled portfolio import');
        Logger.perf.end('import-portfolio', false);
        return;
      }

      // Save imported portfolio
      savePortfolio(importData.portfolio);

      // Refresh the display
      if (cachedCryptoData) {
        populateTable(cachedCryptoData);
        updatePortfolioStats();
      }

      const duration = Logger.perf.end('import-portfolio');
      Logger.user(`Imported portfolio with ${holdingsCount} holdings (${duration}ms)`);

      alert('✓ Portfolio imported successfully!');

    } catch (error) {
      Logger.perf.end('import-portfolio', false);
      Logger.error('Failed to import portfolio', error);
      alert('Failed to import portfolio. Please ensure the file is valid.');
    } finally {
      // Reset file input
      event.target.value = '';
    }
  };

  reader.onerror = () => {
    Logger.perf.end('import-portfolio', false);
    Logger.error('Failed to read import file');
    alert('Failed to read file. Please try again.');
  };

  reader.readAsText(file);
};

// ============================================================================
// EVENT LISTENERS SETUP
// ============================================================================

/**
 * Set up all event listeners when DOM is ready
 */
const setupEventListeners = () => {
  // Form submission
  const form = document.getElementById('portfolioForm');
  if (form) {
    form.addEventListener('submit', handleAddToPortfolio);
  }

  // USD amount input - calculate on input
  const amountUSDInput = document.getElementById('amountUSD');
  if (amountUSDInput) {
    amountUSDInput.addEventListener('input', handleCalculateCrypto);
  }

  // Cryptocurrency selection - recalculate
  const cryptoSelect = document.getElementById('cryptoSelect');
  if (cryptoSelect) {
    cryptoSelect.addEventListener('change', handleCalculateCrypto);
  }

  // Clear portfolio button
  const clearBtn = document.getElementById('clearPortfolioBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', handleClearPortfolio);
  }

  // Export portfolio button
  const exportBtn = document.getElementById('exportPortfolioBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', handleExportPortfolio);
  }

  // Import portfolio button
  const importBtn = document.getElementById('importPortfolioBtn');
  if (importBtn) {
    importBtn.addEventListener('click', handleImportPortfolio);
  }

  // File input for import
  const fileInput = document.getElementById('importFileInput');
  if (fileInput) {
    fileInput.addEventListener('change', handleFileSelect);
  }

  Logger.success('Event listeners initialized');
};

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the application
 */
const initApp = () => {
  Logger.group('🚀 Application Startup');
  Logger.info('Initializing Cryptocurrency Portfolio Tracker');
  Logger.info(`Environment: ${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'}`);
  Logger.info(`localStorage available: ${typeof(Storage) !== 'undefined'}`);

  setupEventListeners();
  initializeCryptoData();

  Logger.groupEnd();
};

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
