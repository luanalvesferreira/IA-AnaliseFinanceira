// Peças de interface: formatos, filtros, barras, tabela, exportação.
export const $ = (s, el = document) => el.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (min, max = min, o = {}) => { const f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: min, maximumFractionDigits: max, signDisplay: 'negative', ...o }); return { format: v => f.format(v).replace('-', '−') }; };
const din = (f, v, s = '') => { const t = f.format(Math.abs(v)); return (v < 0 && /[1-9]/.test(t) ? '−' : '') + 'R$\u00a0' + t + s; };
const n0 = nf(0), n1 = nf(1), n2 = nf(2), sinal = nf(2, 2, { signDisplay: 'exceptZero' }), n1s = nf(1, 1, { signDisplay: 'exceptZero' });
export const int = v => v == null ? 'n/d' : n0.format(v);
export const pct = v => v == null ? 'n/d' : n1.format(v * 100) + '%';
export const pct2 = v => v == null ? 'n/d' : n2.format(v * 100) + '%';
export const pctS = v => v == null ? 'n/d' : n1s.format(v * 100) + '%';
export const pp = v => v == null ? 'n/d' : sinal.format(v * 100) + '\u00a0p.p.';
export const pn = v => v == null ? 'n/d' : sinal.format(v * 100);
export const rs = v => v == null ? 'n/d' : din(n0, v);
export const rs2 = v => v == null ? 'n/d' : din(n2, v);
// faturamento em tabela: sempre com R$ e duas casas
export const rsF = v => v == null ? 'n/d' : din(n2, v);
export const rsC = v => { const a = Math.abs(v); return a >= 1e9 ? din(n2, v / 1e9, '\u00a0bi') : a >= 1e6 ? din(n1, v / 1e6, '\u00a0mi') : a >= 1e3 ? din(n1, v / 1e3, '\u00a0mil') : din(n0, v); };
const extenso = { Jan: 'janeiro', Fev: 'fevereiro', Mar: 'março', Abr: 'abril', Mai: 'maio', Jun: 'junho', Jul: 'julho', Ago: 'agosto', Set: 'setembro', Out: 'outubro', Nov: 'novembro', Dez: 'dezembro' };
export const mesLongo = m => extenso[m.slice(0, 3)] + ' de 20' + m.slice(4);
// "janeiro a novembro", do primeiro ao último mês da lista
export const intervalo = ms => { const n = m => mesLongo(m.mes).split(' ')[0]; return ms.length < 2 ? n(ms[0]) : `${n(ms[0])} a ${n(ms.at(-1))}`; };
export const porExtenso = n => ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'][n] ?? n;
export const cor = v => v >= 5e-5 ? 'bad' : v <= -5e-5 ? 'good' : '';
export const soma = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);

/* dica ao passar o mouse, tocar ou focar */
const tip = $('#tip');
const mostra = e => {
  const t = e.target.closest?.('[data-tip]');
  if (!t) return tip.hidden = true;
  tip.textContent = t.dataset.tip; tip.hidden = false;
  const r = t.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top;
  tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x + 14)) + 'px';
  tip.style.top = (y + tip.offsetHeight + 24 > innerHeight ? y - tip.offsetHeight - 12 : y + 16) + 'px';
};
addEventListener('pointermove', mostra); addEventListener('pointerdown', mostra); addEventListener('focusin', e => e.target.matches?.(':focus-visible') ? mostra(e) : 0); addEventListener('scroll', () => tip.hidden = true, true);

export function aviso(t) { $('#toast')?.remove(); const d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 6000); }

/* filtros: cada campo lê e grava em um objeto de estado S */
export function filtros(el, S, campos, muda) {
  const init = {};
  el.className = 'filters';
  el.innerHTML = campos.map(c => {
    init[c.k] = Array.isArray(S[c.k]) ? [...S[c.k]] : S[c.k];
    if (c.tipo === 'busca') return `<div class="f"><label for="f-${c.id}">${c.l}</label><input type="search" id="f-${c.id}" data-k="${c.k}" autocomplete="off" placeholder="${c.ph || 'Digite o PN'}"></div>`;
    if (c.tipo === 'chk') return `<label class="chk"><input type="checkbox" id="f-${c.id}" data-k="${c.k}">${c.l}</label>`;
    return `<div class="f"><span class="l" id="l-${c.id}">${c.l}</span><details class="pick" data-k="${c.k}"><summary id="f-${c.id}" aria-labelledby="l-${c.id} f-${c.id}"><span></span></summary><div class="menu"><label><input type="checkbox" data-all>${c.todos}</label>${c.ops.map(o => `<label><input type="checkbox" value="${esc(o[0])}">${esc(o[1])}</label>`).join('')}</div></details></div>`;
  }).join('') + '<button type="button" class="text" data-limpa>Limpar filtros</button>';
  const pinta = () => campos.forEach(c => {
    const i = $(`[data-k="${c.k}"]`, el);
    if (c.tipo === 'busca') { if (i.value !== S[c.k]) i.value = S[c.k]; }
    else if (c.tipo === 'chk') i.checked = S[c.k];
    else { const v = S[c.k], um = c.ops.find(o => String(o[0]) === String(v[0]));
      i.querySelectorAll('[value]').forEach(x => x.checked = v.map(String).includes(x.value)); $('[data-all]', i).checked = !v.length;
      $('summary span', i).textContent = !v.length ? c.todos : v.length === 1 ? um?.[1] ?? v[0] : `${v.length} selecionados`; }
  });
  let t;
  el.addEventListener('input', e => {
    const i = e.target, k = i.closest('[data-k]')?.dataset.k, c = campos.find(c => c.k === k); if (!c) return;
    if (c.tipo === 'busca') { S[k] = i.value.trim(); clearTimeout(t); t = setTimeout(muda, 220); return; }
    if (c.tipo === 'chk') S[k] = i.checked;
    else if (i.dataset.all !== undefined) S[k] = [];
    else { const m = [...i.closest('.menu').querySelectorAll('[value]:checked')].map(x => c.num ? +x.value : x.value); S[k] = m.length === c.ops.length ? [] : m; }
    pinta(); muda();
  });
  $('[data-limpa]', el).onclick = () => { for (const c of campos) S[c.k] = c.tipo === 'busca' ? '' : c.tipo === 'chk' ? false : []; pinta(); muda(); };
  pinta(); return pinta;
}
addEventListener('pointerdown', e => document.querySelectorAll('details.pick[open]').forEach(d => d.contains(e.target) || (d.open = false)));
addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.pick[open]').forEach(d => { d.open = false; $('summary', d).focus(); }); });

export const seg = (nome, ops, v, rot) => `<div class="seg" role="group" aria-label="${rot}">${ops.map(o => `<button type="button" data-${nome}="${o[0]}" aria-pressed="${o[0] === v}">${o[1]}</button>`).join('')}</div>`;
export const figs = a => `<div class="figs">${a.map(([l, v, s, c]) => `<div><span>${l}</span><b class="${c || ''}">${v}</b><small>${s}</small></div>`).join('')}</div>`;

/* barras com zero no meio: esquerda favorável, direita desfavorável */
// teto e folga: para duas listas lado a lado usarem a mesma escala
export function barras(itens, fmt, teto = 0, folga = 0) {
  const mx = Math.max(teto, ...itens.map(i => i.v)), mn = Math.min(0, ...itens.map(i => i.v)), t = (mx - mn) || 1;
  const pad = folga || (innerWidth < 600 ? 32 : innerWidth < 1100 ? 18 : 13), W = 100 - (mn < 0 ? pad : 0) - pad, x = v => (mn < 0 ? pad : 0) + (v - mn) / t * W;
  return `<div class="bars" style="--z:${x(0)}%">${itens.map(i => {
    const a = x(Math.min(0, i.v)), w = Math.abs(i.v) / t * W, neg = i.v < 0;
    return `<div class="bar ${i.sel || ''}" ${i.at || ''} data-tip="${esc(i.tip || i.l + ': ' + fmt(i.v))}"><span>${esc(i.l)}</span><div class="trk"><i class="${i.cls || (neg ? 'i-good' : 'i-bad')} ${neg ? 'neg' : 'pos'}" style="left:${a}%;width:${w}%"></i><em style="${neg ? `right:calc(${100 - a}% + 7px)` : `left:calc(${a + w}% + 7px)`}">${i.t || fmt(i.v)}</em></div></div>`;
  }).join('')}</div>`;
}

/* tabela com ordenação, páginas e Excel */
export function tabela(el, { cols: todas, rows, total, ordem, arquivo, grupos, vazio = 'Nenhum item atende aos filtros. Limpe um filtro para ver mais.', titulo, sub, legenda = '', cls = '', pag = 50 }) {
  const cols = todas.filter(c => !c.soXl); // colunas soXl só saem no Excel
  let k = ordem?.[0], dir = ordem?.[1] ?? -1, p = 0, lista = rows;
  const val = (c, r) => c.val ? c.val(r) : r[c.k];
  const ordena = () => {
    const c = cols.find(c => c.k === k); if (!c) return lista = rows;
    lista = [...rows].sort((a, b) => { const x = val(c, a), y = val(c, b); if (x == null || y == null) return (x == null) - (y == null); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true })) * dir; });
  };
  const cel = (c, r, i) => `<td class="${c.t ? 't' : ''} ${c.cls || ''} ${c.hl || ''} ${c.cor ? cor(c.cor === 1 ? val(c, r) : c.cor(r)) : ''} ${c.gl ? 'gl' : ''}"${c.cls === 'desc' ? ` title="${esc(val(c, r))}"` : ''}>${c.html ? c.html(r, i) : esc(c.f === rsF ? rsF(val(c, r)) : c.f ? String(c.f(val(c, r))).replace('R$\u00a0', '') : val(c, r))}</td>`;
  const pinta = () => {
    const n = Math.max(1, Math.ceil(lista.length / pag)), ini = p * pag, foco = document.activeElement?.dataset?.s;
    el.innerHTML = `<div class="head"><div>${titulo ? `<h2>${titulo}</h2>` : ''}<p>${sub ? sub + ' ' : ''}Valores em reais (R$).</p></div>${rows.length ? '<button type="button" data-xl>Exportar para Excel</button>' : ''}</div>${rows.length ? legenda : ''}` + (!rows.length ? `<p class="vazio">${vazio}</p>` :
      `<div class="scroll" tabindex="0" role="region" aria-label="${titulo || 'Tabela'}"><table class="${cls}"><thead>${grupos ? `<tr class="g">${grupos.map(g => `<th colspan="${g[1]}">${g[0]}</th>`).join('')}</tr>` : ''}<tr>${cols.map(c => `<th class="${c.t ? 't' : ''} ${c.cls?.includes('name') ? 'name' : ''} ${c.gl ? 'gl' : ''} ${c.hl || ''}" ${c.k === k ? `aria-sort="${dir < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-s="${c.k}">${c.l}</button></th>`).join('')}</tr></thead><tbody>${lista.slice(ini, ini + pag).map((r, i) => `<tr>${cols.map(c => cel(c, r, ini + i)).join('')}</tr>`).join('')}${total ? `<tr class="tot">${cols.map(c => cel(c, total, -1)).join('')}</tr>` : ''}</tbody></table></div>
      ${n > 1 ? `<div class="pager"><button type="button" data-p="-1" ${p ? '' : 'disabled'}>Anterior</button><span>${int(ini + 1)} a ${int(Math.min(lista.length, ini + pag))} de ${int(lista.length)}</span><button type="button" data-p="1" ${p < n - 1 ? '' : 'disabled'}>Próxima</button></div>` : ''}`);
    if (foco) $(`[data-s="${foco}"]`, el)?.focus();
  };
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { const c = cols.find(c => c.k === b.dataset.s); if (k === c.k) dir = -dir; else { k = c.k; dir = c.t ? 1 : -1; } p = 0; const x = $('.scroll', el).scrollLeft; ordena(); pinta(); $('.scroll', el).scrollLeft = x; }
    else if (b.dataset.p) { p += +b.dataset.p; const x = $('.scroll', el).scrollLeft; pinta(); $('.scroll', el).scrollLeft = x; el.scrollIntoView(); }
    else if ('xl' in b.dataset) excel(b, arquivo, todas, grupos, total ? [...lista, total] : lista, val);
  };
  ordena(); pinta();
}

let dl; const pronto = (async () => { dl = await window.claude?.use?.('downloads').catch(() => null); })();
const lib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/xlsx-js-style.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('A biblioteca de Excel não carregou. Verifique a conexão e tente de novo.')); }; document.head.append(s); });
async function excel(b, nome, cols, grupos, rows, val) {
  const txt = b.textContent; b.disabled = true; b.textContent = 'Gerando o arquivo';
  try {
    await lib(); await new Promise(r => setTimeout(r, 30));
    const X = window.XLSX, cs = cols.filter(c => !c.semXl), fm = { [pct]: '0.0%', [pct2]: '0.00%', [pctS]: '0.0%', [rs]: '#,##0', [rs2]: '#,##0.00', [rsF]: '"R$" #,##0.00', [int]: '#,##0' };
    const gr = grupos ? grupos.flatMap(g => Array(g[1]).fill(g[0])) : [];
    const z = c => c.f === pn ? '0.00' : c.f && fm[c.f];
    const dados = rows.map(r => cs.map(c => { const v = c.xl ? c.xl(r) : val(c, r); return v == null ? '' : c.f === pn ? v * 100 : v; }));
    const ws = X.utils.aoa_to_sheet([cs.map((c, i) => (gr[i] ? gr[i].replace(', em p.p.', '') + ': ' : '') + c.l.replace(/\n/g, ' ') + (c.f === pn ? ' (p.p.)' : '')), ...dados]);
    cs.forEach((c, i) => { const h = ws[X.utils.encode_cell({ r: 0, c: i })]; h.s = { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '485F2B' } }, alignment: { wrapText: true, vertical: 'center' } }; const f = z(c); if (f) for (let r = 1; r <= dados.length; r++) { const q = ws[X.utils.encode_cell({ r, c: i })]; if (q?.t === 'n') q.z = f; } });
    ws['!cols'] = cs.map(c => ({ wch: c.t ? (c.cls === 'w' ? 52 : 24) : 15 })); ws['!autofilter'] = { ref: ws['!ref'] };
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Dados');
    const blob = new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    await Promise.race([pronto, new Promise(r => setTimeout(r, 4000))]);
    if (dl) await dl.save({ filename: nome + '.xlsx', data: blob });
    else if (!window.claude) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome + '.xlsx'; a.click(); }
    else throw new Error('Esta visualização não permite baixar arquivos. Abra a página no navegador e tente de novo.');
  } catch (e) { aviso(e?.message || 'O arquivo não foi salvo. Tente de novo.'); }
  b.disabled = false; b.textContent = txt;
}
