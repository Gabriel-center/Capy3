# Progresso

## Retomar depois de uma pausa
1. Leia `docs/DESIGN.md`. Capy e Capy2 são só leitura; tudo vai para `main` deste repositório.
2. Skills de three.js (fora do repositório, em `~/.claude/skills`):
   ```bash
   git clone https://github.com/majidmanzarpour/threejs-game-skills /tmp/threejs-game-skills
   git -C /tmp/threejs-game-skills checkout def2d5b2525bde4cfc1a4f4be33049f7a09c60c9
   mkdir -p ~/.claude/skills && cp -r /tmp/threejs-game-skills/skills/. ~/.claude/skills/
   ```
   Alternativa: `npx skills add majidmanzarpour/threejs-game-skills --skill '*' -a claude-code -g -y`. Onde elas pedirem pressão, relógio ou derrota, vale o DESIGN.
3. Depois de mudar arquivos: `node tools.gen.mjs` (refaz `sw.js`).

## Atalhos de desenvolvimento (`?dev`)
`?dev&noded&play&jump=serra&h=18&seed=7&q=0`
- `jump=` inicio, oi, um, tres, joao, campina, mata, cerrado, pantanal, serra, lencois, farol, bento, festa, depois, tudo
- `noded` pula a dedicatória, `play` pula o título, `play=new` começa do zero, `zero` apaga o salvamento, `q` qualidade 0 a 2, `h` hora, `seed` sorte fixa
- No console: `ir(x,z)`, `hora(h)`, `pular(segundos)`, `ponto('mata')`, `passo(n)` (quadro a quadro), `lineup('poses'|'baby'|'face'|'w0'..)`, `game.*`

## Estado
Pronto e verificado jogando com um robô que usa os mesmos controles do jogador:
- Dedicatória, título com a família na margem, despertar, vó Capitu, canto, encontro, desfile, mergulho, nome do lago.
- 48 filhotes da Chuvarada (Campina, Mata, Cerrado, Pantanal, Serra, Lençóis, Ilha), seis nascentes com nome dado pelo jogador, farol, ilha, reencontro, festa, créditos.
- Depois da festa: filhotes viajantes sem fim (seis por vez, um por região), desejos e corações de cada morador, 13 obras do João, carta por dia, causos do folclore, álbum, festa de novo.
- Importação da família do Capy2 (só leitura), exportar e importar salvamento, jogar sem internet (service worker).
- Toque, teclado e mouse, controle; retrato, paisagem e 1280x800; português e inglês; três tamanhos de texto.
- Som medido em gravação: mistura equilibrada para alto-falante de celular.

Orçamento por quadro (1280x800): leve 33 a 126 chamadas e 150 a 510 mil triângulos; médio até 190 e 860 mil; alto até 350 e 1,6 milhão.

## O que não dá para conferir daqui
- Velocidade num celular de verdade (aqui o desenho é por software).
- O som com ouvido humano.
