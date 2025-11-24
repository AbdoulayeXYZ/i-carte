require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const walletRoutes = require('./routes/wallet');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/wallets', walletRoutes);

// Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', service: 'i-carte' });
});

app.listen(PORT, () => {
    console.log(`💳 i-carte service running on port ${PORT}`);
});
