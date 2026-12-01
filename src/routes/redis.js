const express = require("express");
const router = express.Router();
const { client } = require("../config/redis");

// 1. CACHE DE LOGIN DE USUÁRIO (com TTL / expiração em segundos)
router.post("/login", async (req, res) => {
    try {
        const { usuarioId, nome, perfil, ttlSegundos = 900 } = req.body;
        if (!usuarioId) {
            return res.status(400).json({ erro: "usuarioId é obrigatório" });
        }

        const chave = `cache:login:${usuarioId}`;
        const ttl = Number(ttlSegundos) > 0 ? Number(ttlSegundos) : 900;
        const sessao = {
            usuarioId: String(usuarioId),
            nome: nome || "Usuário UniMove",
            perfil: perfil || "aluno",
            loginEm: new Date().toISOString(),
        };

        await client.set(chave, JSON.stringify(sessao), { EX: ttl });

        return res.status(200).json({
            mensagem: "Sessão de login armazenada em cache",
            chave,
            ttlSegundos: ttl,
            sessao,
        });
    } catch (err) {
        console.error("Erro ao salvar cache de login:", err);
        return res.status(500).json({ erro: "Falha ao salvar cache de login no Redis" });
    }
});

router.get("/login/:usuarioId", async (req, res) => {
    try {
        const chave = `cache:login:${req.params.usuarioId}`;
        const raw = await client.get(chave);

        if (!raw) {
            return res.status(200).json({ cacheHit: false, sessao: null, ttlRestanteSegundos: -2 });
        }

        const ttlRestanteSegundos = await client.ttl(chave);
        return res.status(200).json({
            cacheHit: true,
            ttlRestanteSegundos,
            sessao: JSON.parse(raw),
        });
    } catch (err) {
        console.error("Erro ao consultar cache de login:", err);
        return res.status(500).json({ erro: "Falha ao consultar cache de login no Redis" });
    }
});

router.delete("/login/:usuarioId", async (req, res) => {
    try {
        const chave = `cache:login:${req.params.usuarioId}`;
        const removidos = await client.del(chave);
        return res.status(200).json({ removido: removidos > 0, chave });
    } catch (err) {
        console.error("Erro ao invalidar cache de login:", err);
        return res.status(500).json({ erro: "Falha ao remover cache de login no Redis" });
    }
});

// 2. ESTATÍSTICAS DE USO (HyperLogLog, Bloom Filter e Count-Min Sketch)
router.post("/estatisticas/evento", async (req, res) => {
    try {
        const { usuarioId, recurso, itemChave } = req.body;
        if (!usuarioId || !recurso) {
            return res.status(400).json({ erro: "usuarioId e recurso são obrigatórios" });
        }

        const chaveHll = "stats:hll:usuarios_unicos";
        const chaveCms = "stats:cms:frequencia_recursos";
        const chaveBf = "stats:bf:itens_vistos";

        // HyperLogLog: estimativa de usuários únicos
        await client.pfAdd(chaveHll, String(usuarioId));
        const usuariosUnicosEstimados = await client.pfCount(chaveHll);

        // Count-Min Sketch: estimativa de frequência por recurso
        try {
            await client.sendCommand(["CMS.INITBYPROB", chaveCms, "0.001", "0.01"]);
        } catch (_) {
            // Já inicializado
        }
        await client.sendCommand(["CMS.INCRBY", chaveCms, String(recurso), "1"]);
        const [frequenciaEstimada] = await client.sendCommand([
            "CMS.QUERY",
            chaveCms,
            String(recurso),
        ]);

        // Bloom Filter: teste de pertinência rápido (pode dar falso positivo; nunca falso negativo)
        let bloomFilterResult = null;
        if (itemChave !== undefined && itemChave !== null && String(itemChave).trim() !== "") {
            try {
                await client.sendCommand(["BF.RESERVE", chaveBf, "0.01", "10000"]);
            } catch (_) {
                // Já reservado
            }
            const jaExistia = Boolean(
                await client.sendCommand(["BF.EXISTS", chaveBf, String(itemChave)])
            );
            await client.sendCommand(["BF.ADD", chaveBf, String(itemChave)]);
            bloomFilterResult = {
                chave: chaveBf,
                itemChave: String(itemChave),
                provavelmenteJaVisto: jaExistia,
            };
        }

        return res.status(200).json({
            hyperLogLog: {
                chave: chaveHll,
                usuariosUnicosEstimados,
            },
            countMinSketch: {
                chave: chaveCms,
                recurso: String(recurso),
                frequenciaEstimada: Number(frequenciaEstimada),
            },
            bloomFilter: bloomFilterResult,
        });
    } catch (err) {
        console.error("Erro nas estatísticas probabilísticas:", err);
        return res.status(500).json({ erro: "Falha ao registrar estatísticas no Redis" });
    }
});

router.get("/estatisticas/resumo", async (req, res) => {
    try {
        const recurso = req.query.recurso;
        const itemChave = req.query.itemChave;

        const chaveHll = "stats:hll:usuarios_unicos";
        const chaveCms = "stats:cms:frequencia_recursos";
        const chaveBf = "stats:bf:itens_vistos";

        const usuariosUnicosEstimados = await client.pfCount(chaveHll);

        let frequenciaRecurso = null;
        if (recurso) {
            try {
                const [freq] = await client.sendCommand(["CMS.QUERY", chaveCms, String(recurso)]);
                frequenciaRecurso = Number(freq);
            } catch (_) {
                frequenciaRecurso = 0;
            }
        }

        let itemVisto = null;
        if (itemChave) {
            try {
                itemVisto = Boolean(await client.sendCommand(["BF.EXISTS", chaveBf, String(itemChave)]));
            } catch (_) {
                itemVisto = false;
            }
        }

        return res.status(200).json({
            hyperLogLog: { chave: chaveHll, usuariosUnicosEstimados },
            countMinSketch: recurso ? { chave: chaveCms, recurso: String(recurso), frequenciaEstimada: frequenciaRecurso } : null,
            bloomFilter: itemChave ? { chave: chaveBf, itemChave: String(itemChave), provavelmenteJaVisto: itemVisto } : null,
        });
    } catch (err) {
        console.error("Erro ao consultar resumo de estatísticas:", err);
        return res.status(500).json({ erro: "Falha ao consultar resumo no Redis" });
    }
});

module.exports = router;