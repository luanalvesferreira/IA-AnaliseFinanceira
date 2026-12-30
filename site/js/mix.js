// Telas do módulo Mix de produtos.
import { R, soma as somatorio, efeitos, somaMeses, contrib, nomeFam, mixMes, carregar, div } from './dados.js';
import { S } from './estado.js';
import { $, esc, int, pct, pct2, pctS, pp, pn, rs, rs2, rsC, rsF, cor, soma, mesLongo, intervalo, filtros, seg, figs, barras, tabela } from './ui.js';

const EF = [['mix', 'Mix'], ['custo', 'Custo'], ['preco', 'Preço']];
const EFT = [['total', 'Total'], ...EF];
const VER = [['total', 'Custo por receita'], ...EF];
const EXPLICA = {
  total: 'Custo da família dividido pelo faturamento dela no mês. Quanto menor, melhor. A cor compara com o mês anterior.',
  mix: 'Mudança no custo por receita porque a família vendeu outra combinação de peças, com custo e preço do mês anterior. Abaixo de zero é bom, acima de zero é ruim.',
  custo: 'Mudança no custo por receita porque o custo médio das peças mudou, com preço do mês anterior. Abaixo de zero é bom, acima de zero é ruim.',
  preco: 'Mudança no custo por receita porque o preço de venda mudou. Quando o preço cai, o custo pesa mais e o efeito fica acima de zero, que é ruim.',
};
const nomeEf = { total: 'variação total', mix: 'efeito mix', custo: 'efeito custo', preco: 'efeito preço' };
const opF = () => R.fams.map(f => [f, nomeFam(f)]);
const opN = () => R.fams.map(f => [nomeFam(f), nomeFam(f)]);
export const opM = () => R.meses.map(m => [m.i, m.mes]);
const cap = s => s[0].toUpperCase() + s.slice(1);
const curto = m => mesLongo(m).split(' ')[0];
const mover = v => v < -5e-7 ? 'caiu' : v > 5e-7 ? 'subiu' : 'ficou igual';
export const nomeMeses = a => a.length === R.meses.length || !a.length ? 'todos os meses' : a.length === 1 ? mesLongo(R.meses[a[0]].mes) : `${a.length} meses`;
const semAt = `<label class="chk on-blue"><input type="checkbox" id="sem-atip">Tirar 2 PNs com custo atípico em outubro</label>`;
const ligaAt = (hero, muda) => { const c = $('#sem-atip', hero); c.checked = S.semAtip; c.onchange = () => { S.semAtip = c.checked; muda(); }; };

/* ---------- Resumo ---------- */
export function resumo(hero, el) {
  hero.innerHTML = `<div class="top2"><div><h1></h1><p class="lead"></p></div><div class="herotools">${semAt}<button type="button" id="ano">Ver o ano inteiro</button></div></div>
  <div class="scroll" id="trilha" style="border:0"></div>
  <p class="key"><span><i style="background:var(--good)"></i>Reduziu o peso do custo</span><span><i style="background:var(--bad)"></i>Aumentou o peso do custo</span><span>Em cada mês, da esquerda para a direita: mix, custo e preço. Escolha um mês para ver o detalhe.</span></p>`;
  el.innerHTML = '<div id="conta"></div><div id="aviso"></div><div id="flt"></div><section><div class="head" id="mh"></div><div id="mov"></div></section><section id="dre"></section>';
  const muda = () => { pintaTrilha(); corpo(); };
  ligaAt(hero, muda);
  $('#ano').onclick = () => { S.mes = S.mes === null ? R.meses.length - 1 : null; muda(); };
  filtros($('#flt'), S, [{ k: 'fams', id: 'res-fam', l: 'Famílias', todos: 'Todas as famílias', ops: opF() }, { k: 'soDesf', id: 'res-desf', tipo: 'chk', l: 'Só famílias com mix desfavorável' }], muda);

  let larg = 0, primeira = true;
  function pintaTrilha() {
    const cx = $('#trilha'), W = Math.max(860, cx.clientWidth), H = Math.max(250, Math.min(400, innerHeight * .4)), n = R.meses.length;
    const p = R.meses.map(m => ({ m, ...efeitos(somatorio(m, S.fams, S.semAtip)) }));
    const pts = p.flatMap(x => [x.r0, x.r0 + x.mix, x.r0 + x.mix + x.custo, x.r1]);
    let mn = Math.min(...pts), mx = Math.max(...pts); const f = (mx - mn) * .1 || .01; mn -= f; mx += f;
    const L = 8, cw = (W - L * 2) / n, T = 26, B = H - 40, y = v => B - (v - mn) / (mx - mn) * (B - T);
    cx.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="height:${H}px" role="group" aria-label="Custo por receita mês a mês, com os efeitos de mix, custo e preço">${p.map((x, i) => {
      const x0 = L + i * cw, bw = Math.min(44, cw * .25), gap = 3, bx = x0 + cw * .06, niveis = [x.r0, x.r0 + x.mix, x.r0 + x.mix + x.custo, x.r1];
      const alto = Math.min(...niveis.map(y));
      const barrasM = EF.map(([k], j) => { const a = y(niveis[j]), b = y(niveis[j + 1]), X = bx + j * (bw + gap); return `<rect class="${x[k] > 0 ? 'bad' : 'good'} ${primeira ? 'sobe' : ''}" style="animation-delay:${i * 45 + j * 25}ms;transform-origin:${b < a ? 'bottom' : 'top'}" x="${X}" y="${Math.min(a, b)}" width="${bw}" height="${Math.max(2, Math.abs(a - b))}" rx="1.5"/><path d="M${X - gap} ${a}h${bw + gap}" stroke="var(--a)"/>`; }).join('');
      const fx = bx + 3 * (bw + gap) - gap;
      return `<g role="button" tabindex="0" data-m="${i}" aria-pressed="${S.mes === i}" aria-label="${mesLongo(x.m.mes)}: ${pct(x.r1)}" data-tip="${esc(`${cap(mesLongo(x.m.mes))}\nCusto por receita: ${pct2(x.r1)}\nMix: ${pp(x.mix)}\nCusto: ${pp(x.custo)}\nPreço: ${pp(x.preco)}`)}">
        <rect class="col" x="${x0 + 1}" y="2" width="${cw - 2}" height="${H - 4}" rx="4"/>${barrasM}<path d="M${fx} ${y(x.r1)}H${x0 + cw + (i < n - 1 ? cw * .06 : -4)}" stroke="var(--ink)" stroke-width="2"/>
        <text class="val" x="${x0 + cw / 2}" y="${Math.max(18, alto - 9)}" text-anchor="middle">${pct(x.r1)}</text><text x="${x0 + cw / 2}" y="${H - 14}" text-anchor="middle" class="${S.mes === i ? 'val' : 'q'}">${x.m.mes}</text></g>`;
    }).join('')}</svg>`;
    if (primeira && cx.scrollWidth > cx.clientWidth) cx.scrollLeft = (S.mes ?? R.meses.length - 1) * cw - cx.clientWidth / 2;
    primeira = false; larg = cx.clientWidth;
  }
  const escolhe = e => { const g = e.target.closest('g[data-m]'); if (!g || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); const cx = $('#trilha'), s = cx.scrollLeft; S.mes = +g.dataset.m; muda(); cx.scrollLeft = s; if (e.type === 'keydown') $(`g[data-m="${S.mes}"]`).focus(); };
  $('#trilha').onclick = escolhe; $('#trilha').onkeydown = escolhe;
  const obs = new ResizeObserver(() => { const c = $('#trilha'); if (!c) return obs.disconnect(); if (c.clientWidth !== larg) { const s = c.scrollLeft; pintaTrilha(); if (s) c.scrollLeft = s; } }); obs.observe($('#trilha'));

  function corpo() {
    const ms = S.mes === null ? R.meses : [R.meses[S.mes]], { t, e } = somaMeses(ms, S.fams, S.semAtip), [K, Hh, L, J, M, I] = t;
    const m = ms.at(-1), ant = ms[0].anterior, quem = S.fams.length ? (S.fams.length === 1 ? ` em ${nomeFam(S.fams[0])}` : ` em ${S.fams.length} famílias`) : '';
    const quando = S.mes === null ? `de ${intervalo(R.meses)}` : `em ${curto(m.mes)}`;
    const d = e.r1 - e.r0;
    $('h1', hero).textContent = Math.abs(d) < 5e-7 ? `O peso do custo não mudou ${quando}` : `O custo ${mover(d)} ${pp(Math.abs(d)).replace('+', '')} sobre a receita ${quando}`;
    $('.lead', hero).textContent = `De cada R$ 100 faturados${quem} em ${curto(m.mes)}, ${rs2(e.r1 * 100)} foram custo. Em ${mesLongo(ant)} eram ${rs2(e.r0 * 100)}.`;
    $('#ano').textContent = S.mes === null ? 'Voltar ao último mês' : 'Ver o ano inteiro'; $('#ano').setAttribute('aria-pressed', S.mes === null);
    $('#conta').className = 'conta';
    $('#conta').innerHTML = `<div><span>${cap(mesLongo(ant))}</span><b>${pct2(e.r0)}</b><small>${S.mes === null ? 'ponto de partida do ano' : `custo ${rsC(K)} sobre ${rsC(Hh)}`}</small></div>
      <div><span>Efeito mix</span><b class="${cor(e.mix)}">${pn(e.mix)}</b><small>p.p. por vender outra combinação de peças</small></div>
      <div><span>Efeito custo</span><b class="${cor(e.custo)}">${pn(e.custo)}</b><small>p.p. por mudança no custo médio</small></div>
      <div><span>Efeito preço</span><b class="${cor(e.preco)}">${pn(e.preco)}</b><small>p.p. por mudança no preço de venda</small></div>
      <div><span>${cap(mesLongo(m.mes))}</span><b>${pct2(e.r1)}</b><small>${S.mes === null ? `ano: custo ${rsC(M)} sobre ${rsC(I)}` : `custo ${rsC(M)} sobre ${rsC(I)}`}</small></div>`;
    const afeta = (S.mes === null || S.mes === 9 || S.mes === 10) && (!S.fams.length || S.fams.includes('CE Reuse'));
    $('#aviso').innerHTML = afeta && !S.semAtip ? `<div class="aviso"><p>Dois pneus da família CE Reuse (PNs 2850001207 e 2850001208) entraram em outubro com custo de R$&nbsp;7.230,00 e R$&nbsp;6.069,57 e caíram para R$&nbsp;113,16 e R$&nbsp;101,06 em novembro. Isso move cerca de R$&nbsp;14&nbsp;milhões. O financeiro já corrigiu o custo em novembro, mas outubro continua com o valor antigo nesta base. Use a opção no topo para ver o resultado sem eles.</p></div>` : afeta ? '<div class="aviso"><p>Os PNs 2850001207 e 2850001208 estão fora de todas as contas desta tela, em todos os meses.</p></div>' : '';

    const nomes = (S.fams.length ? S.fams : R.fams).filter(f => ms.some(x => x.familias[f]));
    let linhas = nomes.map(f => { const a = somaMeses(ms, [f], S.semAtip); return { f, fam: nomeFam(f), t: a.t, e: a.e, d: emReais(ms, f) }; });
    if (S.soDesf) linhas = linhas.filter(l => l.e.mix > 5e-7);
    const ef = S.efeito;
    const porque = { mix: 'Quanto o custo de cada família ficou maior ou menor porque as peças vendidas foram outras', custo: 'Quanto o custo de cada família ficou maior ou menor porque o custo das peças mudou', preco: 'Quanto a mudança no preço de venda equivale em custo a mais ou a menos para cada família' };
    $('#mh').innerHTML = `<div><h2>Melhores e piores famílias</h2><p>${porque[ef]}, em reais. ${cap(nomeEf[ef])} abaixo de zero é bom, acima de zero é ruim.</p></div>${seg('ef', EF, ef, 'Efeito')}`;
    $('#mh').onclick = x => { const b = x.target.closest('[data-ef]'); if (b) { S.efeito = b.dataset.ef; corpo(); $(`[data-ef="${S.efeito}"]`).focus(); } };
    const boas = linhas.filter(l => l.d[ef] <= -.5).sort((a, b) => a.d[ef] - b.d[ef]), ruins = linhas.filter(l => l.d[ef] >= .5).sort((a, b) => b.d[ef] - a.d[ef]), teto = Math.max(1, ...linhas.map(l => Math.abs(l.d[ef])));
    const val = (l, k) => `${l.d[k] > 0 ? '+' : ''}${rsC(l.d[k])}${S.mes === null ? '' : ` (${pn(l.e[k])} p.p.)`}`;
    $('#mov').className = 'two'; // folga: espaço à direita da barra para o valor caber
    const larg = innerWidth <= 1200 ? $('#mov').clientWidth : ($('#mov').clientWidth - 52) / 2, folga = Math.min(80, (innerWidth <= 600 ? 158 : 205) / (larg - (innerWidth <= 600 ? 114 : 241)) * 100);
    const lista = (t, q, cls) => `<div><h3>${t}</h3>${q.length ? barras(q.slice(0, 5).map(l => ({ l: l.fam, v: Math.abs(l.d[ef]), cls, t: val(l, ef), tip: `${l.fam}\nMix: ${val(l, 'mix')}\nCusto: ${val(l, 'custo')}\nPreço: ${val(l, 'preco')}` })), rsC, teto, folga) : '<p class="vazio">Nenhuma família neste recorte.</p>'}</div>`;
    $('#mov').innerHTML = lista(`Melhores: ${nomeEf[ef]} abaixo de zero`, boas, 'i-good') + lista(`Piores: ${nomeEf[ef]} acima de zero`, ruins, 'i-bad');

    const g = (i, l, o = {}) => ({ k: 't' + i, l, f: i % 2 ? rsF : rs, val: r => r.t[i], ...o });
    tabela($('#dre'), {
      titulo: 'DRE por família', sub: `${S.mes === null ? `${cap(intervalo(R.meses))}, valores somados` : `${cap(mesLongo(m.mes))} contra ${mesLongo(ant)}`}. Efeito negativo é favorável: o custo pesou menos na receita.`,
      arquivo: 'dre-por-familia', rows: linhas, total: S.soDesf ? null : { fam: 'Total', t, e }, ordem: ['mix', -1], pag: 30,
      grupos: [['', 1], ['Efeitos da família, em p.p.', 3], ['Mês anterior', 4], ['Quantidade do mês a custo e preço anteriores', 4], ['Realizado no mês', 3]],
      cols: [{ k: 'fam', l: 'Família', t: 1, cls: 'name' }, { k: 'mix', l: 'Mix', f: pn, val: r => r.e.mix, cor: 1, gl: 1 }, { k: 'cus', l: 'Custo', f: pn, val: r => r.e.custo, cor: 1 }, { k: 'pre', l: 'Preço', f: pn, val: r => r.e.preco, cor: 1 },
        g(0, 'Custo', { gl: 1 }), g(1, 'Faturamento'), { k: 's0', l: '% do fat.', f: pct, val: r => div(r.t[1], Hh) }, { k: 'r0', l: 'Custo por\nreceita', f: pct, val: r => div(r.t[0], r.t[1]) },
        g(2, 'Custo', { gl: 1 }), g(3, 'Faturamento'), { k: 's1', l: '% do fat.', f: pct, val: r => div(r.t[3], J) }, { k: 'rm', l: 'Custo por\nreceita', f: pct, val: r => div(r.t[2], r.t[3]) },
        g(4, 'Custo', { gl: 1 }), g(5, 'Faturamento'), { k: 'r1', l: 'Custo por\nreceita', f: pct, val: r => div(r.t[4], r.t[5]) }],
    });
  }
  muda();
}

// Efeito da própria família em reais: p.p. vezes o faturamento sobre o qual ele foi calculado
function emReais(ms, f) {
  const d = { mix: 0, custo: 0, preco: 0 };
  for (const x of ms) { const s = somatorio(x, [f], S.semAtip), y = efeitos(s); if (s[1]) d.mix += y.mix * s[3]; d.custo += s[4] - s[2]; d.preco += y.preco * s[5]; }
  return d;
}

/* ---------- Analítico ---------- */
export function analitico(hero, el) {
  hero.innerHTML = `<div class="top2"><div><h1></h1><p class="lead"></p></div><div class="herotools">${semAt}</div></div>`;
  el.innerHTML = '<div id="flt"></div><section><h2>Cada efeito, mês a mês</h2><p>Em pontos percentuais do custo por receita. As três linhas usam a mesma escala. Clique em um mês para filtrar a página e clique de novo para voltar a todos.</p><div id="serie"></div></section><section><div class="head" id="hh"></div><div class="scroll" tabindex="0" role="region" aria-label="Famílias por mês" id="calor"></div></section><section class="two" id="pontos"></section>';
  const muda = () => {
    // O gráfico mostra sempre todos os meses; o resto da página segue os meses escolhidos
    const g = R.meses.map(m => ({ m, ...efeitos(somatorio(m, S.anFams, S.semAtip)) })), on = i => S.anMeses.includes(i), filtra = S.anMeses.length > 0;
    const p = filtra ? g.filter(x => on(x.m.i)) : g, ms = p.map(x => x.m), n = p.length;
    const cont = k => p.filter(x => x[k] < -5e-7).length;
    $('h1', hero).textContent = n === 1 ? (Math.abs(p[0].total) < 5e-6 ? `O peso do custo não mudou em ${mesLongo(p[0].m.mes)}` : `O custo pesou ${pp(Math.abs(p[0].total)).replace('+', '')} ${p[0].total > 0 ? 'a mais' : 'a menos'} em ${mesLongo(p[0].m.mes)}`) : `O mix ajudou em ${cont('mix')} de ${n} meses, e o preço em ${cont('preco')}`;
    $('.lead', hero).textContent = `${n === 1 ? 'No mês' : 'Somando os meses do recorte'}, o mix moveu ${pp(soma(p, x => x.mix))}, o custo ${pp(soma(p, x => x.custo))} e o preço ${pp(soma(p, x => x.preco))} Negativo é favorável.`;
    const N = g.length, W = Math.max(300, $('#serie').clientWidth), rot = W < 600 ? 0 : 80, cw = (W - rot) / N, tds = g.flatMap(x => EF.map(([k]) => x[k])), mx = Math.max(.001, ...tds), mn = Math.min(-.001, ...tds), h = W < 600 ? 120 : 158, esc_ = (h - 40) / (mx - mn), zero = r => r * h + 20 + mx * esc_;
    $('#serie').innerHTML = `<svg class="ch meses" viewBox="0 0 ${W} ${h * 3 + 30}" height="${h * 3 + 30}" role="group" aria-label="Efeitos mix, custo e preço por mês. Escolha um mês para filtrar a página.">${g.map((x, i) => { const X = rot + i * cw + cw * .19;
      return `<g role="button" tabindex="0" data-m="${i}" aria-pressed="${on(i)}" class="${filtra && !on(i) ? 'fora' : ''}" aria-label="${mesLongo(x.m.mes)}" data-tip="${esc(`${cap(mesLongo(x.m.mes))}\nMix: ${pp(x.mix)}\nCusto: ${pp(x.custo)}\nPreço: ${pp(x.preco)}\n${on(i) && n === 1 ? 'Clique para voltar a todos os meses' : 'Clique para filtrar a página'}`)}"><rect class="col" x="${rot + i * cw + 2}" y="1" width="${cw - 4}" height="${h * 3 + 27}" rx="4"/>${EF.map(([k], r) => { const v = x[k], z = zero(r), bh = Math.max(1.5, Math.abs(v) * esc_); return `<rect x="${X}" y="${v > 0 ? z - bh : z}" width="${cw * .62}" height="${bh}" rx="2" fill="var(--${v > 0 ? 'bad' : 'good'})"/><text class="${W < 600 && Math.abs(v) < .01 ? 'some' : ''}" x="${X + cw * .31}" y="${v > 0 ? z - bh - 5 : z + bh + 14}" text-anchor="middle">${W < 600 ? (v * 100).toFixed(1).replace('.', ',').replace('-', '−') : pn(v)}</text>`; }).join('')}<text class="mes" x="${rot + i * cw + cw / 2}" y="${h * 3 + 20}" text-anchor="middle">${W < 600 ? x.m.mes.slice(0, 3) : x.m.mes}</text></g>`; }).join('')}${EF.map(([, l], r) => `<text class="st" x="0" y="${rot ? zero(r) + 5 : r * h + 12}" style="font-size:17px;pointer-events:none">${l}</text><path d="M${rot} ${zero(r)}H${W}" stroke="var(--a)" pointer-events="none"/>`).join('')}</svg>`;

    // Famílias: quanto do que cada uma vende é custo, sempre comparada com ela mesma
    const ef = S.anEf, um = n === 1, fams = (S.anFams.length ? S.anFams : R.fams).filter(f => ms.some(m => m.familias[f]));
    const conta = (m, fl) => { const q = somatorio(m, fl, S.semAtip); return { ...efeitos(q), r0: q[1] ? q[0] / q[1] : null, r1: q[5] ? q[4] / q[5] : null, fat: q[5] }; };
    const antes = (m, fl) => m.i ? conta(R.meses[m.i - 1], fl).r1 : conta(m, fl).r0;
    const linha = (l, fl) => { const c = ms.map(m => conta(m, fl)), ini = um ? c[0].r0 : antes(ms[0], fl), fim = c.at(-1).r1; return { l, c, ini, fim, mud: ini == null || fim == null ? null : fim - ini, ant: ms.map(m => antes(m, fl)), fat: soma(c, x => x.fat) }; };
    const fs = fams.map(f => linha(nomeFam(f), [f])).filter(x => x.fat > 0).sort((a, b) => b.fat - a.fat), emp = linha('Empresa toda', []), cem = v => v == null ? '' : pct2(v);
    const val = (x, i) => { const c = x.c[i]; return ef === 'total' ? (c.r1 == null || x.ant[i] == null ? null : c.r1 - x.ant[i]) : c.r0 == null || c.r1 == null ? null : c[ef]; };
    const mudas = (um ? fs.flatMap(x => x.c[0].r0 == null ? [] : EF.map(([k]) => x.c[0][k])) : fs.flatMap(x => ms.map((_, i) => val(x, i)))).map(v => Math.abs(v || 0)).sort((a, b) => a - b), top = mudas[Math.floor(mudas.length * .96)] || .001;
    const cel = (v, t) => { const f = Math.min(1, Math.sqrt(Math.abs(v || 0) / top)) * 62; return `<td style="background:color-mix(in srgb,var(--${v > 0 ? 'bad' : 'good'}) ${Math.round(f)}%,var(--bg))"><span>${t}</span></td>`; }, liso = t => `<td><span>${t}</span></td>`, mud = v => `<td><span class="${cor(v)}"><b>${v == null ? '' : pn(v)}</b></span></td>`;
    const mAnt = ms[0].anterior, mFim = ms.at(-1).mes;
    const sub = um ? `<p>Custo da família dividido pelo faturamento dela. O valor de ${mesLongo(mAnt)}, somado aos efeitos mix, custo e preço, dá o de ${mesLongo(mFim)}.</p><dl class="regras">${EF.map(([k, l]) => `<div><dt>${l}</dt><dd>${EXPLICA[k]}</dd></div>`).join('')}</dl>` : `<p>${EXPLICA[ef]}</p>`;
    $('#hh').innerHTML = `<div><h2>Custo por receita de cada família</h2>${sub}<p class="leg"><span><i class="i-good"></i>Custo por receita caiu, bom</span><span><i class="i-bad"></i>Custo por receita subiu, ruim</span></p></div>${um ? '' : seg('ef', VER, ef, 'O que mostrar')}`;
    $('#hh').onclick = e => { const b = e.target.closest('[data-ef]'); if (b) { S.anEf = b.dataset.ef; muda(); $(`[data-ef="${S.anEf}"]`).focus(); } };
    const corpo = x => um ? `${liso(cem(x.ini))}${EF.map(([k]) => x.ini == null || x.fim == null ? liso('') : cel(x.c[0][k], pn(x.c[0][k]))).join('')}${liso(`<b>${cem(x.fim)}</b>`)}${mud(x.mud)}`
      : ef === 'total' ? `${liso(cem(x.ini))}${x.c.map((c, i) => c.r1 == null ? liso('') : cel(val(x, i), cem(c.r1))).join('')}${mud(x.mud)}` : `${x.c.map((_, i) => val(x, i)).map(v => v == null ? liso('') : cel(v, pn(v))).join('')}${mud(soma(x.c.map((_, i) => val(x, i)), v => v))}`;
    const difs = `${mFim} menos<br>${mAnt}`;
    const cab = um ? [mAnt, 'Mix', 'Custo', 'Preço', mFim, difs] : ef === 'total' ? [mAnt, ...ms.map(m => m.mes), difs] : [...ms.map(m => m.mes), 'Soma'];
    $('#calor').innerHTML = `<table class="heat"><thead><tr><th class="t name">Família</th>${cab.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${fs.map(x => `<tr><td class="t name">${esc(x.l)}</td>${corpo(x)}</tr>`).join('')}<tr class="tot"><td class="t name">Empresa toda</td>${corpo(emp)}</tr></tbody></table>`;

    // Melhor e pior família: mesmo critério do Resumo, efeito em reais
    const kr = ef === 'total' ? 'mix' : ef, rk = fams.map(f => ({ l: nomeFam(f), s: emReais(ms, f)[kr] })).sort((a, b) => b.s - a.s);
    const efs = s => EF.filter(([k]) => p[0][k] * s > 5e-7).map(([k]) => `<dt>${cap(nomeEf[k])} ${s < 0 ? 'ajudou' : 'pesou contra'}</dt><dd>Mudou o peso do custo em ${pp(p[0][k])}</dd>`).join('') || `<dt>Nenhum efeito ${s < 0 ? 'ajudou' : 'pesou contra'} no mês</dt>`;
    const ord = [...p].sort((a, b) => a.total - b.total), be = ord[0], wo = ord.at(-1), pi = rk[0], me = rk.at(-1);
    $('#pontos').innerHTML = `<div><h2>O que preservar</h2><dl class="notas">${n === 1 ? efs(-1) : `<dt>${cap(mesLongo(be.m.mes))} foi o melhor mês</dt><dd>O peso do custo mudou ${pp(be.total)}, com ${pp(be.mix)} de mix, ${pp(be.custo)} de custo e ${pp(be.preco)} de preço.</dd>`}${me && me.s < 0 ? `<dt>${esc(me.l)} foi a melhor família no ${nomeEf[kr]}</dt><dd>Efeito de ${rsC(me.s)} no custo dela. Garanta estoque e cobertura para manter esse resultado.</dd>` : ''}</dl></div>
      <div><h2>O que investigar</h2><dl class="notas">${n === 1 ? efs(1) : `<dt>${cap(mesLongo(wo.m.mes))} foi o pior mês</dt><dd>O peso do custo mudou ${pp(wo.total)}, com ${pp(wo.mix)} de mix, ${pp(wo.custo)} de custo e ${pp(wo.preco)} de preço.</dd>`}${pi && pi.s > 0 ? `<dt>${esc(pi.l)} foi a pior família no ${nomeEf[kr]}</dt><dd>Efeito de +${rsC(pi.s)} no custo dela. Abra o <a href="#detalhe">Detalhe PN</a> para achar os itens que puxam o resultado.</dd>` : ''}</dl></div>`;
  };
  ligaAt(hero, muda);
  const pinta = filtros($('#flt'), S, [{ k: 'anMeses', id: 'an-mes', l: 'Meses', todos: 'Todos os meses', ops: opM(), num: 1 }, { k: 'anFams', id: 'an-fam', l: 'Famílias', todos: 'Todas as famílias', ops: opF() }], muda);
  // Um clique filtra pelo mês; clicar de novo no mesmo mês volta a todos
  const escolhe = e => { const x = e.target.closest('g[data-m]'); if (!x || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); const m = +x.dataset.m; S.anMeses = S.anMeses.length === 1 && S.anMeses[0] === m ? [] : [m]; pinta(); muda(); if (e.type === 'keydown') $(`#serie g[data-m="${m}"]`).focus(); };
  $('#serie').onclick = escolhe; $('#serie').onkeydown = escolhe;
  let w = 0; const o = new ResizeObserver(() => { const c = $('#serie'); if (!c) return o.disconnect(); if (w !== c.clientWidth) { w = c.clientWidth; muda(); } }); o.observe($('#serie'));
}

/* ---------- Comparar ---------- */
export function comparar(hero, el) {
  hero.innerHTML = `<div class="top2"><div><h1></h1><p class="lead"></p></div><div class="herotools">${semAt}</div></div>`;
  const ch = (g, l) => `<div class="f"><span class="l">${l}</span><div class="chips ${g.toLowerCase()}" role="group" aria-label="${l}">${R.meses.map(m => `<button type="button" data-g="${g}" data-m="${m.i}">${m.mes}</button>`).join('')}</div></div>`;
  el.innerHTML = `<section class="two" id="gr" style="padding-top:22px">${ch('A', 'Período A (um ou mais meses)')}${ch('B', 'Período B (um ou mais meses)')}</section><div id="flt"></div><section id="tab"></section><section><div class="head" id="ch"></div><p class="leg"><span><i class="i-a"></i>Período A</span><span><i class="i-b"></i>Período B</span></p><div id="fam"></div></section>`;
  const nome = a => a.length === 1 ? mesLongo(R.meses[a[0]].mes) : `${a.length} meses`;
  const muda = () => {
    el.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.g].includes(+b.dataset.m)));
    const d = g => { const ms = R.meses.filter(m => S[g].includes(m.i)), { t, e } = somaMeses(ms, S.cmpFams, S.semAtip), n = ms.length; return { n, cr: div(t[4], t[5]), fat: t[5] / n, cus: t[4] / n, mix: e.mix / n, custo: e.custo / n, preco: e.preco / n, ms }; };
    const a = d('A'), b = d('B'), dc = b.cr - a.cr;
    $('h1', hero).textContent = Math.abs(dc) < 5e-6 ? 'Os dois períodos têm o mesmo peso do custo' : `O custo pesou ${pp(Math.abs(dc)).replace('+', '')} ${dc > 0 ? 'mais' : 'menos'} no período B`;
    $('.lead', hero).textContent = `${cap(nome(S.B))} teve ${pct2(b.cr)} de custo por receita, contra ${pct2(a.cr)} em ${nome(S.A)}.${a.n + b.n > 2 ? ' Com vários meses, faturamento, custo e efeitos são médias por mês.' : ''}`;
    const lin = [['Faturamento', a.fat, b.fat, rsF, 0], ['Custo', a.cus, b.cus, rs, 0], ['Custo por receita', a.cr, b.cr, pct2, 1], ['Efeito mix', a.mix, b.mix, pp, 1], ['Efeito custo', a.custo, b.custo, pp, 1], ['Efeito preço', a.preco, b.preco, pp, 1]];
    $('#tab').innerHTML = `<div class="scroll"><table><thead><tr><th class="t name">Indicador</th><th>A: ${nome(S.A)}</th><th>B: ${nome(S.B)}</th><th>Diferença, B menos A</th></tr></thead><tbody>${lin.map(([l, x, y, f, q]) => `<tr><td class="t name">${l}</td><td>${f(x)}</td><td>${f(y)}</td><td class="${q ? cor(y - x) : ''}"><b>${q ? pp(y - x) : `${y > x ? '+' : ''}${(f === rsF ? rsF : rs)(y - x)} (${pctS(div(y - x, x))})`}</b></td></tr>`).join('')}</tbody></table></div>`;
    const ef = S.cmpEf, md = (g, f) => soma(g.ms, m => m.familias[f] ? contrib(m, f, S.cmpFams, S.semAtip)[ef] : 0) / g.n;
    const fs = (S.cmpFams.length ? S.cmpFams : R.fams).map(f => ({ l: nomeFam(f), a: md(a, f), b: md(b, f) })).sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a)).filter(x => Math.abs(x.b - x.a) > 5e-7).slice(0, 12);
    $('#ch').innerHTML = `<div><h2>Famílias que mais mudaram entre A e B</h2><p>Contribuição de cada família para ${ef === 'total' ? 'a variação total' : 'o ' + nomeEf[ef]}, em p.p. À direita do zero, aumentou o peso do custo.</p></div>${seg('ef', EFT, ef, 'Efeito')}`;
    $('#ch').onclick = e => { const x = e.target.closest('[data-ef]'); if (x) { S.cmpEf = x.dataset.ef; muda(); $(`[data-ef="${S.cmpEf}"]`).focus(); } };
    const all = fs.flatMap(x => [x.a, x.b, 0]), mn = Math.min(...all), mx = Math.max(...all), P = v => 4 + (v - mn) / ((mx - mn) || 1) * 78;
    $('#fam').innerHTML = fs.length ? `<div class="bars" style="--z:${P(0)}%">${fs.map(x => `<div class="bar" data-tip="${esc(`${x.l}\nA: ${pp(x.a)}\nB: ${pp(x.b)}\nDiferença: ${pp(x.b - x.a)}`)}"><span>${esc(x.l)}</span><div class="trk"><i style="top:8px;height:2px;bottom:auto;background:var(--a);left:${P(Math.min(x.a, x.b))}%;width:${Math.abs(P(x.a) - P(x.b))}%"></i><i class="i-a" style="width:12px;height:12px;top:3px;border-radius:50%;left:calc(${P(x.a)}% - 6px)"></i><i class="i-b" style="width:12px;height:12px;top:3px;border-radius:50%;left:calc(${P(x.b)}% - 6px)"></i><em style="left:calc(${P(Math.max(x.a, x.b))}% + 13px)">${pn(x.b - x.a)}</em></div></div>`).join('')}</div>` : '<p class="vazio">Os dois períodos são iguais neste recorte. Escolha meses diferentes.</p>';
  };
  $('#gr').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const s = S[b.dataset.g], m = +b.dataset.m, n = s.includes(m) ? s.filter(x => x !== m) : [...s, m].sort((x, y) => x - y); if (n.length) S[b.dataset.g] = n; muda(); };
  ligaAt(hero, muda);
  filtros($('#flt'), S, [{ k: 'cmpFams', id: 'cmp-fam', l: 'Famílias', todos: 'Todas as famílias', ops: opF() }], muda);
  muda();
}

/* ---------- telas por PN ---------- */
export const ids = a => (a.length ? a : R.meses.map(m => m.i)).map(i => R.meses[i].id);
export const busca = q => { q = q.toLowerCase(); return r => !q || r.pn.toLowerCase().includes(q); };
export const pnCol = { k: 'pn', l: 'PN', t: 1, cls: 'name', html: r => `<button type="button" class="pnlink" data-pn="${esc(r.pn)}">${esc(r.pn)}</button>` };
export const irPn = el => el.addEventListener('click', e => { const b = e.target.closest('[data-pn]'); if (b) { S.pn = b.dataset.pn; location.hash = 'consulta'; } });
export function telaPn(hero, el, vivo, { titulo, lead, campos, chaveMeses, desenha, fonte = mixMes, todos = R.meses }) {
  hero.innerHTML = `<h1>${titulo}</h1><p class="lead">${lead}</p>`;
  el.innerHTML = '<div id="flt"></div><div id="corpo"></div>'; irPn(el);
  let n = 0;
  const muda = async () => {
    const eu = ++n, c = $('#corpo', el), lista = (S[chaveMeses].length ? S[chaveMeses].map(i => R.meses[i]) : todos).map(m => m.id);
    const t = setTimeout(() => { if (eu === n && vivo()) c.innerHTML = '<p class="vazio" role="status">Lendo os meses escolhidos.</p>'; }, 250);
    try {
      const rows = await carregar(fonte, lista, (a, b) => { const v = $('.vazio[role]', c); if (v && b > 1) v.textContent = `Lendo os meses escolhidos: ${a} de ${b}.`; });
      clearTimeout(t); if (eu === n && vivo()) { if (!$('[data-ok]', c)) c.innerHTML = '<div data-ok></div>'; desenha($('[data-ok]', c), rows, hero, () => { pinta(); return muda(); }); }
    } catch (e) { clearTimeout(t); if (eu === n && vivo()) { c.innerHTML = '<p class="vazio"></p>'; $('p', c).textContent = e.message + ' Mude um filtro para tentar de novo.'; } }
  };
  const pinta = filtros($('#flt', el), S, campos, muda); return muda();
}
const cMes = (k, id) => ({ k, id, l: 'Meses', todos: 'Todos os meses', ops: opM(), num: 1 });
export const cFam = (k, id) => ({ k, id, l: 'Famílias', todos: 'Todas as famílias', ops: opN() });
export const cBus = (k, id) => ({ k, id, l: 'PN', tipo: 'busca' });
export const fam = { k: 'fam', l: 'Família', t: 1 }, mes = { k: 'mi', l: 'Mês', t: 1, html: r => r.mes, xl: r => r.mes };

export const top = (hero, el, vivo) => telaPn(hero, el, vivo, {
  titulo: 'PNs que já custavam mais que o preço', chaveMeses: 'topMeses',
  lead: 'Itens vendidos no mês cujo custo do mês anterior era maior que o preço praticado no mês anterior. A lista começa pelo maior valor em reais.',
  campos: [cBus('topQ', 'top-q'), cMes('topMeses', 'top-m'), cFam('topFams', 'top-f')],
  desenha(c, rows) {
    const b = busca(S.topQ), r = rows.filter(r => r.desvio > 1e-9 && b(r) && (!S.topFams.length || S.topFams.includes(r.fam)));
    const at = r.filter(x => R.atipicos.includes(x.pn));
    c.innerHTML = `<div id="k"></div>${at.length ? `<div class="aviso"><p>${rsC(soma(at, x => x.l - x.j))} desse total vêm dos PNs 2850001207 e 2850001208, que estavam com o custo errado em outubro. O financeiro já corrigiu o custo em novembro.</p></div>` : ''}<section id="t"></section>`;
    const mais = r.reduce((a, x) => !a || x.l - x.j > a.l - a.j ? x : a, null), exc = soma(r, x => x.l - x.j);
    $('#k', c).innerHTML = figs([['Itens no ranking', int(r.length), nomeMeses(S.topMeses)], ['Custo acima do preço', rsC(exc), 'soma do que passa, na quantidade do mês'], ['Faturamento desses itens', rsC(soma(r, x => x.i)), 'realizado no mês'], ['Maior valor em um PN', mais ? rsC(mais.l - mais.j) : 'n/d', mais ? `PN ${esc(mais.pn)}` : 'nenhum item']]);
    tabela($('#t', c), { titulo: 'Ranking por valor acima do preço', arquivo: 'top-pns', rows: r, ordem: ['exc', -1], cols: [pnCol, fam, mes, { k: 'c0', l: 'Custo\nanterior', f: rsF }, { k: 'c1', l: 'Custo\natual', f: rsF }, { k: 'h', l: 'Faturamento\nanterior', f: rsF }, { k: 'i', l: 'Faturamento\ndo mês', f: rsF }, { k: 'j', l: 'Qtde do mês a\npreço anterior', f: rsF }, { k: 'l', l: 'Qtde do mês a\ncusto anterior', f: rs }, { k: 'exc', l: 'Custo acima\ndo preço', f: rs, val: r => r.l - r.j, cls: 'bg-b' }, { k: 'desvio', l: 'Desvio do custo\nsobre o preço', f: pctS }, { k: 'mix', l: 'Efeito mix\np.p.', f: pn, cor: 1 }, { k: 'custo', l: 'Efeito custo\np.p.', f: pn, cor: 1 }, { k: 'pr', l: 'Efeito preço\np.p.', f: pn, cor: 1 }] });
  },
});

// O que o financeiro deve olhar primeiro. É uma sugestão pelos números, não um diagnóstico.
export function conferir(r) {
  const p0 = div(r.h, r.q0);
  if (r.cr >= 50) return 'Unidade de medida: custo mais de 50 vezes o preço';
  if (r.cr >= 3) return 'Cadastro do custo: custo mais de 3 vezes o preço';
  if (r.c0 > 0 && r.c1 / r.c0 >= 1.3) return 'Aumento do custo: subiu 30% ou mais no mês';
  if (p0 > 0 && r.preco / p0 <= .7) return 'Queda do preço: caiu 30% ou mais no mês';
  return 'Preço de venda: margem negativa';
}

// Colunas em branco que só saem no Excel, para o financeiro preencher
export const VALIDA = ['Validado por', 'Custo correto', 'Observação do financeiro'].map((l, i) => ({ k: 'v' + i, l, t: 1, soXl: 1, xl: () => '' }));

const NIV = { 3: 'Crítico', 2: 'Alto', 1: 'Atenção' };
const selo = n => `<span class="nivel n${n}">${NIV[n]}</span>`;
const LEGENDA = `<dl class="niveis" aria-label="Legenda dos níveis"><div><dt>${selo(3)}</dt><dd>O custo é igual ou maior que o preço de venda. O item não dá margem ou dá prejuízo.</dd></div><div><dt>${selo(2)}</dt><dd>O custo passa de 80% do preço, mas ainda é menor que ele. Sobra menos de 20% de margem.</dd></div></dl>`;
export const plano = (hero, el, vivo) => telaPn(hero, el, vivo, {
  titulo: 'PNs vendidos no limite do custo', chaveMeses: 'plMeses', lead: 'Itens cujo custo consome mais de 80% do preço de venda do mês.',
  campos: [cBus('plQ', 'pl-q'), cMes('plMeses', 'pl-m'), cFam('plFams', 'pl-f'), { k: 'plNiveis', id: 'pl-n', l: 'Nível', todos: 'Todos os níveis', ops: [[3, 'Crítico'], [2, 'Alto']], num: 1 }],
  desenha(c, rows, hero) {
    const b = busca(S.plQ), r = rows.filter(r => r.cr > .8 && b(r) && (!S.plFams.length || S.plFams.includes(r.fam)) && (!S.plNiveis.length || S.plNiveis.includes(r.cr >= 1 ? 3 : 2)));
    const fat = soma(r, x => x.i), perda = soma(r, x => x.perda), crit = r.filter(x => x.cr >= 1), g = {};
    $('h1', hero).textContent = crit.length ? `${int(crit.length)} ${crit.length === 1 ? 'item foi vendido' : 'itens foram vendidos'} pelo custo ou abaixo dele` : 'Nenhum item vendido abaixo do custo neste recorte';
    $('.lead', hero).textContent = `Em ${nomeMeses(S.plMeses)}, essas vendas deixaram ${rsC(perda)} a descoberto. Entram na lista os itens com custo acima de 80% do preço.`;
    for (const x of r) (g[x.fam] ??= { l: x.fam, v: 0, n: 0 }).v += x.perda, g[x.fam].n++;
    const top = Object.values(g).filter(x => x.v > .5).sort((a, b) => b.v - a.v).slice(0, 8);
    c.innerHTML = `<div id="k"></div>${top.length ? '<section><h2>Perda por família</h2><p>Custo total menos faturamento dos itens vendidos abaixo do custo.</p><div id="g"></div></section>' : ''}<section id="t"></section>`;
    $('#k', c).innerHTML = figs([['Itens na lista', int(r.length), 'custo acima de 80% do preço'], ['Crítico', int(crit.length), 'custo de 100% do preço ou mais', crit.length ? 'bad' : ''], ['Alto', int(r.length - crit.length), 'custo entre 80% e 100% do preço'], ['Perda a recuperar', rsC(perda), `sobre ${rsC(fat)} faturados`]]);
    if (top.length) $('#g', c).innerHTML = barras(top.map(x => ({ ...x, tip: `${x.l}\n${rs(x.v)} em ${int(x.n)} itens da lista` })), rsC);
    tabela($('#t', c), { titulo: 'O que fazer com cada item', legenda: LEGENDA, arquivo: 'plano-de-acao-mix', rows: r, ordem: ['perda', -1], cols: [pnCol, fam, mes, { k: 'nv', l: 'Nível', t: 1, val: r => r.cr >= 1 ? 3 : 2, html: r => selo(r.cr >= 1 ? 3 : 2), xl: r => NIV[r.cr >= 1 ? 3 : 2] }, { k: 'q1', l: 'Quantidade', f: int }, { k: 'c1', l: 'Custo\nunitário', f: rsF }, { k: 'preco', l: 'Preço\nunitário', f: rsF }, { k: 'cr', l: 'Custo sobre\npreço', f: pct }, { k: 'i', l: 'Faturamento', f: rsF }, { k: 'sh', l: '% do fat.\nda lista', f: pct, val: r => div(r.i, fat) }, { k: 'perda', l: 'Perda', f: rsF }, { k: 'ac', l: 'Ação sugerida', t: 1, cls: 'w', val: r => r.cr >= 1 ? 'Bloquear novas compras e revisar custos e demandas.' : 'Revisar preço, giro, cobertura e política de reposição.' }, { k: 'conf', l: 'O que conferir', t: 1, cls: 'w', soXl: 1, val: r => r.cr >= 1 ? conferir(r) : '' }, ...VALIDA] });
  },
});

export const detalhe = (hero, el, vivo) => telaPn(hero, el, vivo, {
  titulo: 'Todos os PNs, conta por conta', chaveMeses: 'detMeses', lead: 'A base completa do módulo de mix. Escolha os meses, filtre e ordene qualquer coluna.',
  campos: [cBus('detQ', 'det-q'), cMes('detMeses', 'det-m'), cFam('detFams', 'det-f')],
  desenha(c, rows) {
    const b = busca(S.detQ), r = rows.filter(r => b(r) && (!S.detFams.length || S.detFams.includes(r.fam))), I = soma(r, x => x.i), M = soma(r, x => x.q1 * x.c1);
    c.innerHTML = '<div id="k"></div><section id="t"></section>';
    $('#k', c).innerHTML = figs([['Linhas', int(r.length), nomeMeses(S.detMeses)], ['Faturamento', rsC(I), 'realizado'], ['Custo', rsC(M), 'quantidade × custo médio'], ['Custo por receita', pct2(div(M, I)), 'custo dividido pelo faturamento']]);
    tabela($('#t', c), { titulo: 'PN a PN', arquivo: 'detalhe-pn', rows: r, ordem: ['i', -1], grupos: [['', 3], ['Quantidade', 2], ['Custo médio', 2], ['Faturamento', 2], ['Qtde do mês a valores anteriores', 2], ['Realizado', 2], ['Efeitos, em p.p.', 3]],
      cols: [pnCol, fam, mes, { k: 'q0', l: 'Anterior', f: int, gl: 1 }, { k: 'q1', l: 'Mês', f: int }, { k: 'c0', l: 'Anterior', f: rsF, gl: 1 }, { k: 'c1', l: 'Mês', f: rsF }, { k: 'h', l: 'Anterior', f: rsF, gl: 1 }, { k: 'i', l: 'Mês', f: rsF }, { k: 'j', l: 'A preço', f: rsF, gl: 1 }, { k: 'l', l: 'A custo', f: rs }, { k: 'preco', l: 'Preço\nunitário', f: rsF, gl: 1 }, { k: 'cr', l: 'Custo sobre\npreço', f: pct }, { k: 'mix', l: 'Mix', f: pn, cor: 1, gl: 1 }, { k: 'custo', l: 'Custo', f: pn, cor: 1 }, { k: 'pr', l: 'Preço', f: pn, cor: 1 }] });
  },
});

/* ---------- Consulta ---------- */
export async function consulta(hero, el, vivo) {
  hero.innerHTML = `<h1>A história de um PN no ano</h1><p class="lead">Lendo os ${R.meses.length} meses.</p>`;
  const rows = await carregar(mixMes, ids([]), (a, b) => { if (vivo()) $('.lead', hero).textContent = `Lendo os meses: ${a} de ${b}.`; });
  if (!vivo()) return;
  if (!S.pn) { const t = {}; for (const r of rows) if (r.q1) { const x = t[r.pn] ??= { pn: r.pn, n: 0, i: 0 }; x.n++; x.i += r.i; } S.pn = Object.values(t).reduce((a, x) => x.n === R.meses.length && x.i > a.i ? x : a, { i: 0 }).pn; }
  el.innerHTML = '<div id="flt"></div><div id="sug"></div><div id="c"></div>';
  let q = { q: S.pn };
  const pinta = filtros($('#flt'), q, [{ k: 'q', id: 'con-q', l: 'PN', tipo: 'busca' }], () => ver(q.q));
  el.addEventListener('click', e => { const b = e.target.closest('[data-pn]'); if (b) { q.q = b.dataset.pn; pinta(); ver(q.q); } });
  const ver = t => {
    const u = t.toUpperCase(), sg = $('#sug'), c = $('#c');
    let h = rows.filter(r => r.pn.toUpperCase() === u);
    if (!h.length) { const a = u.length > 1 ? [...new Set(rows.filter(r => r.pn.toUpperCase().includes(u)).map(r => r.pn))] : []; c.innerHTML = ''; $('h1', hero).textContent = 'A história de um PN no ano'; $('.lead', hero).textContent = 'Digite o código do PN para ver preço, custo e volume em cada mês.';
      sg.innerHTML = a.length ? `<section><h2>${int(a.length)} ${a.length === 1 ? 'PN contém' : 'PNs contêm'} "${esc(t)}"</h2><p>${a.length > 60 ? 'Os 60 primeiros. Digite mais caracteres para reduzir a lista.' : 'Escolha um para abrir.'}</p><div class="chips">${a.slice(0, 60).map(p => `<button type="button" data-pn="${esc(p)}">${esc(p)}</button>`).join('')}</div></section>` : `<p class="vazio">${t ? 'Nenhum PN encontrado. Confira o código ou digite só uma parte dele.' : 'Digite ao menos dois caracteres.'}</p>`; return; }
    sg.innerHTML = ''; S.pn = h[0].pn; h.sort((a, b) => a.mi - b.mi);
    const v = h.filter(r => r.q1), I = soma(h, r => r.i), M = soma(h, r => r.q1 * r.c1), Q = soma(h, r => r.q1);
    $('h1', hero).textContent = `PN ${S.pn}`; $('.lead', hero).textContent = `${h.at(-1).fam}. ${v.length ? `Vendido em ${v.length} dos ${R.meses.length} meses.` : `Sem vendas de ${intervalo(R.meses)}.`}`;
    c.innerHTML = `${figs([['Faturamento no ano', rsC(I), intervalo(R.meses)], ['Quantidade', int(Q), 'unidades'], ['Preço médio', rs2(div(I, Q)), 'faturamento dividido pela quantidade'], ['Custo por receita', pct2(div(M, I)), `custo de ${rsC(M)}`]])}<section><h2>Preço e custo por unidade</h2><p class="leg"><span><i class="i-b"></i>Preço de venda</span><span><i class="i-bad"></i>Custo médio</span></p><div id="g1"></div></section><section><h2>Unidades vendidas</h2><div id="g2"></div></section><section id="t"></section>`;
    const pr = R.meses.map(m => h.find(r => r.mi === m.i));
    linhas($('#g1'), R.meses.map(m => m.mes), [{ n: 'Preço', c: 'var(--b)', v: pr.map(r => r?.q1 ? r.preco : null) }, { n: 'Custo', c: 'var(--bad)', v: pr.map(r => r ? r.c1 : null) }], rs2);
    colunas($('#g2'), R.meses.map(m => m.mes), pr.map(r => r?.q1 ?? 0), int);
    tabela($('#t'), { titulo: 'Mês a mês', cls: 'centro', arquivo: `pn-${S.pn}`, rows: h, ordem: ['mi', 1], cols: [{ ...mes, cls: 'name' }, fam, { k: 'q0', l: 'Qtde\nanterior', f: int }, { k: 'q1', l: 'Qtde\ndo mês', f: int }, { k: 'c0', l: 'Custo\nanterior', f: rsF }, { k: 'c1', l: 'Custo\ndo mês', f: rsF }, { k: 'preco', l: 'Preço\nunitário', f: rsF, val: r => r.q1 ? r.preco : null }, { k: 'h', l: 'Faturamento\nanterior', f: rsF }, { k: 'i', l: 'Faturamento\ndo mês', f: rsF }, { k: 'mix', l: 'Efeito mix\np.p.', f: pn, cor: 1 }, { k: 'custo', l: 'Efeito custo\np.p.', f: pn, cor: 1 }, { k: 'pr', l: 'Efeito preço\np.p.', f: pn, cor: 1 }] });
  };
  ver(q.q);
}

/* gráficos pequenos */
export function linhas(el, xs, series, f) {
  const W = el.clientWidth, H = 290, n = xs.length, pad = 34, all = series.flatMap(s => s.v).filter(v => v != null), mx = Math.max(...all, .01) * 1.12, B = H - 30, x = i => n === 1 ? W / 2 : pad + i * (W - pad * 2) / (n - 1), y = v => B - v / mx * (B - 14);
  const fim = s => s.v.findLastIndex(v => v != null), curtoN = f;
  el.innerHTML = `<svg class="ch" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${series.map(s => s.n).join(' e ')} por mês"><path d="M0 ${B}H${W}" stroke="var(--a)"/>${series.map((s, j) => {
    let d = '', solto = true; s.v.forEach((v, i) => { if (v == null) return solto = true; d += `${solto ? 'M' : 'L'}${x(i)} ${y(v)}`; solto = false; });
    const pontos = s.v.map((v, i) => v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${s.c}" stroke="var(--bg)" stroke-width="2"/>`).join('');
    const o = series[1 - j]; const rot = [...new Set([s.v.findIndex(v => v != null), fim(s)])].filter(i => i >= 0).map(i => { const ov = o?.v[i], baixo = ov != null && (ov > s.v[i] || (ov === s.v[i] && j)); return `<text class="st" x="${x(i)}" y="${baixo && y(s.v[i]) + 20 < B ? y(s.v[i]) + 20 : y(s.v[i]) - 10}" text-anchor="${i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}">${curtoN(s.v[i])}</text>`; }).join('');
    return `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round"/>${pontos}${rot}`; }).join('')}${xs.map((l, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${W < 600 && n > 5 ? l.slice(0, 3) : l}</text><rect data-tip="${esc(l + '\n' + series.map(s => `${s.n}: ${s.v[i] == null ? 'sem dado' : f(s.v[i])}`).join('\n'))}" x="${x(i) - W / n / 2}" y="0" width="${W / n}" height="${H}" fill="transparent"/>`).join('')}</svg>`;
}
export function colunas(el, xs, vs, f, tips, cores) {
  const W = el.clientWidth, H = 200, n = xs.length, mx = Math.max(...vs, 1), cw = W / n, B = H - 26;
  el.innerHTML = `<svg class="ch" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Valores por coluna"><path d="M0 ${B}H${W}" stroke="var(--a)"/>${vs.map((v, i) => { const h = v / mx * (B - 22), w = Math.min(72, cw * .62), X = i * cw + (cw - w) / 2; return `<g data-tip="${esc(tips?.[i] || `${xs[i]}\n${f(v)}`)}"><rect x="${i * cw}" y="0" width="${cw}" height="${H}" fill="transparent"/><rect x="${X}" y="${B - h}" width="${w}" height="${h}" rx="2" fill="${cores?.[i] || 'var(--b)'}"/><text class="st" x="${X + w / 2}" y="${B - h - 6}" text-anchor="middle">${cw > 54 || v === mx || i === n - 1 && vs[n - 2] !== mx ? f(v) : ''}</text><text x="${X + w / 2}" y="${H - 7}" text-anchor="middle">${W < 600 && n > 5 ? xs[i].slice(0, 3) : xs[i]}</text></g>`; }).join('')}</svg>`;
}
