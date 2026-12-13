// src/services/drawService.js

/**
 * Gerencia o tempo de duração do leilão e coleta as reações (Regra 1).
 * Isolamos a lógica do Discord em uma Promise para deixar o fluxo principal limpo.
 * 
 * @param {Object} message - A mensagem enviada pelo bot (instância do discord.js)
 * @param {number} timeInSeconds - Tempo limite configurado no comando
 * @param {string} reactionEmoji - Emoji padrão do sorteio
 * @returns {Promise<Array>} Array de participantes brutos (sem o bot)
 */
async function collectParticipants(message, timeInSeconds, reactionEmoji = '🎉') {
    return new Promise((resolve, reject) => {
        try {
            const filter = (reaction, user) => {
                return reaction.emoji.name === reactionEmoji && !user.bot;
            };

            const collector = message.createReactionCollector({ 
                filter, 
                time: timeInSeconds * 1000 // Convertendo para milissegundos
            });

            collector.on('end', async (collected) => {
                try {
                    const reaction = collected.get(reactionEmoji);
                    
                    // Se não houve reações além da do próprio bot
                    if (!reaction || reaction.count <= 1) {
                        return resolve([]); 
                    }

                    // Busca a coleção de usuários na API do Discord
                    const usersMap = await reaction.users.fetch();
                    
                    // Limpa os dados, remove bots e devolve um array padronizado
                    const rawParticipants = usersMap
                        .filter(u => !u.bot)
                        .map(u => ({
                            id: u.id,
                            tag: u.tag,
                            username: u.username
                        }));

                    resolve(rawParticipants);
                } catch (fetchError) {
                    // Erro 10008 é "Unknown Message", ou seja, a mensagem foi apagada.
                    if (fetchError.code === 10008) {
                        console.log(`[SISTEMA] Leilão cancelado (Mensagem apagada antes do fim do tempo).`);
                        return resolve([]); // Devolve vazio para encerrar suavemente sem quebrar o bot
                    }
                    
                    console.error('[ERRO] Falha inesperada ao buscar reações:', fetchError);
                    resolve([]); // Resolve vazio para não travar a aplicação em outros erros de API
                }
            });
        } catch (error) {
            console.error('[ERRO] Falha na criação do collector de reações:', error);
            reject(error);
        }
    });
}

module.exports = { collectParticipants };