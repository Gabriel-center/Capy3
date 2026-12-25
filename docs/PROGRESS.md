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
Quatro rodadas de crítico independente feitas e consertadas. Nas duas últimas entraram:
- Subir em pedra: o filhote lá em cima não empurra mais a mãe no ar, ela se puxa pela beirada, o botão aparece de mais longe.
- Câmera: não afunda mais em duna ou paredão (margem gradual, gira sozinha para o lado aberto, o alvo do desfile nunca entra na ladeira).
- Conversas: câmera escolhe o lado sem árvore, banco nem filhote na frente; o desfile dá a volta e assiste do fundo. Dona Maré mora agora na areia plana (148, 351).
- Nascentes: o coro escolhe o trecho livre da margem e aparece inteiro nas seis. Neblinas abrem sobre o marco de cada região.
- Farol, baleia, reencontro, guarda-roupa e retrato enquadrados em pé. Mar sem fresta, boca dos rios secos sem corte reto.
- Palmeiras simples de longe, mar escondido quando não aparece: Mata 297 mil para 235 mil triângulos na qualidade baixa.

Conferido: jogo no ar em gabriel-center.github.io/Capy3 (arquivos iguais aos do repositório, abre, dedicação, título, jogo novo), sem internet, salvar e recarregar, importar do Capy2, seis nascentes, reencontro, casamento, manhã seguinte.

Rodada seguinte (depois da quinta crítica):
- Achar um filhote: a câmera mostra as duas carinhas de perfil, sempre inteiras. Chegar em casa: câmera boiando no lago, a mãe na margem olhando o mergulho.
- Conversas: tocar em qualquer canto continua. Avisos e nomes de lugar esperam a cena acabar. A dica de andar fica até a mãe andar.
- Anoitecer: parada na beira, os filhotes vêm se aninhar nela e dormem; a fogueira ganhou chama em camadas e ouvintes.
- Nado mais fundo com espuma e rastro; brilho do sol na água não vira mais mancha branca; bandeirinhas com fio; poste com colisão.
- Chão de perto com conchas, pedrinhas, folhas e tufos. Areia dos Lençóis quente, inclusive na sombra.
- Mapa com neblina de borda macia e nomes que não cortam; título com botões alinhados; retrato aparece revelado ao guardar.
- Pedido do jogador: câmera reta (sem viés para mostrar o desfile; a mãe fica no meio e empurrar pra frente é ir reto).
- Pedido do jogador: marcas no mapa (`src/game/marcas.js`): tocar finca uma bandeirinha, até oito, com luz no céu, seta e distância; qualquer lugar conhecido pode ser seguido. Salvo em `S.marcas` e `S.segue`.
- Pedido do jogador: com a nascente acordada, cantar em qualquer canto da região faz o filhote perdido mais perto responder.
- Custo por quadro continua cerca de 10% menor que antes do polimento (qualidade leve, desenho por software).

Falta:
- Celular de verdade (velocidade, som, vibração): só o jogador pode dizer.
- Qualidade média passa de 300 mil triângulos na Mata (até 400 mil) e na Serra; o jogo baixa sozinho para a leve se o aparelho não der conta.
- Mato alto às vezes cobre os pés de quem conversa.

### Sexta rodada do crítico: closes que falhavam
- **Palco** (`uPalco`, `PALCO_GLSL` em `env.js`): em conversa e encontro, plantas, bancos e capim que ficam entre a lente e os rostos somem por inteiro e o capim ao redor abaixa. Toda cena com rostos passa `palco: [a, b]` no `shot`.
- Encontro: na vitória-régia a mãe para a 2,5 m; do tronco o filhote sai engatinhando pela boca; o desfile vira plateia ao fundo; no celular deitado o cartão fica ao lado dos rostos.
- Causo na fogueira: quem conta senta junto do fogo com a mãe e os filhotes; perto do fogo o botão é sempre o do causo.
- Nascente: começa coladinho no coro e se afasta; letra sobre uma sombra macia. Casamento em pé: o casal aparece de cima da roda.
- Chegada em casa: o filhote boia olhando para nós 2,4 s antes de sair nadando.
- HUD: o cesto mostra só a fruta que mudou; aviso e nome de lugar não se empilham; no celular deitado o aviso não cobre o objetivo e o mapa ocupa a tela toda.

### Sétima rodada do crítico
- Lagoas dos Lençóis e do Pantanal que acabavam em linha reta na areia ganharam margem (cordão de areia no `bake` de `terrain.js`).
- Encontro: a mãe e o filhote sempre no mesmo degrau (procura o lugar mais plano em volta), e a câmera mira onde eles estão de fato.
- Bento: filhote solto não fica mais entre a lente e a conversa; no reencontro e nos votos a mãe assiste de lado, não entre os dois narizes. Nome de lugar espera a cena acabar.
- Farol: família sempre no quadro e a letra no céu. Letra só com contorno, sem mancha.
- Seguidor colado na lente some em vez de tapar a mãe; nomes não se empilham; a barraca da Beira do Mundo saiu do mar; álbum com sombrinha enquanto a foto chega.
- Ipê, Maresia e Siri conferidos: aparecem quando a história permite.

### Oitava rodada do crítico
- Foz dos rios no lago: cada quadrado de água tem um dono só, a divisa usa a mesma altura e o rio ganha a cor e o reflexo do lago ao chegar (`water.js`, `terrain.js`).
- Árvore perto da lente ou na frente da mãe some inteira, nunca pela metade (`vI` em `flora.js`: `USE_INSTANCING` não existe no fragmento).
- Pedras da Cachoeira do Perdão agora são sólidas; colunas das mesas do Cerrado descem até o ponto mais baixo do barranco.
- Depois da festa sempre há um próximo passo na tela: o mural e, depois dele, o choro mais perto. Causos ainda não ouvidos dizem onde ouvir.
- Mapa: abre onde você está; nome de região encosta na borda em vez de sair cortado e desvia dos botões.
- Ave grande colada na lente some; no encontro sobre a água os filhotes do desfile vão para trás.

### Nona rodada do crítico
- Enfeites no toque: o botão de pegar aparece ao mudar as coisas de lugar; com enfeite na mão a câmera olha mais de cima e a barra desce (`mao` em `camera.js`, `arruma`/`pondo` no CSS).
- Juca tem só dois olhos, com pálpebra, e dorme de olho fechado (`lid` em `animals.js`).
- Cartas: mais textos por acontecimento, sem repetir enquanto houver texto novo. A carta de Natal entrega manga.
- Avisos se encaixam entre os cartões e os botões em qualquer tamanho; no celular pequeno deitado vão para o pé da tela (`desce` em `ui.js`).
- Postes, placas e raízes da Mãe da Mata somem inteiros quando tapam a mãe (atributo `raiz` em `geo.js`/`flora.js`); o tronco dela é parede para a câmera.
- Arte rente ao chão abre o capim (`uLimpo`) e segue a ladeira. A câmera dá um passo de lado quando o filhote some atrás da mãe.
- Mural com botão em cada pedido; oficina do João com desenho de cada obra; Bento mora longe da caixa de correio.
- Fica: copa grande pode tapar o desfile por um instante (só some quando tapa a mãe).

### Décima rodada do crítico (nota: visual 8,5; menus 8,5; clareza 8,5; charme 9,5; nada impede o jogo)
- Enfeite na pata também vai para o save (`D().mao`): fechar o jogo no meio não perde nada, nem o texto da placa.
- Casa da vó, observatório e tronco da Mãe da Mata são parede para a câmera (`muros` em `flora.js`), e o alvo da câmera não entra neles.
- Raízes da Mãe da Mata em dois lances, que descem até o chão.
- O Síndico vem em pessoa promover o lago, onde quer que a mãe esteja.
- Mapa, álbum e menu somem enquanto se carrega enfeite; ondas do choro não cobrem esses botões; ícone de mover; pedidos em linha inteira no celular; "Pronto" já em foco no controle; textos sem gênero errado; fresta da cachoeira da Serra tapada.
- Fica: copa grande e crista de duna podem tapar o desfile por um instante.
