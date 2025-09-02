// server.js
require('dotenv').config(); // Charge les variables d'environnement du fichier .env

const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware : Traitement des requêtes entrantes
app.use(bodyParser.json());
app.use(cors());

// --- Routes de votre API ---

// Route de test simple : pour vérifier que le serveur tourne bien
app.get('/', (req, res) => {
    res.send('Serveur backend Stripe est bien en marche !');
});

// Route 1 : Pour le paiement des vidéos
// Votre application mobile fera une requête POST à /create-payment-sheet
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
            { apiVersion: '2024-06-20' } // Il est important de mettre à jour cette version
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
        console.error("Erreur côté backend lors de la création du Payment Sheet (vidéo):", error.message);
        res.status(500).json({ error: error.message || "Erreur interne du serveur." });
    }
});

// Route 2 : Pour le paiement de la publication de produits
// Votre application mobile doit appeler cette nouvelle route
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
            { apiVersion: '2024-06-20' } // Même version que l'autre route pour la cohérence
        );
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(parseFloat(amount) * 100),
            currency: currency,
            customer: customer.id,
            payment_method_types: ['card'],
        });

        res.json({
            paymentIntent: paymentIntent.client_secret,
            ephemeralKey: ephemeralKey.secret,
            customer: customer.id,
            publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
        });

    } catch (error) {
        console.error("Erreur côté backend lors de la création du Payment Sheet (produit):", error.message);
        res.status(500).json({ error: error.message || "Erreur interne du serveur." });
    }
});


// --- Démarrage du serveur ---
app.listen(port, '0.0.0.0', () => {
    console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
    console.log(`Accessible depuis votre réseau local via http://192.168.1.102:${port}`);
});