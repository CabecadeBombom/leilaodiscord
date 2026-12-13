// src/commands/fila.js
const { EmbedBuilder } = require('discord.js');
const repository = require('../database/repository');

module.exports = {
    name: 'minha-fila',
    description: 'Verifica o status de prioridade do usuário no último leilão.',
    
    async execute(message, args) {
        // ID da sala permitida (auditoria-leilão)
        const CANAL_PERMITIDO_ID = '1535744969225019452';

        // Trava de segurança: Se o comando não foi digitado no canal correto, bloqueia
        if (message.channel.id !== CANAL_PERMITIDO_ID) {
            return message.reply(`Este comando só pode ser utilizado na sala de auditoria (<#${CANAL_PERMITIDO_ID}>).`).catch(() => {});
        }

        if (args.length === 0) {
            return message.reply('Uso correto: `!minha-fila <ID-Do-Sorteio>` (Ex: `!minha-fila ID-d115ffa999dfef0f`)');
        }

        const rawIdArg = args[0];
        const drawId = rawIdArg.replace('ID-', '');

        // Busca o sorteio no Firestore
        const drawData = await repository.getPreviousDraw(drawId);

        if (!drawData) {
            return message.reply(`Não encontrei nenhum registro de sorteio com o ID: \`ID-${drawId}\`. Verifique se digitou certo.`);
        }

        const userId = message.author.id;

        // Separa as listas do sorteio
        const losers = drawData.losers || [];
        const winners = drawData.winners || [];
        const partialWinners = (drawData.partialWinners || []).map(p => typeof p === 'string' ? p : p.id);

        // Busca a tag do usuário para mostrar junto
        const userData = await repository.getUser(userId);
        const userTag = userData?.tag || 'Nenhuma';

        let statusText = '';
        let statusColor = '#2F3136';
        let explanation = '';

        if (losers.includes(userId)) {
            statusText = '🔴 AZARADO (Prioridade Máxima)';
            statusColor = '#E74C3C'; // Vermelho
            explanation = 'Você não conseguiu nenhum item no último leilão. Sua prioridade está no **topo absoluto** para o próximo!';
        } else if (partialWinners.includes(userId)) {
            statusText = '🟡 COMPENSAÇÃO (Prioridade Intermediária)';
            statusColor = '#F1C40F'; // Amarelo
            explanation = 'Você pegou itens de forma incompleta no último leilão. Você tem direito à **compensação** e está logo abaixo dos azarados!';
        } else if (winners.includes(userId)) {
            statusText = '🟢 COTA COMPLETA (Fila de Espera / Punição)';
            statusColor = '#2ECC71'; // Verde
            explanation = 'Você faturou a sua cota máxima no último leilão. No próximo sorteio, sua prioridade vai para o **fim da fila** para dar chance aos outros.';
        } else {
            statusText = '⚪ NEUTRO (Sem histórico recente)';
            statusColor = '#95A5A6'; // Cinza
            explanation = 'Você não participou ou não foi computado neste ID de sorteio específico. Seguirá a regra normal da sua Tag.';
        }

        // Busca os 2 últimos resultados do jogador
        const recentDraws = await repository.getUserRecentDraws(userId, 2);
        let historyText = 'Nenhum resultado encontrado.';

        if (recentDraws.length > 0) {
            historyText = recentDraws.map(draw => {
                const date = draw.timestamp?.toDate ? draw.timestamp.toDate() : new Date(draw.timestamp);
                const dateText = isNaN(date) ? '' : ` • <t:${Math.floor(date.getTime() / 1000)}:d>`;
                const resultText = draw.status === 'winner'
                    ? '🟢 Cota completa'
                    : '🔴 Não completou a cota';
                return `**${draw.itemName || 'Item'}**${dateText}\n\`ID-${draw.drawId}\` — ${resultText}`;
            }).join('\n\n');
        }

        // Monta o Embed de Auditoria
        const embed = new EmbedBuilder()
            .setColor(statusColor)
            .setTitle('📊 Auditoria de Fila - Leilão')
            .setDescription(`Informações de status para <@${userId}>`)
            .addFields(
                { name: 'Sorteio Base', value: `\`ID-${drawId}\` (${drawData.itemName})`, inline: false },
                { name: 'Sua Tag Registrada', value: `\`${userTag}\``, inline: true },
                { name: 'Status Atual na Fila', value: statusText, inline: false },
                { name: 'O que isso significa?', value: explanation, inline: false },
                { name: '📜 Seus Últimos 2 Resultados', value: historyText, inline: false }
            )
            .setTimestamp();

        await message.reply({ embeds: [embed] });
    }
};