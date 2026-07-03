# 1. Autenticação segura com a Microsoft
$msal = Get-MsalToken -ClientId "a53a6cc1-a1cd-46f7-a4aa-281cdabec33c" `
    -TenantId "9188040d-6c67-4c5b-b112-36a304b66dad" `
    -RedirectUri "http://localhost" `
    -Scopes "a53a6cc1-a1cd-46f7-a4aa-281cdabec33c/.default"

$token = $msal.AccessToken
$headers = @{ Authorization = "Bearer " + $token }

Write-Host "Conectado com sucesso! Iniciando consultas..." -ForegroundColor Green
Write-Host "------------------------------------------------------------"

# --- CONSULTA 1: Status Geral dos IPs ---
try {
    Write-Host "1. Solicitando Status Geral dos IPs cadastrados..." -ForegroundColor Yellow
    $statusReport = Invoke-RestMethod -Uri 'https://substrate.office.com/ip-domain-management-snds/api/report/status/ip' -Method GET -Headers $headers
    
    # Se o servidor responder com dados (200 OK), ele cria o arquivo aqui
    $statusReport | Out-File -FilePath ".\status-ips.csv" -Encoding utf8
    Write-Host "[SUCESSO] Arquivo 'status-ips.csv' foi gerado na pasta!" -ForegroundColor Cyan
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 404) {
        Write-Host "[AVISO 404] A Microsoft respondeu que NÃO existem IPs com status anormal na sua conta no momento." -ForegroundColor Magenta
    } else {
        Write-Host "[ERRO] Falha na consulta de Status: $_" -ForegroundColor Red
    }
}

Write-Host "------------------------------------------------------------"

# --- CONSULTA 2: Dados de Tráfego Diário com Data Específica ---
try {
    # 💡 AJUSTE AQUI: Modifique esta data (Formato: ANO-MÊS-DIA) para testar outros dias passados
    $DataTeste = "2026-06-07"
    
    Write-Host "2. Solicitando Relatório de Tráfego Diário para o dia $DataTeste..." -ForegroundColor Yellow
    $dataReport = Invoke-RestMethod -Uri "https://substrate.office.com/ip-domain-management-snds/api/report/data/$DataTeste" -Method GET -Headers $headers
    
    # Se o servidor responder com dados (200 OK), ele cria o arquivo personalizado com a data
    $dataReport | Out-File -FilePath ".\relatorio-dados-$DataTeste.csv" -Encoding utf8
    Write-Host "[SUCESSO] Arquivo 'relatorio-dados-$DataTeste.csv' foi gerado na pasta!" -ForegroundColor Cyan
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 404) {
        Write-Host "[AVISO 404] A Microsoft respondeu que NÃO houve tráfego ou telemetria registrada para o dia $DataTeste." -ForegroundColor Magenta
    } else {
        Write-Host "[ERRO] Falha na consulta de Dados: $_" -ForegroundColor Red
    }
}

Write-Host "------------------------------------------------------------"
Write-Host "Processo finalizado." -ForegroundColor Green