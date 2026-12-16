# AutoCorrect word list

`src/autocorrect.js` fixes a misspelled word when you finish typing it. It needs `src/words.b64`, a packed list of
English words with how common each one is. `build.py` puts both into the app.

To rebuild the list:

```sh
pip install wordfreq
npm pack wordlist-english && mkdir wl && tar xzf wordlist-english-*.tgz -C wl
python3 tools/autocorrect/build_words.py wl/package
python3 build.py
```

## Where the words come from

- **SCOWL** (Spell Checker Oriented Word Lists), Copyright 2000-2016 Kevin Atkinson, through the `wordlist-english`
  npm package (MIT). Permission to use, copy, modify, distribute and sell these word lists is granted without fee,
  provided the copyright notice appears in all copies. See http://wordlist.aspell.net/
- **wordfreq** by Robyn Speer, https://github.com/rspeer/wordfreq. Its word frequency data is licensed under
  Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). The frequencies in
  `src/words.b64` are adapted from it and are shared under the same license.
