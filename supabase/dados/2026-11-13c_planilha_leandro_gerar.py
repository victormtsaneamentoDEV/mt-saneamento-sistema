import json, re, unicodedata, collections, sys
D='/tmp/claude-0/-home-user/e1e8684c-355e-5cff-a046-e3254703918d/scratchpad/leandro'
FINAL=sys.argv[1] if len(sys.argv)>1 else 'rollback; -- CONFERÊNCIA'
L=json.load(open(D+'/linhas.json')); S=json.load(open(D+'/sis.json')); P=json.load(open(D+'/novos.json'))
# Igual ao normalizarTexto da tela: tira só os acentos (marcas combinantes), mantém "³", "º" etc.
def norm(s): return ' '.join(''.join(ch for ch in unicodedata.normalize('NFD',str(s)) if not unicodedata.combining(ch)).upper().split())
def nz(s): return re.sub(r'[^A-Z0-9]','',norm(s))
chave=lambda aba,d: f'{norm(aba)}::{norm(d)}'
q=lambda v: "'"+str(v).replace("'","''")+"'"
# --- apelidos de produtos que já existem (abas verdes) ---
ativos=collections.defaultdict(list)
for x in S:
    ativos[nz(x['descricao'])].append(x)
MANUAL={('ULTRA PEAD','ULTRA PEAD - DN 150'):'ULTRAPE-0033',
 ('VALVULA EURO 21','VALVULA EURO -DN 50'):'VALVULA-0106',('VALVULA EURO 21','VALVULA EURO -DN 150'):'VALVULA-0107',
 ('VALVULA EURO 23','VALVULA EURO -DN 50'):'VALVULA-0124',('VALVULA EURO 23','VALVULA EURO -DN 80'):'VALVULA-0125',
 ('VALVULA EURO 23','VALVULA EURO -DN 100'):'VALVULA-0126',('VALVULA EURO 23','VALVULA EURO -DN 150'):'VALVULA-0127',
 ('VALVULA EURO 25','VALVULA EURO -DN 75'):'VALVULA-0143',('VALVULA EURO 25','VALVULA EURO -DN 80'):'VALVULA-0144',
 ('VALVULA EURO 25','VALVULA EURO -DN 100'):'VALVULA-0145',('VALVULA EURO 25','VALVULA EURO -DN150'):'VALVULA-0146',
 ('VALVULA EURO 25','VALVULA EURO -DN 200'):'VALVULA-0147',('VALVULA EURO 25','VALVULA EURO -DN 250'):'VALVULA-0148',
 ('VALVULA EURO 25','VALVULA EURO -DN 300'):'VALVULA-0149',
 ('PARF. SEXT. GAL A FOG','PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 16/80'):'fc5eb8e7',
 ('PARF. SEXT. GAL A FOG','PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 20/90'):'2544fc23',
 ('PARF. SEXT. GAL A FOG','PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 20/100'):'8a77451b',
 ('PARF. SEXT. GAL A FOG','PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 24/110'):'87b73bb3',
 ('PARF. SEXT. GAL A FOG','PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 27/120'):'66b53a48'}
novos_chaves={a for v in P.values() for a in v['apelidos']}
porcod={x['codigo']:x for x in S}
apel=collections.defaultdict(list); semPar=[]
for l in L:
    if not l['colorida'] or not re.search(r'\d', l['desc']): continue
    if f"{l['aba']}::{l['desc']}" in novos_chaves: continue
    m=MANUAL.get((l['aba'],l['desc']))
    if m: alvo=porcod[m]
    else:
        c=[x for x in ativos.get(nz(l['desc']),[]) if x['ativo']] or ativos.get(nz(l['desc']),[])
        if len(c)!=1: semPar.append((l['aba'],l['desc'],len(c))); continue
        alvo=c[0]
    apel[alvo['id']].append(chave(l['aba'],l['desc']))
print('produtos existentes que ganham apelido:', len(apel), '| linhas sem par:', semPar)
# --- SQL ---
cats=sorted({v['categoria'] for v in P.values()})
seq=413; linhas=[]
pref=lambda c: re.sub(r'[^A-Z0-9]','',norm(c))[:7]
for d,v in P.items():
    n=[int(x) for x in re.findall(r'\d+', d)]
    dn = n[0] if re.search(r'\bDN\b', d) else None
    cod=f"{pref(v['categoria'])}-{seq:04d}"; seq+=1
    ap=sorted({chave(*a.split('::',1)) for a in v['apelidos']})
    linhas.append((cod,d,v['categoria'],dn,ap,dict(v['saldos'])))
s=["begin;","set local role authenticated;",
   "select set_config('request.jwt.claims','{\"sub\":\"e7c76f8e-9885-429a-bd17-a3761c36b594\",\"role\":\"authenticated\"}',true);"]
for c in cats: s.append(f"insert into public.categorias (nome) values ({q(c)}) on conflict (nome) do nothing;")
s.append("create temp table novos (codigo text, descricao text, categoria text, dn int, apelidos text[], saldos jsonb) on commit drop;")
s.append("insert into novos values\n"+",\n".join(f"({q(c)},{q(d)},{q(cat)},{dn if dn else 'null'},array[{','.join(q(a) for a in ap)}]::text[],{q(json.dumps(sd,ensure_ascii=False))}::jsonb)" for c,d,cat,dn,ap,sd in linhas)+";")
s.append("""insert into public.produtos (codigo, descricao, unidade, categoria_id, dn, medida, apelidos)
select n.codigo, n.descricao, 'UN', c.id, n.dn, case when n.dn is not null then 'DN '||n.dn end, n.apelidos
from novos n join public.categorias c on c.nome = n.categoria;""")
s.append("""insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, m.id, 'INICIAL', (e.value)::numeric, 'Cadastro inicial: planilha CONTROLE DE ESTOQUE GERAL (Leandro), 13/11/2026', auth.uid()
from novos n join public.produtos p on p.codigo = n.codigo
cross join lateral jsonb_each_text(n.saldos) e join public.marcas m on m.nome = e.key
where (e.value)::numeric > 0;""")
for pid,ks in apel.items():
    s.append(f"update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array[{','.join(q(k) for k in ks)}]::text[]))) where id = {q(pid)};")
s.append("""select (select count(*) from public.produtos p join novos n using (codigo)) produtos_novos,
 (select coalesce(sum(m.quantidade),0) from public.movimentos m join public.produtos p on p.id=m.produto_id join novos n using (codigo)) pecas,
 (select count(*) from public.produtos where cardinality(apelidos)>0) com_apelido;""")
s.append(FINAL)
open(D+'/cadastro.sql','w').write('\n'.join(s))
print('categorias novas:', [c for c in cats])
