
const express = require("express");
require("dotenv").config();

const app = express();

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
    res.redirect("/index.html");
});

app.use(express.static("public"));

function limitar(valor, tamanho = 900) {
    return String(valor || "Não disponibilizado").slice(0, tamanho);
}

function decodificar(valor) {
    try {
        return valor ? decodeURIComponent(valor) : "";
    } catch {
        return valor || "";
    }
}

function detectarNavegador(ua) {
    if (/EdgA?\/|EdgiOS\//i.test(ua)) {
        return "Microsoft Edge";
    }

    if (/Firefox\//i.test(ua)) return "Firefox";
    if (/Chrome\//i.test(ua)) return "Google Chrome";
    if (/Safari\//i.test(ua)) return "Safari";

    return "Não identificado";
}

function detectarSistema(ua) {
    if (/Windows NT/i.test(ua)) return "Windows";
    if (/Android/i.test(ua)) return "Android";
    if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
    if (/Mac OS X/i.test(ua)) return "macOS";
    if (/Linux/i.test(ua)) return "Linux";

    return "Não identificado";
}

function obterIP(req) {
    const encaminhado = req.get("x-forwarded-for");

    if (encaminhado) {
        return encaminhado.split(",")[0].trim();
    }

    return req.get("x-real-ip") ||
        req.socket.remoteAddress ||
        "Não identificado";
}

const estados = {
    AC: "Acre", AL: "Alagoas", AP: "Amapá",
    AM: "Amazonas", BA: "Bahia", CE: "Ceará",
    DF: "Distrito Federal", ES: "Espírito Santo",
    GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso",
    MS: "Mato Grosso do Sul", MG: "Minas Gerais",
    PA: "Pará", PB: "Paraíba", PR: "Paraná",
    PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro",
    RN: "Rio Grande do Norte", RS: "Rio Grande do Sul",
    RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina",
    SP: "São Paulo", SE: "Sergipe", TO: "Tocantins"
};

app.post("/registrar", async (req, res) => {
    try {
        const ua = req.get("user-agent") || "";
        const dados = req.body || {};

        // IP informado pela infraestrutura da Vercel
        const ip = obterIP(req);

        // Localização aproximada fornecida pela Vercel
        const pais = req.get("x-vercel-ip-country");
        const regiao = req.get("x-vercel-ip-country-region");
        const cidade = decodificar(req.get("x-vercel-ip-city"));
        const latitude = req.get("x-vercel-ip-latitude");
        const longitude = req.get("x-vercel-ip-longitude");
        const fusoGeo = req.get("x-vercel-ip-timezone");
        const cep = req.get("x-vercel-ip-postal-code");

        let local = {
            pais: pais || "Indisponível",
            estado: estados[regiao] || regiao || "Indisponível",
            cidade: cidade || "Indisponível",
            latitude: latitude || "Indisponível",
            longitude: longitude || "Indisponível",
            fuso: fusoGeo || "Indisponível",
            cep: cep || "Indisponível",
            provedor: "Indisponível"
        };

        // Consulta complementar para identificar o provedor
        if (
            ip &&
            ip !== "127.0.0.1" &&
            ip !== "::1" &&
            !ip.startsWith("192.168.") &&
            !ip.startsWith("10.")
        ) {
            try {
                const resposta = await fetch(
                    `https://ipwho.is/${encodeURIComponent(ip)}`,
                    { signal: AbortSignal.timeout(5000) }
                );

                if (resposta.ok) {
                    const geo = await resposta.json();

                    if (geo.success) {
                        local.provedor =
                            geo.connection?.isp || "Indisponível";

                        local.pais =
                            local.pais === "Indisponível"
                                ? geo.country || local.pais
                                : local.pais;

                        local.estado =
                            local.estado === "Indisponível"
                                ? geo.region || local.estado
                                : local.estado;

                        local.cidade =
                            local.cidade === "Indisponível"
                                ? geo.city || local.cidade
                                : local.cidade;
                    }
                }
            } catch (erro) {
                console.log("Consulta complementar indisponível.");
            }
        }

        const navegador = detectarNavegador(ua);
        const sistema = detectarSistema(ua);

        const dispositivo = dados.mobile
            ? "Dispositivo móvel"
            : "Desktop ou notebook";

        if (!process.env.DISCORD_WEBHOOK) {
            throw new Error("Webhook não configurado.");
        }

        const embed = {
            username: "pingolas kill _-_ Logger",
            allowed_mentions: { parse: [] },

            embeds: [{
                title: "Novo acesso ao site",
                color: 5793266,

                fields: [
                    {
                        name: "🌐 Informações de rede",
                        avatar_url: "https://www.myinstants.com/media/instants_images/ta-sentindo-a-energia.jpg",
                        value:
                            `**IP:** ${limitar(ip, 100)}\n` +
                            `**Provedor:** ${limitar(local.provedor)}`
                    },
                    {
                        name: "📍 Localização aproximada",
                        value:
                            `**País:** ${limitar(local.pais)}\n` +
                            `**Estado:** ${limitar(local.estado)}\n` +
                            `**Cidade:** ${limitar(local.cidade)}\n` +
                            `**CEP aproximado:** ${limitar(local.cep)}\n` +
                            `**Latitude:** ${limitar(local.latitude)}\n` +
                            `**Longitude:** ${limitar(local.longitude)}`
                    },
                    {
                        name: "💻 Dispositivo",
                        value:
                            `**Tipo:** ${limitar(dispositivo)}\n` +
                            `**Modelo:** ${limitar(dados.modelo)}\n` +
                            `**Sistema:** ${limitar(sistema)}\n` +
                            `**Navegador:** ${limitar(navegador)}`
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
                    text: "Coded by: pingolas kill _-_ alicate"
                }
            }]
        };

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
            erro: "Não foi possível registrar a visita."
        });
    }
});

module.exports = app;

if (require.main === module) {
    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`Servidor iniciado na porta ${PORT}`);
    });
}
