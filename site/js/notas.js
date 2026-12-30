export function notas(hero, el) {
  hero.innerHTML = '<h1>Como os números são calculados</h1><p class="lead">As fórmulas do painel e o que esta versão conta de forma diferente da anterior.</p>';
  const dl = a => `<dl class="notas">${a.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`;
  el.innerHTML = `<section class="two"><div><h2>Fórmulas</h2>${dl([
    ['Custo por receita', 'Quantidade × custo médio, dividido pelo faturamento do mesmo mês. Quanto menor, melhor.'],
    ['Efeito mix', '(Quantidade do mês × custo anterior) ÷ (quantidade do mês × preço anterior), menos o custo por receita do mês anterior.'],
    ['Efeito custo', '(Quantidade do mês × custo do mês, menos quantidade do mês × custo anterior) ÷ (quantidade do mês × preço anterior).'],
    ['Efeito preço', '(Quantidade × custo do mês) ÷ faturamento do mês, menos (quantidade × custo do mês) ÷ (quantidade do mês × preço anterior). Positivo quer dizer que o preço caiu e o custo pesou mais.'],
    ['Custo por receita da família', 'Custo da família ÷ faturamento da família. No Analítico, o mês anterior mais os efeitos mix, custo e preço dá o mês atual. As planilhas às vezes revisam o mês anterior. Por isso, com um mês só, o ponto de partida pode ser um pouco diferente do valor que aparece na visão de todos os meses.'],
    ['Contribuição da família', 'Usada em Comparar períodos: a parte de cada efeito que vem da família, considerando o tamanho dela. A soma das famílias é igual ao efeito da empresa.'],
    ['Melhores e piores famílias', 'O efeito da própria família em reais. Mix: efeito em p.p. × faturamento a preço anterior. Custo: custo do mês menos custo anterior, na quantidade do mês. Preço: efeito em p.p. × faturamento do mês. No ano, soma os meses.'],
    ['Níveis do plano de mix', 'Entra o PN com custo acima de 80% do preço. A partir de 100% é crítico. A perda é o custo total menos o faturamento.'],
    ['Histórico de Críticos', 'Cada item crítico é acompanhado até a última venda. Está resolvido quando o custo fica menor que o preço. Se o custo caiu abaixo do preço de antes, foi pelo custo. Se não, foi pelo preço. Sem venda depois, vale o custo cadastrado. Custo abaixo de 5% do preço de antes fica como falta conferir.'],
    ['O que conferir', 'Sugestão pelos números, nesta ordem: custo 50 vezes o preço ou mais, unidade de medida. 3 vezes ou mais, cadastro do custo. Custo que subiu 30% ou mais no mês, aumento do custo. Preço que caiu 30% ou mais, queda do preço. Nos demais, preço de venda.'],
    ['Impacto em Custos', '(Melhor estima menos custo DAF) × quantidade vendida, só quando o custo DAF é menor que a melhor estima. Nos demais casos, o impacto é zero. Itens sem custo ou sem estima também ficam com zero.'],
    ['Níveis do plano de custo', 'Desvio de 20% ou mais é crítico, de 10% a 20% é alto e abaixo disso é atenção.'],
  ])}</div><div><h2>O que mudou em relação ao painel anterior</h2>${dl([
    ['Faturamento do mês', 'Mostra o faturamento realizado. Em novembro, R$ 215,0 milhões. O painel anterior mostrava R$ 229,5 milhões, que é a quantidade de novembro a preço de outubro.'],
    ['Custo por receita', 'Divide o custo total pela receita total. Em novembro, passou de 36,35% para 32,36%. O painel anterior ponderava os percentuais pelo custo e mostrava 148% e 171%.'],
    ['Plano de Ação do mix e Top PNs', 'Usam a base completa de PNs. Em novembro, o plano tem 645 itens e R$ 1,30 milhão de perda. O painel anterior lia uma base reduzida e mostrava 295 itens e R$ 585 mil.'],
    ['Filtro por família', 'Os efeitos de custo e preço são calculados com os PNs da família. Antes eram estimados pela participação no mix.'],
    ['Cor do efeito preço', 'Positivo aparece como desfavorável em todas as telas. Antes, o Analítico pintava de verde.'],
    ['Diferença entre custo e estima', 'Sempre melhor estima menos custo DAF. Fica positiva quando o custo é menor que a estima: custo 4 e estima 5 dão +1. Antes o sinal mudava entre as telas.'],
    ['Impacto financeiro do custo', 'Soma só os itens com custo DAF abaixo da estima, como antes, mas deixa de fora os que estão sem custo cadastrado. Antes eles entravam com custo zero e aumentavam o valor.'],
    ['Comparação com vários meses', 'Usa a média mensal, para comparar períodos de tamanhos diferentes. Antes somava os meses e ignorava o sinal da variação.'],
  ])}</div></section><section><h2>Pendências nos dados</h2>${dl([
    ['PNs 2850001207 e 2850001208', 'O custo de outubro estava errado e o financeiro corrigiu em novembro. Outubro continua com o valor antigo nesta base, e isso ainda distorce os efeitos de outubro e de novembro. A opção para tirar os dois aparece no Resumo, no Analítico e em Comparar períodos.'],
    ['Dezembro em Custos', 'As planilhas de dezembro recebidas são cópias das de novembro, por isso a análise vai de setembro a novembro.'],
  ])}</section>`;
}
