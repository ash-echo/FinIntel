const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const { generateTransaction } = require('./simulator');
const { analyzeRisk } = require('./riskEngine');
const { updateGlobalStats } = require('./aggregator');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for hackathon/demo
        methods: ["GET", "POST"]
    }
});

// State
let transactions = []; // Keep last N for simulation (capped)
const MAX_HISTORY = 100;

// Simulation Loop
setInterval(() => {
    // 1. Generate Transactions for Bank A and Bank B
    const txA = generateTransaction('BANK_A');
    const txB = generateTransaction('BANK_B');

    // 2. Analyze Risk Independently
    const riskA = analyzeRisk(txA);
    const riskB = analyzeRisk(txB);

    // Attach risk results
    const fullTxA = { ...txA, ...riskA };
    const fullTxB = { ...txB, ...riskB };

    // 3. Store locally (simulated DB)
    transactions.push(fullTxA, fullTxB);
    if (transactions.length > MAX_HISTORY) {
        transactions = transactions.slice(-MAX_HISTORY);
    }

    // 4. Send "Privacy-Preserving" Aggregation Data
    // The aggregator ONLY gets scores/decisions, not PII
    const batchStats = [
        { score: riskA.score, decision: riskA.decision },
        { score: riskB.score, decision: riskB.decision }
    ];
    const globalState = updateGlobalStats(batchStats);

    // 5. Broadcast Real-Time Data (Simulating secure channels)
    io.emit('new-transactions', {
        bankA: fullTxA,
        bankB: fullTxB
    });

    io.emit('stats-update', {
        global: globalState,
        timestamp: new Date().toISOString()
    });

}, 2000); // Every 2 seconds

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Send initial history
    socket.emit('init-history', transactions);

    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Risk Intelligence Server running on port ${PORT}`);
});
