# showcase.json

Um ficheiro descreve a montra toda. Só o `name` e os `shots` são precisos.

Num projeto do Platformer, do Top-Down ou do Sites podem faltar `shots`, `site`, `controls` e `video`: vêm do projeto. O caminho mais curto é `all JOGO textos.json`, em que o `textos.json` só traz o que o projeto não diz: `languages`, `tagline`, `about` e `features`.

```json
{
  "name": "O sino da aldeia",
  "tagline": "Uma aldeia sem sino, uma gruta escura e um Rei Morcego.",
  "about": "Os morcegos levaram o sino. Fala com as pessoas e vai buscá-lo.",
  "features": ["Aldeia: pessoas com quem falar", "Gruta: blocos para empurrar e um chefe"],
  "controls": [["Setas", "andar"], ["Espaço", "falar e atacar"]],
  "links": { "play": "https://…", "download": "https://…", "code": "https://github.com/…" },
  "tags": ["jogo", "web"], "people": ["nome-no-github"], "license": "MIT",
  "languages": ["pt"],
  "color": "#a51d8f",
  "site": ".",
  "shots": [
    { "name": "aldeia", "do": ["press Enter", "wait 400", "hold ArrowUp 0.5"], "text": "Fala com toda a gente" },
    { "name": "gruta", "image": "imagens/gruta.png" }
  ],
  "cover": { "layout": "split", "font": "poster", "tagline": true },
  "video": { "do": ["press Enter", "hold ArrowRight 2", "press Space"], "from": 1 }
}
```

- **Duas línguas:** `"languages": ["pt", "en"]`, e qualquer texto pode ser `{ "pt": "…", "en": "…" }`. A primeira é a principal.
- **`site`:** uma pasta com um `index.html`, um endereço, `{ "build": "npm run build", "folder": "dist" }` ou `{ "start": "npm run dev", "url": "http://localhost:5173" }`. Não é preciso quando todos os shots têm `image`.
- **`color`:** se faltar, vem da primeira imagem.

## shots

Cada um tem `do` (passos para jogar) ou `image` (um ficheiro, para jogos que não abrem no browser). E ainda:

- `text`: a legenda, que aparece no vídeo e nos textos.
- `size`: `computer` (1280×720, o normal), `phone`, `tablet` ou `[largura, altura]`. Um `size` cá fora muda todos.
- `of`: um seletor CSS, para fotografar só essa parte.
- `focus`: `[x, y, zoom]`, o ponto que tem de se ver quando a imagem é cortada. `[0.5, 0.5, 1]` é o meio.

## Passos

Cada um começa numa página limpa. Uma coisa é o texto que se vê, o nome de um campo, ou CSS (`#id`, `.classe`).

| | |
|---|---|
| `press Enter` | carregar numa tecla |
| `hold ArrowRight 1.5` `hold ArrowRight+Space 0.4` | manter teclas em baixo, em segundos |
| `click Jogar` `double X` `hover X` | |
| `type Nome = Ana` `choose Tamanho = Grande` `check X` `uncheck X` | |
| `drag A -> B` `drag A by 80 0` | |
| `see Nível 1` `gone A carregar` | esperar que apareça, ou que desapareça |
| `wait 500` | milissegundos |
| `open /en/` `reload` `dark` `light` | |
| `js game.level = 3` | correr código na página, para saltar para um sítio que está longe |

## cover

- `layout`: `split` (duas ou três imagens cortadas na diagonal), `single`, `wall` (todas, inclinadas), `window` ou `phone`.
- `font`: `poster`, `shop`, `pixel`, `round` ou `clean`.
- `shots`: nomes, por ordem. `title: false` tira o nome, e `tagline: true` junta a frase.
- `sizes`: `itch` (630×500), `social` (1280×640), `page` (1200×900), `square` (1080×1080), `wide` (1280×720). Se faltar, faz todas.

## video

Com `do`, grava o jogo a ser jogado, e `from` é o número de passos a deixar de fora no início. Sem ele, o vídeo faz-se com as imagens. `shots` junta imagens depois da gravação, `seconds` diz a duração (2 a 60), e `title: false` tira a abertura e o fim. `"video": false` não faz vídeo nem GIF.

## Sem o escrever

Em vez do ficheiro, dá a pasta de um projeto feito com o [Platformer](https://github.com/goncalo-floro/easytp-platformer), o [Top-Down](https://github.com/goncalo-floro/easytp-topdown), a [Novela](https://github.com/goncalo-floro/easytp-novel) ou o [Sites](https://github.com/goncalo-floro/easytp-sites), e ele é escrito por ti. Um ficheiro que já lá esteja nunca é mudado.
