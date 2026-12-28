# AI-assisted editions

How a small group could keep hundreds of articles useful with an AI writer, without publishing slop. The labels and the source checker work today. The writer itself is a design.

## What we won't do

Publish millions of generated articles. Grokipedia has shown that it's possible. The scarce thing is a person willing to say "I read the source and this is right".

## The rules

1. **A person is responsible.** An edition names one, along with the model it uses and the instructions it gives.
2. **AI never publishes.** Its drafts go to the group's queue like anyone else's, and an editor approves each one.
3. **Every claim points to words.** A draft gives the source's address and the exact phrase it relies on. No phrase, no draft.
4. **Small changes.** One paragraph, with a reason. An editor can check that in two minutes. Nobody checks an article.
5. **The pace follows the reviewers.** If twenty drafts are waiting, the writer stops.

Rule 5 is the one that stops slop. The number of people reading sets the limit, not the number of tokens.

## Labels (work now)

Everyone who signs a new version answers one question, **Did AI write any of this?**

| Answer | Readers see |
| --- | --- |
| No, I wrote it | The writer says no AI was used. |
| Yes, and I checked it against the source | The writer says AI helped and that they checked it against the source. |
| Yes, and nobody has checked it yet | AI draft. The writer says nobody has checked it yet. |

The answer is part of what they sign. It's their statement, and we can't verify it. Software that claims to detect AI text is wrong too often to accuse anyone. What we can do is keep the statement attached to their key. Versions signed before this question existed carry no label.

## Checking sources

| Question | Who can answer |
| --- | --- |
| Is the page still there? | A script |
| Is the quoted phrase in it? | A script. [Ours](../scripts/check-sources.ts) does this for our own pages. |
| Does the phrase support the claim? | A person |
| Is the source any good? | A person |

Never show a green tick for the first two. The pages say "Passage found in this source on 28 December 2026", which is all we know.

## Starting an edition with an AI writer (next)

The first version should be a script the group runs on its own computer with its own model key. No service from us.

1. The group writes `edition.json`: responsible person, model, instructions, article titles and the sources it accepts.
2. The script reads one paragraph and the allowed sources, and asks the model for a rewrite with a quoted phrase.
3. It fetches the source and drops the draft if the phrase isn't there.
4. It signs the draft as "nobody has checked it yet" with the writer's own key and sends it to the group's queue.
5. An editor reads the source, then approves or rejects.

Build it after a group exists that wants it. Good first job: watch the licenses of twenty AI models and propose a change when one moves. The work is dull, the sources are short and a mistake is easy to see.

Later, a group without a computer to spare could choose a hosted writer from a [list of providers](providers.md).

## How we would know it went wrong

- Editors approve in seconds. Show the time between opening and approving to the group.
- Nearly everything is approved. Good groups reject things.
- Readers of an edition stop opening sources.
- The queue only ever grows.
