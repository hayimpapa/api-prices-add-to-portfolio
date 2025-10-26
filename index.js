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
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(portfolio));
    console.log('✓ Portfolio saved to localStorage');
  } catch (error) {
    console.error('Error saving portfolio:', error);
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
      console.log('✓ Portfolio loaded from localStorage');
      return portfolio;
    }
  } catch (error) {
    console.error('Error loading portfolio:', error);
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
    console.log('✓ Portfolio cleared');
    return true;
  } catch (error) {
    console.error('Error clearing portfolio:', error);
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
  try {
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

    console.log(`✓ Fetched ${data.length} cryptocurrencies from API`);
    return data;

  } catch (error) {
    console.error('Error fetching cryptocurrency data:', error);

    // Use cached data as fallback
    if (cachedCryptoData) {
      console.warn('⚠ Using cached data due to API error');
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
    console.log('✓ Using cached cryptocurrency data');
    return cachedCryptoData;
  }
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

  console.log(`✓ Populated table with ${cryptoData.length} cryptocurrencies`);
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

  console.log(`✓ Populated dropdown with ${cryptoData.length} cryptocurrencies`);
};

/**
 * Initialize and load cryptocurrency data
 */
const initializeCryptoData = async () => {
  try {
    showLoadingState();

    const cryptoData = await fetchCryptoData();

    populateTable(cryptoData);
    populateDropdown(cryptoData);
    updatePortfolioStats();

    // Restore message if portfolio exists
    const portfolioSize = getHoldingsCount();
    if (portfolioSize > 0) {
      console.log(`✓ Restored portfolio with ${portfolioSize} holdings`);
    }

  } catch (error) {
    console.error('Failed to initialize:', error);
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

  try {
    const usdAmount = parseFloat(amountUSDInput.value);
    const selectedSymbol = cryptoSelect.value;

    // Validate inputs
    if (!selectedSymbol) {
      amountDisplay.textContent = 'Please select a cryptocurrency';
      return;
    }

    if (isNaN(usdAmount) || usdAmount <= 0) {
      amountDisplay.textContent = 'Please enter a valid amount';
      return;
    }

    // Get current data
    const cryptoData = await getCryptoData();
    const selectedCrypto = cryptoData.find(c => c.symbol === selectedSymbol);

    if (!selectedCrypto) {
      amountDisplay.textContent = 'Error: Cryptocurrency not found';
      return;
    }

    // Calculate amount
    const cryptoAmount = usdAmount / selectedCrypto.current_price;
    amountDisplay.textContent = `${formatCrypto(cryptoAmount)} ${selectedSymbol.toUpperCase()}`;

  } catch (error) {
    console.error('Error calculating crypto amount:', error);
    amountDisplay.textContent = 'Error calculating amount';
  }
};

/**
 * Handle form submission to add to portfolio
 */
const handleAddToPortfolio = (event) => {
  event.preventDefault();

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
      return;
    }

    // Validate calculated amount
    if (!displayText || displayText.includes('Please') || displayText.includes('Error')) {
      alert('Please enter a valid USD amount to calculate!');
      return;
    }

    // Extract amount from display (e.g., "0.00123456 BTC" -> 0.00123456)
    const amountMatch = displayText.match(/^([\d.]+)/);
    if (!amountMatch) {
      alert('Invalid amount calculated. Please try again.');
      return;
    }

    const amountToAdd = parseFloat(amountMatch[1]);

    if (isNaN(amountToAdd) || amountToAdd <= 0) {
      alert('Invalid amount calculated. Please try again.');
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

    // Success feedback
    alert(`✓ Successfully added ${formatCrypto(amountToAdd)} ${selectedSymbol.toUpperCase()} to your portfolio!\n\nYour portfolio is automatically saved.`);

  } catch (error) {
    console.error('Error adding to portfolio:', error);
    alert('An error occurred while adding to your portfolio. Please try again.');
  }
};

/**
 * Handle clear portfolio button
 */
const handleClearPortfolio = () => {
  const confirmed = confirm('Are you sure you want to clear your entire portfolio?\n\nThis action cannot be undone!');

  if (!confirmed) return;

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

      alert('✓ Portfolio cleared successfully!');
    } else {
      alert('Failed to clear portfolio. Please try again.');
    }

  } catch (error) {
    console.error('Error clearing portfolio:', error);
    alert('An error occurred while clearing your portfolio. Please try again.');
  }
};

/**
 * Export portfolio to JSON file
 */
const handleExportPortfolio = () => {
  try {
    const portfolio = loadPortfolio();

    if (Object.keys(portfolio).length === 0) {
      alert('Your portfolio is empty. Add some cryptocurrencies before exporting.');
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

    alert('✓ Portfolio exported successfully!');

  } catch (error) {
    console.error('Error exporting portfolio:', error);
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

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const importData = JSON.parse(e.target.result);

      // Validate import data
      if (!importData.portfolio) {
        throw new Error('Invalid portfolio file format');
      }

      // Confirm before importing
      const confirmed = confirm(
        `Import Portfolio?\n\n` +
        `Holdings: ${Object.keys(importData.portfolio).length}\n` +
        `Export Date: ${new Date(importData.exportDate).toLocaleString()}\n\n` +
        `This will replace your current portfolio!`
      );

      if (!confirmed) return;

      // Save imported portfolio
      savePortfolio(importData.portfolio);

      // Refresh the display
      if (cachedCryptoData) {
        populateTable(cachedCryptoData);
        updatePortfolioStats();
      }

      alert('✓ Portfolio imported successfully!');

    } catch (error) {
      console.error('Error importing portfolio:', error);
      alert('Failed to import portfolio. Please ensure the file is valid.');
    } finally {
      // Reset file input
      event.target.value = '';
    }
  };

  reader.onerror = () => {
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

  console.log('✓ Event listeners initialized');
};

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the application
 */
const initApp = () => {
  console.log('🚀 Initializing Cryptocurrency Portfolio Tracker...');

  setupEventListeners();
  initializeCryptoData();

  console.log('✓ Application initialized successfully');
};

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
