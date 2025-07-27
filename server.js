// server.js
require('dotenv').config(); // Charge les variables d'environnement du fichier .env

const express = require('express');
// TRÈS IMPORTANT : Remplacez 'sk_test_VOTRE_CLE_SECRETE_STRIPE' par votre VRAIE clé secrète de test Stripe
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const port = 3000; // Le port sur lequel votre serveur écoutera

// Middleware : Traitement des requêtes entrantes
app.use(bodyParser.json()); // Permet d'analyser les corps de requête JSON (ce que votre app mobile enverra)
app.use(cors()); // Permet à votre application mobile (sur un domaine/port différent) de communiquer avec ce serveur

// --- Routes de votre API ---

// Route de test simple : pour vérifier que le serveur tourne bien
// Accédez à http://localhost:3000/ dans votre navigateur
app.get('/', (req, res) => {
  res.send('Serveur backend Stripe est bien en marche !');
});

// Route principale pour créer les paramètres du Payment Sheet
// Votre application mobile fera une requête POST à http://192.168.1.102:3000/create-payment-sheet
app.post('/create-payment-sheet', async (req, res) => {
  // Récupère les données (montant, devise, ID de vidéo) envoyées par l'application mobile
  const { amount, currency, videoId } = req.body;

  // Vérification basique des données reçues
  if (!amount || !currency || !videoId) {
    console.error("Paramètres manquants pour /create-payment-sheet:", req.body);
    return res.status(400).json({ error: "Missing required parameters: amount, currency, videoId" });
  }

  try {
    // 1. Créer un client Stripe (Customer) - recommandé pour le suivi et les paiements futurs
    const customer = await stripe.customers.create();

    // 2. Créer une clé éphémère (Ephemeral Key) pour sécuriser la communication mobile-serveur Stripe
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' } // Assurez-vous que cette version correspond à celle de votre SDK Stripe
    );

    // 3. Créer l'intention de paiement (Payment Intent)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100), // Stripe attend les montants en centimes (ex: 5.00 EUR -> 500)
      currency: currency,
      customer: customer.id, // Associe l'intention au client créé
      payment_method_types: ['card'], // Types de méthodes de paiement acceptées
      metadata: { video_id: videoId }, // Vous pouvez ajouter des informations supplémentaires ici
    });

    // 4. Envoyer les données nécessaires à l'application mobile
    res.json({
      paymentIntent: paymentIntent.client_secret,    // Le secret client de l'intention de paiement
      ephemeralKey: ephemeralKey.secret,             // La clé éphémère
      customer: customer.id,                         // L'ID du client Stripe
      // TRÈS IMPORTANT : Remplacez 'pk_test_VOTRE_CLE_PUBLISHABLE_STRIPE' par votre VRAIE clé publiable de test Stripe
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });

  } catch (error) {
    // Gestion des erreurs
    console.error("Erreur côté backend lors de la création du Payment Sheet:", error.message);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// --- Démarrage du serveur ---
// '0.0.0.0' signifie que le serveur sera accessible depuis toutes les interfaces réseau (localhost et votre IP locale)
app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
  console.log(`Accessible depuis votre réseau local via http://192.168.1.102:${port}`);
});