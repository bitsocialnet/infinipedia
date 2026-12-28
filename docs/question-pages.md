# Question pages

The pages at `/q/` and `/about/` are plain HTML with their own address, title and preview image. They work without JavaScript. The app keeps using addresses with a `#`, which no server sees and no chat app can preview.

| To change | Edit |
| --- | --- |
| The twenty questions | [src/data/guides.ts](../src/data/guides.ts) |
| The AI models | [src/data/ai-models.json](../src/data/ai-models.json) |
| The three tests behind the model table | [src/data/models.ts](../src/data/models.ts) |
| How a page looks | [scripts/pages](../scripts/pages) and [src/pages.css](../src/pages.css) |

After changing one:

```sh
corepack yarn check:sources --write   # fetches every source and looks for the quoted phrase
corepack yarn cards                   # redraws the preview images
node --test tests/pages.test.mjs
```

The first command needs `pdftotext` from Poppler for sources that are PDFs. It identifies itself as a checker. If a site refuses it, it says so and keeps the last date the phrase was found. Never work around a refusal. Open the page yourself.

A fork that runs at another address should change `siteOrigin` in [src/site.ts](../src/site.ts).

## Add a model

Copy an entry in `ai-models.json`. Put it in the list where a reader would look for it, and raise `modelCount` in `src/site.ts`. Each `passage` is the exact phrase, copied from the source. Pick one that carries the claim and is under fifteen words.

If a fact can't be found, say so under `uncertain`. "We found no training code" is honest. "There is no training code" needs a source.

Update `asOf` only after checking every model again.

## Review a page

The script finds the words. A person decides whether they mean what we say. About ten minutes per model.

- [ ] Open the license itself, not a summary. Does it say what **Limits** says? Did we leave out a limit that matters?
- [ ] Is it the license of **this** release? Sizes and versions often differ.
- [ ] Read three paragraphs around each quoted phrase. Is the phrase fair in context?
- [ ] Does the maker use the word we attribute to them, on a page of their own?
- [ ] Does the other reading come from someone independent? Is it about this version?
- [ ] Is "released", "partly released", "described" or "not released" right for the data and for the code?
- [ ] Would the maker's lawyer and an open-source advocate both call the first paragraph fair?
- [ ] Is anything under "What we are not sure about" settled now?

Where to look hardest:

- **Llama 4.** The other reading comes from a talk by an Open Source Initiative fellow, not a formal ruling.
- **Mistral Large 4.** We found no published critic. The other reading is our own, and its data claim comes from a PDF the script doesn't check.
- **Kimi K3.1 Pro.** The evidence on data and code is about K3, the model it was built from.
- **Nemotron 3 Ultra.** The Open Source Initiative may approve its license at any time, which would change its row.
- **DeepSeek, Qwen, Gemma and Apertus.** The other reading rests on one review site, and for DeepSeek and Apertus part of it covers an earlier version.

Anyone can suggest a change in [Open-source AI](groups.md#the-first-one), which every model page links to. When a person has reviewed a page, change `howMade` in [scripts/pages/questions.ts](../scripts/pages/questions.ts) to name them and give the date.
