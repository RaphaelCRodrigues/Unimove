const { createClient } = require("redis");

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const client = createClient({ url: REDIS_URL });

client.on("error", (err) => {
    console.error("Erro no cliente Redis:", err.message);
});

async function conectarRedis() {
    if (!client.isOpen) {
        await client.connect();
        console.log("Conectado ao Redis:", REDIS_URL);
    }
    return client;
}

module.exports = { client, conectarRedis };