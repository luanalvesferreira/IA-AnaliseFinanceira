// Telas do módulo Custos: custo DAF contra melhor estima.
import { R, custoMes, carregar, nomeFam } from './dados.js';
import { S } from './estado.js';
import { $, esc, int, pct, pctS, rs, rs2, rsC, rsF, soma, mesLongo, intervalo, porExtenso, filtros, figs, barras, tabela } from './ui.js';
import { telaPn as base, busca, linhas } from './mix.js';

const meses = () => R.meses.filter(m => R.custoMeses.includes(m.id));
// Sem meses marcados, usa todos os que têm custo DAF
const telaPn = (h, e, v, o) => base(h, e, v, { ...o, fonte: custoMes, todos: meses() });
const cMes = (k, id) => ({ k, id, l: 'Meses', todos: 'Todos os meses', ops: meses().map(m => [m.i, m.mes]), num: 1 });
const cFam = (k, id) => ({ k, id, l: 'Famílias', todos: 'Todas as famílias', ops: R.fams.map(f => [nomeFam(f), nomeFam(f)]) });
const nomeM = a => a.length === 1 ? mesLongo(R.meses[a[0]].mes) : a.length && a.length < meses().length ? `${a.length} meses` : intervalo(meses());
const sinal = v => v == null ? 'n/d' : (v > 0 ? '+' : '') + rs2(v);
const lado = r => Math.sign(r.v ?? 0);
const PN = { k: 'pn', l: 'PN', t: 1, cls: 'name', html: r => `<button type="button" class="pnlink" data-cpn="${esc(r.pn)}">${esc(r.pn)}</button>` }, DESC = { k: 'desc', l: 'Descrição', t: 1, cls: 'desc' }, FAM = { k: 'fam', l: 'Família', t: 1 }, MES = { k: 'mi', l: 'Mês', t: 1, html: r => r.mes, xl: r => r.mes };
const IMP = { k: 'imp', hl: 'hi', l: 'Impacto\nno mês', f: rs, cor: r => r.imp > 0 ? -1 : 0 };
const COMP = [{ k: 'custo', hl: 'hc', l: 'Custo DAF', f: rs2 }, { k: 'est', hl: 'he', l: 'Melhor estima', f: v => v ? rs2(v) : 'n/d' }, { k: 'v', l: 'Variação', f: pctS, cor: lado }, { k: 'dif', l: 'Diferença\npor unidade', f: sinal, cor: lado }];
const irCusto = el => el.addEventListener('click', e => { const b = e.target.closest('[data-cpn]'); if (b) { S.cpPn = b.dataset.cpn; S.cpQ = b.dataset.cpn; location.hash = 'custo-pn'; } });

// Faixas de variação do custo DAF abaixo da estima
const FX = [['Mais de 50% abaixo', -9, -.5], ['20% a 50% abaixo', -.5, -.2], ['10% a 20% abaixo', -.2, -.1], ['Até 10% abaixo', -.1, 0]];
const naFaixa = x => !S.cgFx.length || (x.ok && S.cgFx.some(i => x.v >= FX[i][1] && x.v < FX[i][2]));
let foco = ''; // o que foi clicado, para manter o foco depois de redesenhar
export const geral = (hero, el, vivo) => { irCusto(el); return telaPn(hero, el, vivo, {
  titulo: 'Custos', lead: 'Lendo os dados.', chaveMeses: 'cgMeses', campos: [{ k: 'cgQ', id: 'cg-q', l: 'PN', tipo: 'busca' }, cMes('cgMeses', 'cg-m'), cFam('cgFams', 'cg-f'), { k: 'cgFx', id: 'cg-x', l: 'Faixa de variação', todos: 'Todas as faixas', ops: FX.map((f, i) => [i, f[0]]), num: 1 }],
  desenha(c, rows, hero, aplica) {
    // os dois quadros mostram sempre todas as faixas e todos os meses; o resto da página segue o que foi clicado
    const b = busca(S.cgQ), r0 = rows.filter(x => b(x) && (!S.cgFams.length || S.cgFams.includes(x.fam))), r = r0.filter(naFaixa), fx = S.cgFx.length > 0, ok = r.filter(x => x.ok);
    const tot = soma(ok, x => x.imp), ab = ok.filter(x => x.v < 0), nb = ab.filter(x => x.imp > 0).length, ni = ok.length - ab.length, ds = ok.filter(x => x.dist && x.imp > 0);
    $('h1', hero).textContent = !ok.length ? 'Nenhum item comparável neste recorte' : tot ? `O custo DAF abaixo da melhor estima soma ${rsC(tot)} de impacto` : 'Nenhum item com impacto neste recorte';
    $('.lead', hero).textContent = `Resultado de ${nomeM(S.cgMeses)}, na quantidade vendida${fx ? `, só com os itens ${S.cgFx.length === 1 ? FX[S.cgFx[0]][0].toLowerCase() + ' da estima' : 'das faixas escolhidas'}` : ''}. Itens com custo igual ou acima da estima contam como zero.`;
    c.innerHTML = `<div id="k"></div>${ds.length ? `<div class="aviso"><p>${int(ds.length)} linhas com impacto têm a estima mais de 5 vezes acima do custo. Elas somam ${rsC(soma(ds, x => x.imp))}. Confira essas referências antes de tratar o valor como ganho.</p></div>` : ''}<section class="two"><div><h2>Onde está o impacto</h2><p>Impacto por faixa de variação do custo DAF abaixo da estima. Clique em uma faixa para filtrar a página e clique de novo para voltar a todas.</p><div id="fx"></div></div><div><h2>Os ${porExtenso(meses().length)} meses lado a lado</h2><p>Parcela de itens com custo abaixo da estima${fx ? ', nas faixas escolhidas,' : ''} e impacto na quantidade vendida. Clique em um mês para filtrar e clique de novo para voltar a todos.</p><div id="md"></div></div></section><section id="t"></section>`;
    $('#k', c).innerHTML = figs([['Impacto financeiro', rsC(tot), `${int(nb)} itens vendidos abaixo da estima`, 'good'], ['Itens sem impacto', int(ni), 'custo igual ou acima da estima'], ['Faturamento', rsC(soma(r, x => x.fat)), `${int(soma(r, x => x.q))} unidades`], ['Itens comparáveis', int(ok.length), `de ${int(r.length)}; ${int(r.length - ok.length)} sem custo ou sem estima`]]);
    const ok0 = r0.filter(x => x.ok);
    $('#fx', c).innerHTML = barras(FX.map(([l, a, z], i) => { const g = ok0.filter(x => x.v >= a && x.v < z), v = soma(g, x => x.imp), on = S.cgFx.includes(i); return { l, v, cls: 'i-good', sel: `clica ${on ? 'on' : fx ? 'fora' : ''}`, at: `role="button" tabindex="0" data-fx="${i}" aria-pressed="${on}"`, tip: `${l}\n${rs(v)}\n${int(g.length)} itens\n${on && S.cgFx.length === 1 ? 'Clique para voltar a todas' : 'Clique para filtrar'}` }; }), rsC);
    carregar(custoMes, R.custoMeses).then(tudo => { const alvo = $('#md', c); if (!alvo) return;
      const M = meses().map(m => { const g = tudo.filter(x => x.mi === m.i && x.ok && b(x) && (!S.cgFams.length || S.cgFams.includes(x.fam))); return { m, ac: g.length ? g.filter(x => x.v < 0 && naFaixa(x)).length / g.length : null, imp: soma(g.filter(naFaixa), x => x.imp) }; });
      alvo.innerHTML = `<div class="scroll"><table class="clica"><thead><tr><th class="t">Mês</th><th>${fx ? 'Itens na faixa' : 'Itens abaixo'}</th><th>Impacto</th></tr></thead><tbody>${M.map(x => `<tr role="button" tabindex="0" data-mc="${x.m.i}" aria-pressed="${S.cgMeses.includes(x.m.i)}" class="${S.cgMeses.length ? S.cgMeses.includes(x.m.i) ? 'on' : 'fora' : ''}"><td class="t">${x.m.mes}</td><td>${pct(x.ac)}</td><td class="good">${rsC(x.imp)}</td></tr>`).join('')}</tbody></table></div>`; if (foco) $(foco, c)?.focus({ preventScroll: true }); foco = ''; });
    const alterna = (k, v) => { S[k] = S[k].length === 1 && S[k][0] === v ? [] : [v]; };
    c.onclick = e => { const f = e.target.closest('[data-fx]'), m = e.target.closest('[data-mc]'); if (!f && !m) return; $('#tip').hidden = true; if (f) alterna('cgFx', +f.dataset.fx); else alterna('cgMeses', +m.dataset.mc); foco = f ? `[data-fx="${f.dataset.fx}"]` : `[data-mc="${m.dataset.mc}"]`; aplica(); };
    c.onkeydown = e => { const x = e.target.closest('[data-fx],[data-mc]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); x.click(); } };
    tabela($('#t', c), { titulo: 'Item a item', sub: 'O impacto é a melhor estima menos o custo DAF, vezes a quantidade vendida. Quando o custo não é menor que a estima, o impacto é zero.', arquivo: 'custo-visao-geral', rows: r, ordem: ['imp', -1], cols: [PN, DESC, FAM, MES, IMP, { k: 'q', l: 'Quantidade', f: int }, { k: 'fat', l: 'Faturamento', f: rsF }, ...COMP] });
  } }); };

export async function porPn(hero, el, vivo) {
  hero.innerHTML = '<h1>Como o custo de cada PN andou</h1><p class="lead">Lendo os meses.</p>';
  const rows = await carregar(custoMes, R.custoMeses); if (!vivo()) return;
  const ms = meses(), g = new Map();
  for (const r of rows) { let x = g.get(r.pn); if (!x) g.set(r.pn, x = { pn: r.pn, desc: r.desc, fam: r.fam, c: [], e: [], q: 0 }); const i = ms.findIndex(m => m.i === r.mi); x.c[i] = r.custo || null; x.e[i] = r.est || null; x.q += r.q; if (r.desc !== 'Sem descrição') x.desc = r.desc; x.fam = r.fam; }
  const d = (a, b) => a && b ? b / a - 1 : null, todos = [...g.values()];
  for (const x of todos) { const u = x.c.filter(Boolean), w = x.e.filter(Boolean); x.tc = x.c.filter(Boolean).length > 1 ? d(u[0], u.at(-1)) : null; x.te = w.length > 1 ? d(w[0], w.at(-1)) : null; }
  if (!S.cpPn) S.cpPn = todos.reduce((a, x) => x.tc != null && x.c.filter(Boolean).length === ms.length && x.e.filter(Boolean).length === ms.length && x.q * Math.abs(x.c.at(-1) - x.c.at(-2) || 0) > a.s ? { s: x.q * Math.abs(x.c.at(-1) - x.c.at(-2)), pn: x.pn } : a, { s: 0, pn: todos[0].pn }).pn;
  el.innerHTML = '<section id="um"></section><div id="flt" style="margin-top:26px"></div><section id="t" style="padding-top:22px"></section>';
  const um = () => { const x = g.get(S.cpPn); if (!x) return;
    $('h1', hero).textContent = x.tc == null || Math.abs(x.tc) < 5e-4 ? `O custo do PN ${x.pn} ficou estável` : `O custo do PN ${x.pn} ${x.tc < 0 ? 'caiu' : 'subiu'} ${pct(Math.abs(x.tc))}`;
    $('.lead', hero).textContent = `${x.desc}, ${x.fam}. ${int(x.q)} unidades vendidas de ${intervalo(ms)}.`;
    $('#um').innerHTML = '<h2>Custo médio e melhor estima por mês</h2><p class="leg"><span><i class="i-bad"></i>Custo médio DAF</span><span><i class="i-b"></i>Melhor estima</span></p><div id="g"></div>';
    linhas($('#g'), ms.map(m => m.mes), [{ n: 'Melhor estima', c: 'var(--b)', v: ms.map((_, i) => x.e[i] ?? null) }, { n: 'Custo DAF', c: 'var(--bad)', v: ms.map((_, i) => x.c[i] ?? null) }], rs2); };
  const cz = v => v > 5e-4 ? 1 : v < -5e-4 ? -1 : 0;
  const muda = () => { const b = busca(S.cpQ), r = todos.filter(x => b(x) && (!S.cpFams.length || S.cpFams.includes(x.fam))), ex = r.find(x => x.pn.toLowerCase() === S.cpQ.toLowerCase()); if (ex) S.cpPn = ex.pn; else if (r.length === 1) S.cpPn = r[0].pn; um();
    tabela($('#t'), { titulo: 'Evolução por material', sub: 'Escolha um PN para ver o gráfico. As variações comparam o primeiro e o último mês com dado.', arquivo: 'custo-por-pn', rows: r, ordem: ['q', -1], grupos: [['', 4], ['Custo médio DAF', 4], ['Melhor estima', 4]],
      cols: [PN, DESC, FAM, { k: 'q', l: 'Unidades', f: int }, ...ms.map((m, i) => ({ k: 'c' + i, hl: 'hc', l: m.mes, f: rs2, val: x => x.c[i] ?? null, gl: !i })), { k: 'tc', l: 'Variação', f: pctS, cor: x => cz(x.tc) }, ...ms.map((m, i) => ({ k: 'e' + i, hl: 'he', l: m.mes, f: rs2, val: x => x.e[i] ?? null, gl: !i })), { k: 'te', l: 'Variação', f: pctS, cor: x => cz(x.te) }] }); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-cpn]'); if (b) { S.cpPn = b.dataset.cpn; um(); scrollTo({ top: 0 }); } });
  filtros($('#flt'), S, [{ k: 'cpQ', id: 'cp-q', l: 'PN', tipo: 'busca' }, cFam('cpFams', 'cp-f')], muda); muda();
}

const NIV = { 3: 'Crítico', 2: 'Alto', 1: 'Atenção' };
const acao = r => r.v > 0 ? 'Revisar custo, cadastro e negociação antes de novas compras.' : 'Validar a melhor estima, as condições comerciais e uma possível redução.';
export const plano = (hero, el, vivo) => { irCusto(el); return telaPn(hero, el, vivo, {
  titulo: 'Alertas de custo por prioridade', lead: 'Lendo os dados.', chaveMeses: 'caMeses',
  campos: [{ k: 'caQ', id: 'ca-q', l: 'PN', tipo: 'busca' }, cMes('caMeses', 'ca-m'), cFam('caFams', 'ca-f'), { k: 'caNiveis', id: 'ca-n', l: 'Nível', todos: 'Todos os níveis', ops: [[3, 'Crítico'], [2, 'Alto'], [1, 'Atenção']], num: 1 }, { k: 'caLado', id: 'ca-l', l: 'Direção', todos: 'Acima e abaixo', ops: [['acima', 'Acima da estima'], ['abaixo', 'Abaixo da estima']] }],
  desenha(c, rows, hero) {
    const b = busca(S.caQ), r = rows.filter(x => x.nivel && b(x) && (!S.caFams.length || S.caFams.includes(x.fam)) && (!S.caNiveis.length || S.caNiveis.includes(x.nivel)) && (!S.caLado.length || S.caLado.includes(x.v > 0 ? 'acima' : 'abaixo')));
    const crit = r.filter(x => x.nivel === 3), cv = crit.filter(x => x.imp > 0);
    $('h1', hero).textContent = cv.length ? `${int(cv.length)} ${cv.length === 1 ? 'item vendido custa' : 'itens vendidos custam'} ao menos 20% abaixo da estima` : `${int(r.length)} ${r.length === 1 ? 'alerta' : 'alertas'} de custo no recorte`;
    $('.lead', hero).textContent = cv.length ? `Em ${nomeM(S.caMeses)}, eles somam ${rsC(soma(cv, x => x.imp))} de impacto. Itens acima da estima continuam na lista, com impacto zero.` : 'Os alertas comparam o custo DAF com a melhor estima de cada material.';
    c.innerHTML = '<section><h2>Alertas por nível e direção</h2><p>Itens com custo ou estima abaixo de R$ 1 não geram alerta.</p><div id="n"></div></section><section id="t"></section>';
    const linha = n => { const g = r.filter(x => x.nivel === n), a = g.filter(x => x.v > 0), z = g.filter(x => x.v < 0); return `<tr><td class="t"><span class="nivel n${n}">${NIV[n]}</span></td><td class="t">${{ 3: '20% ou mais', 2: 'de 10% a 20%', 1: 'menos de 10%' }[n]}</td><td class="gl">${int(a.length)}</td><td class="gl">${int(z.length)}</td><td class="good">${rs(soma(z, x => x.imp))}</td></tr>`; };
    $('#n', c).innerHTML = `<div class="scroll"><table><thead><tr class="g"><th colspan="2"></th><th>Custo acima da estima</th><th colspan="2">Custo abaixo da estima</th></tr><tr><th class="t">Nível</th><th class="t">Desvio</th><th class="gl">Itens</th><th class="gl">Itens</th><th>Impacto</th></tr></thead><tbody>${[3, 2, 1].map(linha).join('')}</tbody></table></div>`;
    tabela($('#t', c), { titulo: 'O que fazer com cada item', arquivo: 'plano-de-acao-custo', rows: r, ordem: ['imp', -1], cols: [PN, DESC, FAM, MES, { k: 'nivel', l: 'Nível', t: 1, html: r => `<span class="nivel n${r.nivel}">${NIV[r.nivel]}</span>`, xl: r => NIV[r.nivel] }, IMP, ...COMP, { k: 'q', l: 'Quantidade', f: int }, { k: 'ac', l: 'Ação sugerida', t: 1, cls: 'w', val: acao }] });
  } }); };
