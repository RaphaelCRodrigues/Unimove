const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { conectarRedis } = require("./config/redis");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

const MONGO_URI =
    process.env.MONGO_URI ||
    "mongodb+srv://raphaelcastro54321_db_user:JZKERcPMnj3J8M2O@cluster0.xkq0dt9.mongodb.net/unimove?retryWrites=true&w=majority";

mongoose
    .connect(MONGO_URI)
    .then(() => console.log("Conectado ao MongoDB:", MONGO_URI))
    .catch((e) => {
        console.error("Erro ao conectar no MongoDB:", e.message);
        console.error("Dica: inicie o MongoDB local ou rode 'docker compose up -d mongo'");
        process.exit(1);
    });

conectarRedis().catch((e) => {
    console.warn("Redis indisponível no startup (rotas /api/redis retornarão erro até conectar):", e.message);
});

app.use("/api/linhas", require("./routes/linhas"));
app.use("/api/veiculos", require("./routes/veiculos"));
app.use("/api/localizacoes", require("./routes/localizacoes"));
app.use("/api/ocorrencias", require("./routes/ocorrencias"));
app.use("/api/relatorios", require("./routes/relatorios"));
app.use("/api/redis", require("./routes/redis"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
    console.log(`UniMove rodando em http://localhost:${PORT}`)
);