// src/events/messageCreate.js
const PREFIX = process.env.PREFIX || '!';

module.exports = {
    name: 'messageCreate',
    once: false,
    
    async execute(message, client) {
        // 1. Ignora mensagens enviadas por outros bots ou que não tenham o prefixo
        if (message.author.bot || !message.content.startsWith(PREFIX)) return;
        
        // 2. Garante que é em um servidor
        if (!message.guild) return; 

        const serverName = message.guild.name;
        const channelId = message.channel.id; 

        console.log(`[DEBUG] Alguém digitou: "${message.content}" no canal ID: "${channelId}" (Nome visual: ${message.channel.name})`);

        // 3. Parse da string para separar o comando dos argumentos
        const args = message.content.slice(PREFIX.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        // 4. Busca o comando na Collection
        const command = client.commands.get(commandName);
        if (!command) return;

        // ==========================================
        // 5. REGRA ESPECÍFICA PARA O COMANDO !MINHA-FILA
        // ==========================================
        if (commandName === 'minha-fila') {
            const CANAL_AUDITORIA_ID = '1535744969225019452';
            
            // Se tentarem usar em outro servidor ou canal que não seja o de auditoria, bloqueia
            if (serverName !== 'Blitz' || channelId !== CANAL_AUDITORIA_ID) {
                return; // Ignora silenciosamente ou avisa se preferir
            }
            
            // O comando !minha-fila é liberado para TODOS os membros do clã (sem verificação de cargo de leiloeiro)
            try {
                console.log(`[SISTEMA] Executando auditoria !minha-fila para ${message.author.tag}...`);
                await command.execute(message, args);
            } catch (error) {
                console.error(`[ERRO] Falha ao executar o comando minha-fila:`, error);
                await message.reply('Houve um erro interno ao tentar consultar sua fila.');
            }
            return; // Encerra o fluxo aqui para não cair nas regras de leiloeiro
        }
        // ==========================================

        const ID_DO_CANAL_LEILAO = '1531099809182781631';

        // ==========================================
        // 5.1 COMANDO !COMMANDS (ajuda) - liberado para todos no canal do leilão e na auditoria
        // ==========================================
        if (commandName === 'commands') {
            const CANAL_AUDITORIA_ID = '1535744969225019452';
            if (serverName !== 'Blitz' || (channelId !== ID_DO_CANAL_LEILAO && channelId !== CANAL_AUDITORIA_ID)) {
                return;
            }

            try {
                await command.execute(message, args);
            } catch (error) {
                console.error(`[ERRO] Falha ao executar o comando commands:`, error);
            }
            return;
        }

        // 6. TRAVAS PARA OS DEMAIS COMANDOS (Como !leilao)
        if (serverName !== 'Blitz' || channelId !== ID_DO_CANAL_LEILAO) {
            return; 
        }

        const ID_CARGO_LEILOEIRO = '1533557094152933506';
        const isAdmin = message.member.permissions.has('Administrator');
        const hasRole = message.member.roles.cache.has(ID_CARGO_LEILOEIRO);

        if (!isAdmin && !hasRole) {
            console.log(`[BLOQUEADO] ${message.author.tag} tentou usar comando sem permissão.`);
            const replyMsg = await message.reply('⛔ Você não tem permissão para iniciar leilões no clã.');
            setTimeout(() => replyMsg.delete().catch(() => {}), 5000);
            return; 
        }

        // 7. Executa os demais comandos (Ex: !leilao)
        try {
            console.log(`[SISTEMA] Executando comando !${commandName} para ${message.author.tag}...`);
            await command.execute(message, args);
        } catch (error) {
            console.error(`[ERRO] Falha ao executar o comando ${commandName}:`, error);
            await message.reply('Houve um erro interno ao tentar executar este comando. Verifique os logs do console.');
        }
    },
};