"""Gera exercicios.json a partir de exercicios.txt.
Cada exercício recebe o gasto energético em MET (met) e o código do
2024 Adult Compendium of Physical Activities (cod).
Linha: nome|inglês|grupo|secundários|equipamento|c/i|k/s/r/m|animação|sinônimos[|MET:código]"""
import json, unicodedata, re, os, collections
D = os.path.dirname(os.path.abspath(__file__))

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:60]

# Regras de MET (Compêndio 2024, seção Conditioning exercise)
AGACHA_TERRA = {'agacha', 'agacha-frontal', 'agacha-goblet', 'agacha-halter', 'agacha-sumo', 'hack', 'afundo', 'bulgaro',
                'stepup', 'terra', 'stiff', 'stiff-unil', 'bomdia', 'afundo-lat'}
CORE_LEVE = {'prancha', 'prancha-lat', 'abdominal', 'abd-infra', 'deadbug', 'birddog', 'wallsit', 'hang'}
def met_regra(o):
    a, eq, g = o.get('a'), o['eq'], o['g']
    if a == 'swing': return 9.8, '02058'            # kettlebell swings
    if g == 'Mobilidade': return 2.3, '02101'       # stretching, mild
    if a in CORE_LEVE or (g == 'Abdômen' and eq in ('Peso corporal', 'Banco', 'Bola suíça', 'Medicine ball') and a != 'escalador'):
        return 2.8, '02024'                         # calisthenics, light (crunches, plank)
    if a in ('superman', 'hiperext') or (g == 'Lombar' and eq in ('Peso corporal', 'Banco')):
        return 3.5, '02030'                         # calisthenics, general (back exercises)
    if eq == 'Peso corporal': return 3.8, '02022'   # calisthenics, moderate (push-ups, pull-ups, lunges)
    if a in AGACHA_TERRA: return 5.0, '02052'       # resistance training, squats, deadlift
    return 3.5, '02054'                             # resistance training, multiple exercises, 8-15 reps

out, ids = [], set()
for line in open(os.path.join(D, 'exercicios.txt'), encoding='utf8'):
    line = line.rstrip('\n')
    if not line or line.startswith('#'): continue
    p = line.split('|')
    assert len(p) in (9, 10), (line, len(p))
    n, en, g, m, eq, tp, reg, a, al = p[:9]
    i = slug(n); assert i not in ids, i; ids.add(i)
    o = {'id': i, 'n': n, 'en': en, 'g': g, 'eq': eq, 'tp': 'composto' if tp == 'c' else 'isolado',
         'reg': {'k': 'kg', 's': 'seg', 'r': 'rep', 'm': 'min'}[reg]}
    if m: o['m'] = m.split(',')
    if a: o['a'] = a
    if al: o['al'] = al.split(';')
    if len(p) == 10 and p[9]:
        mv, cod = p[9].split(':'); o['met'], o['cod'] = float(mv), cod
    else:
        o['met'], o['cod'] = met_regra(o)
    out.append(o)
json.dump(out, open(os.path.join(D, '..', 'exercicios.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'exercícios')
print(collections.Counter((o['met'], o['cod']) for o in out).most_common())
