# 2027-harus-N3

**Daruma Kana**, a Japanese study app for the browser. No build step and no server code: open `index.html` from any static host, such as GitHub Pages.

- **Practice**: hiragana, katakana, 2,211 kanji, about 4,000 words and 210 sentences. Answer by choosing, typing, writing, listening or speaking.
- **Learn**: stroke order, readings, picture lessons and stories for kanji.
- **Test**: kana and kanji to romaji, speaking, and JLPT-style questions for N5, N4 and N3.
- **Plan**: milestones, daily tasks, a Pomodoro timer and saved progress.

## Run it on your computer

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the file directly doesn't work, because the page loads its data with `fetch`.

## Progress

Progress is kept in the browser. In Plan, under Saved progress, it can also be saved to a secret GitHub gist to follow you between devices. The GitHub key is entered in the app and stays in that browser. **Never put it in this repository.**

## Files

| Path | What it holds |
|---|---|
| `core.js` | kana, romaji, data loading, saved progress, sound |
| `quiz.js` | rounds, handwriting pad, speaking, JLPT questions, results |
| `looks.js` | how the daruma changes at 10, 50, 100, 200, 500, 700, 1,000 and every next 1,000 |
| `speak.js` | listening, checking what was said, and the microphone check |
| `app.js` | the Practice, Learn, Test and Plan screens, and kanji lessons |
| `recognizer.js` | checks handwriting against the model strokes |
| `strokes.js`, `art.js` | kana and picture kanji strokes, and the drawings under them |
| `data/`, `audio/` | generated word, kanji, sentence and question data, and the voice clips |
| `tools/content/` | the hand-written themes, sentences, questions, praise and kanji stories |

To change words, sentences or questions, edit `tools/content/` and rebuild. This takes a few minutes and needs `ffmpeg` and `pip install pyopenjtalk-plus numpy`. Put these in `tools/src/`:

- `kanji.json` from [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data)
- `n5.csv`, `n4.csv` and `n3.csv` from [jamsinclair/open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks)
- a clone of [KanjiVG/kanjivg](https://github.com/KanjiVG/kanjivg) named `kvg`

```sh
python3 tools/pack.py
```

## Credits

- Strokes: [KanjiVG](https://kanjivg.tagaini.net) © Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Kanji data: [KANJIDIC](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) © EDRDG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- JLPT word lists: Jonathan Waller, [tanos.co.uk](https://www.tanos.co.uk/jlpt/), CC BY
- Voice: HTS Voice Mei © Nagoya Institute of Technology and MMDAgent, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), computer generated

The JLPT-style questions were written for this app. They are not official past papers.
