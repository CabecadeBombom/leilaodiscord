// src/services/paginationService.js

/**
 * Formata os vencedores.
 * Regra: Quem não pegou a cota máxima recebe uma nova cota completa de compensação no próximo.
 */
function format(winners, quantity, previousTotalItems = 0, maxPerPerson = 4, linesPerPage = 4) {
    const distributedSlots = [];
    const uniqueWinners = new Set(); 
    
    const fullWinnerIds = [];
    const partialWinnerIds = [];
    
    let winnerIndex = 0;
    const validWinners = winners || [];
    
    // 1. Distribuição Consecutiva
    if (validWinners.length > 0) {
        while (distributedSlots.length < quantity && winnerIndex < validWinners.length) {
            const currentWinner = validWinners[winnerIndex];
            
            let givenToThisUser = 0;

            // Sempre tenta dar o limite máximo (4 ou 8)
            while (givenToThisUser < maxPerPerson && distributedSlots.length < quantity) {
                distributedSlots.push(currentWinner);
                uniqueWinners.add(currentWinner.id);
                givenToThisUser++;
            }
            
            // Verifica a classificação do jogador para o próximo sorteio
            if (givenToThisUser === maxPerPerson) {
                fullWinnerIds.push(currentWinner.id); // Pegou tudo: vai ser punido no próximo
            } else if (givenToThisUser > 0) {
                partialWinnerIds.push(currentWinner.id); // Faltaram itens: recebe compensação no próximo
            }
            
            winnerIndex++;
        }
    }

    // 2. PREENCHIMENTO DOS PENDENTES
    while (distributedSlots.length < quantity) {
        distributedSlots.push({ id: 'PENDENTE' });
    }

    let formattedText = '';
    let currentGlobalIndex = previousTotalItems;
    let currentPageTracker = -1;

    // 3. Gera o texto
    for (let j = 0; j < distributedSlots.length; j++) {
        const page = Math.floor(currentGlobalIndex / linesPerPage) + 1;
        const line = (currentGlobalIndex % linesPerPage) + 1;

        if (page !== currentPageTracker) {
            if (currentPageTracker !== -1) formattedText += '\n'; 
            formattedText += `**Página ${page}:**\n`;
            currentPageTracker = page;
        }

        if (distributedSlots[j].id === 'PENDENTE') {
            formattedText += `linha ${line} - pendente bid\n`;
        } else {
            formattedText += `linha ${line} - <@${distributedSlots[j].id}>\n`;
        }
        
        currentGlobalIndex++;
    }

    return {
        text: formattedText,
        newTotalItems: currentGlobalIndex,
        actualWinnerIds: Array.from(uniqueWinners),
        fullWinnerIds: fullWinnerIds,
        partialWinners: partialWinnerIds // Lista simples de quem merece compensação
    };
}

module.exports = { format };