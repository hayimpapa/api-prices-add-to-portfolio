// Global cache for cryptocurrency data
var cachedCryptoData = null;
var lastFetchTime = null;
const CACHE_DURATION = 60000; // Cache for 60 seconds

// localStorage key for portfolio data
const PORTFOLIO_STORAGE_KEY = 'cryptoPortfolio';

// Save portfolio to localStorage
function savePortfolio(portfolio) {
  try {
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(portfolio));
    console.log('Portfolio saved to localStorage');
  } catch (error) {
    console.error('Error saving portfolio to localStorage:', error);
    // If localStorage is full or unavailable, fail silently
  }
}

// Load portfolio from localStorage
function loadPortfolio() {
  try {
    const portfolioData = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (portfolioData) {
      const portfolio = JSON.parse(portfolioData);
      console.log('Portfolio loaded from localStorage:', portfolio);
      return portfolio;
    }
  } catch (error) {
    console.error('Error loading portfolio from localStorage:', error);
  }
  return {}; // Return empty portfolio if nothing saved
}

// Update a specific cryptocurrency holding
function updateHolding(symbol, amount) {
  const portfolio = loadPortfolio();
  portfolio[symbol] = amount;
  savePortfolio(portfolio);
}

// Get holding for a specific cryptocurrency
function getHolding(symbol) {
  const portfolio = loadPortfolio();
  return portfolio[symbol] || 0;
}

// Clear entire portfolio
function clearPortfolio() {
  try {
    localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    console.log('Portfolio cleared from localStorage');
    return true;
  } catch (error) {
    console.error('Error clearing portfolio:', error);
    return false;
  }
}

// Centralized function to fetch cryptocurrency data with error handling
async function fetchCryptoData() {
  const api_url = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false';

  try {
    const response = await fetch(api_url);

    // Check if the response is OK (status 200-299)
    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Validate that we got data
    if (!data || data.length === 0) {
      throw new Error('No cryptocurrency data received from API');
    }

    // Cache the data
    cachedCryptoData = data;
    lastFetchTime = Date.now();

    return data;
  } catch (error) {
    console.error('Error fetching cryptocurrency data:', error);

    // If we have cached data, use it as fallback
    if (cachedCryptoData) {
      console.warn('Using cached data due to API error');
      return cachedCryptoData;
    }

    // No cached data available, show error to user
    throw error;
  }
}

// Check if cache is still valid
function isCacheValid() {
  if (!cachedCryptoData || !lastFetchTime) {
    return false;
  }
  return (Date.now() - lastFetchTime) < CACHE_DURATION;
}

// Get cryptocurrency data (from cache or fetch new)
async function getCryptoData() {
  if (isCacheValid()) {
    return cachedCryptoData;
  }
  return await fetchCryptoData();
}

async function getPrice() {
  try {
    // Show loading state
    document.getElementById("crypto").innerHTML = `
      <tr><td colspan="4" style="text-align: center;">Loading cryptocurrency data...</td></tr>
    `;
    document.getElementById("select").innerHTML = `
      <option value="">Loading...</option>
    `;

    const apiData = await fetchCryptoData();

    // Clear and build the table header
    document.getElementById("crypto").innerHTML = `
      <tr>
        <td><b>Cryptocurrency</b></td>
        <td><b>Price (USD)</b></td>
        <td><b>Change % (24h)</b></td>
        <td><b>Holdings</b></td>
      </tr>
    `;

    // Clear the select dropdown
    document.getElementById("select").innerHTML = '';

    // Load saved portfolio data
    const savedPortfolio = loadPortfolio();

    // Populate table and dropdown
    for (let i = 0; i < apiData.length; i++) {
      const currentName = apiData[i].name;
      const currentSymbol = apiData[i].symbol;
      const currentPrice = apiData[i].current_price;
      const priceChange24h = apiData[i].price_change_percentage_24h;
      let priceChangeBGColor = "";

      if (priceChange24h < 0) {
        priceChangeBGColor = "#FF0000";
      } else if (priceChange24h > 0) {
        priceChangeBGColor = "#00FF00";
      } else {
        priceChangeBGColor = "#000000";
      }

      // Get saved holding for this cryptocurrency (default to 0)
      const savedHolding = savedPortfolio[currentSymbol] || 0;

      document.getElementById("crypto").innerHTML += `
        <tr>
          <td>${currentName} (${currentSymbol})</td>
          <td><b>$ ${currentPrice}</b></td>
          <td><font color=${priceChangeBGColor}>${priceChange24h} %</font></td>
          <td id=${currentSymbol}_holding>${savedHolding}</td>
        </tr>
      `;

      document.getElementById("select").innerHTML += `
        <option value=${currentSymbol}>${currentName}</option>
      `;
    }

    // Show portfolio restoration message if data was loaded
    const portfolioSize = Object.keys(savedPortfolio).length;
    if (portfolioSize > 0) {
      console.log(`Restored portfolio with ${portfolioSize} cryptocurrency holdings`);
    }

  } catch (error) {
    // Show error message to user
    document.getElementById("crypto").innerHTML = `
      <tr><td colspan="4" style="text-align: center; color: red;">
        Error loading cryptocurrency data: ${error.message}<br>
        Please check your internet connection and try refreshing the page.
      </td></tr>
    `;
    document.getElementById("select").innerHTML = `
      <option value="">Error loading data</option>
    `;
    alert('Failed to load cryptocurrency data. Please check your internet connection and refresh the page.');
  }
}

// Initialize on page load
getPrice();

async function calcCrypto() {
  try {
    const USD = parseFloat($("#amountUSD").val());
    const selectedCrypto = $("#select").val();

    // Validate inputs
    if (!selectedCrypto) {
      document.getElementById("amountToHolding").innerHTML = "Please select a cryptocurrency!";
      return;
    }

    if (isNaN(USD) || USD <= 0) {
      document.getElementById("amountToHolding").innerHTML = "Please enter a valid amount!";
      return;
    }

    // Get data from cache (or fetch if cache is stale)
    const apiData = await getCryptoData();

    // Find the selected cryptocurrency
    let currentPrice = 0;
    for (let j = 0; j < apiData.length; j++) {
      if (apiData[j].symbol === selectedCrypto) {
        currentPrice = apiData[j].current_price;
        break;
      }
    }

    if (currentPrice === 0) {
      document.getElementById("amountToHolding").innerHTML = "Error: Cryptocurrency not found!";
      return;
    }

    const cryptoValue = USD / currentPrice;
    document.getElementById("amountToHolding").innerHTML = cryptoValue.toFixed(8);

  } catch (error) {
    console.error('Error calculating crypto value:', error);
    document.getElementById("amountToHolding").innerHTML = "Error calculating value. Please try again.";
  }
}


function addToPortfolio() {
  try {
    const amountText = document.getElementById("amountToHolding").textContent;

    // Validate that we have a calculated amount
    if (!amountText || amountText.includes("Please") || amountText.includes("Error")) {
      alert("Please calculate a valid cryptocurrency amount first!");
      return;
    }

    const amountInCrypto = parseFloat(amountText);

    // Validate the amount
    if (isNaN(amountInCrypto) || amountInCrypto <= 0) {
      alert("Please enter a valid amount!");
      return;
    }

    const addToThisSymbol = $("#select").val();

    // Validate that a cryptocurrency is selected
    if (!addToThisSymbol) {
      alert("Please select a cryptocurrency!");
      return;
    }

    const hld = addToThisSymbol + "_holding";
    const holdingElement = document.getElementById(hld);

    // Validate that the holding element exists
    if (!holdingElement) {
      alert("Error: Could not find holding for " + addToThisSymbol);
      return;
    }

    const balance = parseFloat(holdingElement.textContent) || 0;
    const newBalance = parseFloat((balance + amountInCrypto).toFixed(8));

    // Update the holdings in the UI
    holdingElement.innerHTML = newBalance;

    // Save to localStorage
    updateHolding(addToThisSymbol, newBalance);

    // Clear the input field and calculated amount
    $("#amountUSD").val('');
    document.getElementById("amountToHolding").innerHTML = '';

    // Show success feedback
    alert(`Successfully added ${amountInCrypto.toFixed(8)} ${addToThisSymbol.toUpperCase()} to your portfolio!\n\nYour portfolio is automatically saved.`);

  } catch (error) {
    console.error('Error adding to portfolio:', error);
    alert("An error occurred while adding to your portfolio. Please try again.");
  }
}

// Clear portfolio UI function
function clearPortfolioUI() {
  try {
    // Confirm with user
    const confirmed = confirm("Are you sure you want to clear your entire portfolio?\n\nThis action cannot be undone!");

    if (!confirmed) {
      return;
    }

    // Clear from localStorage
    const success = clearPortfolio();

    if (success) {
      // Reset all holdings in the UI to 0
      const portfolio = loadPortfolio();

      // Find all holding elements and reset them
      if (cachedCryptoData) {
        for (let i = 0; i < cachedCryptoData.length; i++) {
          const symbol = cachedCryptoData[i].symbol;
          const holdingElement = document.getElementById(symbol + "_holding");
          if (holdingElement) {
            holdingElement.innerHTML = "0";
          }
        }
      }

      // Clear input fields
      $("#amountUSD").val('');
      document.getElementById("amountToHolding").innerHTML = '';

      alert("Portfolio cleared successfully!");
    } else {
      alert("Failed to clear portfolio. Please try again.");
    }

  } catch (error) {
    console.error('Error clearing portfolio UI:', error);
    alert("An error occurred while clearing your portfolio. Please try again.");
  }
}