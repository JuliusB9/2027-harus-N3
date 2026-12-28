# 2027-harus-N3

**Daruma Kana**, a Japanese study app for the browser. No build step and no server code: open `index.html` from any static host, such as GitHub Pages.

- **Practice**: hiragana, katakana, 2,211 kanji, about 4,000 words and 210 sentences. Answer by choosing, typing, writing, listening or speaking.
- **Learn**: stroke order, readings, picture lessons and stories for kanji.
- **Test**: kana and kanji to romaji, speaking, and JLPT-style questions for N5, N4 and N3.
- **Plan**: milestones, daily tasks, a Pomodoro timer and saved progress.

**Panda Hanzi**, the Mandarin version, is in [`mandarin/`](mandarin/) and opens at `/mandarin/`.

- **Practice**: pinyin and tones, 3,039 characters, about 11,500 words and 165 sentences, sorted by HSK level (1 to 6, and 7 to 9 as one). Same five ways to answer.
- **Learn**: tone shapes, stroke order, character parts, pictures and stories.
- **Test**: pinyin with tones, speaking, and HSK-style questions for every level.

## Run it on your computer

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the file directly doesn't work, because the page loads its data with `fetch`.

## Progress

Progress is kept in the browser. In Plan (Daruma Kana) or at the bottom of Practice (Panda Hanzi), under Saved progress, it can also be saved to a secret GitHub gist to follow you between devices. The GitHub key is entered in the app and stays in that browser. **Never put it in this repository.**

## Files

| Path | What it holds |
|---|---|
| `core.js` | kana, romaji, data loading, saved progress, sound |
| `quiz.js` | rounds, handwriting pad, speaking, JLPT questions, results |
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

### Mandarin version

`mandarin/` has its own `core.js`, `quiz.js`, `speak.js`, `app.js`, `theme.css`, `data/` and `audio/`. It shares `style.css`, `art.js` and `recognizer.js` with the Japanese app, so a change there affects both.

The hand-written content is in `mandarin/tools/content/`. To rebuild after a change you need `ffmpeg` and Python packages `numpy`, `pypinyin`, `jieba` and `onnxruntime`, plus these in `mandarin/tools/src/`:

- `hskvocab`, `ivankra`, `mmah`, `audiocmn`: clones of [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), [hsk30](https://github.com/ivankra/hsk30), [makemeahanzi](https://github.com/skishore/makemeahanzi) and [audio-cmn](https://github.com/hugolpz/audio-cmn)
- `melo` and `kokoro`: the `vits-melo-tts-zh_en` and `kokoro-multi-lang-v1_1` voices from the [sherpa-onnx models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models)

```sh
cd mandarin/tools
python3 build.py speak   # makes missing computer voice clips, slow the first time
python3 build.py         # writes data/ and audio/
```

## Credits

Japanese:

- Strokes: [KanjiVG](https://kanjivg.tagaini.net) © Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Kanji data: [KANJIDIC](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) © EDRDG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- JLPT word lists: Jonathan Waller, [tanos.co.uk](https://www.tanos.co.uk/jlpt/), CC BY
- Voice: HTS Voice Mei © Nagoya Institute of Technology and MMDAgent, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), computer generated

Mandarin:

- Word lists: [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT) and [hsk30](https://github.com/ivankra/hsk30) (MIT)
- Meanings: [CC-CEDICT](https://cc-cedict.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), shortened and edited
- Strokes and character origins: [Make Me a Hanzi](https://github.com/skishore/makemeahanzi). Strokes come from Arphic fonts under the [Arphic Public License](mandarin/licenses/arphic-public-license.txt), simplified to centre lines. Origins are LGPL, see [its notice](mandarin/licenses/makemeahanzi-copying.txt)
- Recordings: [Audio-CMN](https://github.com/hugolpz/audio-cmn/) (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, made louder and joined into larger files
- Computer voice for sentences and for words without a recording: [MeloTTS](https://github.com/myshell-ai/MeloTTS) (MIT) and [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (Apache 2.0). `mandarin/tools/content/voices.json` lists the words that use the second one because it was clearer

The JLPT-style and HSK-style questions were written for this app. They are not official past papers.
