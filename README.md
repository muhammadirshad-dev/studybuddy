# StudyBuddy

**Understand a textbook passage, one sentence at a time.**

StudyBuddy helps students, parents and adult learners work through difficult reading: it breaks the passage up, picks out key words, and asks the reader to explain it back.

## Features

Without any AI model:

- Splits a passage into sentences and marks the long ones
- Lists likely key words and gives everyday meanings for some formal words
- Lets you write your own explanation and shows which key words you have not used yet

With an optional model on your own computer:

- Explains long passages part by part in simpler language, for three reading levels
- Lists difficult terms and asks a check-yourself question
- Warns about numbers that were added or left out, and shows the original beside each explanation

## Offline and private

Everything runs in your browser. Nothing is uploaded or saved. The page's Content Security Policy allows it to contact only `127.0.0.1:11434` (Ollama on your computer).

## Use it

Open `index.html`, paste a passage and press **Break it down**. **Try an example** fills in a sample passage.

## Optional local AI model

1. Install [Ollama](https://ollama.com) and pull a small text model, for example `ollama pull llama3.2` (needs internet once; check the model's licence in the Ollama library).
2. To keep everything on your computer, set the environment variable `OLLAMA_NO_CLOUD=1` and restart Ollama.
3. Serve this folder, then open <http://127.0.0.1:8000>:

```
python -m http.server 8000 --bind 127.0.0.1
```

4. Open the local AI section, press **Find my models**, then **Explain**.

If you open the page another way, you may need to set `OLLAMA_ORIGINS`; see the [Ollama FAQ](https://docs.ollama.com/faq).

## How it works

`study.js` splits the text, picks words that repeat or are long, and checks model answers. `ai.js` talks to Ollama. Long passages are sent in pieces of up to 3000 characters, so nothing is silently cut off.

## Limits

- Key words are chosen by counting, not by understanding. Some will be wrong.
- The key word check cannot tell whether your explanation is correct.
- A model can state things that are false. The number check catches only digits. Explanation quality has not been measured.
- Each part is explained on its own, so a model may miss links between parts.
- English only. Tables, formulas and pictures are not understood.

## Run the tests

Needs [Node.js](https://nodejs.org) 20 or newer.

```
node --test
```

## Ideas for contributions

- Read the explanation aloud
- A larger list of everyday meanings
- Flashcards from the key words

## License

[MIT](LICENSE)
