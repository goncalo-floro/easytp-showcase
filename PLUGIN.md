This tool makes everything needed to show a finished game or website: screenshots taken while it is really played, covers in the right sizes, a video, a GIF, and the texts for itch.io, a README, Build By Us and social media. Don't write screenshot scripts, don't crop pictures by hand and don't read the tool's code.

## Steps

1. Find out how the project starts and what its keys are, from its README or its data. Don't open its whole code.
2. Write a `showcase.json` in the project's folder. The format is in FORMAT.md, and it is short.
3. `TOOL shots showcase.json` takes only the pictures and prints where they are. Look at them once. When a step fails, the message says which one and what was on the page.
4. `TOOL make showcase.json` makes everything in `showcase/`, in some seconds. Look at `covers/page.png` once, and change `layout`, `shots` or `focus` if something important is hidden.
5. Say in one or two sentences what is in the folder. Don't publish or upload anything unless you were asked to.

## Projects from the other tools

Is it a project made with Platformer, Top-Down or Sites? Then skip steps 1 to 3 and run `TOOL make FOLDER`. It recognizes the project, writes the `showcase.json` with the name, the rooms, levels or pages to photograph, and makes everything. Afterwards add `tagline`, `about` and `features` to that file, which only you and the person know, and run it again.

For a website about the project, `TOOL site showcase.json` writes a `site.json` with these texts and pictures, ready for the Sites plugin.

## What makes it good

- **Three or four pictures**, each showing a different thing. The first is the most beautiful one.
- Wait for messages and menus to go away before a picture: they hide the game.
- `video.do` should show the game being played, for 6 to 12 seconds. `from` skips the first steps, like closing the menu.
- Write the texts for someone who has never seen it. Say only what is true.

People who prefer the mouse have an interface: the README at https://github.com/goncalo-floro/easytp-showcase links to it.
