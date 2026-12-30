// Leitura dos dados e contas. Ordem dos somatórios: [K, H, L, J, M, I]
// K = qtde anterior x custo anterior   H = faturamento anterior
// L = qtde do mês x custo anterior     J = qtde do mês x preço anterior
// M = qtde do mês x custo do mês       I = faturamento do mês
export let R;
export const nomeFam = f => f === '-' ? 'Sem família' : f;
export const div = (a, b) => b ? a / b : 0;

export async function carregarResumo() {
  R = await (await ler('dados/resumo.json')).json();
  R.meses.forEach((m, i) => m.i = i);
  R.fams = [...new Set(R.meses.flatMap(m => Object.keys(m.familias)))].sort((a, b) => nomeFam(a).localeCompare(nomeFam(b)));
  return R;
}
async function ler(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`O arquivo ${url} não abriu (código ${r.status}).`);
  return r;
}

const cache = {};
async function csv(url) {
  const linhas = (await (await ler(url)).text()).split('\n'); linhas.shift();
  return linhas.filter(Boolean).map(l => {
    if (!l.includes('"')) return l.split(',');
    const c = []; let v = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const x = l[i];
      if (q) { if (x === '"') { if (l[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += x; }
      else if (x === '"') q = true; else if (x === ',') { c.push(v); v = ''; } else v += x;
    }
    c.push(v); return c;
  });
}
const guarda = (k, fn) => cache[k] ??= fn().catch(e => { delete cache[k]; throw e; });

// Linhas de PN de um mês, com as contas individuais
export const mixMes = id => guarda('m' + id, async () => {
  const mes = R.meses.find(m => m.id === id);
  return (await csv(`dados/mix-${id}.csv`)).map(c => {
    const q0 = +c[2], q1 = +c[3], c0 = +c[4], c1 = +c[5], h = +c[6], i = +c[7];
    const j = q0 ? q1 * h / q0 : i, k = q0 * c0, l = q1 * c0, m = q1 * c1, preco = div(i, q1);
    const cr = div(c1, preco);
    return { pn: c[0], fam: nomeFam(R.familias[c[1]]), mes: mes.mes, mi: mes.i, q0, q1, c0, c1, h, i, j, l, preco,
      cr, desvio: j ? l / j - 1 : 0, mix: div(l, j) - div(k, h), custo: div(m, j) - div(l, j), pr: div(m, i) - div(m, j),
      perda: preco < c1 ? c1 * q1 - i : 0 };
  });
});
// Materiais de um mês, custo DAF contra melhor estima
export const custoMes = id => guarda('c' + id, async () => {
  const mes = R.meses.find(m => m.id === id);
  return (await csv(`dados/custo-${id}.csv`)).map(c => {
    const custo = +c[5], est = +c[6], q = +c[3], ok = custo > 0 && est > 0;
    // abaixo de R$ 1 a diferença não gera alerta (mesma regra do painel atual)
    const alerta = Math.floor(custo) !== 0 && Math.floor(est) !== 0 && custo !== est;
    const v = ok ? custo / est - 1 : null, a = Math.abs(v ?? 0);
    return { pn: c[0], fam: nomeFam(R.familias[c[1]]), desc: c[2] || 'Sem descrição', mes: mes.mes, mi: mes.i, q, fat: +c[4],
      custo, est, ok, v, dif: ok ? est - custo : null, // só há impacto quando o custo DAF fica abaixo da melhor estima; nos demais casos é zero
      imp: ok && custo < est ? (est - custo) * q : 0,
      nivel: !alerta ? 0 : a >= .2 ? 3 : a >= .1 ? 2 : 1, dist: ok && (custo / est > 5 || est / custo > 5) };
  });
});
export async function carregar(fn, ids, aviso) {
  let n = 0; aviso?.(0, ids.length);
  return (await Promise.all(ids.map(id => fn(id).then(r => { aviso?.(++n, ids.length); return r; })))).flat();
}

// Somatórios por mês e famílias, com ou sem os dois PNs atípicos
export function soma(mes, fams = [], semAtip = false) {
  const t = [0, 0, 0, 0, 0, 0];
  for (const f of fams.length ? fams : Object.keys(mes.familias)) {
    const v = mes.familias[f], s = semAtip && mes.atipicos[f];
    if (v) for (let i = 0; i < 6; i++) t[i] += v[i] - (s ? s[i] : 0);
  }
  return t;
}
export function efeitos([K, H, L, J, M, I]) {
  const e = { r0: div(K, H), r1: div(M, I), mix: div(L, J) - div(K, H), custo: div(M - L, J), preco: div(M, I) - div(M, J) };
  e.total = e.mix + e.custo + e.preco; return e;
}
export function somaMeses(meses, fams, semAtip) {
  const t = [0, 0, 0, 0, 0, 0], e = { mix: 0, custo: 0, preco: 0, total: 0 };
  for (const m of meses) { const s = soma(m, fams, semAtip), x = efeitos(s); s.forEach((v, i) => t[i] += v); for (const k in e) e[k] += x[k]; }
  e.r0 = efeitos(soma(meses[0], fams, semAtip)).r0; e.r1 = efeitos(soma(meses.at(-1), fams, semAtip)).r1;
  return { t, e };
}
// Quanto cada família moveu o resultado do grupo. A soma das famílias é igual ao efeito do grupo.
export function contrib(mes, fam, fams, semAtip) {
  const [K, H, L, J, M, I] = soma(mes, fams, semAtip), [k, h, l, j, m, i] = soma(mes, [fam], semAtip), r = div(K, H);
  const c = { mix: div(l - r * j, J) - div(k - r * h, H), custo: div(m - l, J), preco: div(M, J) * div(j - i, I) };
  c.total = c.mix + c.custo + c.preco; return c;
}
