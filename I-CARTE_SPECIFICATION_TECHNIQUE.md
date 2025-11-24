# 💳 i-CARTE - SPÉCIFICATION TECHNIQUE COMPLÈTE

**Version:** 1.0.0  
**Date:** Janvier 2025  
**Projet:** Portefeuille digital virtuel pour l'écosystème i  

---

## 📋 TABLE DES MATIÈRES

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Intégration PayDunya](#intégration-paydunya)
4. [Modèle de données](#modèle-de-données)
5. [API Endpoints](#api-endpoints)
6. [Flux de paiement Wave](#flux-de-paiement-wave)
7. [Système d'abonnements](#système-dabonnements)
8. [Sécurité](#sécurité)
9. [Implémentation](#implémentation)
10. [Roadmap](#roadmap)

---

## 🎯 VUE D'ENSEMBLE

### Définition

**i-carte** est un portefeuille digital virtuel rechargeable qui permet aux utilisateurs de l'écosystème i de :
- Recharger leur solde via Wave (et autres opérateurs mobiles) via l'agrégateur **PayDunya**
- Acheter des tickets de transport dans i-ticket
- Souscrire à des abonnements mensuels/hebdomadaires
- Gérer leurs transactions en toute sécurité

### Objectifs

✅ **Simplicité** : Recharge en 3 clics via Wave  
✅ **Sécurité** : Cryptographie PKI et validation en temps réel  
✅ **Interopérabilité** : API REST indépendante consommable par i-ticket et futurs services  
✅ **Traçabilité** : Historique complet des transactions  
✅ **Évolutivité** : Support futur d'Orange Money, Djamo, Free Money via PayDunya  

### Use Cases Principaux

#### Use Case 1: Recharge via Wave
```
1. Utilisateur ouvre i-ticket
2. Va sur "i-Carte" > "Recharger"
3. Sélectionne "Wave" comme méthode
4. Entre le montant (ex: 5000 FCFA)
5. Redirigé vers PayDunya → Wave
6. Paie via Wave (scan QR ou validation USSD)
7. Webhook PayDunya notifie i-carte
8. Solde i-carte mis à jour automatiquement
9. Notification push sur l'app
```

#### Use Case 2: Achat de ticket avec i-carte
```
1. Utilisateur sélectionne ligne de bus dans i-ticket
2. Choisit "Acheter ticket unitaire" (200 FCFA)
3. Sélectionne méthode de paiement: "i-Carte"
4. API i-ticket appelle API i-carte: POST /api/icarte/debit
5. i-carte vérifie le solde (suffisant?)
6. Débite 200 FCFA du portefeuille
7. Retourne QR code PKI au frontend
8. Utilisateur voit son ticket + nouveau solde
```

#### Use Case 3: Abonnement mensuel
```
1. Utilisateur va sur "Abonnements"
2. Sélectionne "Mensuel - Toutes lignes" (4500 FCFA)
3. Choisit paiement: "i-Carte"
4. API débite 4500 FCFA
5. Active l'abonnement pour 30 jours
6. Génère QR code valide illimité pendant 30 jours
7. Auto-renouvellement optionnel
```

---

## 🏗️ ARCHITECTURE

### Architecture Microservice

```
┌─────────────────────────────────────────────────────────────────┐
│                       i-ticket Frontend                          │
│                   (React Native + Expo)                          │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     │ HTTP/REST
                     │
        ┌────────────▼────────────┬──────────────────────┐
        │                         │                      │
┌───────▼──────┐    ┌─────────────▼────────┐   ┌────────▼─────────┐
│   i-carte    │    │   i-ticket Backend   │   │   i-model API    │
│  API Service │    │   (Auth, Tickets)    │   │  (Transport)     │
└───────┬──────┘    └──────────────────────┘   └──────────────────┘
        │
        │
┌───────▼───────────────────────────────────────────────────────┐
│                      PayDunya API                              │
│  (Agrégateur de paiements mobiles - Wave, OM, Djamo)         │
└───────┬───────────────────────────────────────────────────────┘
        │
        │ Webhooks
        │
┌───────▼─────────────────────────────────────┐
│   Payment Providers                         │
│   ├── Wave                                  │
│   ├── Orange Money                          │
│   ├── Djamo                                 │
│   └── Free Money (futur)                    │
└─────────────────────────────────────────────┘
```

### Composants

#### 1. i-carte API (Backend Node.js)
**Responsabilités :**
- Gestion du solde utilisateur (CRUD)
- Initiation de recharges via PayDunya
- Traitement des webhooks PayDunya
- Débit pour achats (tickets, abonnements)
- Historique des transactions
- Statistiques et analytics

**Technologies :**
- Node.js + Express
- PostgreSQL (base principale)
- Redis (cache + sessions)
- PayDunya SDK Node.js

#### 2. PayDunya Integration Layer
**Responsabilités :**
- Abstraction des providers de paiement
- Gestion des webhooks unifiés
- Retry logic en cas d'échec
- Logging des transactions externes

#### 3. i-carte Frontend (intégré à i-ticket)
**Responsabilités :**
- Interface utilisateur du portefeuille
- Formulaire de recharge
- Affichage du solde en temps réel
- Historique des transactions
- Notifications

---

## 🔌 INTÉGRATION PAYDUNYA

### Pourquoi PayDunya?

PayDunya est l'agrégateur de paiements mobiles le plus utilisé en Afrique de l'Ouest. Il permet d'intégrer **Wave, Orange Money, Djamo, Free Money** via une seule API.

**Avantages :**
- ✅ Une seule intégration pour tous les opérateurs
- ✅ Gestion unifiée des webhooks
- ✅ KYC et compliance gérés par PayDunya
- ✅ Support technique local (Dakar)
- ✅ Frais compétitifs (1.5% - 2.5%)

### Configuration PayDunya

#### 1. Créer un compte PayDunya
1. Aller sur [https://paydunya.com](https://paydunya.com)
2. S'inscrire comme "Merchant"
3. Compléter la vérification KYC
4. Récupérer les clés API :
   - `PAYDUNYA_MASTER_KEY`
   - `PAYDUNYA_PRIVATE_KEY`
   - `PAYDUNYA_TOKEN`
   - `PAYDUNYA_PUBLIC_KEY`

#### 2. Installer le SDK PayDunya

```bash
npm install paydunya
```

#### 3. Configuration dans i-carte

**Fichier: `.env`**
```bash
# PayDunya Configuration
PAYDUNYA_MASTER_KEY=your_master_key
PAYDUNYA_PRIVATE_KEY=your_private_key
PAYDUNYA_TOKEN=your_token
PAYDUNYA_PUBLIC_KEY=your_public_key
PAYDUNYA_MODE=live  # ou 'test' pour sandbox
PAYDUNYA_WEBHOOK_URL=https://api.iticket.sn/api/icarte/webhooks/paydunya
PAYDUNYA_RETURN_URL=https://app.iticket.sn/icarte/success
PAYDUNYA_CANCEL_URL=https://app.iticket.sn/icarte/cancel
```

### Architecture PayDunya dans i-carte

```javascript
// src/services/PayDunyaService.js
const PayDunya = require('paydunya');

class PayDunyaService {
  constructor() {
    // Configuration PayDunya
    this.setup = new PayDunya.Setup({
      masterKey: process.env.PAYDUNYA_MASTER_KEY,
      privateKey: process.env.PAYDUNYA_PRIVATE_KEY,
      token: process.env.PAYDUNYA_TOKEN,
      mode: process.env.PAYDUNYA_MODE || 'test'
    });

    // Configuration du store (informations marchant)
    this.store = new PayDunya.Store({
      name: 'i-Ticket',
      tagline: 'Mobilité intelligente au Sénégal',
      phoneNumber: '+221 XX XXX XX XX',
      postalAddress: 'Dakar, Sénégal',
      websiteURL: 'https://iticket.sn',
      logoURL: 'https://iticket.sn/logo.png'
    });

    // Initialiser l'invoice
    this.invoice = new PayDunya.CheckoutInvoice(this.setup, this.store);
  }

  /**
   * Initier une recharge i-Carte via PayDunya
   */
  async initiateRecharge(rechargeData) {
    try {
      const { userId, amount, customerName, customerPhone, customerEmail } = rechargeData;

      // Créer l'invoice PayDunya
      this.invoice.addItem('Recharge i-Carte', 1, amount, amount);
      this.invoice.totalAmount = amount;

      // Informations client
      this.invoice.addCustomData('user_id', userId);
      this.invoice.addCustomData('transaction_type', 'recharge');
      this.invoice.addCustomData('timestamp', new Date().toISOString());

      // URLs de callback
      this.invoice.returnURL = process.env.PAYDUNYA_RETURN_URL;
      this.invoice.cancelURL = process.env.PAYDUNYA_CANCEL_URL;
      
      // Créer la facture
      const result = await this.invoice.create();

      if (result.status === 'success') {
        return {
          success: true,
          token: result.token,
          paymentUrl: result.response_text,
          transactionId: result.token,
          provider: 'paydunya',
          amount: amount,
          status: 'pending'
        };
      } else {
        throw new Error(result.response_text || 'Invoice creation failed');
      }

    } catch (error) {
      logger.error('PayDunya recharge initiation failed:', error);
      return {
        success: false,
        error: error.message,
        code: 'PAYDUNYA_INITIATION_ERROR'
      };
    }
  }

  /**
   * Vérifier le statut d'une transaction PayDunya
   */
  async checkTransactionStatus(token) {
    try {
      const result = await this.invoice.confirm(token);

      return {
        success: true,
        status: result.status, // 'completed', 'pending', 'failed'
        transactionId: result.transaction_id,
        amount: result.invoice.total_amount,
        customerPhone: result.customer.phone,
        paidAt: result.paid_at,
        provider: result.payment_method, // 'wave', 'orange_money', etc.
        metadata: {
          receiptUrl: result.receipt_url,
          customerId: result.customer.id
        }
      };

    } catch (error) {
      logger.error('PayDunya status check failed:', error);
      return {
        success: false,
        error: error.message,
        code: 'PAYDUNYA_STATUS_CHECK_ERROR'
      };
    }
  }

  /**
   * Traiter le webhook PayDunya
   */
  async processWebhook(webhookData) {
    try {
      // PayDunya envoie: data.hash, data.invoice_token
      const token = webhookData.data.invoice_token;
      
      // Confirmer la transaction
      const transactionStatus = await this.checkTransactionStatus(token);

      if (!transactionStatus.success) {
        throw new Error('Transaction verification failed');
      }

      // Extraire les custom_data
      const userId = transactionStatus.metadata.user_id;

      return {
        success: true,
        userId: userId,
        amount: transactionStatus.amount,
        status: transactionStatus.status,
        transactionId: transactionStatus.transactionId,
        provider: transactionStatus.provider,
        paidAt: transactionStatus.paidAt
      };

    } catch (error) {
      logger.error('PayDunya webhook processing failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new PayDunyaService();
```

---

## 💾 MODÈLE DE DONNÉES

### Table: `icarte_wallets`

Stocke le solde de chaque utilisateur.

```sql
CREATE TABLE icarte_wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  balance DECIMAL(10, 2) DEFAULT 0.00 NOT NULL CHECK (balance >= 0),
  currency VARCHAR(3) DEFAULT 'XOF' NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'closed')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);
```

### Table: `icarte_transactions`

Historique complet de toutes les transactions i-carte.

```sql
CREATE TABLE icarte_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL REFERENCES icarte_wallets(id) ON DELETE CASCADE,
  
  -- Type de transaction
  type VARCHAR(20) NOT NULL CHECK (type IN ('credit', 'debit', 'refund', 'transfer')),
  
  -- Montants
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) DEFAULT 'XOF' NOT NULL,
  previous_balance DECIMAL(10, 2) NOT NULL,
  new_balance DECIMAL(10, 2) NOT NULL,
  
  -- Statut
  status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  
  -- Identifiants
  transaction_id VARCHAR(255) NOT NULL UNIQUE,
  external_transaction_id VARCHAR(255), -- PayDunya/Wave transaction ID
  
  -- Provider (pour les recharges)
  provider VARCHAR(50), -- 'paydunya', 'wave', 'orange_money', 'djamo'
  payment_method VARCHAR(50), -- 'wave', 'orange_money' (provider réel utilisé)
  
  -- Description
  description TEXT,
  
  -- Métadonnées
  metadata JSONB, -- {ticket_id, subscription_id, order_id, etc.}
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  failed_at TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_wallet_id (wallet_id),
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_transaction_id (transaction_id),
  INDEX idx_external_transaction_id (external_transaction_id),
  INDEX idx_created_at (created_at)
);
```

### Table: `icarte_recharges`

Suivi spécifique des recharges via PayDunya.

```sql
CREATE TABLE icarte_recharges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_id UUID NOT NULL REFERENCES icarte_transactions(id) ON DELETE CASCADE,
  
  -- PayDunya
  paydunya_token VARCHAR(255) UNIQUE,
  paydunya_invoice_url TEXT,
  paydunya_status VARCHAR(50), -- 'pending', 'completed', 'cancelled'
  
  -- Montant
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'XOF',
  
  -- Provider final utilisé
  payment_method VARCHAR(50), -- 'wave', 'orange_money', 'djamo'
  payment_provider_transaction_id VARCHAR(255), -- Wave/OM transaction ID
  
  -- Customer info
  customer_phone VARCHAR(20),
  customer_email VARCHAR(100),
  customer_name VARCHAR(255),
  
  -- URLs
  return_url TEXT,
  cancel_url TEXT,
  receipt_url TEXT,
  
  -- Metadata
  metadata JSONB,
  
  -- Timestamps
  initiated_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  cancelled_at TIMESTAMP,
  expires_at TIMESTAMP, -- Expiration de l'invoice PayDunya (24h)
  
  INDEX idx_user_id (user_id),
  INDEX idx_paydunya_token (paydunya_token),
  INDEX idx_paydunya_status (paydunya_status),
  INDEX idx_initiated_at (initiated_at)
);
```

### Table: `icarte_subscriptions`

Gestion des abonnements payés via i-carte.

```sql
CREATE TABLE icarte_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL REFERENCES icarte_wallets(id) ON DELETE CASCADE,
  
  -- Type d'abonnement
  type VARCHAR(50) NOT NULL CHECK (type IN ('daily', 'weekly', 'monthly', 'yearly')),
  
  -- Tarif
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'XOF',
  
  -- Couverture
  coverage VARCHAR(50) DEFAULT 'all_lines' CHECK (coverage IN ('all_lines', 'single_line', 'zone')),
  route_id VARCHAR(50), -- Si single_line
  zone VARCHAR(50), -- Si zone
  
  -- Statut
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled', 'expired')),
  
  -- Durée
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  auto_renew BOOLEAN DEFAULT false,
  
  -- Paiement
  payment_transaction_id UUID REFERENCES icarte_transactions(id),
  
  -- Métadonnées
  metadata JSONB,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  cancelled_at TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_end_date (end_date),
  INDEX idx_auto_renew (auto_renew)
);
```

---

## 🔗 API ENDPOINTS

### Base URL
```
https://api.iticket.sn/api/icarte
```

### Authentication
Toutes les requêtes nécessitent un JWT token:
```http
Authorization: Bearer <jwt_token>
```

---

### 1. Obtenir le solde i-carte

**Endpoint:** `GET /api/icarte/wallet`  
**Auth:** Required  

**Request:**
```http
GET /api/icarte/wallet HTTP/1.1
Host: api.iticket.sn
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "wallet_123",
      "userId": "user_456",
      "balance": 15000.00,
      "currency": "XOF",
      "status": "active",
      "lastUpdated": "2025-01-15T10:30:00Z"
    },
    "recentTransactions": [
      {
        "id": "txn_789",
        "type": "credit",
        "amount": 5000.00,
        "description": "Recharge via Wave",
        "createdAt": "2025-01-15T09:00:00Z"
      }
    ]
  }
}
```

---

### 2. Initier une recharge via PayDunya (Wave)

**Endpoint:** `POST /api/icarte/recharge/initiate`  
**Auth:** Required  

**Request:**
```json
{
  "amount": 5000,
  "paymentMethod": "wave",
  "customerPhone": "+221771234567",
  "customerName": "Abdoulaye Diallo",
  "customerEmail": "abdoulaye@example.com"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "rechargeId": "recharge_abc123",
    "paydunya": {
      "token": "paydunya_xyz789",
      "paymentUrl": "https://paydunya.com/checkout/paydunya_xyz789",
      "qrCodeUrl": "https://paydunya.com/qr/paydunya_xyz789",
      "expiresAt": "2025-01-16T10:30:00Z"
    },
    "amount": 5000,
    "currency": "XOF",
    "status": "pending",
    "transactionId": "txn_icarte_5000_wave_20250115"
  }
}
```

**Instructions pour l'utilisateur:**
1. L'app ouvre `paymentUrl` dans un WebView ou navigateur externe
2. L'utilisateur voit l'interface PayDunya
3. Il choisit Wave (ou scan QR code)
4. Paie via Wave app
5. PayDunya redirige vers `return_url` avec succès
6. Webhook PayDunya notifie i-carte backend
7. Backend met à jour le solde i-carte
8. App refresh le solde automatiquement

---

### 3. Webhook PayDunya (Backend endpoint)

**Endpoint:** `POST /api/icarte/webhooks/paydunya`  
**Auth:** None (validated by signature)  

**PayDunya envoie:**
```json
{
  "data": {
    "hash": "abc123...",
    "invoice_token": "paydunya_xyz789"
  }
}
```

**Flow backend:**
```javascript
// Route: POST /api/icarte/webhooks/paydunya
router.post('/webhooks/paydunya', async (req, res) => {
  try {
    const webhookData = req.body;
    
    // 1. Valider le webhook PayDunya
    const result = await PayDunyaService.processWebhook(webhookData);
    
    if (!result.success) {
      throw new Error('Webhook validation failed');
    }
    
    // 2. Récupérer la recharge en attente
    const recharge = await db('icarte_recharges')
      .where('paydunya_token', result.token)
      .first();
    
    if (!recharge) {
      throw new Error('Recharge not found');
    }
    
    // 3. Vérifier le statut
    if (result.status === 'completed') {
      // 4. Créditer le wallet i-carte
      const creditResult = await ICarteService.processICarteRecharge(
        recharge.user_id,
        result.amount,
        result.transactionId,
        'paydunya',
        {
          paymentMethod: result.provider, // 'wave', 'orange_money'
          paydunya_token: result.token,
          external_transaction_id: result.transactionId,
          customer_phone: result.customerPhone
        }
      );
      
      // 5. Mettre à jour la recharge
      await db('icarte_recharges')
        .where('id', recharge.id)
        .update({
          paydunya_status: 'completed',
          payment_method: result.provider,
          payment_provider_transaction_id: result.transactionId,
          completed_at: new Date()
        });
      
      // 6. Envoyer une notification push à l'utilisateur
      await NotificationService.send(recharge.user_id, {
        title: 'Recharge réussie ✅',
        body: `Votre i-Carte a été rechargée de ${result.amount} FCFA via ${result.provider}`,
        data: { type: 'recharge_success', amount: result.amount }
      });
      
      logger.info('Recharge completed via webhook:', {
        rechargeId: recharge.id,
        amount: result.amount,
        provider: result.provider
      });
    }
    
    // Répondre à PayDunya
    res.json({ success: true });
    
  } catch (error) {
    logger.error('PayDunya webhook error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
```

---

### 4. Débiter i-carte pour achat de ticket

**Endpoint:** `POST /api/icarte/debit`  
**Auth:** Required  

**Request:**
```json
{
  "amount": 200,
  "description": "Ticket unitaire Ligne 4 AFTU",
  "metadata": {
    "ticketId": "ticket_123",
    "routeId": "RT_AFTU_4",
    "type": "single_trip"
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "transaction": {
      "id": "txn_debit_456",
      "type": "debit",
      "amount": 200,
      "previousBalance": 15000,
      "newBalance": 14800,
      "description": "Ticket unitaire Ligne 4 AFTU",
      "status": "completed",
      "createdAt": "2025-01-15T11:00:00Z"
    },
    "wallet": {
      "balance": 14800,
      "currency": "XOF"
    }
  }
}
```

---

### 5. Souscrire à un abonnement

**Endpoint:** `POST /api/icarte/subscriptions/subscribe`  
**Auth:** Required  

**Request:**
```json
{
  "type": "monthly",
  "coverage": "all_lines",
  "autoRenew": true
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "subscription": {
      "id": "sub_789",
      "type": "monthly",
      "amount": 4500,
      "coverage": "all_lines",
      "status": "active",
      "startDate": "2025-01-15T00:00:00Z",
      "endDate": "2025-02-15T00:00:00Z",
      "autoRenew": true
    },
    "transaction": {
      "id": "txn_sub_456",
      "type": "debit",
      "amount": 4500,
      "description": "Abonnement mensuel toutes lignes"
    },
    "wallet": {
      "balance": 10300,
      "currency": "XOF"
    }
  }
}
```

---

### 6. Historique des transactions

**Endpoint:** `GET /api/icarte/transactions`  
**Auth:** Required  

**Query Params:**
- `page` (default: 1)
- `limit` (default: 20)
- `type` (optional: 'credit', 'debit', 'refund')
- `startDate` (optional: ISO 8601)
- `endDate` (optional: ISO 8601)

**Request:**
```http
GET /api/icarte/transactions?page=1&limit=10&type=credit HTTP/1.1
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "txn_123",
        "type": "credit",
        "amount": 5000,
        "currency": "XOF",
        "description": "Recharge via Wave",
        "provider": "paydunya",
        "paymentMethod": "wave",
        "status": "completed",
        "createdAt": "2025-01-15T09:00:00Z"
      },
      {
        "id": "txn_124",
        "type": "debit",
        "amount": 200,
        "currency": "XOF",
        "description": "Ticket unitaire Ligne 4",
        "status": "completed",
        "createdAt": "2025-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 45,
      "totalPages": 5
    }
  }
}
```

---

### 7. Statistiques i-carte

**Endpoint:** `GET /api/icarte/statistics`  
**Auth:** Required  

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "currentBalance": 14800,
    "currency": "XOF",
    "totalRecharges": 25000,
    "totalSpending": 10200,
    "monthlyStats": {
      "recharges": 10000,
      "spending": 3500,
      "transactions": 18
    },
    "topCategories": [
      { "category": "Tickets", "amount": 5000, "percentage": 49 },
      { "category": "Abonnements", "amount": 4500, "percentage": 44 },
      { "category": "Autres", "amount": 700, "percentage": 7 }
    ],
    "savingsTips": [
      "Économisez 40% avec un abonnement mensuel au lieu de tickets unitaires",
      "Rechargez 10 000 FCFA et recevez 5% de bonus"
    ]
  }
}
```

---

## 💳 FLUX DE PAIEMENT WAVE VIA PAYDUNYA

### Séquence complète

```
┌───────────┐                ┌──────────────┐               ┌────────────┐              ┌──────────┐
│ i-ticket  │                │   i-carte    │               │  PayDunya  │              │   Wave   │
│  Mobile   │                │   Backend    │               │    API     │              │   API    │
└─────┬─────┘                └──────┬───────┘               └─────┬──────┘              └────┬─────┘
      │                             │                             │                          │
      │  1. Recharge 5000 FCFA      │                             │                          │
      ├────────────────────────────>│                             │                          │
      │                             │  2. Create PayDunya Invoice │                          │
      │                             ├────────────────────────────>│                          │
      │                             │                             │                          │
      │                             │  3. Invoice Token + URL     │                          │
      │                             │<────────────────────────────┤                          │
      │  4. Payment URL             │                             │                          │
      │<────────────────────────────┤                             │                          │
      │                             │                             │                          │
      │  5. Open WebView/Browser    │                             │                          │
      ├─────────────────────────────┼─────────────────────────────>                          │
      │                             │                             │                          │
      │  6. Select Wave as method   │                             │                          │
      ├─────────────────────────────┼─────────────────────────────>                          │
      │                             │                             │  7. Redirect to Wave     │
      │                             │                             ├─────────────────────────>│
      │                             │                             │                          │
      │  8. Wave Payment UI         │                             │                          │
      │<────────────────────────────┼─────────────────────────────┼──────────────────────────│
      │                             │                             │                          │
      │  9. User validates payment  │                             │                          │
      ├─────────────────────────────┼─────────────────────────────┼─────────────────────────>│
      │                             │                             │                          │
      │                             │                             │  10. Payment Success     │
      │                             │                             │<─────────────────────────┤
      │                             │  11. Webhook Notification   │                          │
      │                             │<────────────────────────────┤                          │
      │                             │                             │                          │
      │                             │  12. Confirm Transaction    │                          │
      │                             ├────────────────────────────>│                          │
      │                             │                             │                          │
      │                             │  13. Transaction Details    │                          │
      │                             │<────────────────────────────┤                          │
      │                             │                             │                          │
      │                             │  14. Credit i-carte Wallet  │                          │
      │                             │  (DB Transaction)           │                          │
      │                             │                             │                          │
      │  15. Push Notification      │                             │                          │
      │<────────────────────────────┤                             │                          │
      │  "Recharge réussie! +5000"  │                             │                          │
      │                             │                             │                          │
      │  16. Refresh Wallet Balance │                             │                          │
      ├────────────────────────────>│                             │                          │
      │                             │                             │                          │
      │  17. Updated Balance        │                             │                          │
      │<────────────────────────────┤                             │                          │
      │                             │                             │                          │
```

### Gestion des erreurs

#### Cas 1: Paiement échoué (Wave)
```
1. Wave refuse le paiement (solde insuffisant, annulation utilisateur)
2. PayDunya notifie i-carte: status='failed'
3. i-carte met à jour la recharge: status='failed'
4. Push notification: "Paiement échoué. Veuillez réessayer."
5. Utilisateur peut retry
```

#### Cas 2: Webhook manqué
```
1. Webhook PayDunya échoue (serveur down, timeout)
2. Polling automatique toutes les 30s pendant 5 min
3. GET /api/icarte/recharges/:id/status (frontend)
4. Backend appelle PayDunya.checkTransactionStatus()
5. Si completed, crédite le wallet
```

#### Cas 3: Timeout utilisateur
```
1. Utilisateur ferme l'app avant de payer
2. Invoice PayDunya expire après 24h
3. Cron job vérifie les recharges expired
4. Met à jour status='expired'
5. Libère les ressources
```

---

## 📅 SYSTÈME D'ABONNEMENTS

### Types d'abonnements

| Type | Durée | Prix | Couverture | Avantages |
|------|-------|------|------------|-----------|
| **Quotidien** | 1 jour | 150 FCFA | Toutes lignes | Essai court terme |
| **Hebdomadaire** | 7 jours | 800 FCFA | Toutes lignes | -20% vs tickets unitaires |
| **Mensuel** | 30 jours | 4500 FCFA | Toutes lignes | -40% vs tickets unitaires |
| **Annuel** | 365 jours | 45000 FCFA | Toutes lignes | -50% + 2 mois gratuits |

### Calcul du prix

**Ticket unitaire:** 200 FCFA  
**Moyenne trajets/jour:** 2 (aller-retour)  
**Trajets/mois:** 60 (2 × 30 jours)  
**Coût tickets unitaires/mois:** 60 × 200 = **12 000 FCFA**  

**Abonnement mensuel:** **4500 FCFA** → **Économie: 62.5%**

### Tarifs sociaux

#### Étudiants (-30%)
```json
{
  "type": "monthly",
  "socialCategory": "student",
  "originalPrice": 4500,
  "discount": 1350,
  "finalPrice": 3150,
  "justification": "carte_etudiant.jpg"
}
```

#### Seniors (-30%)
```json
{
  "type": "monthly",
  "socialCategory": "senior",
  "originalPrice": 4500,
  "discount": 1350,
  "finalPrice": 3150,
  "verificationType": "age_verification"
}
```

#### Chômeurs (-40%)
```json
{
  "type": "monthly",
  "socialCategory": "unemployed",
  "originalPrice": 4500,
  "discount": 1800,
  "finalPrice": 2700,
  "justification": "certificat_chomage.pdf"
}
```

### Auto-renouvellement

**Flow:**
```javascript
// Cron job quotidien: 00:00 UTC
async function renewSubscriptions() {
  // 1. Trouver les abonnements expirant dans 24h avec auto_renew=true
  const expiringSubscriptions = await db('icarte_subscriptions')
    .where('auto_renew', true)
    .where('status', 'active')
    .whereBetween('end_date', [new Date(), addDays(new Date(), 1)])
    .join('icarte_wallets', 'icarte_subscriptions.wallet_id', 'icarte_wallets.id')
    .select('icarte_subscriptions.*', 'icarte_wallets.balance');

  for (const sub of expiringSubscriptions) {
    // 2. Vérifier le solde
    if (sub.balance < sub.amount) {
      // Envoyer notification: "Solde insuffisant pour renouveler votre abonnement"
      await NotificationService.send(sub.user_id, {
        title: 'Renouvellement échoué',
        body: `Rechargez votre i-Carte de ${sub.amount} FCFA pour renouveler votre abonnement`,
        data: { type: 'renewal_failed', subscriptionId: sub.id }
      });
      continue;
    }

    // 3. Débiter le wallet
    await ICarteService.processICarteDebit(
      sub.user_id,
      sub.amount,
      `renew_${sub.id}_${Date.now()}`,
      `Renouvellement abonnement ${sub.type}`,
      { subscriptionId: sub.id, autoRenew: true }
    );

    // 4. Étendre l'abonnement
    const newEndDate = addDays(sub.end_date, getSubscriptionDuration(sub.type));
    await db('icarte_subscriptions')
      .where('id', sub.id)
      .update({
        end_date: newEndDate,
        updated_at: new Date()
      });

    // 5. Notification succès
    await NotificationService.send(sub.user_id, {
      title: 'Abonnement renouvelé ✅',
      body: `Votre abonnement ${sub.type} a été renouvelé jusqu'au ${formatDate(newEndDate)}`,
      data: { type: 'renewal_success', subscriptionId: sub.id }
    });
  }
}
```

---

## 🔒 SÉCURITÉ

### 1. Cryptographie PKI

Chaque transaction i-carte génère un QR code PKI:

```javascript
const pkiService = require('./services/pkiService');

// Générer un ticket avec QR code PKI
const ticket = {
  id: 'ticket_123',
  userId: 'user_456',
  routeId: 'RT_AFTU_4',
  amount: 200,
  validUntil: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2h
};

const qrCodeData = await pkiService.generateQRCode(ticket);
// qrCodeData: "PKI:eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."

// Validation par le contrôleur
const isValid = await pkiService.validateQRCode(qrCodeData);
```

### 2. Protection contre la fraude

#### A. Double-dépense
```javascript
// Vérifier qu'un ticket n'a pas déjà été validé
const existingValidation = await db('ticket_validations')
  .where('ticket_id', ticketId)
  .where('created_at', '>', subtractMinutes(new Date(), 10))
  .first();

if (existingValidation) {
  throw new Error('Ticket already validated within 10 minutes');
}
```

#### B. Géolocalisation anti-téléportation
```javascript
// Vérifier que l'utilisateur est physiquement dans le bus
const lastValidation = await getLastValidation(userId);
if (lastValidation) {
  const distance = calculateDistance(
    lastValidation.location,
    currentValidation.location
  );
  const timeElapsed = currentValidation.timestamp - lastValidation.timestamp;
  const speed = distance / (timeElapsed / 3600); // km/h

  if (speed > 100) { // Impossible de se déplacer à >100 km/h entre validations
    throw new Error('Impossible travel speed detected');
  }
}
```

#### C. Rate limiting

```javascript
const rateLimit = require('express-rate-limit');

// Limite de recharges: 10 par heure
const rechargeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: 'Trop de tentatives de recharge. Veuillez réessayer dans 1 heure.'
});

router.post('/recharge/initiate', verifyToken, rechargeLimiter, async (req, res) => {
  // ...
});
```

### 3. Conformité RGPD/Données personnelles

```javascript
// Anonymisation des données après 5 ans
async function anonymizeOldTransactions() {
  await db('icarte_transactions')
    .where('created_at', '<', subtractYears(new Date(), 5))
    .update({
      metadata: db.raw("jsonb_set(metadata, '{anonymized}', 'true')"),
      description: 'Transaction anonymisée (>5 ans)'
    });
}
```

---

## 🚀 IMPLÉMENTATION

### Phase 1: Backend i-carte (4 semaines)

#### Semaine 1: Setup + PayDunya
- [ ] Créer projet Node.js + Express
- [ ] Configurer PostgreSQL + Redis
- [ ] Créer tables: `icarte_wallets`, `icarte_transactions`, `icarte_recharges`
- [ ] Intégrer SDK PayDunya
- [ ] Tester PayDunya en mode sandbox

#### Semaine 2: Core API
- [ ] Endpoint: `GET /wallet` (solde)
- [ ] Endpoint: `POST /recharge/initiate` (PayDunya)
- [ ] Endpoint: `POST /webhooks/paydunya` (callback)
- [ ] Endpoint: `POST /debit` (achats)
- [ ] Service: `ICarteService.processICarteRecharge()`
- [ ] Service: `ICarteService.processICarteDebit()`

#### Semaine 3: Abonnements
- [ ] Table: `icarte_subscriptions`
- [ ] Endpoint: `POST /subscriptions/subscribe`
- [ ] Endpoint: `GET /subscriptions/my`
- [ ] Endpoint: `POST /subscriptions/cancel`
- [ ] Cron job: Auto-renouvellement
- [ ] Tarifs sociaux (étudiants, seniors, chômeurs)

#### Semaine 4: Historique + Stats
- [ ] Endpoint: `GET /transactions` (historique)
- [ ] Endpoint: `GET /statistics` (analytics)
- [ ] Dashboard: Métriques temps réel
- [ ] Tests unitaires (Jest)
- [ ] Tests d'intégration (Supertest)
- [ ] Documentation API (Swagger)

### Phase 2: Frontend i-ticket (3 semaines)

#### Semaine 5: Interface i-carte
- [ ] Écran: `ICarteScreen.tsx` (solde, bouton recharge)
- [ ] Composant: `RechargeModal.tsx` (formulaire)
- [ ] Composant: `BalanceCard.tsx` (affichage solde)
- [ ] Navigation: Ajouter onglet "i-Carte"

#### Semaine 6: Flow de recharge
- [ ] Intégrer PayDunya WebView
- [ ] Gestion des redirections (success/cancel)
- [ ] Polling du statut de recharge
- [ ] Notification push (recharge réussie)
- [ ] Animation solde mis à jour

#### Semaine 7: Abonnements
- [ ] Écran: `SubscriptionsScreen.tsx`
- [ ] Composant: `SubscriptionCard.tsx` (tarifs)
- [ ] Composant: `MySubscription.tsx` (abonnement actif)
- [ ] Flow: Souscription + paiement i-carte
- [ ] Auto-renouvellement toggle

### Phase 3: Tests & Production (2 semaines)

#### Semaine 8: Tests
- [ ] Tests E2E (Detox)
- [ ] Test flow complet: Recharge → Achat ticket
- [ ] Test flow: Abonnement mensuel
- [ ] Load testing (Artillery)
- [ ] Security audit (OWASP ZAP)

#### Semaine 9: Déploiement
- [ ] Configurer production PayDunya
- [ ] Déployer backend (AWS/Heroku/DigitalOcean)
- [ ] Configurer webhooks production
- [ ] Monitoring (Sentry, Datadog)
- [ ] Lancement beta (100 utilisateurs)
- [ ] Feedback + corrections
- [ ] Lancement production

---

## 📊 ROADMAP

### Q1 2025 (Janvier - Mars) - MVP
- ✅ Spécification technique i-carte
- [ ] Intégration PayDunya Wave
- [ ] Recharge i-carte fonctionnelle
- [ ] Débit pour tickets unitaires
- [ ] Historique des transactions
- [ ] Lancement beta

### Q2 2025 (Avril - Juin) - Abonnements
- [ ] Système d'abonnements complet
- [ ] Tarifs sociaux automatisés
- [ ] Auto-renouvellement
- [ ] Support Orange Money via PayDunya
- [ ] Support Djamo via PayDunya
- [ ] Analytics avancés

### Q3 2025 (Juillet - Septembre) - Optimisation
- [ ] Cashback program (5% sur recharges >10 000 FCFA)
- [ ] Parrainage (+500 FCFA offerts)
- [ ] Carte i-carte physique NFC
- [ ] Bornes de recharge automatiques
- [ ] Dashboard B2B pour opérateurs

### Q4 2025 (Octobre - Décembre) - Expansion
- [ ] Support Free Money via PayDunya
- [ ] Wallet-to-wallet transfers
- [ ] Paiement commerçants partenaires (boulangerie, kiosque)
- [ ] Intégration Google Pay / Apple Pay
- [ ] Expansion nationale (Saint-Louis, Thiès, Kaolack)

---

## 📞 SUPPORT

**Projet:** i-carte - Portefeuille digital virtuel  
**Version:** 1.0.0  
**Date:** Janvier 2025  
**Organisation:** i-ecosystem

### Ressources

- **Documentation PayDunya:** [https://paydunya.com/developers](https://paydunya.com/developers)
- **API i-carte (Swagger):** `https://api.iticket.sn/docs`
- **Support technique:** support@iticket.sn

---

**🎉 i-carte : Le futur du paiement mobile au Sénégal 🇸🇳**
