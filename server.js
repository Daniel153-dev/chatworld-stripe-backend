require('dotenv').config();
const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(bodyParser.json());
app.use(cors());

// Route de test
app.get('/', (req, res) => {
  res.send('Serveur backend Stripe est bien en marche !');
});

// Route pour les vidéos
app.post('/create-payment-sheet', async (req, res) => {
  const { amount, currency, videoId } = req.body;
  if (!amount || !currency || !videoId) {
    console.error("Paramètres manquants pour /create-payment-sheet:", req.body);
    return res.status(400).json({ error: "Missing required parameters: amount, currency, videoId" });
  }
  try {
    const customer = await stripe.customers.create();
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100),
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { video_id: videoId },
    });
    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur côté backend:", error.message);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour les produits
app.post('/create-payment-sheet-products', async (req, res) => {
  const { amount, currency } = req.body;
  if (!amount || !currency) {
    console.error("Paramètres manquants pour /create-payment-sheet-products:", req.body);
    return res.status(400).json({ error: "Missing required parameters: amount, currency" });
  }
  try {
    const customer = await stripe.customers.create();
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100),
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { purpose: 'product_promotion' }, // Pour différencier des vidéos
    });
    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur côté backend:", error.message);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Démarrage du serveur
app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
  console.log(`Accessible depuis votre réseau local via http://192.168.1.102:${port}`);
});
