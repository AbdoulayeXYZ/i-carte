const paydunya = require('paydunya');
const { logger } = require('../utils/logger');

class PayDunyaService {
  constructor() {
    // Initialisation de PayDunya avec les clés API
    // Ces clés doivent être définies dans le fichier .env
    this.setup = new paydunya.Setup({
      masterKey: process.env.PAYDUNYA_MASTER_KEY,
      privateKey: process.env.PAYDUNYA_PRIVATE_KEY,
      token: process.env.PAYDUNYA_TOKEN,
      mode: process.env.PAYDUNYA_MODE || 'test' // 'test' ou 'live'
    });

    // Configuration du magasin (Store)
    this.store = new paydunya.Store({
      name: 'i-Ticket',
      tagline: 'Mobilité intelligente au Sénégal',
      phoneNumber: process.env.PAYDUNYA_PHONE_NUMBER || '',
      postalAddress: 'Dakar, Sénégal',
      websiteURL: process.env.PAYDUNYA_WEBSITE_URL || 'https://iticket.sn',
      logoURL: process.env.PAYDUNYA_LOGO_URL || 'https://iticket.sn/logo.png'
    });
  }

  /**
   * Initier une recharge via PayDunya
   * @param {Object} data - Données de la recharge
   * @param {string} data.userId - ID de l'utilisateur
   * @param {number} data.amount - Montant de la recharge
   * @param {string} data.customerName - Nom du client
   * @param {string} data.customerPhone - Téléphone du client
   * @param {string} data.customerEmail - Email du client
   * @returns {Promise<Object>} - Résultat de l'initialisation (URL de paiement, token)
   */
  async initiateRecharge({ userId, amount, customerName, customerPhone, customerEmail }) {
    try {
      // Création de la facture (Invoice)
      const invoice = new paydunya.CheckoutInvoice(this.setup, this.store);

      // Ajout de l'article (Recharge)
      invoice.addItem('Recharge i-Carte', 1, amount, amount);
      invoice.totalAmount = amount;

      // Ajout des données personnalisées pour le webhook
      invoice.addCustomData('user_id', userId);
      invoice.addCustomData('transaction_type', 'recharge');
      invoice.addCustomData('source', 'i-ticket-app');

      // Configuration des URLs de redirection
      // Ces URLs seront appelées par PayDunya après le paiement
      const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
      invoice.returnURL = process.env.PAYDUNYA_RETURN_URL || `${baseUrl}/api/icarte/payment/success`;
      invoice.cancelURL = process.env.PAYDUNYA_CANCEL_URL || `${baseUrl}/api/icarte/payment/cancel`;
      invoice.callbackURL = process.env.PAYDUNYA_WEBHOOK_URL || `${baseUrl}/api/icarte/webhooks/paydunya`;

      // Création de la facture auprès de PayDunya
      const result = await invoice.create();

      if (result) {
        logger.info(`PayDunya invoice created for user ${userId}: ${invoice.token}`);
        return {
          success: true,
          token: invoice.token,
          paymentUrl: invoice.url,
          responseCode: invoice.responseCode,
          responseText: invoice.responseText
        };
      } else {
        throw new Error('Échec de la création de la facture PayDunya');
      }
    } catch (error) {
      logger.error('PayDunya initiateRecharge error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Vérifier le hash du webhook PayDunya (Sécurité)
   * @param {string} hash - Hash reçu dans le webhook
   * @param {string} token - Token de la facture
   * @returns {boolean} - True si le hash est valide
   */
  verifyWebhookHash(hash, token) {
    const crypto = require('crypto');
    // PayDunya Hash = SHA-512(MASTER_KEY + TOKEN + PRIVATE_KEY)
    const computedHash = crypto.createHash('sha512')
      .update(process.env.PAYDUNYA_MASTER_KEY + token + process.env.PAYDUNYA_PRIVATE_KEY)
      .digest('hex');

    return computedHash === hash;
  }

  /**
   * Vérifier le statut d'une transaction (Confirm)
   * @param {string} token - Token de la facture PayDunya
   * @returns {Promise<Object>} - Statut de la transaction
   */
  async confirmTransaction(token) {
    try {
      const invoice = new paydunya.CheckoutInvoice(this.setup, this.store);
      const result = await invoice.confirm(token);

      if (result) {
        return {
          success: true,
          status: invoice.status, // 'completed', 'pending', 'cancelled'
          receiptUrl: invoice.receiptUrl,
          customer: invoice.customer,
          customData: invoice.customData,
          totalAmount: invoice.totalAmount
        };
      } else {
        return {
          success: false,
          status: 'unknown'
        };
      }
    } catch (error) {
      logger.error(`PayDunya confirmTransaction error for token ${token}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new PayDunyaService();
