# showcase.json

For a project from Platformer, Top-Down or Sites, `shots`, `site`, `controls` and `video` can be missing: they come from the project.

One file describes the whole showcase. Only `name` and `shots` are needed.

```json
{
  "name": "The village bell",
  "tagline": "A village without its bell, a dark cave and a Bat King.",
  "about": "The bats took the bell. Talk to the villagers and get it back.",
  "features": ["Village: people to talk to", "Cave: blocks to push and a boss"],
  "controls": [["Arrows", "walk"], ["Space", "talk and attack"]],
  "links": { "play": "https://…", "download": "https://…", "code": "https://github.com/…" },
  "tags": ["game", "web"], "people": ["github-name"], "license": "MIT",
  "languages": ["en"],
  "color": "#a51d8f",
  "site": ".",
  "shots": [
    { "name": "village", "do": ["press Enter", "wait 400", "hold ArrowUp 0.5"], "text": "Talk to everyone" },
    { "name": "cave", "image": "pictures/cave.png" }
  ],
  "cover": { "layout": "split", "font": "poster", "tagline": true },
  "video": { "do": ["press Enter", "hold ArrowRight 2", "press Space"], "from": 1 }
}
```

- **Two languages:** `"languages": ["pt", "en"]`, and any text can be `{ "pt": "…", "en": "…" }`. The first one is the main one.
- **`site`:** a folder with an `index.html`, an address, `{ "build": "npm run build", "folder": "dist" }` or `{ "start": "npm run dev", "url": "http://localhost:5173" }`. It isn't needed when every shot has an `image`.
- **`color`:** taken from the first picture when it is missing.

## shots

Each one has either `do` (steps to play) or `image` (a file, for games that don't run in a browser). Also:

- `text`: the caption, shown in the video and in the texts.
- `size`: `computer` (1280×720, the normal one), `phone`, `tablet` or `[width, height]`. `size` at the top changes all of them.
- `of`: a CSS selector, to photograph only that part.
- `focus`: `[x, y, zoom]`, the point that must stay visible when the picture is cropped. `[0.5, 0.5, 1]` is the middle.

## Steps

Each starts on a clean page. A thing is the text people see, the name of a field, or CSS (`#id`, `.class`).

| | |
|---|---|
| `press Enter` | press a key once |
| `hold ArrowRight 1.5` `hold ArrowRight+Space 0.4` | keep keys down, in seconds |
| `click Play` `double X` `hover X` | |
| `type Name = Ana` `choose Size = Big` `check X` `uncheck X` | |
| `drag A -> B` `drag A by 80 0` | |
| `see Level 1` `gone Loading` | wait until it is there, or gone |
| `wait 500` | milliseconds |
| `open /en/` `reload` `dark` `light` | |
| `js game.level = 3` | run something in the page, to jump to a place that is far away |

## cover

- `layout`: `split` (two or three pictures cut at an angle), `single`, `wall` (all of them, tilted), `window` or `phone`.
- `font`: `poster`, `shop`, `pixel`, `round` or `clean`.
- `shots`: names, in order. `title: false` leaves the name out, and `tagline: true` adds the sentence.
- `sizes`: `itch` (630×500), `social` (1280×640), `page` (1200×900), `square` (1080×1080), `wide` (1280×720). All of them when it is missing.

## video

With `do`, the game is recorded while it is played, and `from` is the number of steps to leave out at the beginning. Without it, the video is made from the pictures. `shots` adds pictures after the recording, `seconds` sets the length (2 to 60), `title: false` leaves out the opening and the end. `"video": false` makes no video and no GIF.

## Without writing it

Give the folder of a project made with [Platformer](https://github.com/goncalo-floro/easytp-platformer), [Top-Down](https://github.com/goncalo-floro/easytp-topdown), [Novel](https://github.com/goncalo-floro/easytp-novel) or [Sites](https://github.com/goncalo-floro/easytp-sites) instead of the file, and it is written for you. A file that is already there is never changed. `showcase site showcase.json` goes the other way: it writes a `site.json` for Sites.
