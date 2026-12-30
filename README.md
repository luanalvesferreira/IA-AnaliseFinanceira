# IA-AnaliseFinanceira

Bases mensais e painel Análise Financeira (módulos Mix e Custos). O painel fica em https://luanalvesferreira.github.io/IA-AnaliseFinanceira/

O repositório e o painel são públicos, com autorização da empresa. Tudo o que entra aqui fica visível para qualquer pessoa.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `bases/mix/2026/` | Análise Mix Betim, uma planilha por mês |
| `bases/custo-daf/2026/` | 5.1 CUSTOS DAF, uma planilha por mês |
| `bases/precos/2026/` | 4.1. PREÇOS (Extração FULL), uma planilha por mês |
| `site/` | O painel. `site/dados/` é gerado, não edite à mão |
| `ferramentas/` | Script que lê as bases e recria `site/dados/` |
| `CONFERENCIA.md` | Totais por mês e avisos da última atualização |

## Como subir um mês novo

1. Mantenha o nome no mesmo padrão. O mês e o ano são lidos do nome do arquivo:
   - `Análise Mix Betim - 2026.12.xlsx`
   - `5.1 CUSTOS DAF - L14B - 12 DEZEMBRO - 2026.xlsx`
   - `4.1. PREÇOS (Extração FULL) - L14B - 12 DEZEMBRO - 2026.xlsx`
2. Coloque cada arquivo na pasta dele, dentro do ano. Em 2027, crie a pasta `2027`.
3. Envie para a branch `main`. A atualização roda sozinha em poucos minutos (aba **Actions**): primeiro recria os dados, depois publica o painel.
4. Abra o `CONFERENCIA.md` e confira os totais do mês.

**Limite de tamanho:** pelo site do GitHub, cada arquivo pode ter até 25 MB. A planilha de PREÇOS passa disso (cerca de 40 MB). Envie pelo [GitHub Desktop](https://desktop.github.com), que aceita até 100 MB, ou salve uma cópia só com as colunas `Mat`, `Desc. Mat` e `CstME`.

**Para corrigir um mês:** substitua o arquivo pelo novo, com o mesmo nome. Só pode haver uma planilha de cada tipo por mês.

O mês aparece no Mix assim que a planilha de mix chega. Em Custos, só quando as três planilhas estão na pasta.

## O que é conferido antes de atualizar

Se algo falhar, a atualização para, explica o motivo na aba Actions e o painel fica como estava.

- nome do arquivo sem mês, sem ano ou de tipo desconhecido
- duas planilhas do mesmo tipo para o mesmo mês
- arquivo idêntico ao de outro mês
- período dentro da planilha diferente do mês no nome (mix e CUSTOS DAF)
- coluna que falta ou mudou de lugar
- mês de mix faltando no meio da sequência

## Pendências das bases atuais

- **CUSTOS DAF de setembro e outubro de 2026:** a coluna Período traz agosto e setembro. Falta receber as planilhas certas. Ao receber, substitua o arquivo e apague o mês em `custo_daf_com_outro_periodo`, no `ferramentas/config.json`.
- **Dezembro de 2026:** as planilhas de custo e preço recebidas eram cópias das de novembro e ficaram de fora.

## Rodar no computador

```
pip install -r ferramentas/requirements.txt
python3 ferramentas/atualizar.py
python3 -m http.server 4000 --directory site
```

Depois, abra http://localhost:4000. As fórmulas estão na tela "Como os números são calculados", no rodapé do painel.
