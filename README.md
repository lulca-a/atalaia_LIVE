# Atalaia: Monitorador de radares meteorológicos

## Em devensolvimento incial

## Frontend de disponibilidades

O frontend apresenta um slide por radar, com os períodos disponíveis em cada
dia do mês. As faixas verdes indicam intervalos disponíveis; lacunas de até
uma hora aparecem em amarelo e lacunas maiores, em vermelho.

Para iniciar a aplicação, execute na raiz do repositório:

```powershell
python frontend\serve.py
```

Abra <http://127.0.0.1:8000> no navegador. O servidor local entrega o frontend
e os arquivos de dados de `banco/`; ele não consulta a API.

## Dados

Os dados são armazenados em arquivos JSON mensais no diretório `banco/`, por
exemplo, `banco/2026-12.json`. O frontend lê esses arquivos para montar as
visualizações e gerar o relatório de texto.

## Workflows do GitHub Actions

| Workflow | Execução | O que faz |
| --- | --- | --- |
| **Atualizar disponibilidades dos radares** | Diariamente às 12:17 UTC (09:17 em Brasília) ou manualmente | Consulta os dados do dia anterior e atualiza os JSONs mensais. |
| **Recuperar disponibilidades do mês** | Manualmente | Reconsulta os horários programados do mês atual até o momento da execução. |
| **Revisão mensal das disponibilidades** | No dia 1 de cada mês, às 12:17 UTC (09:17 em Brasília), ou manualmente | Reconsulta o mês anterior completo e atualiza seu JSON. |
| **Publicar frontend no GitHub Pages** | Após mudanças relevantes ou a conclusão bem-sucedida de uma consulta | Prepara os arquivos estáticos e publica o site. |

Para executar um workflow manual, abra **Actions**, selecione o workflow e
clique em **Run workflow**. Os workflows que consultam a API precisam do secret
`API_KEY_1` configurado no repositório. As atualizações usam o token do Actions
para gravar os JSONs na branch `main`.

Os workflows de consulta compartilham um grupo de concorrência para evitar
gravações simultâneas nos mesmos dados.

## Publicação no GitHub Pages

O frontend é estático e não requer um servidor Python em produção. Para
habilitar a publicação, abra **Settings > Pages > Build and deployment** e
selecione **GitHub Actions** como fonte. O workflow de publicação envia o
frontend e os arquivos mensais de `banco/`.

## Estrutura do repositório

```text
.github/workflows/   Workflows de consulta, recuperação e publicação
banco/               Dados mensais em JSON
consulta/            Consulta à API e processamento dos dados
frontend/            Site estático e servidor para desenvolvimento local
```
