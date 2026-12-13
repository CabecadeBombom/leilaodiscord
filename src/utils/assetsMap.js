// src/utils/assetsMap.js
const path = require('path');
const fs = require('fs');

const ASSETS_DIR = path.join(__dirname, '../../assets');

/**
 * Astrocores aceitos no !leilao.
 * Chave = nome normalizado (como fica salvo no banco), valor = arquivo de imagem (opcional).
 * Para colocar imagem, basta salvar o arquivo na pasta assets com o nome indicado.
 */
const ASTROCORES = {
    'atq pequeno': { name: 'Astrocore ATQ Pequeno', image: 'astrocore_atq_pequeno.png' },
    'atq grande':  { name: 'Astrocore ATQ Grande',  image: 'astrocore_atq_grande.png' },
    'def pequeno': { name: 'Astrocore DEF Pequeno', image: 'astrocore_def_pequeno.png' },
    'def grande':  { name: 'Astrocore DEF Grande',  image: 'astrocore_def_grande.png' },
};

/**
 * Se o nome digitado for de um astrocore (ex: "atq pequeno", "astrocore def grande",
 * "ataque grande", "defesa pequeno"), retorna o nome padronizado. Senão retorna o original.
 */
function normalizeItemName(itemName) {
    const key = itemName
        .trim()
        .toLowerCase()
        .replace(/^astrocore\s+/, '')
        .replace(/^(ataque|atk)\b/, 'atq')
        .replace(/^defesa\b/, 'def')
        .replace(/\s+/g, ' ');

    return ASTROCORES[key] ? ASTROCORES[key].name : itemName;
}

/**
 * Mapeia o nome do item digitado no comando para o arquivo físico de imagem.
 * Retorna null se não houver imagem disponível (o leilão segue sem imagem).
 */
function getAssetPath(itemName) {
    // Converte para minúsculo para evitar erros de digitação (ex: "PENAS" ou "penas")
    const normalizedName = itemName.trim().toLowerCase();

    // Dicionário de itens -> arquivos
    const map = {
        'penas coloridas': 'image_6ee7e4.png',
        'light and dark': 'image_6ee81f.png',
        'penas luz e sombra': 'image_6ee81f.png',
        'penas brancas': 'image_6ee81f.png',
        'penas espaço e tempo': 'image_6ee7e4.png',
    };

    for (const astrocore of Object.values(ASTROCORES)) {
        map[astrocore.name.toLowerCase()] = astrocore.image;
    }

    // Se não achar o item no dicionário, tenta a imagem padrão
    const fileName = map[normalizedName] || 'default.png';
    const fullPath = path.join(ASSETS_DIR, fileName);

    return fs.existsSync(fullPath) ? fullPath : null;
}

module.exports = { getAssetPath, normalizeItemName, ASTROCORES };
