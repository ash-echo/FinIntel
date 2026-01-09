const { v4: uuidv4 } = require('uuid');

// Mock data
const LOCATIONS = ['New York', 'London', 'Singapore', 'Tokyo', 'San Francisco', 'Berlin'];
const MERCHANTS = ['Amazon', 'Uber', 'Starbucks', 'Walmart', 'Target', 'Apple Store', 'Netflix', 'Airbnb'];
const DEVICES = ['iPhone 14', 'Pixel 7', 'Windows PC', 'MacBook Pro', 'Samsung S22'];

/**
 * Generates a single mock transaction
 * @param {string} bankId - 'BANK_A' or 'BANK_B'
 * @returns {object} transaction
 */
function generateTransaction(bankId) {
    const amount = Math.random() < 0.9 ? Math.floor(Math.random() * 200) + 5 : Math.floor(Math.random() * 5000) + 1000;

    return {
        id: uuidv4(),
        bankId,
        timestamp: new Date().toISOString(),
        amount,
        currency: 'USD',
        merchant: MERCHANTS[Math.floor(Math.random() * MERCHANTS.length)],
        location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
        deviceId: DEVICES[Math.floor(Math.random() * DEVICES.length)],
        userId: `USER_${Math.floor(Math.random() * 1000)}`, // Simulate repeated users
    };
}

module.exports = { generateTransaction };
