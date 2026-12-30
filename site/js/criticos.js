// Histórico de Críticos: o que aconteceu depois com cada item que ficou crítico.
import { R, mixMes, carregar } from './dados.js';
import { S } from './estado.js';
import { $, esc, int, pct, rs2, rsC, rsF, soma, mesLongo, filtros, figs, tabela } from './ui.js';
import { ids, busca, irPn, pnCol, fam, nomeMeses, cFam, cBus, opM, conferir, VALIDA } from './mix.js';

export const SIT = {
  aberto: ['Continua crítico', 'Na última venda, o custo ainda era igual ou maior que o preço.', 's-ab'],
  voltou: ['Voltou a ficar crítico', 'Chegou a ser resolvido, mas na última venda estava crítico de novo.', 's-vo'],
  custo: ['Resolvido pelo custo', 'O custo caiu para menos que o preço de quando o item era crítico.', 's-ok'],
  preco: ['Resolvido pelo preço', 'O preço de venda subiu e passou o custo.', 's-ok'],
  suspeito: ['Custo baixo demais', 'O custo caiu para menos de 5% do preço de antes. Pode ser um valor provisório, como R$ 1,00. Falta conferir.', 's-sv'],
  semvenda: ['Sem venda depois', 'Não vendeu mais e o custo cadastrado não foi corrigido. Falta conferir.', 's-sv'],
  espera: ['Aguardando próximo mês', 'É o último mês da base. A conferência sai quando o próximo mês entrar.', 's-es'],
};
const critico = r => r.q1 > 0 && r.cr >= 1;

// Uma linha por PN e mês em que ele ficou crítico, com a conferência nos meses seguintes
export function historico(rows) {
  const g = new Map(), fim = R.meses.length - 1, out = [];
  for (const r of rows) (g.get(r.pn) || g.set(r.pn, []).get(r.pn)).push(r);
  for (const h of g.values()) {
    if (!h.some(critico)) continue;
    h.sort((a, b) => a.mi - b.mi);
    const linha = R.meses.map(m => { const r = h.find(x => x.mi === m.i); return !r || !r.q1 ? 0 : critico(r) ? 2 : 1; }), nCrit = linha.filter(x => x === 2).length;
    for (const r of h.filter(critico)) {
      // cada mês seguinte: 2 crítico, 1 resolvido, 0 sem informação (sem venda e custo igual)
      const dep = h.filter(x => x.mi > r.mi).map(x => ({ x, e: x.q1 > 0 ? (critico(x) ? 2 : 1) : x.c1 > 0 && x.c1 < r.preco ? 1 : 0 })).filter(d => d.e);
      let sit, d = null;
      if (r.mi === fim) sit = 'espera';
      else if (!dep.length) sit = 'semvenda';
      else if (dep.at(-1).e === 2) { d = dep.at(-1).x; sit = dep.some(y => y.e === 1) ? 'voltou' : 'aberto'; }
      else { d = dep[dep.findLastIndex(y => y.e === 2) + 1].x; sit = d.c1 >= r.preco ? 'preco' : d.c1 < r.preco * .05 ? 'suspeito' : 'custo'; }
      out.push({ ...r, sit, linha, nCrit, conf: conferir(r), dm: d ? d.mi : null, dMes: d ? d.mes : '', dc: d ? d.c1 : null, dp: d?.q1 ? d.preco : null });
    }
  }
  return out;
}

const tira = r => `<span class="tira" role="img" aria-label="Crítico em ${r.linha.map((v, i) => v === 2 ? R.meses[i].mes : '').filter(Boolean).join(', ')}" data-tip="${esc(R.meses.map((m, i) => `${m.mes}: ${['sem venda', 'custo menor que o preço', 'crítico'][r.linha[i]]}`).join('\n'))}">${r.linha.map((v, i) => `<i class="t${v}${i === r.mi ? ' aqui' : ''}"></i>`).join('')}</span>`;
const GRUPOS = [['Continua crítico', ['aberto', 'voltou'], 'var(--bad)'], ['Resolvido', ['custo', 'preco'], 'var(--good)'], ['Falta conferir', ['semvenda', 'suspeito'], 'var(--a)'], ['Aguardando próximo mês', ['espera'], 'var(--b)']];

export async function criticos(hero, el, vivo) {
  hero.innerHTML = '<h1>O que aconteceu com os itens críticos</h1><p class="lead">Lendo os meses.</p>';
  const rows = await carregar(mixMes, ids([]), (a, b) => { if (vivo()) $('.lead', hero).textContent = `Lendo os meses: ${a} de ${b}.`; });
  if (!vivo()) return;
  const todos = historico(rows);
  el.innerHTML = '<div id="flt"></div><div id="k"></div><section><h2>Críticos de cada mês e o que aconteceu depois</h2><p>Quantidade de itens. Clique em um mês para ver os críticos dele e clique de novo para voltar a todos.</p><p class="leg" id="lg"></p><div id="g"></div></section><section id="t"></section><section><h2>Como cada situação é definida</h2><dl class="regras sits"></dl></section>';
  irPn(el);
  $('#lg', el).innerHTML = GRUPOS.map(([l, , c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('');
  $('.sits', el).innerHTML = Object.values(SIT).map(([l, d, c]) => `<div><dt><span class="nivel ${c}">${l}</span></dt><dd>${d}</dd></div>`).join('');
  const muda = () => {
    const b = busca(S.crQ), base = todos.filter(r => b(r) && (!S.crFams.length || S.crFams.includes(r.fam)) && (!S.crMil || r.perda >= 1000));
    const noMes = base.filter(r => !S.crMeses.length || S.crMeses.includes(r.mi)), r = noMes.filter(r => !S.crSit.length || S.crSit.includes(r.sit));
    const de = (...s) => noMes.filter(x => s.includes(x.sit)), ok = de('custo', 'preco'), ab = de('aberto', 'voltou'), sv = de('semvenda', 'suspeito'), es = de('espera'), p = a => rsC(soma(a, x => x.perda)), n = noMes.length;
    const nome = nomeMeses(S.crMeses);
    $('h1', hero).textContent = !n ? 'Nenhum item crítico neste recorte' : es.length === n ? `${int(n)} ${n === 1 ? 'item crítico aguarda' : 'itens críticos aguardam'} o próximo mês` : `${int(ok.length)} de ${int(n)} críticos foram resolvidos, e ${int(ab.length)} continuam críticos`;
    $('.lead', hero).textContent = !n ? 'Mude um filtro para ver outros itens.' : es.length === n ? `São os críticos de ${nome}, com perda de ${p(noMes)}. Exporte a lista para o financeiro. A conferência aparece aqui quando o próximo mês entrar na base.` : `Críticos de ${nome}, com perda de ${p(noMes)}. Os resolvidos somavam ${p(ok)} dessa perda, e os que ainda estão críticos somavam ${p(ab)}.`;
    $('#k', el).innerHTML = figs([['Críticos no recorte', int(n), `perda de ${p(noMes)}`], ['Resolvidos', int(ok.length), `tinham perda de ${p(ok)}`, ok.length ? 'good' : ''], ['Continuam críticos', int(ab.length), `tinham perda de ${p(ab)}`, ab.length ? 'bad' : ''], ['Falta conferir', int(sv.length), 'sem venda depois ou custo baixo demais'], ...(es.length ? [['Aguardando próximo mês', int(es.length), `perda de ${p(es)}`]] : [])]);
    grafico($('#g', el), base);
    tabela($('#t', el), { titulo: 'Item por item', sub: 'Compara o mês em que o item ficou crítico com a situação mais recente.', arquivo: 'historico-de-criticos', cls: 'hist', rows: r, ordem: ['perda', -1], grupos: [['', 2], ['Quando ficou crítico', 4], ['Conferência depois', 4], ['', 2]],
      cols: [pnCol, fam, { k: 'mi', l: 'Mês', t: 1, gl: 1, html: r => r.mes, xl: r => r.mes }, { k: 'c1', l: 'Custo\nunitário', f: rs2 }, { k: 'preco', l: 'Preço\nunitário', f: rs2 }, { k: 'perda', l: 'Perda', f: rsF, cls: 'bg-b' },
        { k: 'sit', l: 'Situação', t: 1, gl: 1, val: r => SIT[r.sit][0], html: r => `<span class="nivel ${SIT[r.sit][2]}">${SIT[r.sit][0]}</span>` }, { k: 'dm', l: 'Mês', t: 1, html: r => r.dMes, xl: r => r.dMes }, { k: 'dc', l: 'Custo\nunitário', html: r => r.dc == null ? '' : rs2(r.dc).replace('R$\u00a0', ''), f: rs2 }, { k: 'dp', l: 'Preço\nunitário', html: r => r.dp == null ? '' : rs2(r.dp).replace('R$\u00a0', ''), f: rs2 },
        { k: 'nCrit', l: `Meses crítico\nde ${R.meses[0].mes.slice(0, 3).toLowerCase()} a ${R.meses.at(-1).mes.slice(0, 3).toLowerCase()}`, t: 1, gl: 1, html: r => tira(r) + `<b>${r.nCrit}</b>`, xl: r => r.linha.map((v, i) => v === 2 ? R.meses[i].mes : '').filter(Boolean).join(', ') }, { k: 'conf', l: 'O que conferir', t: 1, val: r => r.conf, html: r => esc(r.conf.split(':')[0]) }, ...VALIDA] });
  };
  $('#g', el).onclick = e => { const x = e.target.closest('[data-m]'); if (!x) return; const m = +x.dataset.m; S.crMeses = S.crMeses.length === 1 && S.crMeses[0] === m ? [] : [m]; pinta(); muda(); $(`#g [data-m="${m}"]`, el)?.focus({ preventScroll: true }); };
  $('#g', el).onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-m]')) { e.preventDefault(); e.target.closest('[data-m]').dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
  const pinta = filtros($('#flt', el), S, [cBus('crQ', 'cr-q'), { k: 'crMeses', id: 'cr-m', l: 'Mês em que ficou crítico', todos: 'Todos os meses', ops: opM(), num: 1 }, cFam('crFams', 'cr-f'), { k: 'crSit', id: 'cr-s', l: 'Situação', todos: 'Todas as situações', ops: Object.entries(SIT).map(([k, v]) => [k, v[0]]) }, { k: 'crMil', id: 'cr-p', l: 'Só perda a partir de R$ 1 mil', tipo: 'chk' }], muda);
  muda();
}
function grafico(el, base) {
  const W = Math.max(300, el.clientWidth), H = 250, B = H - 28, n = R.meses.length, cw = W / n, filtra = S.crMeses.length > 0;
  const g = R.meses.map(m => { const x = base.filter(r => r.mi === m.i); return { m, t: x.length, v: GRUPOS.map(([, s]) => x.filter(r => s.includes(r.sit)).length), perda: soma(x, r => r.perda) }; }), mx = Math.max(1, ...g.map(x => x.t));
  el.innerHTML = `<svg class="ch meses" viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Itens críticos por mês e situação">${g.map((x, i) => {
    const on = S.crMeses.includes(i), w = Math.min(84, cw * .62), X = i * cw + (cw - w) / 2; let y = B;
    return `<g role="button" tabindex="0" data-m="${i}" aria-pressed="${on}" class="${filtra && !on ? 'fora' : ''}" aria-label="${mesLongo(x.m.mes)}: ${x.t} críticos" data-tip="${esc(`${x.m.mes}: ${int(x.t)} críticos, perda de ${rsC(x.perda)}\n${GRUPOS.map(([l], j) => x.v[j] ? `${l}: ${int(x.v[j])}` : '').filter(Boolean).join('\n')}`)}"><rect class="col" x="${i * cw + 2}" y="1" width="${cw - 4}" height="${H - 2}" rx="4"/>${x.v.map((v, j) => { if (!v) return ''; const h = v / mx * (B - 34); y -= h; return `<rect x="${X}" y="${y}" width="${w}" height="${Math.max(1, h - 2)}" fill="${GRUPOS[j][2]}"/>`; }).join('')}<text class="st" x="${X + w / 2}" y="${y - 8}" text-anchor="middle">${int(x.t)}</text><text class="mes" x="${X + w / 2}" y="${H - 9}" text-anchor="middle">${W < 600 ? x.m.mes.slice(0, 3) : x.m.mes}</text></g>`;
  }).join('')}</svg>`;
}
