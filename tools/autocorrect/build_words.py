#!/usr/bin/env python3
"""Builds src/words.b64, the word list AutoCorrect uses.

    pip install wordfreq            (word frequencies, CC BY-SA 4.0, by Robyn Speer)
    npm pack wordlist-english       (SCOWL word lists by Kevin Atkinson), then untar it
    python3 tools/autocorrect/build_words.py <unpacked wordlist-english/package folder>

Each line of the list is: shared-prefix length, a type letter, the rest of the word.
Type letters A..i are dictionary words with how common they are (zipf x 4); 'k' is a word or
name that is never changed but never suggested; 'd' is a name that is left alone when it is
capitalized but fixed in lowercase ("Luke" stays, "luke" becomes "like").
"""
import base64, collections, glob, json, pathlib, re, sys, zlib
from wordfreq import top_n_list, zipf_frequency

src = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path(__file__).resolve().parents[2]

# 1. Dictionary words (SCOWL up to size 70; sizes 60 and 70 only when people actually use them)
level, us = {}, set()
for f in glob.glob(str(src / '*-words-*.json')):
    m = re.search(r'(\w+)-words-(\d+)\.json$', f); var, lvl = m[1], int(m[2])
    if var == 'australian': continue
    for w in json.load(open(f)):
        if var in ('british', 'canadian') and lvl > 60: continue
        level[w] = min(level.get(w, 99), lvl)
        if var in ('english', 'american'): us.add(w)
TIERZ = {10: 3.6, 20: 3.0, 35: 2.4, 40: 2.0, 50: 1.6, 55: 1.4, 60: 1.2, 70: 1.0}
Z, ukonly = {}, set()
for w, lvl in level.items():
    z = zipf_frequency(w.lower(), 'en')
    if z == 0 and lvl >= 60: continue
    if w not in us: ukonly.add(w); continue
    Z[w] = z if z > 0 else TIERZ[lvl] * 0.6

# 2. Contractions
CONTR = re.compile(r"^[a-z]+(n't|'re|'ve|'ll|'d|'m|'s)$")
PRON = ('i', 'you', 'we', 'they', 'he', 'she', 'it', 'that', 'there', 'who', 'what', 'where', 'how', 'when', 'why', 'here',
        'would', 'could', 'should', 'might', 'must', 'everyone', 'everybody', 'someone', 'somebody', 'nobody', 'one')
for t in top_n_list('en', 120000):
    if CONTR.match(t) and zipf_frequency(t, 'en') >= 3.0 and (t.endswith("n't") or t.split("'")[0] in PRON):
        Z[t] = zipf_frequency(t, 'en')
for t in ["y'all", "ma'am", "o'clock"]: Z[t] = max(zipf_frequency(t, 'en'), 3.5)
for t in ["i'm", "i've", "i'll", "i'd"]: Z.pop(t, None); Z['I' + t[1:]] = zipf_frequency(t, 'en')
Z.pop('i', None); Z['I'] = 7.0

# 3. Names and proper words AutoCorrect may suggest, with their capital letter
PROPER = '''Sunday Monday Tuesday Wednesday Thursday Friday Saturday January February April June July August September
October November December Christmas Easter Thanksgiving Pentecost Jesus Christ Christian Christians Christianity Baptist
Baptists Pharisees Israel Israelites Jerusalem Galilee Nazareth Bethlehem Egypt Babylon Jordan Genesis Leviticus
Deuteronomy Joshua Ruth Samuel Ezra Nehemiah Esther Psalms Ecclesiastes Isaiah Jeremiah Ezekiel Daniel Hosea Joel Amos
Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew Luke John Romans Corinthians Galatians
Ephesians Philippians Colossians Thessalonians Timothy Titus Philemon Hebrews James Peter Jude Abraham Isaac Jacob Joseph
Moses Aaron David Solomon Elijah Elisha Mary Martha Lazarus Paul Andrew Thomas Philip Stephen Barnabas Silas Noah Adam
Sarah Rebekah Rachel Leah Naomi Boaz Gideon Samson Saul Goliath Zacchaeus Nicodemus Herod Pilate Satan America American
Americans English Spanish Bible Facebook Instagram Google'''.split()
for w in PROPER:
    if w.lower() in Z: continue
    Z[w] = max(zipf_frequency(w.lower(), 'en'), 2.5)
low = {}
for w, z in Z.items(): low[w.lower()] = max(low.get(w.lower(), 0), z)

# 4. Words and names people use that aren't in the dictionary: left alone, never suggested.
#    Ones that look like a slip of a much more common word are kept only for capitalized use.
def deletes(w, d):
    out, frontier = {w}, {w}
    for _ in range(d):
        frontier = {x[:i] + x[i + 1:] for x in frontier for i in range(len(x))}
        out |= frontier
    return out
idx = collections.defaultdict(set)
for w, z in low.items():
    if z >= 2.8 and "'" not in w and len(w) >= 2:
        for d in deletes(w, 2 if len(w) >= 5 else 1): idx[d].add(w)
def osa(a, b):
    n, m = len(a), len(b); D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): D[i][0] = i
    for j in range(m + 1): D[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i][j] = min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]: D[i][j] = min(D[i][j], D[i - 2][j - 2] + 1)
    return D[n][m]
K, CAPK = set(w.lower() for w in ukonly if w.lower() not in low), set()
for t in top_n_list('en', 150000):
    if not re.fullmatch(r'[a-z]{2,}', t) or t in low: continue
    z = zipf_frequency(t, 'en')
    if z < 2.3: break
    near = set()
    for d in deletes(t, 2 if len(t) >= 5 else 1): near |= idx.get(d, set())
    # rare spellings near a common word are usually typos; common ones are real words, unless they're one slip from a
    # very common word (names like "luke" and "dave", which people capitalize)
    def slip_of(c):
        d, diff = osa(t, c), low[c] - z
        return (d == 1 and diff >= 1.3 and (z < 3.3 or diff >= 1.9)) or (d == 2 and len(t) >= 5 and diff >= 1.8 and z < 3.3)
    slip = any(slip_of(c) for c in near if len(c) >= 3)
    (CAPK if slip else K).add(t)

# 5. Pack: sorted, each word sharing its start with the one before, then deflate and base64
ent = {w: chr(65 + max(0, min(34, round(z * 4)))) for w, z in Z.items()}
for w in K:
    if w not in low: ent.setdefault(w, 'k')
for w in CAPK: ent.setdefault(w, 'd')
lines, prev = [], ''
for w in sorted(ent):
    p = 0
    while p < min(len(w), len(prev), 40) and w[p] == prev[p]: p += 1
    lines.append(chr(48 + p) + ent[w] + w[p:]); prev = w
c = zlib.compressobj(9, zlib.DEFLATED, -15)
data = c.compress('\n'.join(lines).encode()) + c.flush()
(ROOT / 'src' / 'words.b64').write_text(base64.b64encode(data).decode())
print(f'{len(Z)} dictionary words, {len(K)} kept as they are, {len(CAPK)} kept when capitalized; {len(data) * 4 // 3 // 1024} KB')
