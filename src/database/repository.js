// src/database/repository.js
const { db } = require('../config/firebase');

/**
 * Salva o resultado de um sorteio/leilão no Firestore.
 * Coleção: 'draws'
 */
// Dentro de src/database/repository.js (Substitua a função saveDraw)

async function saveDraw(drawData) {
    try {
        const { drawId, itemName, quantity, winners, losers, globalItemCount, timestamp } = drawData;
        
        const drawRef = db.collection('draws').doc(drawId);
        
        await drawRef.set({
            itemName,
            quantity,
            winners, 
            losers,  
            globalItemCount: globalItemCount || 0, // <--- NOVO CAMPO ADICIONADO
            timestamp: timestamp || new Date()
        });

        return drawId;
    } catch (error) {
        console.error(`[ERRO] Falha ao salvar o sorteio ${drawData.drawId}:`, error);
        throw error;
    }
}
/**
 * Busca os dados de um sorteio anterior através do seu ID.
 * Usado para as regras de prioridade (Azarados e Vencedores passados).
 */
async function getPreviousDraw(drawId) {
    try {
        const drawRef = db.collection('draws').doc(drawId);
        const doc = await drawRef.get();

        if (!doc.exists) {
            return null;
        }

        return doc.data();
    } catch (error) {
        console.error(`[ERRO] Falha ao buscar o sorteio ${drawId}:`, error);
        return null;
    }
}

/**
 * Busca as informações de um usuário (como suas tags) no Firestore.
 * Coleção: 'users'
 */
async function getUser(userId) {
    try {
        const userRef = db.collection('users').doc(userId);
        const doc = await userRef.get();

        if (!doc.exists) {
            // Retorna um objeto padrão caso o usuário não tenha registro prévio
            return { id: userId, tag: 'Nenhuma' };
        }

        return doc.data();
    } catch (error) {
        console.error(`[ERRO] Falha ao buscar o usuário ${userId}:`, error);
        return { id: userId, tag: 'Nenhuma' };
    }
}

/**
 * Busca os últimos sorteios em que o usuário participou (como vencedor ou não).
 * Varre os sorteios mais recentes por data e filtra em memória,
 * evitando a necessidade de índices compostos no Firestore.
 */
async function getUserRecentDraws(userId, limit = 2, scanLimit = 100) {
    try {
        const snapshot = await db.collection('draws')
            .orderBy('timestamp', 'desc')
            .limit(scanLimit)
            .get();

        const results = [];
        for (const doc of snapshot.docs) {
            const data = doc.data();
            const winners = data.winners || [];
            const losers = data.losers || [];

            let status = null;
            if (winners.includes(userId)) status = 'winner';
            else if (losers.includes(userId)) status = 'loser';

            if (status) {
                results.push({ drawId: doc.id, ...data, status });
                if (results.length >= limit) break;
            }
        }

        return results;
    } catch (error) {
        console.error(`[ERRO] Falha ao buscar histórico do usuário ${userId}:`, error);
        return [];
    }
}

module.exports = {
    saveDraw,
    getPreviousDraw,
    getUser,
    getUserRecentDraws
};