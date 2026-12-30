#!/usr/bin/env python3
"""Lê as planilhas de bases/ e recria site/dados/. Uso: python3 ferramentas/atualizar.py

Confere tudo antes de gravar. Se algo estiver errado, explica o motivo e não muda nada.
"""
import csv, hashlib, io, json, re, shutil, sys, tempfile, unicodedata
from pathlib import Path
from python_calamine import CalamineWorkbook

RAIZ = Path(__file__).resolve().parents[1]
BASES, DADOS, RELATORIO = RAIZ / 'bases', RAIZ / 'site' / 'dados', RAIZ / 'CONFERENCIA.md'
MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
NOMES = ['JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO']
TIPOS = {'mix': 'Análise Mix Betim', 'custo-daf': '5.1 CUSTOS DAF', 'precos': '4.1. PREÇOS'}
# PNs que a opção "Tirar 2 PNs com custo atípico" do site retira das contas
CONFIG = json.loads((Path(__file__).parent / 'config.json').read_text(encoding='utf-8'))
ATIPICOS = CONFIG['pns_atipicos']
# Planilhas DAF já em uso cujo período interno é de outro mês. Ao receber a correta, apague a linha do mês.
OUTRO_PERIODO = CONFIG['custo_daf_com_outro_periodo']


class Erro(Exception):
    pass


def simples(t):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFKD', str(t)).encode('ascii', 'ignore').decode()).strip().upper()


def rotulo(ident):
    return f'{MESES[int(ident[5:]) - 1]}/{ident[2:4]}'


def identifica(arq):
    """Tipo e mês da planilha, pelo nome do arquivo."""
    n = simples(arq.stem)
    if 'MIX' in n:
        tipo, m = 'mix', re.search(r'(20\d\d)[.\-_ ](\d\d)(?!\d)', n)
        ident = f'{m[1]}-{m[2]}' if m else None
    elif 'DAF' in n or 'PRECO' in n:
        tipo = 'custo-daf' if 'DAF' in n else 'precos'
        ano, mes = re.search(r'20\d\d', n), next((i for i, x in enumerate(NOMES, 1) if x in n), None)
        ident = f'{ano[0]}-{mes:02d}' if ano and mes else None
    else:
        raise Erro(f'Não reconheci a planilha "{arq.name}". O nome precisa conter Mix, CUSTOS DAF ou PREÇOS.')
    if not ident or not 1 <= int(ident[5:]) <= 12:
        raise Erro(f'Não encontrei o mês e o ano no nome de "{arq.name}". Siga o padrão dos arquivos que já estão na pasta.')
    return tipo, ident


def acha_bases():
    achados, resumo = {t: {} for t in TIPOS}, {}
    for arq in sorted(BASES.rglob('*.xls*')):
        if arq.name.startswith('~$'):
            continue
        tipo, ident = identifica(arq)
        if ident in achados[tipo]:
            raise Erro(f'Há duas planilhas de {TIPOS[tipo]} para {rotulo(ident)}: "{achados[tipo][ident].name}" e "{arq.name}". Deixe só a correta.')
        h = hashlib.sha256(arq.read_bytes()).hexdigest()
        if h in resumo:
            raise Erro(f'"{arq.name}" é uma cópia idêntica de "{resumo[h]}". Suba a planilha certa do mês.')
        resumo[h] = arq.name
        achados[tipo][ident] = arq
    if not achados['mix']:
        raise Erro('Nenhuma planilha de mix foi encontrada em bases/mix.')
    return achados


def linhas(arq, aba=None):
    wb = CalamineWorkbook.from_path(str(arq))
    if aba and aba not in wb.sheet_names:
        raise Erro(f'"{arq.name}" não tem a aba "{aba}".')
    return wb.get_sheet_by_name(aba or wb.sheet_names[0]).to_python(skip_empty_area=False)


def colunas(arq, cab, nomes):
    c = [simples(x) for x in cab]
    falta = [n for n in nomes if simples(n) not in c]
    if falta:
        raise Erro(f'"{arq.name}" está sem a coluna {", ".join(falta)}.')
    return [c.index(simples(n)) for n in nomes]


def num(v):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v else 0.0


def texto(v):
    return str(int(v)) if isinstance(v, float) and v.is_integer() else str(v).strip()


def chave(v):
    k = re.sub(r'[^A-Z0-9]', '', texto(v).upper())
    return (k.lstrip('0') or '0') if k.isdigit() else k or '0'


def n(v):
    s = f'{num(v):.6f}'.rstrip('0').rstrip('.')
    return '0' if s == '-0' else s


def grava(arq, cab, dados):
    s = io.StringIO()
    csv.writer(s, lineterminator='\n').writerows([cab, *dados])
    arq.write_text(s.getvalue().rstrip('\n'), encoding='utf-8')


def le_mix(arq, ident, avisos):
    tab = linhas(arq, 'Planilha1')
    cab = [simples(x) for x in tab[2]]
    esperado = ['PN TRATADO', 'PN', 'FAMILIA', 'QUANTIDADE', 'QUANTIDADE', 'CUSTO MEDIO', 'CUSTO MEDIO', 'FATURAMENTO', 'FATURAMENTO']
    for i, e in enumerate(esperado):
        if i >= len(cab) or not cab[i].startswith(e):
            raise Erro(f'"{arq.name}", Planilha1: a coluna {chr(65 + i)} deveria ser "{e}". Confira se a ordem das colunas mudou.')
    out, periodos = [], {}
    for r in tab[3:]:
        if r[0] in ('', None):
            continue
        periodos[str(r[13]).strip()] = periodos.get(str(r[13]).strip(), 0) + 1
        out.append((texto(r[0]), str(r[2]).strip(), *[num(x) for x in r[3:9]]))
    per = max(periodos, key=periodos.get) if periodos else ''
    m = re.fullmatch(r'(\w{3}/\d\d) e (\w{3}/\d\d)', per)
    if not m or m[2].capitalize() != rotulo(ident) or len(periodos) > 1:
        raise Erro(f'"{arq.name}": a coluna Periodo traz "{", ".join(periodos)}", mas o nome do arquivo é de {rotulo(ident)}.')
    soma = {}
    for pn, f, q0, q1, c0, c1, h, i in out:
        s = soma.setdefault(f, [0.0] * 6)
        for k, v in enumerate((q0 * c0, h, q1 * c0, q1 * h / q0 if q0 else i, q1 * c1, i)):
            s[k] += v
    pior = 0  # confere com o resumo por família da Planilha2
    for r in linhas(arq, 'Planilha2')[3:]:
        f = str(r[4]).strip()
        if f and f != 'TOTAL' and isinstance(r[5], float):
            t = soma.get(f, [0.0] * 6)
            pior = max(pior, *(abs(num(r[c]) - t[k]) for c, k in ((5, 0), (6, 1), (9, 2), (10, 3))))
    if pior > 1:
        avisos.append(f'{rotulo(ident)}: a Planilha2 do mix difere da soma dos PNs em até R$ {pior:,.2f}.')
    return m[1], out, soma


def le_daf(arq, ident, avisos):
    tab = linhas(arq, 'Original')
    mat, ano, per, custo = colunas(arq, tab[0], ['Material', 'Ano', 'Período', 'Custo Médio'])
    meses = {f'{texto(r[ano])}-{int(num(r[per])):02d}' for r in tab[1:] if r[mat] != ''}
    if meses != {ident} and meses == {OUTRO_PERIODO.get(ident)}:
        avisos.append(f'{rotulo(ident)}: a planilha CUSTOS DAF em uso traz o custo de {rotulo(OUTRO_PERIODO[ident])} na coluna Período. Falta receber a de {rotulo(ident)}.')
    elif meses != {ident}:
        raise Erro(f'"{arq.name}": as colunas Ano e Período trazem {", ".join(sorted(meses))}, mas o nome do arquivo é de {rotulo(ident)}.')
    return {chave(r[mat]): num(r[custo]) for r in tab[1:] if r[mat] != ''}


def le_precos(arq):
    tab = linhas(arq)
    mat, desc, est = colunas(arq, tab[0], ['Mat', 'Desc. Mat', 'CstME'])
    return {chave(r[mat]): (num(r[est]), re.sub(r'\s+', ' ', texto(r[desc]))) for r in tab[1:] if r[mat] != ''}


def main():
    b, avisos = acha_bases(), []
    ids = sorted(b['mix'])
    for a, z in zip(ids, ids[1:]):
        if (int(z[:4]) * 12 + int(z[5:])) - (int(a[:4]) * 12 + int(a[5:])) != 1:
            raise Erro(f'Falta a planilha de mix entre {rotulo(a)} e {rotulo(z)}.')
    mix = {i: le_mix(b['mix'][i], i, avisos) for i in ids}
    fams = sorted({f for _, _, s in mix.values() for f in s}, key=lambda f: (f != '-', simples(f)))
    indice = {f: i for i, f in enumerate(fams)}
    com_custo = [i for i in ids if i in b['custo-daf'] and i in b['precos']]
    for i in sorted(set(b['custo-daf']) ^ set(b['precos'])):
        avisos.append(f'{rotulo(i)}: só uma das duas planilhas de custo chegou (CUSTOS DAF e PREÇOS). O mês ainda não entra em Custos.')
    for i in sorted((set(b['custo-daf']) & set(b['precos'])) - set(ids)):
        avisos.append(f'{rotulo(i)}: há planilhas de custo, mas falta a de mix. O mês ainda não aparece.')
    if not com_custo:
        raise Erro('Nenhum mês tem as três planilhas (mix, CUSTOS DAF e PREÇOS).')

    tmp, meses, rel = Path(tempfile.mkdtemp()), [], []
    for i in ids:
        ant, pns, soma = mix[i]
        grava(tmp / f'mix-{i}.csv', ['pn', 'familia', 'qtde_ant', 'qtde', 'custo_ant', 'custo', 'fat_ant', 'fat'], [(p, indice[f], *map(n, v)) for p, f, *v in pns])
        at = {}
        for p, f, q0, q1, c0, c1, h, fat in pns:
            if p in ATIPICOS:
                s = at.setdefault(f, [0.0] * 6)
                for k, v in enumerate((q0 * c0, h, q1 * c0, q1 * h / q0 if q0 else fat, q1 * c1, fat)):
                    s[k] += v
        meses.append({'id': i, 'mes': rotulo(i), 'anterior': ant, 'linhas': len(pns), 'familias': soma, 'atipicos': at})
        crit = sum(1 for p in pns if p[3] > 0 and p[7] and p[5] * p[3] >= p[7])
        linha = [rotulo(i), len(pns), sum(p[7] for p in pns), crit, None, None]
        if i in com_custo:
            daf, pre, imp, sem, saida = le_daf(b['custo-daf'][i], i, avisos), le_precos(b['precos'][i]), 0, 0, []
            for p, f, _, q1, _, _, _, fat in pns:
                c, (e, d) = daf.get(chave(p), 0.0), pre.get(chave(p), (0.0, ''))
                saida.append((p, indice[f], '' if d == '-' else d, n(q1), n(fat), n(c), n(e)))
                sem += not (c > 0 and e > 0)
                imp += (e - c) * q1 if 0 < c < e else 0
            grava(tmp / f'custo-{i}.csv', ['pn', 'familia', 'descricao', 'qtde', 'fat', 'custo', 'estima'], saida)
            linha[4:] = [imp, sem]
        rel.append(linha)
    (tmp / 'resumo.json').write_text(json.dumps({'familias': fams, 'custoMeses': com_custo, 'atipicos': ATIPICOS, 'meses': meses}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    DADOS.mkdir(parents=True, exist_ok=True)
    for velho in DADOS.iterdir():
        velho.unlink()
    for novo in tmp.iterdir():
        shutil.copyfile(novo, DADOS / novo.name)
    shutil.rmtree(tmp)
    br = lambda v, c=0: f'{v:,.{c}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    t = ['# Conferência da última atualização', '', 'Gerado por `ferramentas/atualizar.py`. Não edite à mão.', '',
         f'Mix: {rotulo(ids[0])} a {rotulo(ids[-1])}. Custos: {rotulo(com_custo[0])} a {rotulo(com_custo[-1])}.', '',
         '| Mês | PNs | Faturamento | Itens críticos | Impacto em Custos | Sem custo ou estima |', '|---|--:|--:|--:|--:|--:|']
    t += [f'| {m} | {br(q)} | R$ {br(f, 2)} | {br(c)} | {"sem planilhas" if imp is None else "R$ " + br(imp, 2)} | {"" if sem is None else br(sem)} |' for m, q, f, c, imp, sem in rel]
    t += ['', '## Avisos', '', *([f'- {a}' for a in avisos] or ['Nenhum aviso.']), '']
    RELATORIO.write_text('\n'.join(t), encoding='utf-8')
    print('\n'.join(t))


if __name__ == '__main__':
    try:
        main()
    except Erro as e:
        print(f'::error::{e}' if '--github' in sys.argv else f'ERRO: {e}')
        print('Nada foi alterado.')
        sys.exit(1)
