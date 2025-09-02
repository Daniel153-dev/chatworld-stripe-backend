require('dotenv').config();
const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(cors());

// Vérification des variables d'environnement
if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PUBLISHABLE_KEY) {
  console.error("Erreur: Les variables d'environnement STRIPE_SECRET_KEY et STRIPE_PUBLISHABLE_KEY doivent être définies.");
  process.exit(1);
}

// Route de test
app.get('/', (req, res) => {
  res.send('Serveur backend Stripe est bien en marche !');
});

// Route pour les vidéos
app.post('/create-payment-sheet', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet:", req.body);
    const { amount, currency, videoId } = req.body;
    if (!amount || !currency || !videoId) {
      console.error("Paramètres manquants pour /create-payment-sheet:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency, videoId" });
    }

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée");

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100), // Convertit le montant en cents
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { video_id: videoId },
    });
    console.log("PaymentIntent créé:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour les produits
app.post('/create-payment-sheet-products', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet-products:", req.body);
    const { amount, currency } = req.body;
    if (!amount || !currency) {
      console.error("Paramètres manquants pour /create-payment-sheet-products:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency" });
    }

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée");

    // Utilise directement la valeur envoyée (en cents)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount, // Utilise directement la valeur envoyée (3200 cents)
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { purpose: 'product_promotion' },
    });
    console.log("PaymentIntent créé:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet-products:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Démarrage du serveur
app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
});
