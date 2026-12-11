"""Coleta de licitações no PNCP (Portal Nacional de Contratações Públicas) para o alerta da MT Saneamento.

Baixa os editais publicados nos últimos dias (pregão, dispensa, concorrência), separa os de ferro fundido /
saneamento e grava um SQL que chama public.registrar_licitacoes(). Só usa a biblioteca padrão do Python.

  python3 scripts/licitacoes/coletar.py --dias 2 --saida licitacoes.sql
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f licitacoes.sql

Só interessa (Victor, 10/12/2026; antes, desde 17/11, só tubo/toco flangeado), sempre DN 80 a 700:
  - tubos/tocos de FERRO FUNDIDO DÚCTIL (ponta e bolsa ou flangeados);
  - conexões de ferro (flangeadas ou de bolsa: curva, tê, redução, luva, cruzeta, extremidade, carretel, cap…);
  - válvulas (gaveta, borboleta, retenção, ventosa, registro…).
Item com DN fora de 80–700 não entra; válvula sem DN não entra (registro de 3/4" de bronze etc.).
Filtro em duas etapas:
  1. Objeto do edital já fala de ferro fundido/dúctil (tubo, conexão, válvula) → abre os itens (motivo OBJETO; se o
     PNCP não devolver itens, entra pelo objeto).
  2. Objeto AMPLO (material hidráulico, saneamento, rede de água, SAAE…) → abre os itens; entra se algum item bate
     (motivo ITENS). Itens de PVC/PEAD/aço/serviço não contam.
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

# Peças que interessam (Victor, 10/12/2026). O item tem de COMEÇAR com a peça (senão "registro… para tubo ferro fundido"
# entraria como tubo).
FLANGE = r"(flange|flangead|\bf ?/ ?f\b|\bff\b|\bfp\b|\bpf\b|\bfb\b|\bbf\b|\bfl\b)"
FERRO = r"(ferro|ductil|\bfo ?\.? ?fo\b|\bffd\b|\bfd\b|\bfof\b)"
BOLSA = r"(bolsa|\bjgs\b|\bje\b|junta elastica|\bpb\b|\bp/b\b|\bk ?7\b|\bk ?9\b|\bjm\b|junta mecanica)"
INICIO = r"^\W*(lote \d+\W+)?(item \d+\W+)?(\d+\W+)?"
ITEM_TUBO = re.compile(INICIO + r"(tubo|tubos|toco|tocos)\b")
ITEM_CONEXAO = re.compile(INICIO + r"(curva|curvas|cotovelo|joelho|te|tes|t|tee|juncao|luva|luvas|reducao|reducoes|cruzeta|"
                          r"extremidade|carretel|carreteis|cap|caps|bujao|plug|flange|flanges|adaptador|toco|tocos)\b")
ITEM_VALVULA = re.compile(INICIO + r"(valvula|valvulas|registro|registros|ventosa|ventosas|comporta|junta de desmontagem|"
                          r"junta desmontagem|jdta)\b")
TEM_FLANGE = re.compile(FLANGE)
TEM_FERRO = re.compile(FERRO)
TEM_BOLSA = re.compile(BOLSA)
OBJ_FERRO = re.compile(r"(ferro fundido|ductil|\bfo ?\.? ?fo\b|\bffd\b).{0,120}|(tubo|conex|valvul|registro|curva).{0,80}(ferro fundido|ductil|\bfo ?\.? ?fo\b|\bffd\b)")
DN_MIN, DN_MAX = 80, 700
DN = re.compile(r"\bdn ?\.? ?:? ?(\d{2,4})\b|\bd ?n ?(\d{2,4})\b|[øo] ?(\d{2,4}) ?mm\b|\b(\d{2,4}) ?mm\b")
POLEGADA = {3: 80, 4: 100, 5: 125, 6: 150, 8: 200, 10: 250, 12: 300, 14: 350, 16: 400, 18: 450, 20: 500, 24: 600, 28: 700}
POL = re.compile(r"\b(\d{1,2}) ?(\"|''|pol\b|polegadas?\b)")


def dn_do_item(d):
    """DN principal (o primeiro que aparece); pela polegada se não tiver DN. None = não deu para saber."""
    m = DN.search(d)
    if m:
        return int(next(g for g in m.groups() if g))
    m = POL.search(d)
    if m:
        return POLEGADA.get(int(m.group(1)), -1)  # 1/2", 3/4", 2"… = fora da faixa
    return None


def tipo_do_item(descricao):
    """'tubo de ferro dúctil' / 'conexão de ferro' / 'válvula' quando o item interessa; None se não."""
    d = norm(descricao)
    dn = dn_do_item(d)
    if dn is not None and not DN_MIN <= dn <= DN_MAX:
        return None
    if ITEM_TUBO.search(d) and TEM_FERRO.search(d):
        return "tubo de ferro dúctil"
    if ITEM_CONEXAO.search(d) and (TEM_FERRO.search(d) or (dn and (TEM_FLANGE.search(d) or TEM_BOLSA.search(d)))):
        return "conexão de ferro"
    if ITEM_VALVULA.search(d) and dn:
        return "válvula"
    return None


def objeto_forte(objeto):
    d = norm(objeto)
    return bool(OBJ_FERRO.search(d))


NAO_E_NOSSO = re.compile(r"aco carbono|\bbronze\b|\blatao\b|ar.condicionado|climatiz|\bsplit\b|cassete|\bbtus?\b|concreto|\bpvc\b|\bpead\b|polietileno|\bppr\b|\bcpvc\b|\bpba\b|soldavel|esgoto predial|\bdefofo\b|cobre|galvaniz|inox")
AMPLO = re.compile(
    r"ferro fundido|ductil|\bfo ?\.? ?fo\b|\bffd\b|tubos? flangead|tocos?\b|material(is)? hidraulic|hidrossanit|tubos? e conex|tubulac|saneamento|abastecimento de agua|"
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


FALHAS = []


def baixar(url, tentativas=7):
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
            codigo = getattr(e, "code", None)
            if codigo == 404:
                return None
            if codigo == 429:
                # PNCP limita pedidos por minuto (24/11/2026 perdia ~1/3 das páginas): espera o que ele pedir, ou 15 s, 30 s…
                espera = getattr(e, "headers", None) and e.headers.get("Retry-After")
                time.sleep(int(espera) if espera and str(espera).isdigit() else min(15 * (t + 1), 90))
            else:
                time.sleep(2 + 3 * t)
    FALHAS.append(url)
    print(f"falhou: {url} ({erro})", file=sys.stderr)
    return None


def publicacoes(dia_ini, dia_fim):
    def pag(m, p):
        d = baixar(f"{API}?dataInicial={dia_ini}&dataFinal={dia_fim}&codigoModalidadeContratacao={m}&pagina={p}&tamanhoPagina=50")
        return d or {"data": [], "totalPaginas": 0}

    todos = []
    for m in MODALIDADES:
        primeira = pag(m, 1)
        todos += primeira["data"]
        with cf.ThreadPoolExecutor(2) as ex:  # 2 de cada vez: com 6 o PNCP devolvia 429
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


def filtrar(todos, incluir_encerradas=False):
    """incluir_encerradas=True: histórico para a captação de compradores (captacao.py)."""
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
        if enc and enc[:16] < hoje and not incluir_encerradas:  # já encerrou
            continue
        texto = f"{x.get('objetoCompra')} {x.get('informacaoComplementar') or ''}"
        t = norm(texto)
        orgao = norm(f"{x['orgaoEntidade'].get('razaoSocial')} {(x.get('unidadeOrgao') or {}).get('nomeUnidade')}")
        obj = norm(x.get("objetoCompra"))
        if objeto_forte(x.get("objetoCompra")) and not NAO_E_NOSSO.search(obj) and not SERVICO.search(obj):
            fortes.append((x, True))
        elif AMPLO.search(t) or AMPLO.search(orgao):
            amplos.append(x)

    saida = []

    def ver(x, forte=False):
        itens = itens_da_compra(x)
        bateu, palavras = [], []
        for i in itens:
            d = i.get("descricao") or ""
            if NAO_E_NOSSO.search(norm(d)) or ITEM_SERVICO.search(norm(d)):
                continue
            # A MT é empresa de GRANDE PORTE (Victor, 11/12/2026): item exclusivo ou cota reservada para ME/EPP
            # (tipoBeneficio 1 e 3 no PNCP) não serve. Na captação (histórico) o item conta, o comprador interessa.
            if not incluir_encerradas and i.get("tipoBeneficio") in (1, 3):
                continue
            tipo = tipo_do_item(d)
            if tipo:
                palavras.append(tipo)
                bateu.append({"numero": i.get("numeroItem"), "descricao": d.strip()[:300], "quantidade": i.get("quantidade"),
                              "unidade": i.get("unidadeMedida"), "valor": i.get("valorUnitarioEstimado")})
        if forte and not itens:  # PNCP sem itens: entra pelo objeto
            return montar(x, "OBJETO", ["ferro fundido no objeto"], [], 0)
        if bateu:
            return montar(x, "OBJETO" if forte else "ITENS", palavras, bateu, len(itens))
        return None

    with cf.ThreadPoolExecutor(2) as ex:
        for r in ex.map(lambda par: ver(*par), [(x, True) for x, _ in fortes] + [(x, False) for x in amplos]):
            if r:
                saida.append(r)
    print(f"publicações: {len(vistos)} · objeto forte: {len(fortes)} · amplos (itens conferidos): {len(amplos)} · "
          f"entram: {len(saida)} · páginas que falharam: {len(FALHAS)}", file=sys.stderr)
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
