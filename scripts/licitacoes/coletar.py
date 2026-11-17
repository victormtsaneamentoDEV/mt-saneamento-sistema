"""Coleta de licitações no PNCP (Portal Nacional de Contratações Públicas) para o alerta da MT Saneamento.

Baixa os editais publicados nos últimos dias (pregão, dispensa, concorrência), separa os de ferro fundido /
saneamento e grava um SQL que chama public.registrar_licitacoes(). Só usa a biblioteca padrão do Python.

  python3 scripts/licitacoes/coletar.py --dias 2 --saida licitacoes.sql
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f licitacoes.sql

Filtro em duas etapas:
  1. Objeto do edital com termo FORTE (ferro fundido, hidrômetro, válvula gaveta…) → entra (motivo OBJETO).
  2. Objeto AMPLO (material hidráulico, saneamento, rede de água, SAAE…) → abre os itens; entra se algum item tiver
     termo forte (motivo ITENS). Itens de PVC/PEAD/predial não contam.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import json
import re
import sys
import time
import unicodedata
import urllib.request

API = "https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao"
ITENS = "https://pncp.gov.br/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/itens?pagina={pag}&tamanhoPagina=500"
# 6 pregão eletrônico, 7 pregão presencial, 8 dispensa, 4 concorrência eletrônica, 5 concorrência presencial
MODALIDADES = (6, 8, 4, 5, 7)

DN = r"\bdn ?\d{2,4}\b"
FORTE = [
    ("ferro fundido", r"(ferro fundido|\bfo ?fo\b|\bffd\b|ferro ductil|\bductil\b).{0,60}(tubo|conex|curva|\\bte\\b|luva|valvula|registro|tampao|flange|junta|reducao|colar|hidrante|ventosa)|(tubo|conex|curva|\\bte\\b|luva|valvula|registro|tampao|flange|junta|reducao|colar|hidrante|ventosa).{0,60}(ferro fundido|\\bfo ?fo\\b|\\bffd\\b|ferro ductil|\\bductil\\b)"),
    ("junta elástica / JGS", r"junta elastica|\bjgs\b|ponta e bolsa|ponta bolsa"),
    ("tubo K7/K9", r"(tubo|ferro|ductil|classe).{0,40}\bk ?(7|9)\b|\bk ?(7|9)\b.{0,40}(tubo|ferro|ductil|jgs|junta|ponta)"),
    ("hidrômetro", r"(?<!para )(?<!p/ )(?<!instalacao de )(?<!ligacao de )(?<!leitura de )\bhidrometro"),
    ("tampão", r"tampao.{0,40}(ferro|fofo|\bffd\b|poco de visita|\bpv\b|articulado|\bd ?400\b|\bb ?125\b|\bc ?250\b)"),
    ("adutora", r"(tubo|pecas|conex|material|valvula|registro).{0,60}adutora|adutora.{0,30}(ferro|\bdn ?\d)"),
    ("colar de tomada", r"colar (de )?tomada"),
    ("junta de desmontagem", r"junta (de )?desmontagem|\bjdta\b|\bgibault\b|junta (de )?(dilatacao|expansao) " + r"|junta mecanica"),
    ("ventosa", r"ventosa.{0,40}(triplice|simples|dupla|ferro|flange|\bdn ?\d|agua|adutora|esgoto|\bpn ?\d)|valvula ventosa"),
    ("válvula gaveta/borboleta", r"valvula (de )?(gaveta|borboleta)|registro (de )?gaveta.{0,40}(ferro|flange|cunha|" + DN + ")"),
    ("válvula de retenção", r"valvula (de )?retencao.{0,40}(ferro|flange|" + DN + ")"),
    ("conexão flangeada", r"(curva|\bte\b|luva|reducao|juncao|toco|extremidade|flange|cap)\b.{0,40}(flange|flangead|bolsa)"),
    ("tubo/conexão DN", r"(tubo|curva|\bte\b|luva|reducao|juncao|toco|extremidade|flange)\b.{0,40}" + DN),
]
FORTE_RE = [(n, re.compile(p)) for n, p in FORTE]
NAO_E_NOSSO = re.compile(r"ar.condicionado|climatiz|\bsplit\b|cassete|\bbtus?\b|concreto|\bpvc\b|\bpead\b|polietileno|\bppr\b|\bcpvc\b|\bpba\b|soldavel|esgoto predial|\bdefofo\b|cobre|galvaniz|inox")
AMPLO = re.compile(
    r"material(is)? hidraulic|hidrossanit|tubos? e conex|tubulac|saneamento|abastecimento de agua|"
    r"rede(s)? (de )?(agua|distribuicao|abastecimento|esgoto)|sistema de abastecimento|esgotamento sanitario|"
    r"estacao de tratamento|ligac(ao|oes) (de agua|domiciliar|predial)|poco(s)? (tubular|artesiano)|reservatorio|"
    r"\bsaae\b|\bdae\b|\bsamae\b|\bdmae\b|\bcasan\b|\bsabesp\b|\bcopasa\b|\bembasa\b|\bcompesa\b|\bsanepar\b|\bcorsan\b|"
    r"\bcagece\b|\bcaesb\b|\bsaneago\b|\bdeso\b|\bcaern\b|\bcagepa\b|\bcasal\b|\bagespisa\b|\bcaema\b|\bcosanpa\b|"
    r"\bcaer\b|\bcaesa\b|\bcaerd\b|\bsanesul\b|\bcesan\b|\bcedae\b|aguas de|saneamento basico|\bsanear\b"
)
# Objeto de serviço (aferição, manutenção…) sem compra de material: não entra só pelo objeto, vai para os itens.
# Objeto de serviço (não de compra de material): "prestação de serviço", leitura de hidrômetro, obra… — "para manutenção
# da rede" sozinho é compra e não entra aqui.
SERVICO = re.compile(r"prestacao (integrada |continuada )?de servico|servicos? de|afericao|calibracao|locacao|execucao de obra|"
                     r"pavimentacao|leitura|impressora|implantacao de|perfuracao")
ITEM_SERVICO = re.compile(r"^\s*(lote \d+ ?- ?)?(servico|revisao|manutencao|afericao|calibracao|conserto|reparo|mao de obra|leitura|troca|g ?l ?o ?b ?a ?l)"
                          r"|instalad|fornec(imento)? e inst|caixa padrao|cavalete|lacre|tubete|(para|p/) hidrometro")
VALOR_MINIMO = 5000  # dispensas pequenas (aferição de 1 hidrômetro etc.) não interessam


def norm(s):
    return unicodedata.normalize("NFKD", (s or "").lower()).encode("ascii", "ignore").decode()


def baixar(url, tentativas=4):
    erro = None
    for t in range(tentativas):
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "mt-saneamento-alerta"})
            with urllib.request.urlopen(req, timeout=90) as r:
                if r.status == 204:
                    return None
                return json.load(r)
        except Exception as e:  # rede instável no PNCP: tenta de novo com pausa
            erro = e
            if getattr(e, "code", None) == 404:
                return None
            time.sleep(2 + 3 * t)
    print(f"falhou: {url} ({erro})", file=sys.stderr)
    return None


def termos_fortes(texto):
    t = norm(texto)
    return [n for n, r in FORTE_RE if r.search(t)]


def publicacoes(dia_ini, dia_fim):
    def pag(m, p):
        d = baixar(f"{API}?dataInicial={dia_ini}&dataFinal={dia_fim}&codigoModalidadeContratacao={m}&pagina={p}&tamanhoPagina=50")
        return d or {"data": [], "totalPaginas": 0}

    todos = []
    for m in MODALIDADES:
        primeira = pag(m, 1)
        todos += primeira["data"]
        with cf.ThreadPoolExecutor(6) as ex:
            for r in ex.map(lambda p: pag(m, p), range(2, (primeira.get("totalPaginas") or 1) + 1)):
                todos += r["data"]
    return todos


def itens_da_compra(x):
    cnpj, ano, seq = x["orgaoEntidade"]["cnpj"], x["anoCompra"], x["sequencialCompra"]
    lista, p = [], 1
    while True:
        d = baixar(ITENS.format(cnpj=cnpj, ano=ano, seq=seq, pag=p))
        if not d:
            break
        lista += d
        if len(d) < 500:
            break
        p += 1
    return lista


def data_br(v):
    # O PNCP manda a hora de Brasília sem fuso.
    return f"{v}-03:00" if v and "+" not in v and not v.endswith("Z") else v


def montar(x, motivo, palavras, itens, total_itens):
    u = x.get("unidadeOrgao") or {}
    return {
        "numero_controle": x["numeroControlePNCP"],
        "cnpj": x["orgaoEntidade"]["cnpj"],
        "ano": x["anoCompra"],
        "sequencial": x["sequencialCompra"],
        "orgao": x["orgaoEntidade"].get("razaoSocial"),
        "unidade": u.get("nomeUnidade"),
        "municipio": u.get("municipioNome"),
        "uf": u.get("ufSigla"),
        "modalidade": x.get("modalidadeNome"),
        "objeto": (x.get("objetoCompra") or "").strip(),
        "informacao": (x.get("informacaoComplementar") or "").strip() or None,
        "valor_estimado": x.get("valorTotalEstimado"),
        "abertura": data_br(x.get("dataAberturaProposta")),
        "encerramento": data_br(x.get("dataEncerramentoProposta")),
        "publicado_em": data_br(x.get("dataPublicacaoPncp")),
        "link_origem": x.get("linkSistemaOrigem"),
        "srp": x.get("srp"),
        "motivo": motivo,
        "palavras": sorted(set(palavras)),
        "itens": itens[:30],
        "total_itens": total_itens,
    }


def filtrar(todos):
    hoje = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).strftime("%Y-%m-%dT%H:%M")
    vistos, fortes, amplos = set(), [], []
    for x in todos:
        if x["numeroControlePNCP"] in vistos:
            continue
        vistos.add(x["numeroControlePNCP"])
        enc = x.get("dataEncerramentoProposta")
        v = x.get("valorTotalEstimado") or 0
        if 0 < v < VALOR_MINIMO:
            continue
        if enc and enc[:16] < hoje:  # já encerrou
            continue
        texto = f"{x.get('objetoCompra')} {x.get('informacaoComplementar') or ''}"
        t = norm(texto)
        orgao = norm(f"{x['orgaoEntidade'].get('razaoSocial')} {(x.get('unidadeOrgao') or {}).get('nomeUnidade')}")
        obj = norm(x.get("objetoCompra"))
        tf = [n for n in termos_fortes(x.get("objetoCompra")) if n not in ("tubo/conexão DN", "conexão flangeada")]
        if tf and not NAO_E_NOSSO.search(obj) and not SERVICO.search(obj):
            fortes.append((x, tf))
        elif tf or AMPLO.search(t) or AMPLO.search(orgao):
            amplos.append(x)

    saida = []

    def ver(x, tf=None):
        itens = itens_da_compra(x)
        bateu, palavras = [], list(tf or [])
        for i in itens:
            d = i.get("descricao") or ""
            if NAO_E_NOSSO.search(norm(d)) or ITEM_SERVICO.search(norm(d)):
                continue
            ti = termos_fortes(d)
            if ti:
                palavras += ti
                bateu.append({"numero": i.get("numeroItem"), "descricao": d.strip()[:300], "quantidade": i.get("quantidade"),
                              "unidade": i.get("unidadeMedida"), "valor": i.get("valorUnitarioEstimado")})
        if tf:
            return montar(x, "OBJETO", palavras, bateu, len(itens))
        if bateu:
            return montar(x, "ITENS", palavras, bateu, len(itens))
        return None

    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda par: ver(*par), [(x, tf) for x, tf in fortes] + [(x, None) for x in amplos]):
            if r:
                saida.append(r)
    print(f"publicações: {len(vistos)} · objeto forte: {len(fortes)} · amplos (itens conferidos): {len(amplos)} · "
          f"entram: {len(saida)}", file=sys.stderr)
    return saida


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dias", type=int, default=2, help="quantos dias para trás (1 = só hoje)")
    ap.add_argument("--ate", help="último dia (AAAAMMDD); padrão hoje em Cuiabá")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    fim = dt.datetime.strptime(a.ate, "%Y%m%d") if a.ate else dt.datetime.now(dt.timezone(dt.timedelta(hours=-4)))
    ini = fim - dt.timedelta(days=a.dias - 1)
    lote = filtrar(publicacoes(ini.strftime("%Y%m%d"), fim.strftime("%Y%m%d")))
    js = json.dumps(lote, ensure_ascii=False)
    assert "$LIC$" not in js
    with open(a.saida, "w", encoding="utf-8") as f:
        f.write(f"select public.registrar_licitacoes($LIC${js}$LIC$::jsonb) as novas;\n")
    print(f"gravado {a.saida} ({len(lote)} licitações)", file=sys.stderr)


if __name__ == "__main__":
    main()
