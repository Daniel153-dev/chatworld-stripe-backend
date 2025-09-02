// server.js
require('dotenv').config(); // Charge les variables d'environnement du fichier .env

const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use(cors());

// --- Routes de votre API ---

// Route de test simple
app.get('/', (req, res) => {
    res.send('Serveur backend Stripe est bien en marche !');
});

// Route pour créer les paramètres du Payment Sheet pour la publication de produits et vidéos
// Cette route doit correspondre à l'URL appelée par votre application mobile
app.post('/create-payment-sheet-products', async (req, res) => {
    // Vérification de la clé secrète
    if (!process.env.STRIPE_SECRET_KEY) {
        console.error("Clé secrète Stripe non configurée.");
        return res.status(500).json({ error: "La clé secrète Stripe n'est pas configurée." });
    }

    // Récupère les données envoyées par l'application mobile (montant, devise et ID de vidéo)
    const { amount, currency, videoId } = req.body;

    // Vérification des données reçues
    if (!amount || !currency || !videoId) {
        console.error("Paramètres manquants pour /create-payment-sheet-products:", req.body);
        return res.status(400).json({ error: "Missing required parameters: amount, currency, videoId" });
    }

    try {
        // 1. Créer un client Stripe (Customer)
        const customer = await stripe.customers.create();

        // 2. Créer une clé éphémère (Ephemeral Key)
        const ephemeralKey = await stripe.ephemeralKeys.create(
            { customer: customer.id },
            { apiVersion: '2024-06-20' } // Il est crucial de mettre à jour cette version
        );

        // 3. Créer l'intention de paiement (Payment Intent)
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(parseFloat(amount) * 100),
            currency: currency,
            customer: customer.id,
            payment_method_types: ['card'],
            metadata: { video_id: videoId }, // Rétabli la métadonnée pour le suivi
        });

        // 4. Envoyer les données à l'application mobile
        res.json({
            paymentIntent: paymentIntent.client_secret,
            ephemeralKey: ephemeralKey.secret,
            customer: customer.id,
            publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
        });

    } catch (error) {
        console.error("Erreur côté backend lors de la création du Payment Sheet:", error.message);
        res.status(500).json({ error: error.message || "Erreur interne du serveur." });
    }
});

// --- Démarrage du serveur ---
app.listen(port, '0.0.0.0', () => {
    console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
});