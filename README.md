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

Depois, abra `http://127.0.0.1:8000`. Os seletores de ano e mês são preenchidos
automaticamente a partir dos arquivos mensais existentes em `banco/`.

## GitHub Pages

O site é estático: o workflow `.github/workflows/deploy-pages.yml` publica os
arquivos do frontend e os JSONs mensais, gerando também o índice de meses. Ele
executa quando há mudanças no frontend ou nos dados e após a atualização diária
dos radares. Para ativar a publicação, selecione **Settings > Pages > Build and
deployment > Source > GitHub Actions** no repositório.

Como o Pages não executa Python no servidor, `frontend\serve.py` serve apenas
para desenvolvimento local. Os arquivos publicados em `banco/` são públicos.

## Recuperação manual dos dados do mês

Se a atualização diária não for executada, abra **Actions > Recuperar
disponibilidades do mês > Run workflow**. O workflow reconsulta os horários
programados desde o primeiro dia do mês até o momento atual em UTC, atualiza o
JSON mensal e publica os dados no Pages. Ele requer o secret `API_KEY_1`.

No primeiro dia de cada mês, o workflow **Revisão mensal das disponibilidades**
reconsulta todos os horários programados do mês anterior, atualiza o JSON
correspondente e publica os dados no Pages. Também pode ser executado
manualmente pela aba **Actions**.
