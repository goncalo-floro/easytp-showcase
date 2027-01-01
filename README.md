# Montra

Uma ferramenta para o [Easy Templates](https://github.com/goncalo-floro/easy_templates) que prepara tudo o que é preciso para mostrar um jogo ou um site: capas, vídeo, GIF e textos.

### [▶ Abrir a Montra](https://goncalo-floro.github.io/easytp-showcase/) · [Instalar no Claude](https://claude.ai/customize/plugins/id/c15ddbcb-fd3a-4919-8993-a1ba0aa5ac3c%40anthropic-plugin-directory?via=directory)

![A interface, com uma capa feita de três imagens de um jogo](demo/interface.png)

## O que sai

- **Capas** com o tamanho certo para o itch.io, o GitHub, o Build By Us e publicações quadradas.
- **Um vídeo e um GIF**, com o nome no início, as legendas e a ligação no fim.
- **Os textos**, escritos uma vez e prontos no formato de cada sítio: a página do itch.io, o README, a página do Build By Us e uma publicação curta. Em português, em inglês ou nas duas.

Cada coisa vem na pasta do sítio para onde vai.

![Quatro capas do mesmo jogo, com arranjos diferentes](demo/capas.png)

## Duas maneiras de usar

- **Na interface:** escolhes as imagens, arrastas para acertar cada uma, e exportas. As imagens não saem do teu computador.
- **Num comando:** se o jogo ou o site abre no browser, nem precisas de tirar as imagens. Dizes que teclas carregar, e ele joga, tira-as e grava o vídeo.

```bash
easytp install showcase
easytp showcase                                  # abre a interface
easytp help showcase                  # os comandos todos

npx github:goncalo-floro/easytp-showcase example # escreve um showcase.json para começares
npx github:goncalo-floro/easytp-showcase make    # faz tudo
```

O comando precisa do [Node](https://nodejs.org). O browser instala-se sozinho na primeira vez, e o vídeo sai em `.mp4` se tiveres o [FFmpeg](https://ffmpeg.org/download.html), ou em `.webm` se não tiveres.

## Com as outras ferramentas

- **Fizeste uma história na [Novela](https://github.com/goncalo-floro/easytp-novel)?** Dá-lhe o `story.json` ou a pasta: `easytp showcase all story.json`. Lê-se sozinha para o vídeo, sem contar o fim.
- **Fizeste o jogo no [Platformer](https://github.com/goncalo-floro/easytp-platformer) ou no [Top-Down](https://github.com/goncalo-floro/easytp-topdown)?** No Exportar de lá, "Fazer capas e vídeo" traz as imagens para aqui.
- **Queres um site?** No Exportar daqui, "Fazer um site com isto" abre o [Sites](https://github.com/goncalo-floro/easytp-sites) com os textos e as imagens no lugar.
- **No comando:** `showcase all PASTA` percebe sozinho um projeto do Platformer, do Top-Down ou do Sites. Faz as imagens, as capas, um vídeo do jogo a jogar-se sozinho e um site com o jogo lá dentro, e no fim corre os testes.

## Para uma IA

Um ficheiro curto descreve a montra toda. Está no [FORMAT.md](FORMAT.md).

<details>
<summary>Para quem mexe na ferramenta</summary>

- `ui/core.js` são os textos e o que pode estar mal, `ui/cover.js` desenha as capas, `ui/film.js` o vídeo e `ui/gif.js` o GIF. São iguais na interface e no comando, que os corre numa página do browser.
- `cli/play.mjs` joga os passos e tira as imagens. `cli/make.mjs` faz os ficheiros.
- Quem procura as coisas numa página vem da ferramenta [Testes](https://github.com/goncalo-floro/easytp-tests), com `node making/tests.mjs`.
- `node tests/command.mjs` testa o comando num jogo pequeno. `sh tests/own.sh` testa a interface com a ferramenta Testes, numa pasta ao lado desta.
- Letras: Albert Sans, Bowlby One, Caprasimo, Fredoka e Pixelify Sans, todas [livres](ui/fonts/OFL.txt).

</details>
