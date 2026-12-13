// src/commands/leilao.js
const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const priorityEngine = require('../services/priorityEngine');
const paginationService = require('../services/paginationService');
const repository = require('../database/repository');
const drawService = require('../services/drawService');
const { generateDrawId } = require('../utils/idGenerator');
const { getAssetPath, normalizeItemName } = require('../utils/assetsMap');

module.exports = {
    name: 'leilao',
    description: 'Inicia um sorteio/leilão com regras de prioridade e paginação.',
    
    async execute(message, args) {
        if (args.length < 3) {
            return message.reply('Uso correto: !leilao <tempo_segundos> <quantidade> <Nome do Item> [-p página] [-l linha] [ID-Anterior]\nDigite `!commands` para ver exemplos de penas e astrocore.');
        }

        // 1. Parse Inteligente dos Argumentos
        const timeInSeconds = parseInt(args.shift(), 10);
        const quantity = parseInt(args.shift(), 10);
        
        const fullString = args.join(' ');
        
        const idMatch = fullString.match(/ID-[a-f0-9\-]+/i);
        const previousDrawId = idMatch ? idMatch[0].replace('ID-', '') : null;
        
        const pageMatch = fullString.match(/-p\s*(\d+)/i);
        const startPage = pageMatch ? parseInt(pageMatch[1], 10) : null;

        const lineMatch = fullString.match(/-l\s*(\d+)/i);
        const startLine = lineMatch ? parseInt(lineMatch[1], 10) : null;

        let itemName = fullString;
        if (idMatch) itemName = itemName.replace(idMatch[0], '');
        if (pageMatch) itemName = itemName.replace(pageMatch[0], '');
        if (lineMatch) itemName = itemName.replace(lineMatch[0], '');
        itemName = itemName.replace(/\s+/g, ' ').trim();

        // Padroniza astrocores (ex: "atq pequeno" -> "Astrocore ATQ Pequeno")
        itemName = normalizeItemName(itemName);

        if (!itemName) {
            return message.reply('Faltou o nome do item. Digite `!commands` para ver como usar.');
        }

        // 2. Busca do Histórico no Banco de Dados
        let previousTotalItems = 0;
        let prevDraw = null; 

        if (previousDrawId) {
            prevDraw = await repository.getPreviousDraw(previousDrawId);
            if (prevDraw && prevDraw.globalItemCount) {
                previousTotalItems = prevDraw.globalItemCount;
            }
        }

        // 3. A Regra de Sobrescrita Manual
        if (startPage !== null || startLine !== null) {
            const basePage = Math.floor(previousTotalItems / 4) + 1;
            const finalPage = startPage !== null ? startPage : basePage;

            let finalLine = 1;
            if (startLine !== null) {
                finalLine = startLine;
            } else if (startPage === null) {
                finalLine = (previousTotalItems % 4) + 1;
            }

            previousTotalItems = ((finalPage - 1) * 4) + (finalLine - 1);
        }

        // 4. Busca do Asset Físico (Imagem)
        const imagePath = getAssetPath(itemName);

        // 5. Construção do Embed Visual
        const embed = new EmbedBuilder()
            .setColor('#2F3136')
            .setDescription(`Reaja a esta mensagem para participar do sorteio de ${quantity} **${itemName}**! Você tem ${timeInSeconds} segundos.`);

        const files = [];
        if (imagePath) {
            files.push(new AttachmentBuilder(imagePath, { name: 'leilao-image.png' }));
            embed.setImage('attachment://leilao-image.png');
        }

        // 6. Envio da Mensagem e Reação Inicial
        const auctionMessage = await message.channel.send({ embeds: [embed], files });
        
        const reactionEmoji = '🎉';
        await auctionMessage.react(reactionEmoji);

        // 7. Serviço de Coleta de Reações
        const rawParticipants = await drawService.collectParticipants(auctionMessage, timeInSeconds, reactionEmoji);

        if (rawParticipants.length === 0) {
            return message.channel.send(`O tempo esgotou e ninguém participou do sorteio de **${itemName}**.`);
        }

        // 8. Processamento das Regras de Negócio (Priority Engine)
        const sortedParticipants = await priorityEngine.process(rawParticipants, {
            itemName,
            previousDrawId,
            prevDraw 
        });

        // 9. LIMITES DINÂMICOS POR ITEM
        const isColorida = itemName.toLowerCase().includes('colorida');
        const limitPerPerson = isColorida ? 4 : 4;

        // Paginação Avançada recebendo o limite customizado
        const paginationResult = paginationService.format(sortedParticipants, quantity, previousTotalItems, limitPerPerson);

        if (!paginationResult.text) {
            return message.channel.send('Não houve vencedores válidos após aplicar as regras.');
        }

        // DEBUG: Adicione isso logo após o paginationResult
        console.log(`[DEBUG] Vencedores detectados para ${itemName}:`, paginationResult.actualWinnerIds);
        console.log(`[DEBUG] Total de participantes coletados:`, rawParticipants.length);

        // 10. Cálculo de quem Perdeu (Continua verificando apenas quem recebeu 0 itens)
            const loserIds = rawParticipants
            .map(p => p.id)
            .filter(id => !paginationResult.fullWinnerIds.includes(id));

        // 11. Persistência no Firestore
        const newDrawId = generateDrawId();
        const drawDate = new Date();
        await repository.saveDraw({
            drawId: newDrawId,
            itemName,
            quantity,
            winners: paginationResult.fullWinnerIds, 
            partialWinners: [], // Deixa vazio para evitar conflitos no banco
            losers: loserIds,   // Todo mundo que não ganhou 100% dos itens está aqui agora
            globalItemCount: paginationResult.newTotalItems,
            timestamp: drawDate
        });

        // ==========================================
        // 12. RESPOSTA FINAL FATIADA (ANTI-LIMITE DISCORD)
        // ==========================================
        const dateText = drawDate.toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        }).replace(',', ' às');

        const lines = paginationResult.text.split('\n');
        let currentChunk = `📅 **Leilão de ${dateText}** — ${itemName}\nSorteio encerrado!\n\n`;

        for (const line of lines) {
            // Limite de segurança em 1900 caracteres (o limite real é 2000)
            if (currentChunk.length + line.length > 1900) {
                await message.channel.send(currentChunk); // Envia o pedaço cheio
                currentChunk = ''; // Zera a variável para o próximo pedaço
            }
            currentChunk += line + '\n';
        }

        // Adiciona o ID do sorteio no último bloco restante
        currentChunk += `\n**ID do Sorteio:** \`ID-${newDrawId}\``;
        
        // Dispara o pedaço final
        if (currentChunk.trim()) {
            await message.channel.send(currentChunk);
        }
    }
};