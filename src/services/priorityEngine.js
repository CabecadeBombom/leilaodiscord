// src/services/priorityEngine.js
const repository = require('../database/repository');

/**
 * Orquestra as regras de prioridade do leilão
 */
async function process(participants, options) {
    const { 
        itemName, 
        previousDrawId, 
        prevDraw, 
        manualInclusions = [], 
        manualExclusions = [] 
    } = options;

    let filtered = participants.filter(p => !manualExclusions.includes(p.id));

    let previousLosers = [];
    let previousWinners = [];

    const drawData = prevDraw || (previousDrawId ? await repository.getPreviousDraw(previousDrawId) : null);
    
    if (drawData) {
        // Agora 'losers' já contém tanto quem tirou 0 quanto quem tirou 1, 2 ou 3
        previousLosers = drawData.losers || [];
        previousWinners = drawData.winners || []; 
    }

    const usersWithTags = await Promise.all(filtered.map(async (user) => {
        const userData = await repository.getUser(user.id);
        return {
            ...user,
            tag: userData?.tag || 'Nenhuma',
            weight: getTagWeight(userData?.tag)
        };
    }));

    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    
    const shuffledUsers = shuffle([...usersWithTags]);

    shuffledUsers.sort((a, b) => {
        // A) Tier 1: Azarados (0 itens) e Parciais - Prioridade Máxima
        const aIsLoser = previousLosers.includes(a.id);
        const bIsLoser = previousLosers.includes(b.id);
        if (aIsLoser && !bIsLoser) return -1;
        if (!aIsLoser && bIsLoser) return 1;

        // B) Tier 4 (antigo): Punição (Quem pegou a cota inteira de 4 itens vai pro fim da fila)
        const aIsPreviousWinner = previousWinners.includes(a.id);
        const bIsPreviousWinner = previousWinners.includes(b.id);
        if (aIsPreviousWinner && !bIsPreviousWinner) return 1;  
        if (!aIsPreviousWinner && bIsPreviousWinner) return -1; 

        // C) Tier 3 (antigo): Peso da Tag (Para os jogadores normais ou desempate)
        if (a.weight !== b.weight) {
            return b.weight - a.weight; 
        }

        return 0;
    });

    if (manualInclusions.length > 0) {
        const vips = shuffledUsers.filter(u => manualInclusions.includes(u.id));
        const others = shuffledUsers.filter(u => !manualInclusions.includes(u.id));
        return [...vips, ...others];
    }

    return shuffledUsers;
}

function getTagWeight(tag) {
    switch (tag?.toLowerCase()) {
        case 'penas espaço e tempo': return 30;
        case 'light and dark':
        case 'penas luz e sombra': return 20;
        case 'penas coloridas': return 10;
        default: return 0;
    }
}

module.exports = { process };