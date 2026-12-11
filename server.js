
const express = require("express");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

app.use(express.json({ limit: "10kb" }));

// Rota inicial: redireciona para a página publicada
app.get("/", (req, res) => {
    res.redirect("/index.html");
});

// Arquivos estáticos para execução local
app.use(express.static("public"));

function limitar(valor, tamanho = 900) {
    return String(valor || "Não identificado").slice(0, tamanho);
}

function detectarNavegador(ua) {
    if (/Firefox/i.test(ua)) return "Firefox";
    if (/Edg/i.test(ua)) return "Microsoft Edge";
    if (/Chrome/i.test(ua)) return "Google Chrome";
    if (/Safari/i.test(ua)) return "Safari";
    return "Não identificado";
}

function detectarSistema(ua) {
    if (/Windows/i.test(ua)) return "Windows";
    if (/Android/i.test(ua)) return "Android";
    if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
    if (/Mac OS/i.test(ua)) return "macOS";
    if (/Linux/i.test(ua)) return "Linux";
    return "Não identificado";
}

function ipPublico(ip) {
    if (!ip) return false;

    ip = ip.replace(/^::ffff:/, "");

    if (
        ip === "::1" ||
        ip === "127.0.0.1" ||
        ip.startsWith("10.") ||
        ip.startsWith("192.168.") ||
        ip.startsWith("169.254.") ||
        /^(fc|fd|fe80)/i.test(ip)
    ) {
        return false;
    }

    const partes = ip.split(".");

    if (partes.length === 4) {
        const primeiro = Number(partes[0]);
        const segundo = Number(partes[1]);

        if (
            primeiro === 0 ||
            primeiro === 10 ||
            primeiro === 127 ||
            primeiro >= 224 ||
            (primeiro === 172 && segundo >= 16 && segundo <= 31)
        ) {
            return false;
        }

        return true;
    }

    return ip.includes(":");
}

app.post("/registrar", async (req, res) => {
    try {
        const ua = req.get("user-agent") || "";
        const dados = req.body || {};

        const ip = req.ip.replace(/^::ffff:/, "");

        let local = {
            country: "Indisponível",
            region: "Indisponível",
            city: "Indisponível",
            isp: "Indisponível",
            type: "Indisponível"
        };

        if (ipPublico(ip)) {
            try {
                const resposta = await fetch(
                    `https://ipwho.is/${encodeURIComponent(ip)}`
                );

                if (!resposta.ok) {
                    throw new Error("Falha na consulta de IP");
                }

                const geo = await resposta.json();

                if (geo.success) {
                    local = {
                        country: geo.country || "Indisponível",
                        region: geo.region || "Indisponível",
                        city: geo.city || "Indisponível",
                        isp: geo.connection?.isp || "Indisponível",
                        type: geo.type || "Indisponível"
                    };
                }
            } catch (erro) {
                console.error("Erro na localização:", erro.message);
            }
        }

        const dispositivo = dados.mobile
            ? "Dispositivo móvel"
            : "Desktop ou notebook";

        const embed = {
            username: "Visitor Logger",
            allowed_mentions: { parse: [] },

            embeds: [{
                title: "Novo acesso ao site",
                color: 5793266,

                fields: [
                    {
                        name: "🌐 Informações de rede",
                        value:
                            `**IP:** ${limitar(ip, 100)}\n` +
                            `**Tipo de IP:** ${limitar(local.type)}\n` +
                            `**Provedor:** ${limitar(local.isp)}`
                    },
                    {
                        name: "📍 Localização aproximada",
                        value:
                            `**País:** ${limitar(local.country)}\n` +
                            `**Estado:** ${limitar(local.region)}\n` +
                            `**Cidade:** ${limitar(local.city)}`
                    },
                    {
                        name: "💻 Dispositivo",
                        value:
                            `**Tipo:** ${limitar(dispositivo)}\n` +
                            `**Modelo:** ${limitar(dados.modelo)}\n` +
                            `**Sistema:** ${limitar(dados.sistema || detectarSistema(ua))}\n` +
                            `**Navegador:** ${limitar(detectarNavegador(ua))}`
                    },
                    {
                        name: "📊 Informações adicionais",
                        value:
                            `**Idioma:** ${limitar(dados.idioma)}\n` +
                            `**Fuso horário:** ${limitar(dados.fuso)}\n` +
                            `**Resolução:** ${limitar(dados.resolucao)}\n` +
                            `**User-Agent:** ${limitar(ua)}`
                    }
                ],

                timestamp: new Date().toISOString(),

                footer: {
                    text: "Visitor Logger"
                }
            }]
        };

        if (!process.env.DISCORD_WEBHOOK) {
            throw new Error("Webhook não configurado");
        }

        const webhook = await fetch(
            process.env.DISCORD_WEBHOOK,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(embed)
            }
        );

        if (!webhook.ok) {
            throw new Error(`Discord HTTP ${webhook.status}`);
        }

        res.json({ sucesso: true });

    } catch (erro) {
        console.error("Erro:", erro.message);

        res.status(500).json({
            erro: "Não foi possível registrar a visita"
        });
    }
});

// Exporta o Express para a Vercel
module.exports = app;

// Permite executar localmente com node server.js
if (require.main === module) {
    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`Servidor iniciado na porta ${PORT}`);
    });
}
