// src/config/firebase.js
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// Importa o arquivo JSON que colocamos na raiz do projeto
const serviceAccount = require('../../firebase-adminsdk.json');

// Inicializa o aplicativo do Firebase de forma modular
const app = initializeApp({
    credential: cert(serviceAccount)
});

// Instancia o banco de dados Firestore
const db = getFirestore(app);

console.log('[FIREBASE] Conectado ao Firestore com sucesso.');

module.exports = { db };