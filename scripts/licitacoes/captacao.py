"""Captação automática para a Prospecção (Victor, 10/12/2026: "ta mt manual"; "pode fazer tudo").

Roda no mesmo robô do alerta de licitações (GitHub Actions) e grava um SQL que chama public.registrar_captacao():
  * CONSTRUTORAS: contratos do PNCP de obra de rede de água/esgoto/adutora (R$ 300 mil+) → a empresa que ganhou;
  * COMPRADORES (só no --historico; no dia a dia o banco pega da tela de Licitações): órgão que publicou edital com
    tubo/conexão/válvula de ferro fundido DN 80–700 (o mesmo filtro do coletar.py, incluindo os já encerrados);
  * CONCORRENTES: quem ganhou cada item desses editais e por quanto (resultado do PNCP);
  * CONTATO: telefone e e-mail públicos do CNPJ (cadastro da Receita, pela BrasilAPI).

  psql "$SUPABASE_DB_URL" -Atc "select public.captacao_pendencias()" > pendencias.json
  python3 -I scripts/licitacoes/captacao.py --dias 2 --pendencias pendencias.json --saida captacao.sql
  python3 -I scripts/licitacoes/captacao.py --historico --de 20260601 --ate 20260630 --saida historico.sql
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -q -f captacao.sql
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import coletar  # noqa: E402  (mesma pasta: filtro de peças, baixar() com novas tentativas, norm())

CONTRATOS = "https://pncp.gov.br/api/consulta/v1/contratos?dataInicial={d}&dataFinal={d}&pagina={p}&tamanhoPagina=500"
RESULTADOS = "https://pncp.gov.br/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/itens/{item}/resultados"
CNPJ_API = "https://brasilapi.com.br/api/cnpj/v1/{cnpj}"

# Obra de rede de água/esgoto: precisa de um verbo de obra + uma estrutura de rede, e não pode ser projeto/serviço.
VERBO = re.compile(r"\b(execucao|executar|implantacao|implantar|ampliacao|construcao|construir|obras?|substituicao|"
                   r"assentamento|duplicacao|melhorias?|reforco|prolongamento|extensao)\b")
REDE = re.compile(r"redes? (de |coletoras? |publicas? )?(distribuicao|abastecimento|agua|coletora|esgoto)|\badutoras?\b|"
                  r"sistemas? de abastecimento|abastecimento de agua|esgotamento sanitario|\bsaa\b|\bses\b|"
                  r"estac(ao|oes) elevatorias?|\bemissario|interceptor|coletor tronco|linhas? de recalque|rede de recalque|"
                  r"ligac(ao|oes) (de agua|domiciliar|intradomiciliar)|estac(ao|oes) de tratamento de (agua|esgoto)")
FORA = re.compile(r"elaboracao|estudo|consultoria|fiscalizacao|supervisao|gerenciamento|limpeza|desobstrucao|locacao|"
                  r"analises?|laborator|energia eletrica|predial|\bpocos?\b|hidrojato|sondagem|topograf|caminhao|veiculo|"
                  r"aquisicao de|fornecimento de (agua|energia)|unidade basica|escola|creche|ambulancia")
OBRA_MINIMA = 300000

# Tipo do comprador pelo nome (o vendedor corrige na ficha se precisar).
CONCESSIONARIA = re.compile(r"\baguas de\b|\baegea\b|\biguas?a\b|\bbrk\b|\bconcession|\bambiental s\.?a|\bsaneamento s\.?a")
COMPANHIA = re.compile(r"\bcompanhia\b|\bsabesp|\bsanepar|\bcopasa|\bembasa|\bcompesa|\bcasan\b|\bcorsan|\bcagece|\bcaesb|"
                       r"\bsaneago|\bsanesul|\bcaern|\bcagepa|\bcasal\b|\bdeso\b|\bcaema|\bcosanpa|\bcaer\b|\bcaesa|\bcaerd|"
                       r"\bcesan|\bcedae|\bagespisa")
MUNICIPAL = re.compile(r"autonomo|\bsaae\b|\bsamae\b|\bdmae\b|\bdae\b|departamento (municipal )?de agua|municipio|prefeitura|"
                       r"superintendencia de agua|superint|agua e esgoto|autarquia")


def tipo_comprador(nome):
    n = coletar.norm(nome)
    if CONCESSIONARIA.search(n):
        return "CONCESSIONARIA"
    if COMPANHIA.search(n):
        return "COMPANHIA"
    if MUNICIPAL.search(n):
        return "MUNICIPAL"
    return "OUTRO"


def nome_orgao(orgao, municipio):
    """"SERVICO AUTONOMO DE AGUA E ESGOTO" existe em centenas de cidades: põe a cidade quando o nome não tem."""
    if municipio and coletar.norm(municipio) not in coletar.norm(orgao):
        return f"{orgao} — {municipio}"
    return orgao


def dia_iter(de, ate):
    d = de
    while d <= ate:
        yield d.strftime("%Y%m%d")
        d += dt.timedelta(days=1)


def contratos_do_dia(dia):
    primeira = coletar.baixar(CONTRATOS.format(d=dia, p=1)) or {"data": [], "totalPaginas": 0}
    lista = list(primeira["data"])
    with cf.ThreadPoolExecutor(2) as ex:  # o PNCP devolve 429 com muitos pedidos ao mesmo tempo
        for r in ex.map(lambda p: coletar.baixar(CONTRATOS.format(d=dia, p=p)), range(2, (primeira.get("totalPaginas") or 1) + 1)):
            lista += (r or {}).get("data") or []
    return lista


def obras(de, ate):
    saida = []
    for dia in dia_iter(de, ate):
        for c in contratos_do_dia(dia):
            o = coletar.norm(c.get("objetoContrato"))
            if (c.get("valorGlobal") or 0) < OBRA_MINIMA or c.get("tipoPessoa") != "PJ":
                continue
            if not (VERBO.search(o) and REDE.search(o)) or FORA.search(o):
                continue
            cnpj = re.sub(r"\D", "", c.get("niFornecedor") or "")
            if len(cnpj) != 14:
                continue
            u = c.get("unidadeOrgao") or {}
            org = c.get("orgaoEntidade") or {}
            saida.append({
                "id": c["numeroControlePNCP"], "tipo": "OBRA", "cnpj": cnpj,
                "nome": (c.get("nomeRazaoSocialFornecedor") or "").strip(), "tipo_prospeccao": "CONSTRUTORA",
                "uf": u.get("ufSigla"), "cidade": None,
                "orgao_cnpj": org.get("cnpj"), "orgao": org.get("razaoSocial"), "municipio": u.get("municipioNome"),
                "objeto": (c.get("objetoContrato") or "").strip()[:1000], "valor": c.get("valorGlobal"),
                "data": c.get("dataAssinatura"), "fornecedor_cnpj": cnpj, "fornecedor": c.get("nomeRazaoSocialFornecedor"),
            })
    print(f"obras de rede (construtoras): {len(saida)}", file=sys.stderr)
    return saida


def compradores_historico(de, ate):
    """Editais de ferro fundido do período (inclusive encerrados) → órgão comprador + itens para buscar resultado."""
    lic = coletar.filtrar(coletar.publicacoes(de.strftime("%Y%m%d"), ate.strftime("%Y%m%d")), incluir_encerradas=True)
    regs, pend = [], []
    for x in lic:
        valor = sum((i.get("quantidade") or 0) * (i.get("valor") or 0) for i in x["itens"]) or x.get("valor_estimado")
        regs.append({
            "id": x["numero_controle"], "tipo": "EDITAL", "cnpj": x["cnpj"], "nome": nome_orgao(x["orgao"], x["municipio"]),
            "tipo_prospeccao": tipo_comprador(f"{x['orgao']} {x.get('unidade') or ''}"), "uf": x["uf"], "cidade": x["municipio"],
            "orgao_cnpj": x["cnpj"], "orgao": x["orgao"], "municipio": x["municipio"], "objeto": x["objeto"][:1000],
            "valor": valor, "data": (x.get("publicado_em") or "")[:10] or None, "itens": x["itens"],
        })
        pend.append({k: x[k] for k in ("numero_controle", "cnpj", "ano", "sequencial", "orgao", "uf", "itens")})
    print(f"editais de ferro fundido (compradores): {len(regs)}", file=sys.stderr)
    return regs, pend


def resultados(pendentes):
    """Quem ganhou cada item que nos interessa. Devolve (resultados, nºs de controle conferidos)."""
    tarefas = [(l, i) for l in pendentes for i in (l.get("itens") or []) if i.get("numero")]

    def um(par):
        l, i = par
        r = coletar.baixar(RESULTADOS.format(cnpj=l["cnpj"], ano=l["ano"], seq=l["sequencial"], item=i["numero"]), tentativas=4)
        out = []
        for g in r or []:
            if g.get("dataCancelamento"):
                continue
            out.append({
                "numero_controle": l["numero_controle"], "item": i["numero"], "descricao": i.get("descricao"),
                "quantidade": g.get("quantidadeHomologada") or i.get("quantidade"), "unidade": i.get("unidade"),
                "valor_unitario": g.get("valorUnitarioHomologado"), "valor_estimado": i.get("valor"),
                "fornecedor_cnpj": re.sub(r"\D", "", g.get("niFornecedor") or ""), "fornecedor": g.get("nomeRazaoSocialFornecedor"),
                "orgao": l.get("orgao"), "uf": l.get("uf"), "data": g.get("dataResultado"),
            })
        return out

    saida = []
    with cf.ThreadPoolExecutor(2) as ex:
        for r in ex.map(um, tarefas):
            saida += r
    print(f"resultados de itens: {len(saida)} (itens consultados: {len(tarefas)})", file=sys.stderr)
    return saida, [l["numero_controle"] for l in pendentes]


def contato_cnpj(cnpjs):
    """Telefone/e-mail públicos do CNPJ. Pausa entre pedidos (a BrasilAPI limita)."""
    saida = []
    for c in cnpjs:
        d = None
        for t in range(3):
            try:
                req = urllib.request.Request(CNPJ_API.format(cnpj=c), headers={"User-Agent": "mt-saneamento-captacao"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    d = json.load(r)
                break
            except Exception as e:  # 404 = CNPJ não achado; 429 = espera
                if getattr(e, "code", None) == 404:
                    break
                time.sleep(5 * (t + 1))
        time.sleep(0.6)
        if not d:
            saida.append({"cnpj": c})  # marca como conferido mesmo sem dado (não tenta de novo todo dia)
            continue
        tel = (d.get("ddd_telefone_1") or "").strip()
        if len(tel) >= 10:
            tel = f"({tel[:2]}) {tel[2:-4]}-{tel[-4:]}"
        saida.append({"cnpj": c, "email": (d.get("email") or "").strip().lower() or None, "telefone": tel or None,
                      "cidade": (d.get("municipio") or "").title() or None, "uf": d.get("uf") or None})
    print(f"contatos pelo CNPJ: {sum(1 for x in saida if x.get('email') or x.get('telefone'))} de {len(cnpjs)}", file=sys.stderr)
    return saida


EMAIL_RE = re.compile(r"[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}", re.I)
TEL_RE = re.compile(r"\(?\b(\d{2})\)?\s?(9?\d{4})[\s.-](\d{4})\b")
EMAIL_FORA = re.compile(r"vendas|comercial|nota|nfe|nf-e|ouvidoria|protocolo|rh@|dpo|lgpd|example|pncp|comprasnet|bll|licitanet|bnc", re.I)
TLDS = {"br", "com", "org", "net", "gov", "edu", "leg", "jus", "mp", "def"}
EMAIL_BOM = re.compile(r"licit|compra|pregao|pregoeir|cpl|suprimento|contrat|cojul|cel@|edital", re.I)


def ler_edital(lic):
    """Baixa o PDF do edital no PNCP e tira o e-mail/telefone do setor de licitação (texto das 1ªs 60 páginas)."""
    import subprocess
    import tempfile
    base = f"https://pncp.gov.br/api/pncp/v1/orgaos/{lic['cnpj']}/compras/{lic['ano']}/{lic['sequencial']}/arquivos"
    try:
        req = urllib.request.Request(base, headers={"User-Agent": "mt-saneamento-captacao"})
        with urllib.request.urlopen(req, timeout=60) as r:
            arqs = json.load(r)
    except Exception:
        return None  # PNCP fora: tenta na próxima rodada
    arqs = sorted(arqs, key=lambda a: (0 if "edital" in (a.get("tipoDocumentoNome") or "").lower() else 1,
                                       a.get("sequencialDocumento") or 99))[:2]
    texto = ""
    for a in arqs:
        try:
            req = urllib.request.Request(a["url"], headers={"User-Agent": "mt-saneamento-captacao"})
            with urllib.request.urlopen(req, timeout=120) as r:
                corpo = r.read(25_000_000)
            if not corpo.startswith(b"%PDF"):
                continue
            with tempfile.TemporaryDirectory() as d:
                pdf = os.path.join(d, "e.pdf")
                with open(pdf, "wb") as f:
                    f.write(corpo)
                out = subprocess.run(["pdftotext", "-l", "60", pdf, "-"], capture_output=True, timeout=120)
                texto += out.stdout.decode("utf-8", "ignore")
        except Exception:
            continue
        if EMAIL_RE.search(texto):
            break
    emails = {}
    for e in EMAIL_RE.findall(texto):
        e = e.lower().strip(".")
        usuario, dom = e.split("@", 1)
        partes = dom.split(".")
        while len(partes) > 2 and partes[-1] not in TLDS:
            partes.pop()  # "orgao.mg.gov.br.Ainda" (palavra grudada no fim da frase)
        if partes[-1] not in TLDS:
            continue
        e = usuario + "@" + ".".join(partes)
        gratis = re.search(r"@(gmail|hotmail|yahoo|outlook|bol|uol|terra)\.", e)
        if not EMAIL_FORA.search(e) and not (gratis and not EMAIL_BOM.search(e)):  # gmail de fornecedor citado
            emails[e] = emails.get(e, 0) + 1
    escolhido = None
    if emails:
        escolhido = sorted(emails, key=lambda e: (0 if EMAIL_BOM.search(e) else 1, -emails[e]))[0]
    tels = {}
    for ddd, a1, a2 in TEL_RE.findall(texto):
        if ddd[0] != "0":
            t = f"({ddd}) {a1}-{a2}"
            tels[t] = tels.get(t, 0) + 1
    tel = max(tels, key=tels.get) if tels else None
    dominio = escolhido.split("@")[1] if escolhido else None
    site = None
    if dominio and not re.search(r"gmail|hotmail|yahoo|outlook|bol\.|uol\.|terra\.", dominio):
        site = "https://" + re.sub(r"^(mail|email|webmail)\.", "", dominio)
    return {"numero_controle": lic["numero_controle"], "cnpj": lic["cnpj"], "email": escolhido,
            "telefone": tel, "site": site, "outros_emails": sorted(emails)[:8]}


def contatos_editais(lics):
    saida = []
    with cf.ThreadPoolExecutor(4) as ex:
        for r in ex.map(ler_edital, lics):
            if r:
                saida.append(r)
    print(f"editais lidos: {len(saida)} de {len(lics)}; com e-mail: {sum(1 for x in saida if x['email'])}", file=sys.stderr)
    return saida


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dias", type=int, default=2, help="contratos dos últimos N dias (obras)")
    ap.add_argument("--historico", action="store_true", help="carga de um período: compradores + resultados + obras")
    ap.add_argument("--de")
    ap.add_argument("--ate")
    ap.add_argument("--pendencias", help="saída de public.captacao_pendencias() (resultados e CNPJs a buscar)")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()

    hoje = dt.datetime.now(dt.timezone(dt.timedelta(hours=-4))).replace(tzinfo=None)
    ate = dt.datetime.strptime(a.ate, "%Y%m%d") if a.ate else hoje
    de = dt.datetime.strptime(a.de, "%Y%m%d") if a.de else ate - dt.timedelta(days=a.dias - 1)

    registros = obras(de, ate)
    res, verificadas, contatos, editais = [], [], [], []
    if a.historico:
        regs, pend = compradores_historico(de, ate)
        registros += regs
        res, _ = resultados(pend)
    if a.pendencias:
        txt = open(a.pendencias, encoding="utf-8").read().strip() or "{}"
        p = json.loads(txt)
        r2, verificadas = resultados(p.get("licitacoes") or [])
        res += r2
        contatos = contato_cnpj(p.get("cnpjs") or [])
        editais = contatos_editais(p.get("editais") or [])
    dados = {"registros": registros, "resultados": res, "verificadas": verificadas, "cnpjs": contatos}
    js = json.dumps(dados, ensure_ascii=False)
    assert "$CAP$" not in js
    with open(a.saida, "w", encoding="utf-8") as f:
        f.write(f"select public.registrar_captacao($CAP${js}$CAP$::jsonb) as captacao;\n")
        ej = json.dumps(editais, ensure_ascii=False)
        assert "$CAP$" not in ej
        f.write(f"select public.registrar_contatos_editais($CAP${ej}$CAP$::jsonb) as editais;\n")
    print(f"gravado {a.saida} · falhas de página: {len(coletar.FALHAS)}", file=sys.stderr)


if __name__ == "__main__":
    main()
