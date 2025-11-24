const express = require('express');
const router = express.Router();
const walletService = require('../services/WalletService');
const payDunyaService = require('../services/PayDunyaService');

// Get wallet balance
router.get('/:userId', async (req, res) => {
    try {
        const wallet = await walletService.getWallet(req.params.userId);
        res.json({ success: true, data: wallet });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Initiate Recharge (PayDunya)
router.post('/:userId/recharge', async (req, res) => {
    try {
        const { amount, customerName, customerPhone, customerEmail } = req.body;
        const userId = req.params.userId;

        const result = await payDunyaService.initiateRecharge({
            userId,
            amount,
            customerName,
            customerPhone,
            customerEmail
        });

        if (result.success) {
            res.json({ success: true, data: result });
        } else {
            res.status(500).json({ success: false, error: result.error });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Debit Wallet (Internal use by i-ticket)
router.post('/:userId/debit', async (req, res) => {
    try {
        const { amount, transactionId, description, metadata } = req.body;
        const userId = req.params.userId;

        const result = await walletService.debitWallet(
            userId,
            amount,
            transactionId,
            description,
            metadata
        );

        res.json({ success: true, data: result });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// PayDunya Webhook
router.post('/webhooks/paydunya', async (req, res) => {
    try {
        const { data } = req.body;

        if (!data || !data.invoice || !data.invoice.token || !data.hash) {
            return res.status(400).json({ success: false, message: 'Invalid data' });
        }

        const { token, token: transactionId } = data.invoice;
        const hash = data.hash;

        // Verify Hash
        if (!payDunyaService.verifyWebhookHash(hash, token)) {
            return res.status(400).json({ success: false, message: 'Invalid signature' });
        }

        // Confirm Transaction
        const confirmation = await payDunyaService.confirmTransaction(token);

        if (confirmation.success && confirmation.status === 'completed') {
            const userId = confirmation.customData.user_id;
            const amount = confirmation.totalAmount;

            await walletService.creditWallet(
                userId,
                amount,
                transactionId,
                'paydunya',
                { receiptUrl: confirmation.receiptUrl, hash }
            );

            console.log(`✅ Recharge successful for ${userId}: ${amount}`);
        }

        res.json({ response_code: '00', response_text: 'OK' });
    } catch (error) {
        console.error('Webhook error:', error);
        res.json({ response_code: '00', response_text: 'Error' });
    }
});

module.exports = router;
