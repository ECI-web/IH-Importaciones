import re, unicodedata
def limpia(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s.upper()) if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', re.sub(r'[^A-Z0-9%.,/+-]', ' ', s)).strip()
def une(partes):
    """Aduanas corta la glosa cada 30 caracteres, incluso a mitad de palabra."""
    o = ''
    for p in partes: o += p + ('' if len(p) >= 30 else ' ')
    return o
def esq(w):
    """Esqueleto fonético: iguala clotrimazole / clotrimazol, losartan / losartán."""
    w = w.lower()
    for a, b in (('ph','f'),('th','t'),('ch','c'),('rh','r'),('y','i'),('k','c'),('z','s'),('qu','c'),('h',''),('x','cs'),('ae','e')): w = w.replace(a, b)
    w = re.sub(r'(.)\1', r'\1', re.sub(r'[^a-z0-9]', '', w))
    return re.sub(r'[aeiou]+$', '', w)
SALES = set('''CLORHIDRATO DICLORHIDRATO HIDROCLORURO BROMHIDRATO SODICO SODICA SODIO POTASICO POTASICA POTASIO CALCICO CALCICA CALCIO MAGNESICO
MAGNESIO TRIHIDRATO DIHIDRATO MONOHIDRATO HEMIHIDRATO ANHIDRO ANHIDRA MALEATO BESILATO MESILATO FUMARATO SUCCINATO TARTRATO CITRATO ACETATO FOSFATO
SULFATO MICRONIZADO MICRONIZADA CLORURO BROMURO CARBONATO DE DEL LA EL Y ACIDO ZINC HIERRO PROPIONATO DIPROPIONATO FUROATO ALFA BETA HUMANA HUMANO AGUA PARA INYECTABLE INYECTABLES PURIFICADO PURIFICADA GLACIAL REFINADO CONCENTRADO SOLUCION ANTIGENO VIRUS CEPA TIPO'''.split())
