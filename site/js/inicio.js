import { R, carregarResumo } from './dados.js';
import { $, intervalo } from './ui.js';
import { S, inicia } from './estado.js';
import * as mix from './mix.js';
import { criticos } from './criticos.js';
import * as custo from './custo.js';
import { notas } from './notas.js';

const telas = {
  resumo: ['Resumo', mix.resumo, 0], analitico: ['Analítico', mix.analitico, 0], detalhe: ['Detalhe PN', mix.detalhe, 0], consulta: ['Consulta por PN', mix.consulta, 0],
  comparar: ['Comparar períodos', mix.comparar, 0], 'top-pns': ['Top PNs', mix.top, 0], criticos: ['Histórico de Críticos', criticos, 0], 'plano-mix': ['Plano de Ação', mix.plano, 0],
  'custo-geral': ['Visão geral', custo.geral, 1], 'custo-pn': ['Custo por PN', custo.porPn, 1], 'plano-custo': ['Plano de Ação', custo.plano, 1],
  notas: ['Notas de cálculo', notas, 2],
};
const hero = $('#hero'), view = $('#view');
$('#nav').innerHTML = ['Mix', 'Custos'].map((g, i) => `<div role="group" aria-label="${g}" class="g${i}"><span>${g}</span>${Object.entries(telas).filter(t => t[1][2] === i).map(([k, t]) => `<a href="#${k}">${t[0]}</a>`).join('')}</div>`).join('');

// Cada tabela usa a maior letra que cabe na largura da tela; só rola para o lado quando nem a menor cabe.
const PASSOS = [[18, 92], [17, 90], [16, 88], [15.5, 84], [15, 80], [14.5, 78], [14, 75], [13.5, 72], [13, 70]];
function ajusta() {
  for (const cx of view.querySelectorAll('.scroll')) {
    const t = cx.querySelector('table'); if (!t) continue;
    for (const [px, st] of innerWidth < 700 ? [[14, 84]] : PASSOS) { t.style.fontSize = px + 'px'; t.style.fontStretch = st + '%'; if (t.offsetWidth <= cx.clientWidth) break; }
  }
}
const muda = new MutationObserver(ajusta); muda.observe(view, { childList: true, subtree: true });
addEventListener('resize', ajusta); document.fonts?.addEventListener('loadingdone', ajusta);

let vez = 0;
async function abre(foco) {
  const id = telas[location.hash.slice(1)] ? location.hash.slice(1) : 'resumo', eu = ++vez;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.hash === '#' + id; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on && innerWidth <= 1680) $('#nav').scrollLeft = a.offsetLeft - $('#nav').offsetLeft - 60; });
  view.replaceChildren(); document.querySelector('.trilha-antiga')?.remove();
  const el = document.createElement('div'); view.append(el);
  if (foco) { scrollTo(0, 0); hero.focus({ preventScroll: true }); }
  try { await telas[id][1](hero, el, () => eu === vez); }
  catch (e) { console.error(e); if (eu === vez) { hero.innerHTML = '<h1>Os dados não abriram</h1><p class="lead"></p>'; $('.lead', hero).textContent = e.message; el.innerHTML = '<section><button type="button">Tentar de novo</button></section>'; $('button', el).onclick = () => abre(); } }
}
$('#pular').onclick = e => { e.preventDefault(); view.querySelector('a,button,input,summary')?.focus(); };

const inicio = async d => {
  try { await carregarResumo(); } catch (e) { hero.innerHTML = '<h1>Os dados não abriram</h1><p class="lead">Recarregue a página. Se continuar, confira se a pasta dados está junto do site.</p>'; return; }
  inicia(R); if (d?.S) Object.assign(S, d.S);
  $('#periodo').textContent = `Mix: ${intervalo(R.meses)} de 20${R.meses.at(-1).mes.slice(4)}. Custos DAF e preços: ${intervalo(R.meses.filter(m => R.custoMeses.includes(m.id)))}.`;
  addEventListener('hashchange', () => abre(true)); abre();
};
window.claude?.hot?.snapshot?.(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(inicio) : inicio(window.claude?.hot?.data);
