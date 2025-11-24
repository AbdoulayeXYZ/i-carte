const knex = require('knex')(require('../knexfile').development);
const { v4: uuidv4 } = require('uuid');

class WalletService {

    /**
     * Get or create wallet for a user
     */
    async getWallet(userId) {
        let wallet = await knex('wallets').where('user_id', userId).first();

        if (!wallet) {
            const id = uuidv4();
            await knex('wallets').insert({
                id,
                user_id: userId,
                balance: 0,
                currency: 'XOF',
                status: 'active'
            });
            wallet = await knex('wallets').where('id', id).first();
        }

        return wallet;
    }

    /**
     * Credit wallet (Recharge)
     */
    async creditWallet(userId, amount, transactionId, provider, metadata = {}) {
        const trx = await knex.transaction();

        try {
            const wallet = await this.getWallet(userId); // Ensure wallet exists

            const previousBalance = wallet.balance;
            const newBalance = previousBalance + amount;

            // Update wallet
            await trx('wallets')
                .where('user_id', userId)
                .update({ balance: newBalance, updated_at: new Date() });

            // Create transaction record
            await trx('transactions').insert({
                id: uuidv4(),
                wallet_id: wallet.id,
                type: 'credit',
                amount,
                previous_balance: previousBalance,
                new_balance: newBalance,
                transaction_id: transactionId,
                provider,
                status: 'completed',
                description: `Recharge via ${provider}`,
                metadata: JSON.stringify(metadata)
            });

            await trx.commit();
            return { success: true, newBalance };
        } catch (error) {
            await trx.rollback();
            throw error;
        }
    }

    /**
     * Debit wallet (Purchase)
     */
    async debitWallet(userId, amount, transactionId, description, metadata = {}) {
        const trx = await knex.transaction();

        try {
            const wallet = await this.getWallet(userId);

            if (wallet.balance < amount) {
                throw new Error('Insufficient balance');
            }

            const previousBalance = wallet.balance;
            const newBalance = previousBalance - amount;

            // Update wallet
            await trx('wallets')
                .where('user_id', userId)
                .update({ balance: newBalance, updated_at: new Date() });

            // Create transaction record
            await trx('transactions').insert({
                id: uuidv4(),
                wallet_id: wallet.id,
                type: 'debit',
                amount,
                previous_balance: previousBalance,
                new_balance: newBalance,
                transaction_id: transactionId,
                provider: 'internal',
                status: 'completed',
                description,
                metadata: JSON.stringify(metadata)
            });

            await trx.commit();
            return { success: true, newBalance };
        } catch (error) {
            await trx.rollback();
            throw error;
        }
    }
}

module.exports = new WalletService();
