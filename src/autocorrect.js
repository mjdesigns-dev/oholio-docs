/* ============================================================
   AutoCorrect: when a word you type isn't a word, picks the most likely one you meant
   (the way a phone keyboard does). The page marks each change with a green line, and
   right-clicking it shows what you typed, other words it could be, and Accept.

   Words: SCOWL (Kevin Atkinson) for spelling, wordfreq (Robyn Speer, CC BY-SA 4.0) for how
   common each word is. tools/autocorrect/ rebuilds src/words.b64 from them.
   ============================================================ */
const AutoCorrect = (() => {
  'use strict';
  const DATA = '@@WORDS@@';
  let Z = null;           // word (lowercase) -> [how common (zipf, 0-8.5), spelling as written]
  let KNOWN = null;       // real words or names people use that aren't in the dictionary: never changed
  let CAPK = null;        // names that look like typos in lowercase ("Luke"): left alone when capitalized
  let loading = null;

  /* ---------- the word list ---------- */
  function parse(txt) {
    Z = new Map(); KNOWN = new Set(); CAPK = new Set();
    let prev = '';
    for (const line of txt.split('\n')) {
      if (line.length < 2) continue;
      const p = line.charCodeAt(0) - 48, t = line[1], w = prev.slice(0, p) + line.slice(2);
      prev = w;
      if (t === 'k') KNOWN.add(w);
      else if (t === 'd') CAPK.add(w);
      else {
        const z = (t.charCodeAt(0) - 65) / 4, lw = w.toLowerCase(), cur = Z.get(lw);
        if (!cur || cur[0] < z) Z.set(lw, [z, w]);
      }
    }
  }
  async function decode(b64) {
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }
  function load(text) {
    if (text != null) { parse(text); return Promise.resolve(true); }
    if (!loading) loading = (DATA.startsWith('@@') ? Promise.reject(new Error('no words')) : decode(DATA)).then(t => { parse(t); return true; }).catch(() => false);
    return loading;
  }

  /* ---------- how people mistype: keys next to each other, swapped letters, doubled letters ---------- */
  const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], POS = {};
  ROWS.forEach((r, y) => [...r].forEach((c, x) => { POS[c] = [x + [0, 0.3, 0.8][y], y]; }));
  const near = (a, b) => { const p = POS[a], q = POS[b]; if (!p || !q) return false; const dx = p[0] - q[0], dy = p[1] - q[1]; return dx * dx + dy * dy < 1.7; };
  const VOW = new Set('aeiouy');
  const SOUND = new Set(['c|k', 'k|c', 'c|s', 's|c', 's|z', 'z|s', 'i|y', 'y|i', 'f|v', 'v|f', 'g|j', 'j|g', 'm|n', 'n|m']);
  function subCost(a, b) {
    if (a === b) return 0;
    if (near(a, b)) return 0.55;
    if (VOW.has(a) && VOW.has(b)) return 0.7;
    if (SOUND.has(a + '|' + b)) return 0.8;
    return 1;
  }
  const ROWBUF = [];
  // weighted edit distance from what was typed (t) to a dictionary word (w)
  function cost(t, w) {
    const n = t.length, m = w.length;
    while (ROWBUF.length <= n) ROWBUF.push(new Float32Array(64));
    const D = ROWBUF; D[0][0] = 0;
    // getting the first letter wrong is rare, so changes there cost a little more
    for (let i = 1; i <= n; i++) D[i][0] = D[i - 1][0] + 0.9 + (i === 1 ? 0.25 : 0);
    for (let j = 1; j <= m; j++) D[0][j] = D[0][j - 1] + (w[j - 1] === "'" ? 0.15 : 0.9) + (j === 1 ? 0.25 : 0);
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const a = t[i - 1], b = w[j - 1];
        // an extra letter in what was typed: doubled by accident, or a key next to the one meant
        const extra = ((a === t[i - 2] || a === t[i]) ? 0.45 : (near(a, t[i - 2] || '') || near(a, t[i] || '') || near(a, b)) ? 0.6 : 0.85) + (i === 1 ? 0.25 : 0);
        // a letter left out: an apostrophe, one of a doubled pair, a vowel, or any other letter
        const miss = b === "'" ? 0.15 : (b === w[j - 2] || b === w[j]) ? 0.55 : VOW.has(b) ? 0.7 : 0.8;
        let v = Math.min(D[i - 1][j] + extra, D[i][j - 1] + miss, D[i - 1][j - 1] + (a === b ? 0 : subCost(a, b) + (i === 1 && j === 1 ? 0.25 : 0)));
        if (i > 1 && j > 1 && a === w[j - 2] && t[i - 2] === b && a !== b) v = Math.min(v, D[i - 2][j - 2] + 0.45);
        D[i][j] = v;
      }
    }
    return D[n][m];
  }

  /* ---------- words people type that need an apostrophe, or a capital I ---------- */
  const FIX = {
    i: 'I', im: "I'm", ive: "I've", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't",
    isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", hasnt: "hasn't", havent: "haven't", hadnt: "hadn't",
    couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't", mustnt: "mustn't", neednt: "needn't", aint: "ain't",
    youre: "you're", theyre: "they're", thats: "that's", whats: "what's", wheres: "where's", theres: "there's", heres: "here's",
    whos: "who's", hows: "how's", shes: "she's", youve: "you've", weve: "we've", theyve: "they've", youll: "you'll",
    theyll: "they'll", itll: "it'll", thatll: "that'll", youd: "you'd", theyd: "they'd", wouldve: "would've", couldve: "could've",
    shouldve: "should've", mightve: "might've", mustve: "must've", yall: "y'all", maam: "ma'am", oclock: "o'clock",
    alot: 'a lot', infront: 'in front', aswell: 'as well', everytime: 'every time', eachother: 'each other', incase: 'in case',
    // common misspellings that are worth getting right every time
    teh: 'the', hte: 'the', adn: 'and', nad: 'and', taht: 'that', thta: 'that', waht: 'what', whta: 'what', wiht: 'with', wtih: 'with',
    jsut: 'just', juts: 'just', knwo: 'know', konw: 'know', becuase: 'because', beacuse: 'because', becasue: 'because', becuse: 'because',
    thier: 'their', freind: 'friend', freinds: 'friends', recieve: 'receive', recieved: 'received', beleive: 'believe', beleived: 'believed',
    belive: 'believe', seperate: 'separate', definately: 'definitely', definatly: 'definitely', wierd: 'weird', untill: 'until',
    tommorow: 'tomorrow', tommorrow: 'tomorrow', tomorow: 'tomorrow', occured: 'occurred', occurence: 'occurrence', accomodate: 'accommodate',
    acheive: 'achieve', adress: 'address', arguement: 'argument', begining: 'beginning', calender: 'calendar', collegue: 'colleague',
    comittee: 'committee', commitee: 'committee', completly: 'completely', concious: 'conscious', enviroment: 'environment', existance: 'existence',
    finaly: 'finally', foriegn: 'foreign', goverment: 'government', gaurd: 'guard', happend: 'happened', immediatly: 'immediately',
    independant: 'independent', knowlege: 'knowledge', libary: 'library', neccessary: 'necessary', necesary: 'necessary', noticable: 'noticeable',
    occassion: 'occasion', persue: 'pursue', posession: 'possession', prefered: 'preferred', probaly: 'probably', publically: 'publicly',
    realy: 'really', reccomend: 'recommend', recomend: 'recommend', refered: 'referred', relevent: 'relevant', religous: 'religious',
    remeber: 'remember', rember: 'remember', similiar: 'similar', sincerly: 'sincerely', speach: 'speech', succesful: 'successful',
    suprise: 'surprise', truely: 'truly', tounge: 'tongue', wich: 'which', whcih: 'which', writting: 'writing', strenght: 'strength',
    lenght: 'length', heigth: 'height', wether: 'whether', untitl: 'until', pastoer: 'pastor', chruch: 'church', churhc: 'church',
    jeuss: 'Jesus', jesuss: 'Jesus', diciple: 'disciple', diciples: 'disciples', desciple: 'disciple', desciples: 'disciples',
    beleiver: 'believer', beleivers: 'believers', salvaton: 'salvation', baptisim: 'baptism', worhsip: 'worship',
    fourty: 'forty', febuary: 'February', feburary: 'February', wensday: 'Wednesday', wednsday: 'Wednesday', wendsday: 'Wednesday',
    jewelery: 'jewelry', lisence: 'license', liscense: 'license', mispell: 'misspell', ninty: 'ninety', nineth: 'ninth',
    fellowhip: 'fellowship', scripure: 'scripture', scritpure: 'scripture', bibel: 'Bible', prayr: 'prayer', preyer: 'prayer',
  };

  // never suggested, even when they're the closest word
  const BLOCK = new Set('shit shits shitty fuck fucks fucked fucking bitch bitches bastard bastards crap crappy piss pissed dick dicks cock cocks cunt slut sluts whore whores ass asses arse damn sex sexy porn nude nudes'.split(' '));
  const CAPS = new Set('sunday monday tuesday wednesday thursday friday saturday january february april june july august september october november december christmas easter thanksgiving pentecost jesus christian christians christianity english america american americans'.split(' '));

  /* ---------- the lookups ---------- */
  const APOS = /[’‘]/g;
  function entry(w) { return Z.get(w.toLowerCase().replace(APOS, "'")); }
  const isCap = w => /^[A-Z][a-z'’]*$/.test(w);
  const isLower = w => /^[a-z'’]+$/.test(w);
  const isName = w => /^[A-Z][a-z]/.test(w);
  function isWord(w) {
    if (!Z) return true;
    const l = w.toLowerCase().replace(APOS, "'");
    const e = Z.get(l);
    if (e && !(isLower(w) && isName(e[1]))) return true;
    if (KNOWN.has(l)) return true;
    if (isCap(w) && CAPK.has(l)) return true;
    if (/'s$/.test(l) && l.length > 3) return isWord(w.slice(0, -2));
    if (/s'$/.test(l) && l.length > 3) return isWord(w.slice(0, -1));
    return false;
  }
  const zipf = w => { const e = Z.get(w); return e ? e[0] : 0; };

  function edits1(w) {
    const out = [], L = 'abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i <= w.length; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (b) out.push(a + b.slice(1));
      if (b.length > 1) out.push(a + b[1] + b[0] + b.slice(2));
      for (const c of L) { if (b) out.push(a + c + b.slice(1)); out.push(a + c + b); }
      if (i && b) out.push(a + "'" + b);
    }
    return out;
  }
  // every dictionary word within one (or, for longer words, two) edits, scored
  function candidates(t, two) {
    const found = new Map(), e1 = edits1(t);
    const add = w => { if (w === t || found.has(w)) return; const e = Z.get(w); if (e && e[0] >= 1.5 && !BLOCK.has(w)) found.set(w, e); };
    for (const w of e1) add(w);
    // a name typed without its capital ("john")
    const own = Z.get(t);
    if (own && isName(own[1])) found.set(t, own);
    // two edits away only when nothing one edit away is a likely match (it's much slower)
    if (two) {
      let close = false;
      for (const [w] of found) if (cost(t, w) <= 0.9) { close = true; break; }
      if (!close) for (const x of new Set(e1)) for (const w of edits1(x)) add(w);
    }
    const out = [];
    for (const [w, [z, form]] of found) {
      const c = w === t ? 0.3 : cost(t, w);
      out.push({ word: form, z, cost: c, score: z - LAMBDA * c });
    }
    // two words run together ("inthe"), when no single word is close
    let single = Infinity;
    for (const o of out) single = Math.min(single, o.cost);
    if (t.length >= 4 && single > 1.0) for (let i = 1; i < t.length; i++) {
      const a = t.slice(0, i), b = t.slice(i), za = a === 'i' ? 7 : zipf(a), zb = zipf(b);
      if ((a.length > 1 || a === 'a' || a === 'i') && b.length > 1 && za >= 5 && zb >= 5) {
        const c = 0.55;
        out.push({ word: (a === 'i' ? 'I' : a) + ' ' + b, z: Math.min(za, zb), cost: c, score: Math.min(za, zb) - LAMBDA * c - 0.3 });
      }
    }
    out.sort((x, y) => y.score - x.score);
    return out;
  }
  let LAMBDA = 3.2, MARGIN = 0.5;
  const maxCost = n => n <= 3 ? 0.62 : n === 4 ? 1.0 : n <= 6 ? 1.45 : 1.9;

  // the case of what was typed carries over ("Teh" -> "The")
  function withCase(typed, word) {
    if (isCap(typed) && /^[a-z]/.test(word)) return word[0].toUpperCase() + word.slice(1);
    return word;
  }
  const withApos = (word, apos) => apos === '’' ? word.replace(/'/g, '’') : word;

  /* What to change a word to, or null to leave it.
     opts.sentenceStart: the word starts a sentence. opts.apos: the apostrophe to use (' or ’). */
  function correct(typed, opts = {}) {
    if (!Z || !typed || typed.length > 30) return null;
    const apos = opts.apos || "'";
    const lower = isLower(typed), cap = isCap(typed);
    if (!lower && !cap) return null;                         // ALL CAPS, iPhone, McDonald: leave alone
    const t = typed.toLowerCase().replace(APOS, "'");
    if (t.includes("'")) { if (isWord(typed)) return null; }
    if (Object.prototype.hasOwnProperty.call(FIX, t)) {
      const f = FIX[t];
      if (!f || (t === 'i' && !lower)) return null;
      // "cant" and "wont" are real words too, but almost always mean can't and won't
      const fixed = /^[A-Z]/.test(f) ? f : withCase(typed, f);
      return fixed === typed ? null : { word: withApos(fixed, apos), kind: 'fix', alts: alternatives(t, typed, f, apos) };
    }
    // days, months, holidays and a few names always start with a capital
    if (lower && CAPS.has(t)) { const e = entry(t); if (e && e[1] !== typed) return { word: e[1], kind: 'caps', alts: [] }; }
    if (isWord(typed) || t.length < 3 || t.includes("'")) return null;
    // a capitalized word is often a name: only fix it at the start of a sentence, and only to a common word
    if (cap && (!opts.sentenceStart || KNOWN.has(t) || CAPK.has(t))) return null;
    const list = candidates(t, t.length >= 5);
    const best = list[0];
    if (!best || best.cost > maxCost(t.length)) return null;
    if (cap && (best.z < 4 || best.cost > 1.0)) return null;
    const second = list[1];
    if (second && best.score - second.score < MARGIN && !(best.cost <= 0.5 && second.cost > 0.5)) return null;
    return { word: withApos(withCase(typed, best.word), apos), kind: 'guess', alts: list.slice(1, 5).map(c => withApos(withCase(typed, c.word), apos)) };
  }
  function alternatives(t, typed, chosen, apos) {
    return candidates(t, t.length >= 5).map(c => c.word).filter(w => w.toLowerCase() !== chosen.toLowerCase()).slice(0, 4).map(w => withApos(withCase(typed, w), apos));
  }
  // other words the original could have been, for the right-click menu
  function suggest(typed, except, n = 4, apos = "'") {
    if (!Z) return [];
    const t = typed.toLowerCase().replace(APOS, "'");
    const ex = String(except || '').toLowerCase().replace(APOS, "'");
    return candidates(t, t.length >= 4).map(c => withApos(withCase(typed, c.word), apos)).filter(w => w.toLowerCase().replace(APOS, "'") !== ex && w !== typed).filter((w, i, a) => a.indexOf(w) === i).slice(0, n);
  }
  return {
    load, correct, suggest, isWord, cost,
    get ready() { return !!Z; },
    tune(l, m) { LAMBDA = l; MARGIN = m; },
  };
})();
if (typeof module !== 'undefined') module.exports = AutoCorrect;
