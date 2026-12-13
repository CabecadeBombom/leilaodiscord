// src/utils/idGenerator.js
const crypto = require('crypto');

/**
 * Gera um ID hexadecimal único para o sorteio.
 * Exemplo de saída: 'e1f5af1a4df44b52'
 */
function generateDrawId() {
    // Gera 8 bytes aleatórios e converte para string hexadecimal (16 caracteres)
    return crypto.randomBytes(8).toString('hex');
}

module.exports = { generateDrawId };