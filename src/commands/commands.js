// src/commands/commands.js
const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'commands',
    description: 'Mostra como usar os comandos do bot de leilão.',

    async execute(message) {
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('📖 Comandos do Leilão')
            .setDescription(
                '**Formato geral:**\n' +
                '`!leilao <tempo> <quantidade> <item> -p<página> -l<linha> ID-<sorteio anterior>`\n\n' +
                '• **tempo** — segundos que a reação fica aberta\n' +
                '• **quantidade** — quantos itens serão sorteados\n' +
                '• **-p / -l** — *(opcional)* página e linha onde a distribuição começa\n' +
                '• **ID-...** — *(opcional)* ID do último leilão **do mesmo item**, para aplicar a prioridade (azarados na frente, quem completou a cota no fim)'
            )
            .addFields(
                {
                    name: '🪶 Penas',
                    value:
                        '`!leilao 180 210 penas coloridas -p83 -l2 ID-b550dc59d5529760`\n' +
                        'Outros nomes: `penas luz e sombra`, `penas brancas`, `penas espaço e tempo`',
                    inline: false
                },
                {
                    name: '💠 Astrocore',
                    value:
                        '`!leilao 180 210 atq pequeno -p83 -l2 ID-xxxxxxxx`\n' +
                        '`!leilao 180 210 atq grande -p83 -l2 ID-xxxxxxxx`\n' +
                        '`!leilao 180 210 def pequeno -p83 -l2 ID-xxxxxxxx`\n' +
                        '`!leilao 180 210 def grande -p83 -l2 ID-xxxxxxxx`\n' +
                        'Use sempre o ID do último leilão **do mesmo astrocore** (ATQ pequeno com ATQ pequeno, etc).',
                    inline: false
                },
                {
                    name: '📊 Auditoria (todos os membros)',
                    value:
                        '`!minha-fila ID-xxxxxxxx`\n' +
                        'Mostra sua situação na fila daquele leilão e seus últimos 2 resultados. Use na sala de auditoria.',
                    inline: false
                },
                {
                    name: '💡 Dicas',
                    value:
                        '• O `-p`, `-l` e o `ID` podem ser omitidos no primeiro leilão de um item.\n' +
                        '• O ID de cada leilão aparece no final da mensagem de resultado.',
                    inline: false
                }
            );

        await message.reply({ embeds: [embed] });
    }
};
