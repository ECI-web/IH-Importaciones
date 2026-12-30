"""Vincula cada ítem de Aduanas con IH: principio activo, producto y empresa importadora estimada."""
import collections, csv, os, re
from texto import limpia, une, esq, SALES
def limpia0(e): return limpia(e.replace('(', '~(').replace('~', ' ')) if '(' not in e else limpia(re.sub(r'\(.*?\)', '', e))
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORMA = re.compile(r'\b(COMPRIMIDOS?|CAPSULAS?|SOLUCION|SUSPENSION|JARABE|POLVO|LIOFILIZADO|CREMA|GEL|UNGUENTO|GOTAS|INYECTABLE|EMULSION|GRANULOS|TABLETAS?|SPRAY|AEROSOL|PARCHES?|SUPOSITORIOS?|OVULOS?|PASTA|LOCION|CONCENTRADO|COLIRIO|GRAGEAS|SOL|COM|CAP|INY)\b|[(\d]')
VET = re.compile(r'VETER|PERROS|GATOS|CERDOS|BOVIN|AVES\b|CANIN|FELIN|SALMON|PECES|EQUINO|USO ANIMAL|CONEJOS')
NOMED = re.compile(r'HEMOGLOBINA DE (?:CERDO|PORCINO)|BIOLOGIA CELULAR|INMUNOHISTOQ|SIGMA-F|LIFE TECH|BOBINO|SUERO FETAL|REACTIVO|USO EN LABORATORIO|ANALISIS (DE|EN) LAB|MUESTRAS? PARA ANALISIS|CULTIVO|ESTANDAR|STANDAR|PATRON|TRATAMIENTO DE AGUA|KIT DE|INVESTIGACION|DIAGNOSTICO IN|COSMETIC')
ENSAYO = re.compile(r'ENSAYO|ESTUDIO CLINICO|CLINICAL|PLACEBO|PROTOCOLO|\b(MK|BMS|LY|RO|PF|AZD|GSK|JNJ|INCB)\s?-?\s?\d{4,}')
REG = re.compile(r'\b(FX|BX|F|B)\s?-?\s?(\d{4,5})(?:\s?/\s?\d\d)?\b')
CAJAS = re.compile(r'^0*(\d{1,7}\.\d+)\s*([A-Z./ ]+)$')  # exige decimales: sin ellos es un N° de certificado
GEN = set('CHILE LABORATORIO LABORATORIOS PHARMA PHARMACEUTICALS FARMACEUTICA FARMACEUTICOS LTDA SPA SA LIMITADA SOCIEDAD COMERCIAL IMPORTADORA PRODUCTOS LAB INDUSTRIA INC HEALTHCARE HEALTH CARE MEDICAL INTERNATIONAL GROUP DISTRIBUIDORA SERVICIOS FARMA BIOTECH NATURAL INSTITUTO NACIONAL SALUD MEDICA QUIMICA LIFE SCIENCES SCIENCE ANDES GLOBAL AMERICA CENTRAL CORPORACION INVERSIONES DROGUERIA GENERICOS VIDA THERAPEUTICS MEDICINES CONSULTORIA COMERCIALIZADORA ESPECIALIDADES NETWORK'.split())
COMUN = set('USO HUMANO PARA VITAMINA COMPLEX FORTE PLUS BABY INFANTIL ADULTO NASAL VACUNA TOTAL NORMAL AGUA GLUCOSA SUERO ACTIVE ACTIVA ORAL FEM MAX DUO CLINICO NATURAL'.split())

GRUPOS = [('Abbott · Recalcine · Lafi', r'^ABBOTT LAB|RECALCINE|LABORATORIOS LAFI'), ('Andrómaco · Silesia', r'ANDROMACO|LABORATORIOS SILESIA'), ('MSD (Merck Sharp & Dohme)', r'MERCK SHARP')]
# productos que la glosa nombra sin un principio activo reconocible: patrón, nombre, ATC
MANUAL = [(re.compile(a), b, c) for a, b, c in [
 (r'TRIKAFTA|ELEXACAF', 'Elexacaftor + Ivacaftor + Tezacaftor', 'R07AX32'),
 (r'INMUNOREL', 'Inmunoglobulina humana', 'J06BA'),
 (r'GEN ?VOYA', 'Alafenamida + Cobicistat + Elvitegravir + Emtricitabina + Tenofovir', 'J05AR18'), (r'FANHDI', 'Factor VIII + Factor von Willebrand', 'B02BD06'),
 (r'RI ?SDIPLAM|EVRYSDI|E VRYSDI', 'Risdiplam', 'M09AX10'), (r'PIASCLEDINE', 'Insaponificables de palta y soya', 'M01AX26'), (r'FANDHI', 'Factor VIII + Factor von Willebrand', 'B02BD06'),
 (r'FERINJE|CARBOXIMA', 'Carboximaltosa ferrica', 'B03AC'), (r'^(?!.*(GLUCOSA|POTASIO|DEXTROSA|LACTATO)).*(CLORURO DE SODIO|SODIO CLORURO|SODIUM CHLORIDE)', 'Cloruro de sodio', 'B05BB01')]]
# El ISP nombra muchas vacunas por sus cepas o antígenos, y cambian cada temporada. Se agrupan por enfermedad; el orden importa (primero las combinadas).
VACUNAS = [(re.compile(a), b, c) for a, b, c in [
 (r'HEXAXIM|EASYSIX', 'Vacuna hexavalente', 'J07CA'), (r'AREXVY|ABRYSVO|RESPIRATORIO SINCI|SINCICIAL RESP', 'Vacuna virus respiratorio sincicial', 'J07BX05'),
 (r'BEXSER ?O|BEXTERO', 'Vacuna meningocócica B', 'J07AH'), (r'NIMENRIX|MENVEO|MENQUAD|MENINGOCO', 'Vacuna meningocócica ACWY', 'J07AH'),
 (r'PREVENAR|PNEUMOVAX|CAPVAXIVE|P?NEUMOCO', 'Vacuna neumocócica', 'J07AL'), (r'ROTARIX|ROTATEQ|ROTAVAC|ROTAVIRUS|\bROTA\.', 'Vacuna rotavirus', 'J07BH'),
 (r'GARDASIL|PAPILOMA', 'Vacuna papiloma humano', 'J07BM'), (r'JYNNEOS|VIRUELA', 'Vacuna viruela y mpox', 'J07BX'), (r'SHINGRIX|HERPES ZO', 'Vacuna herpes zóster', 'J07BK'),
 (r'SARAMPION|TRIPLE VIRICA|\bMMR\b', 'Vacuna sarampión, rubéola y parotiditis', 'J07BD'), (r'VARIVAX|VARICELA', 'Vacuna varicela', 'J07BK'),
 (r'INFLUVAC|FLUARIX|VAXIGRIP|ANFLU|SKYCELLFLU|ANTIGRIPAL|INFLUENZA\b', 'Vacuna influenza', 'J07BB'), (r'VERORAB|INDIRAB|\bRABI(A|ES|CA|CO)\b|ANTIRR?ABIC', 'Vacuna antirrábica', 'J07BG'),
 (r'BOOSTRIX|BOOST\.CCT|ADACEL|DIFTERIA|TOS FERINA|PERTUSSIS', 'Vacuna dTpa', 'J07AJ'), (r'FIEBRE AMARILLA|STAMARIL', 'Vacuna fiebre amarilla', 'J07BL'), (r'TYPBAR|TIFOIDEA', 'Vacuna fiebre tifoidea', 'J07AP'),
 (r'HAVRIX|AVAXIM|HEALIVE|HAV\.720|HEPATITIS ?A(?![A-Z]*B)', 'Vacuna hepatitis A', 'J07BC'), (r'RECOMVAX|ENGERIX|HEPATITIS ?B', 'Vacuna hepatitis B', 'J07BC'),
 (r'COMIRNATY|SPIKEVA ?X|CO ?VID|SARS ?-?CO ?V|VACUNA PFIZER.*(0\.45|1\.3|2\.25) ?ML', 'Vacuna COVID-19', 'J07BN')]]
ESVAC = re.compile(r'VACUN|VACCIN|HEXAXIM|AREXVY|ABRYSVO|BEXSERO|NIMENRIX|MENVEO|MENQUAD|PREVENAR|PNEUMOVAX|ROTARIX|ROTATEQ|GARDASIL|JYNNEOS|SHINGRIX|VARIVAX|INFLUVAC|FLUARIX|VAXIGRIP|VERORAB|BOOSTRIX|ADACEL|HAVRIX|COMIRNATY|SPIKEVA ?X')
NOVAC = re.compile(r'INMUNO ?GLOBULIN|KAMRAB|SEMAGLUTIDA|NIRSEVIMAB|TUBERCULIN|ASPARAGINASA|ONCO-? ?BCG')
def vacuna(txt):
    if ESVAC.search(txt) and not NOVAC.search(txt): return next(((n, a) for rx, n, a in VACUNAS if rx.search(txt)), None)
def castellano(n):
    for a, b in (('ine', 'ina'), ('ide', 'ida'), ('ole', 'ol'), ('one', 'ona'), ('ate', 'ato'), ('ane', 'ano'), ('ene', 'eno')):
        if n.endswith(a): return n[:-3] + b
    return n
MISMO = [('Latanoprost timolol', 'Latanoprost + Timolol'), ('Brimonidina timolol', 'Brimonidina + Timolol'), ('Complejo de hierro -hidroxido-polimaltosa', 'Complejo de hierro - hidroxido -polimaltosa'), ('Carboximaltosa de hierro', 'Carboximaltosa ferrica')]
class Catalogo:
    def __init__(s, cat):
        s.c = cat; E, P = cat['empresas'], cat['principios']
        can = {}; s.can = [can.setdefault(re.sub(r'\(.*?\)|LLC|AGENCIA EN CHILE|LABORATORIOS? |\b(LTDA|LIMITADA|S\.?P\.?A|S\.?A)\b|[^A-Z0-9]', '', re.sub(r'\(.*?\)', '', limpia0(e))), i) for i, e in enumerate(E)]
        for nom, rx in GRUPOS:
            g = [i for i, e in enumerate(E) if re.search(rx, limpia(e))]
            if g: E[s.can[g[0]]] = nom; b = {s.can[i] for i in g}; s.can = [s.can[g[0]] if x in b else x for x in s.can]
        cat['rows'] = [r[:3] + [s.can[r[3]]] + r[4:] for r in cat['rows']]
        for r in cat['rows']:  # registros ISP de vacunas: mismo nombre para la misma enfermedad
            v = vacuna(limpia(r[1] + ' VACUNA ' + P[r[4]])) if r[5].startswith('J07') else None
            if v:
                if v[0] not in P: P.append(v[0])
                r[4], r[5] = P.index(v[0]), v[1]
        for x, y in MISMO:  # el ISP escribe la misma sustancia de dos formas
            if x in P and y in P: i, j = P.index(x), P.index(y); cat['rows'] = [r[:4] + [j] + r[5:] if r[4] == i else r for r in cat['rows']]
        usados = {r[4] for r in cat['rows']}; P[:] = [p if i in usados else '' for i, p in enumerate(P)]
        s.reg = {}; s.frase = {}; s.comp = {}; marca = collections.defaultdict(lambda: [collections.Counter(), collections.Counter()])
        s.atc = collections.defaultdict(collections.Counter); s.titulares = collections.defaultdict(set)
        for r in cat['rows']:
            k = re.match(r'([A-Z]+)-(\d+)', r[0])
            if k: s.reg[(k[1], int(k[2]))] = r
            s.atc[r[4]][r[5]] += 1; s.titulares[r[4]].add(r[3])
        # componentes: palabra distintiva -> componente
        porset = {}
        for i, p in enumerate(P):
            cs = tuple(sorted({s.clave(x) for x in p.split(' + ')} - {None}))
            if cs and not p.startswith('Vacuna '): porset.setdefault(cs, i)
        s.nombre = {p: i for i, p in enumerate(P)}; s.genericas = set(); porset = {c: i for c, i in porset.items() if P[i]}; s.porset = porset
        voc = collections.defaultdict(set)
        for cs in porset:
            for c in cs: voc[c[0]].add(c)
        s.voc = voc
        # nombres en inglés vía ATC de los productos de un solo principio
        for pa, at in s.atc.items():
            a = at.most_common(1)[0][0]; en = cat['atc_en'].get(a)
            cs = [x for x, i in porset.items() if i == pa and len(x) == 1]
            if en and cs and ' ' not in en and len(esq(en)) >= 5 and esq(en) not in voc: voc[esq(en)].add(cs[0][0])
        s.extra = {}
        for a, en in cat['atc_en'].items():
            k = esq(en)
            if ' ' not in en and len(en) >= 7 and len(k) >= 6 and k not in voc: s.extra.setdefault(k, (castellano(en.capitalize()), a))
        pal = {w for p in P for w in limpia(p).split()}
        for r in cat['rows']:
            n = limpia(r[1]); n = FORMA.split(n)[0].strip(' -/.,+')
            w = n.split()
            if not w: continue
            for cand in {n, w[0]}:
                if len(cand) < 4 or cand in pal or cand in COMUN or cand in GEN or any(esq(x) in voc for x in cand.split()): continue
                marca[cand][0][r[3]] += 1; marca[cand][1][r[4]] += 1
        s.marca = {m: v for m, v in marca.items() if len(v[0]) <= 2}
        s.partes = {w for m in s.marca for w in m.split()}; s.emp = collections.defaultdict(set)
        for i, e in enumerate(E):
            w = [x for x in limpia(e).replace('.', '').split() if x not in GEN and len(x) >= 4]
            if w: s.emp[w[0]].add(s.can[i])
        s.emp = {w: v for w, v in s.emp.items() if len(v) <= 2}
    def clave(s, comp):
        w = [x for x in limpia(comp).split() if x not in SALES and len(x) >= 4]
        e = tuple(sorted(esq(x) for x in w if len(esq(x)) >= 4))
        return e or None
    def item(s, txt, marca):
        """-> principio, producto, {empresa: peso}, registro"""
        toks = re.findall(r'[A-Z0-9]+', txt); es = {esq(t) for t in toks if len(t) >= 5}
        s.pruebas = {}; votos = collections.Counter(); pa = prod = rg = None
        for m in REG.finditer(txt):
            r = s.reg.get((m[1], int(m[2])))
            if r: rg = r; break
        def busca(es):
            h = {c for e in es if e in s.voc for c in s.voc[e] if all(x in es for x in c)}
            return {c for c in h if not any(set(c) < set(d) for d in h)}
        vac = vacuna(txt); hall = set() if vac else busca(es); ext = vac or next((s.extra[e] for e in es if e in s.extra), None)
        if vac: pa = s.nombre.get(vac[0])
        elif not hall and not ext:
            # la glosa viene cortada ("SERTR ALINA") o pegada ("OCRELIZUMABPARA")
            mas = {esq(a + b) for a, b in zip(toks, toks[1:]) if len(a + b) >= 8}
            for t in toks:
                if len(t) > 9:
                    mas |= {esq(t[:k]) for k in range(len(t) - 1, 7, -1)}
            mas = {e for e in mas if len(e) >= 6}
            hall = busca(es | mas); ext = next((s.extra[e] for e in mas if e in s.extra), None)
        if hall:
            pa = s.porset.get(tuple(sorted(hall)))
            if pa is None:  # mayor combinación registrada contenida en lo encontrado
                ok = [(len(cs), sum(s.atc[i].values()), i) for cs, i in s.porset.items() if set(cs) <= hall]
                pa = max(ok)[2] if ok else None
        if pa is None:
            for rx, nom, a in MANUAL:
                if rx.search(txt): pa = s.nombre.get(nom); ext = (nom, a); break
        s.ultimo_extra = ext if pa is None else None
        br = None
        for n in (3, 2, 1):
            for i in range(len(toks) - n + 1):
                g = ' '.join(toks[i:i+n])
                if g in s.marca and not any(w in s.genericas for w in g.split()): br = g; break
            if br: break
        if rg is not None:
            pr = rg[4]
            if pa is None or pa == pr or not hall: votos[rg[3]] += 6; s.pruebas.setdefault(rg[3], set()).add(rg[0]); pa = pr; prod = rg[1]
            else: rg = None
        if br:
            e, p = s.marca[br]
            if pa is None or pa in p:
                for k in e: votos[k] += 4 / len(e); s.pruebas.setdefault(k, set()).add(br)
                if pa is None and len(p) == 1: pa = next(iter(p))
                prod = prod or br
        for w in re.findall(r'[A-Z0-9]+', marca):
            if w in s.emp and w not in s.genericas:
                for k in s.emp[w]: votos[k] += 1 / len(s.emp[w])
        if pa is not None and not votos and len(s.titulares[pa]) == 1: votos[next(iter(s.titulares[pa]))] += 1
        if pa is not None and not s.c['principios'][pa]: pa = None
        if pa is not None: s.ultimo_extra = None
        return pa, prod, votos, rg[0] if rg else None

def lee(path):
    with open(path, encoding='utf-8') as f: yield from csv.DictReader(f, delimiter='\t', quoting=csv.QUOTE_NONE)
def num(x):
    try: return float(x.replace(',', '.') or 0)
    except ValueError: return 0.0
def clasifica(r, txt):
    h = r['ARANC_NAC']
    if h[:4] not in ('3002', '3003', '3004') and h[:6] != '300660': return None
    if h[:6] == '300242' or VET.search(txt): return 'vet'
    if ENSAYO.search(txt): return 'ensayo'
    if NOMED.search(txt) or h[:6] in ('300211', '300219', '300249', '300290') and not re.search(r'USO HUMANO|MEDICAMENTO|P\.?A\.?\b', txt): return 'nomed'
    return 'humano'
def glosa(r):
    """Texto completo. Si la glosa viene corrida (varios ~ en el nombre), los cortes de campo caen a mitad de palabra."""
    n, m = r['DNOMBRE'], r['DMARCA']; resto = [r[k] for k in ('DVARIEDAD', 'DOTRO1', 'DOTRO2', 'ATR_5', 'ATR_6')]
    if n.count('~') >= 2: t = n + ('' if len(n) >= 50 else ' ') + une([m] + resto)
    else: t = n + ' ' + m + ' ' + une(resto)
    return re.sub(r'\bHUMANO(?=[A-Z]{5})', 'HUMANO ', limpia(t))
FAB = re.compile(r'(?:^|~)\s*([^~]{3,40}?)\s*[-.]+\s*F\s*(?:~|$)')
def fabricante(r):
    """Solo cuando Aduanas lo marca con el sufijo -F y no son simples iniciales."""
    m = FAB.search((r['DNOMBRE'].split('~', 1)[-1] + '~' + r['DMARCA']).upper())
    n = limpia(m[1]).strip(' .,-') if m else ''
    return n if len(re.sub(r'[^A-Z]', '', n)) >= 4 else ''
def unidades(r):
    for k in ('DESOBS1', 'DESOBS2', 'DESOBS3', 'DESOBS4'):
        m = CAJAS.match(r[k].strip().upper())
        if m: return float(m[1]), m[2].strip()
    return None, None
