This tool makes everything needed to show a finished game or website: screenshots taken while it is really played, covers in the right sizes, a video, a GIF, and the texts for itch.io, a README, Build By Us and social media. Don't write screenshot scripts, don't crop pictures by hand and don't read the tool's code.

## A project from Platformer, Top-Down, Novel or Sites

Is it a game or website made with Platformer, Top-Down, Novel or Sites, or do you still have to make it? Then skip the next part, and FORMAT.md too. One command does the whole job:

`TOOL all GAME texts.json`

`GAME` is the project's folder, or the `game.json` (Top-Down), `recipe.json` (Platformer) or `story.json` (Novel) that you wrote, and then the game is made first. It takes the pictures, makes the covers, films the game being played, writes the texts, makes a website with the game inside it and a play button, and runs the tests of both. It ends with `OK` for each one. That is the check: don't write tests, players or websites yourself. Look at one picture at the end, `showcase/covers/page.png`.

`texts.json` has only what the project doesn't say. Every part is optional:

```json
{ "languages": ["pt", "en"],
  "tagline": { "pt": "…", "en": "One sentence." }, "about": { "pt": "…", "en": "The story, in one or two paragraphs." },
  "features": [{ "pt": "…", "en": "Cave: blocks to push" }], "controls": [["E", { "pt": "falar", "en": "talk" }]],
  "shots": [{ "name": "village", "text": { "pt": "…", "en": "The village" } }] }
```

`languages` can be `pt`, `en` or both, and with only one the texts are plain. In `shots`, a `name` that is the same as a room or a chapter is photographed without saying how. Without `controls` and `shots` the project's own are used. Every other field of FORMAT.md also works here.

Everything goes to the project's `showcase/` folder: the website is `showcase/site/`, and its game is in `play/` or `jogar/`. Run the same command again after a change to any of those files. An existing website keeps its pages, and gets the new game and pictures.

## Any other game or website

1. Find out how the project starts and what its keys are, from its README or its data. Don't open its whole code.
2. Write a `showcase.json` in the project's folder. The format is in FORMAT.md, and it is short.
3. `TOOL shots showcase.json` takes only the pictures and prints where they are. Look at them once. When a step fails, the message says which one and what was on the page.
4. `TOOL make showcase.json` makes everything in `showcase/`, in some seconds. Look at `covers/page.png` once, and change `layout`, `shots` or `focus` if something important is hidden.
5. Say in one or two sentences what is in the folder. Don't publish or upload anything unless you were asked to.

## What makes it good

- **Three or four pictures**, each showing a different thing. The first is the most beautiful one.
- Wait for messages and menus to go away before a picture: they hide the game.
- `video.do` should show the game being played, for 6 to 12 seconds. `from` skips the first steps, like closing the menu.
- Write the texts for someone who has never seen it. Say only what is true.

People who prefer the mouse have an interface: the README at https://github.com/goncalo-floro/easytp-showcase links to it.
