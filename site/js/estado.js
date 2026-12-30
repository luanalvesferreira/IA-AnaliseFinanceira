// Os meses iniciais são definidos em inicia(), a partir do último mês das bases.
// Escolhas da pessoa, mantidas ao trocar de tela. Meses são índices (0 = jan/26). mes null = ano inteiro.
export const S = {
  mes: null, fams: [], soDesf: false, semAtip: false, efeito: 'mix',
  anMeses: [], anFams: [], anEf: 'total',
  A: [], B: [], cmpFams: [], cmpEf: 'total',
  topQ: '', topMeses: [], topFams: [],
  plQ: '', plMeses: [], plFams: [], plNiveis: [],
  crQ: '', crMeses: [], crFams: [], crSit: [], crMil: false,
  detQ: '', detMeses: [], detFams: [],
  pn: '',
  cgQ: '', cgMeses: [], cgFams: [], cgFx: [],
  cpQ: '', cpPn: '', cpFams: [],
  caQ: '', caMeses: [], caFams: [], caNiveis: [], caLado: [],
};

export function inicia({ meses, custoMeses }) {
  const u = meses.length - 1, c = meses.findIndex(m => m.id === custoMeses.at(-1));
  S.mes = u; S.A = [Math.max(0, u - 1)]; S.B = [u]; S.crMeses = [Math.max(0, u - 1)];
  S.topMeses = [u]; S.plMeses = [u]; S.detMeses = [u];
  if (c >= 0) { S.cgMeses = [c]; S.caMeses = [c]; }
}
