# Design

Infinipedia is for someone who knows Wikipedia and has never heard of us. They should be able to read an article without learning anything, then notice that an article can have more than one point of view.

## The one idea

**An article has points of view, and you can switch between them.** Everyone already knows what a point of view is. Nobody knows what "following an editorial group" means, so we don't ask them to.

Wikipedia lets you switch the language of an article from a button beside its title. Points of view use the same place and work the same way.

## Words

| Say | Not |
| --- | --- |
| Point of view | Version, overlay, baseline |
| Edit | Signed version, passage, revision |
| Community | Group, editorial group |
| Add to my points of view | Follow, subscribe, install |
| Choose which opens first | Priority, default group |
| Suggest an edit | Propose, submit a proposal |
| Start a discussion | Create a thread, new topic |
| Collection | Edition, issue |
| Account, recovery key | Bitsocial key, signing identity, backup key |
| Saved | Library, watchlist |

Old words survive in the code, in file formats and in web addresses. Changing those would break links people already have.

Technical words belong inside **Technical details** or the Network part of **Settings**.

## Rules for a screen

1. **Start from Wikipedia.** Title, tabs, contents on the left, facts on the right. If Wikipedia has a place for something, use it.
2. **Wikipedia's text is plain. Anyone else's is tinted.** One tint, everywhere. It is the only decoration an article gets.
3. **One line says whose text this is.** It names the point of view and who wrote it, and links to the comparison.
4. **One question per page.** Comparing, editing and history are separate tabs, not panels around the article.
5. **Hide what a first visit doesn't need.** Text size, language and network settings are one click away.
6. **Don't explain a button. Rename it.** If a label needs a sentence beside it, the label is wrong.
7. **Always say when AI wrote something**, and whether a person checked it. This is never hidden.
8. **An address stays next to a name in a community.** Anyone can choose any name.

## Compared with Wikipedia and Grokipedia

Checked on 28 December 2026 with the article on Pluto.

| | Wikipedia | Grokipedia | Infinipedia |
| --- | --- | --- | --- |
| Beside the title | Languages | Listen, copy link, edit history | Points of view |
| Under the title | Article, Talk, Read, Edit, View history, Save | “Fact-checked by Grok” | Article, Discussion, Compare, Edit, History, Save |
| Contents | Left | Left | Left |
| Text size and color | A panel on the right | Light or dark | The settings button |
| Who wrote this | In the history | One AI model, with suggestions from signed-in readers | One line above the text |
| Seeing the other side | Read the talk page | No | One click |

**Discussion** is Wikipedia's Talk page. It shows a number only when there is something to read, and links to the discussion on Wikipedia. [Where the posts live](groups.md#discussion)

On a narrow phone the tabs take two lines in most languages. **Edit**, **History** and **Save** move to the second one together.

## While something loads

An article that is still loading already has its real title and tabs. Gray shapes hold the place of the text, so nothing jumps when it arrives. A screen reader hears "Loading" and the title instead.

The shapes come from [boneyard-js](https://github.com/0xGF/boneyard). They are measured from the article's own styles, so measure them again after changing the layout:

```sh
corepack yarn skeletons
```
