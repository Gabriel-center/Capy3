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

Orçamento por quadro no celular em pé (390x780): leve até 140 chamadas e 75 a 300 mil triângulos; médio até 195 chamadas e 160 a 560 mil.

Celular primeiro (o dono do jogo joga no telefone):
- `gfx.aquece()` compila tudo e sobe tudo para a placa atrás da tela de carregar; `gfx.mede()` mede o aparelho e escolhe qualidade, resolução e 60 ou 30 quadros regulares; `gfx.adapt()` corrige durante o jogo.
- Árvore longe usa versão simplificada (`rala` em `src/geo.js`, ou `f` da espécie); águas grandes vão em ladrilhos; sombra em quadros alternados.
- Retratos (`src/ui/figs.js`) são lidos da placa sem parar o jogo; o mapa é pintado aos poucos (`pintaMapa`).
- Som: instrumentos sintetizados num worker (`src/audio/forja.js`), música agendada com folga, volta sozinha se o navegador pausar (`src/audio/synth.js`).
- Um erro num sistema não para os outros (`segura` em `src/main.js`).

Salvamento: `santuario-das-capivaras-3` no navegador do jogador; nunca mudar a chave nem `v:3` sem migração. Começar de novo guarda a família atual em `santuario-das-capivaras-3.anterior` (Pausa, Salvamento, Família anterior).

## O que não dá para conferir daqui
- Velocidade num celular de verdade (aqui o desenho é por software).
- O som com ouvido humano.

## Parado aqui (retomar por este ponto)
Duas rodadas do crítico independente foram feitas e consertadas. Na segunda entraram: cantar acorda a nascente, objetivo que encolhe em vez de sumir (toque reabre e chama a borboleta), seta sobre o próximo passo até o terceiro resgate, avisos sempre abaixo dos cartões, conversas de perfil no celular em pé, desfile inteiro na tela em pé, uma planta por filhote em volta do lago (`S.cant`), mural que mostra o caminho de cada pedido, mapa com o que acontece hoje, flores por região, noite mais azul, espuma sem retângulos.

Conferido em tela: reencontro e casamento no celular, folclore, texto enorme em pé e deitado, enfeites por toque e controle, salvar e recarregar, sem internet, importar do Capy2.

Falta:
- Celular de verdade (velocidade, som, vibração): só o jogador pode dizer.
- Qualidade média passa de 300 mil triângulos na Mata e na Serra; a baixa fica dentro.
- Golas de cachecol um pouco soltas de perto; cupim na frente do Seu Duzentos em alguns ângulos.
- Conferir o jogo no ar em gabriel-center.github.io/Capy3.
