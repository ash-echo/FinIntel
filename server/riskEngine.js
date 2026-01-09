/**
 * Analyzes a transaction and assigns a risk score.
 * 
 * Rules:
 * 1. High Amount (> $1000) -> High Risk
 * 2. Location Mismatch (Randomly simulated) -> Medium Risk
 * 3. Suspicious Device (Randomly simulated) -> Low Risk
 * 
 * @param {object} transaction 
 * @returns {object} { score, decision, reasons }
 */
function analyzeRisk(transaction) {
    let score = 0;
    let reasons = [];

    // Rule 1: High Amount
    if (transaction.amount > 2000) {
        score += 80;
        reasons.push('HIGH_VALUE_TRANSACTION');
    } else if (transaction.amount > 500) {
        score += 30;
        reasons.push('MODERATE_VALUE');
    }

    // Rule 2: Random Location Mismatch Simulation (10% chance)
    if (Math.random() < 0.1) {
        score += 40;
        reasons.push('LOCATION_MISMATCH');
    }

    // Rule 3: Random Suspicious Device (5% chance)
    if (Math.random() < 0.05) {
        score += 25;
        reasons.push('UNRECOGNIZED_DEVICE');
    }

    // Cap score at 100
    score = Math.min(score, 100);

    // Decision Logic
    let decision = 'ALLOW';
    if (score >= 80) decision = 'BLOCK';
    else if (score >= 50) decision = 'FLAG';

    return {
        score,
        decision,
        reasons
    };
}

module.exports = { analyzeRisk };
