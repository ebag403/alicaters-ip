console.log("eae kk qvs cpx");
console.log("oh doggg participou tambem");
async function registrarVisita() {
  let mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  let sistema = navigator.platform || "Não identificado";
  let modelo = "Não disponibilizado";

  // Informações adicionais do navegador
  if (navigator.userAgentData) {
    try {
      const info = await navigator.userAgentData.getHighEntropyValues([
        "platform",
        "model",
        "platformVersion",
        "architecture",
        "bitness",
      ]);

      sistema = info.platform || sistema;
      modelo = info.model || modelo;
      mobile = navigator.userAgentData.mobile;
    } catch (erro) {
      console.log("Informações adicionais indisponíveis.");
    }
  }

  const dados = {
    mobile,
    sistema,
    modelo,

    idioma: navigator.language,

    fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,

    resolucao: `${screen.width}x${screen.height}`,
  };

  try {
    const resposta = await fetch("/registrar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dados),
    });

    if (!resposta.ok) {
      console.error("Falha ao registrar visita.");
    }
  } catch (erro) {
    console.error("Erro na comunicação com o servidor.");
  }
}

registrarVisita();
