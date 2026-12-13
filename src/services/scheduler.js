// src/services/scheduler.js
const cron = require('node-cron');
const { EmbedBuilder } = require('discord.js');

function startJobs(client) {
    // ID do canal de avisos
    const CANAL_AVISO_ID = '1214000486164733962'; 

    // Horários no formato Cron: Minuto Hora * * *
    const horarios = [
        '0 13 * * *',  // 13:00
        '0 17 * * *',  // 17:00
        '30 20 * * *'  // 20:30
    ];

    horarios.forEach(horario => {
        cron.schedule(horario, async () => {
            try {
                const channel = await client.channels.fetch(CANAL_AVISO_ID);
                if (!channel) return;

                const embed = new EmbedBuilder()
                    .setColor('#FFD700') // Cor Dourada
                    .setTitle('🃏 Loja de Cartas!')
                    .setDescription('A Loja de cartas do servidor está começando! Fiquem atentos para participar.')
                    // .setImage('https://i.imgur.com/vI50g52.png') // Descomente se quiser usar uma imagem
                    .setTimestamp();

                // Dispara a mensagem marcando todo mundo
                await channel.send({ content: '@everyone 🔔 Atenção, clã!', embeds: [embed] });
                
                console.log(`[SISTEMA] Aviso de leilão de cartas enviado às ${new Date().toLocaleTimeString('pt-BR')}`);
            } catch (error) {
                console.error('[ERRO] Falha ao enviar aviso automático:', error);
            }
        }, {
            scheduled: true,
            timezone: "America/Sao_Paulo" // Garante o Horário de Brasília
        });
    });

    console.log('[SISTEMA] Agendamentos automáticos iniciados (Horário de Brasília).');
}

module.exports = { startJobs };