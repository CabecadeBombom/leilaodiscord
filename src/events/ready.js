// src/events/ready.js
const scheduler = require('../services/scheduler');

module.exports = {
    name: 'ready',
    once: true,
    execute(client) {
        console.log(`[DISCORD] Bot online e logado como ${client.user.tag}!`);
        
        // Inicia os agendamentos assim que o bot liga
        scheduler.startJobs(client);
    },
};