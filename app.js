// Configurações extraídas da página do SNDS
const msalConfig = {
    auth: {
        clientId: "a53a6cc1-a1cd-46f7-a4aa-281cdabec33c",
        authority: "https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad",
        redirectUri: "http://localhost" // Exatamente igual ao configurado pela Microsoft
    },
    cache: {
        cacheLocation: "sessionStorage",
        storeAuthStateInCookie: false,
    }
};

const tokenRequest = {
    scopes: ["a53a6cc1-a1cd-46f7-a4aa-281cdabec33c/.default"]
};

// Inicializa o MSAL
const msalInstance = new msal.PublicClientApplication(msalConfig);
const statusDiv = document.getElementById('status');

// 🔥 FUNÇÃO PRINCIPAL: Roda automaticamente sempre que a página carrega/atualiza
async function inicializarFluxo() {
    try {
        // Processa o retorno da Microsoft se o usuário acabou de voltar do login
        const response = await msalInstance.handleRedirectPromise();
        
        if (response) {
            // Se caiu aqui, o usuário acabou de logar com sucesso!
            statusDiv.innerText = "Autenticado com sucesso! Baixando relatório...";
            await baixarRelatorioSNDS(response.accessToken);
        } else {
            // Carga normal da página. Verifica se já existe uma sessão salva de cliques anteriores
            const accounts = msalInstance.getAllAccounts();
            if (accounts.length > 0) {
                statusDiv.innerText = "Usuário já conectado. Clique no botão para baixar novamente.";
            } else {
                statusDiv.innerText = "Pronto. Clique no botão para fazer login via Microsoft.";
            }
        }
    } catch (error) {
        console.error("Erro na inicialização:", error);
        statusDiv.innerText = "Erro ao processar autenticação. Verifique o console.";
    }
}

// Evento do clique do botão
document.getElementById('downloadBtn').addEventListener('click', async () => {
    const accounts = msalInstance.getAllAccounts();
    
    try {
        if (accounts.length > 0) {
            // Se já estiver logado, pega o token silenciosamente e faz o download direto
            statusDiv.innerText = "Obtendo token de acesso...";
            const silentRequest = { ...tokenRequest, account: accounts[0] };
            const silentResponse = await msalInstance.acquireTokenSilent(silentRequest);
            await baixarRelatorioSNDS(silentResponse.accessToken);
        } else {
            // Se não estiver logado, redireciona a própria aba atual para a Microsoft
            statusDiv.innerText = "Redirecionando para o login seguro da Microsoft...";
            msalInstance.loginRedirect(tokenRequest);
        }
    } catch (error) {
        console.error("Erro ao tentar autenticar:", error);
        // Se o token silencioso falhar por expiração, força o redirecionamento
        if (error instanceof msal.InteractionRequiredAuthError) {
            msalInstance.loginRedirect(tokenRequest);
        } else {
            statusDiv.innerText = `Erro: ${error.message || error}`;
        }
    }
});

// Função isolada que faz a chamada na API da Microsoft e força o download do CSV
async function baixarRelatorioSNDS(token) {
    try {
        const response = await fetch("https://substrate.office.com/ip-domain-management-snds/api/report/data", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(`Erro na API: ${response.status} - ${response.statusText}`);
        }

        const csvData = await response.text();
        baixarArquivoCSV(csvData, "relatorio-snds.csv");
        statusDiv.innerText = "Download concluído com sucesso!";
    } catch (error) {
        console.error("Erro ao baixar os dados:", error);
        statusDiv.innerText = `Erro ao baixar relatório: ${error.message}`;
    }
}

// Função auxiliar para gerar o arquivo CSV no navegador
function baixarArquivoCSV(conteudo, nomeArquivo) {
    const blob = new Blob([conteudo], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Inicializa a escuta do script assim que a página abre
inicializarFluxo();