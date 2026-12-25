# Santuário das Capivaras 3: design

## The fantasy
You are a mother capybara. The **Chuvarada** (one enormous night of rain) scattered the herd,
silenced the springs and left a thick mist over the land. You hear a small cry, work out who it is,
and a line of babies ends up trusting you enough to follow you anywhere.

Tone: warm, slow, funny. Brazilian without being a postcard. No losing, no timers, no harm.

## The heart, second by second
1. **Hear.** Sing (call). Lost babies answer: a positional cry, plus a ripple at the edge of the screen for anyone playing muted.
2. **Find.** Every baby is in a *situation*: in a bush, in a log, asleep, hungry, up a rock, playing tag, on a lily pad, waiting for a goal in a football match.
3. **Meet.** Nuzzle. They have a name, a face, markings and one of twelve temperaments that changes how they behave in the parade.
4. **Lead.** The parade follows your exact trail: they jump where you jumped, slide where you slid, glide where you glided. Each extra baby adds a voice to the music.
5. **Bring home.** One at a time they dive into the lake, and the lake answers.

## How the systems feed each other
```
 rescue babies ──► family grows ──► lake rises, garden blooms, mist lifts ──► new region
      ▲                 │                                                        │
      │                 ├─► babies have wishes (fruit, a place, an outfit) ◄──┐   │
      │                 │         └─► friendship: stories, gifts, outfits     │   │
      │                 └─► João-de-barro builds (needs family + fruit) ──────┘   │
      │                           └─► residents really use what he builds         │
      └── new songs / moves ◄── spring of each region sung awake by the parade ◄──┘
```
- **Fruit** is the only currency. It grows where it belongs, so wishes and buildings send you back to places.
- **Outfits** were on the clothesline when the storm hit. They are scattered in the world, not random drops.
- **Springs** (six) need a parade to sing at them. Each one gives a line of the *Cantiga*, a new move or comfort, a travel point, and a pond you name, where later babies can live.
- **Neighbours** (animals) each have a small story and turn up at the sanctuary, and at the wedding.

- **Every arrival changes the lake for good.** Each baby makes one plant sprout by the shore; it is saved and stays. The first few get their own camera shot.
- **Requests point the way.** Tapping a notice sends the butterfly to the baby or place it is about, and the map marks today's visitor, night art, chats and notices.

## The journey
| When | What |
|---|---|
| 0:00 | Night, a lake, fireflies write the dedication. They scatter into stars, dawn breaks, title. |
| 0:02 | Wake beside a puddle that used to be a lake. Dona Capitu (your grandmother) teaches by asking for things. |
| 0:04 | First cry, first baby, first splash home. You name the lake. |
| 0:10 | Three home: the lake visibly rises. The Síndico (a duck) arrives to inform you this is now a condominium. |
| 0:15–4h | Campina → Mata → Cerrado → Pantanal → Serra → Lençóis. Each lifts its own mist, has its own light, music, fruit, neighbour, seven or so babies, a spring and a verse. |
| ~4–5h | The six verses are a love song: Capitu's Bento was carried off by the river that night. Sing it at the lighthouse at dusk and somebody answers from the sea. |
| Ending | Cross on the whale, find Bento and the last three babies, walk everybody home. **Casamento caipira** under the paper flags, lantern boats on the lake, every resident dancing. Credits over the party. |
| After | Travelling babies keep arriving and settle at the springs you woke, which grow into colonies. Album, legends, outfits, buildings, wishes. The party can be held again whenever you like. |

### Reasons to play
- **Ten minutes:** one baby, one funny scene, one splash, a lake a bit higher.
- **Tomorrow:** residents write you a letter about what they did overnight (it uses the babies you actually have) and leave a present; a new traveller is out there. Miss a week and nothing is lost.
- **Hours in:** the next mist wall you can see across the valley; the unfinished song; who Bento is.
- **Collections:** 48 babies in a sticker album, 60 outfits, 12 fruits, 24 animals, 24 places, 7 legends (*causos*).

## Moves
Walk, run, hop, swim. Belly-slide happens by itself on steep downhills. Double hop comes from the Cerrado,
the banana-leaf glide from the Serra. Three inputs only: move, hop, and one button that does whatever makes sense
(nuzzle, talk, shake a tree, rummage) and sings when nothing is near.

## Art direction
- **World:** soft faceted low-poly under strong natural light. Each region has a palette and a time of day it looks best at. Grass moves, water has depth and shore foam, distance goes blue.
- **Capybaras:** original lofted model on a skeleton. Heavy rectangular head, sleepy eyes that blink, smile, squeeze shut and cry; ears that flick; mouth that opens to sing. One mesh, one draw call. Clothes are grown from the same body surface, so they cannot sink into the fur.
- **Interface:** *literatura de cordel*. Coloured paper, black woodcut ink, white carved lines. Every icon is hand-drawn in that style. Type: Londrina Solid (a São Paulo lettering face) and Baloo 2.
- **Messages:** one small strip at a time, at the edge, never over the capybara.

## Music
One melody, the *Cantiga de voltar pra casa*, written in cordel metre (seven syllables). Every track is an arrangement of it or an answer to it:
bossa in the Campina, marimba in the Mata, viola caipira in the Cerrado, guarânia in the Pantanal, waltz in the Serra, slow reggae in the Lençóis
(Maranhão is Brazil's reggae capital), forró at the party. Layers come and go with parade size, time of day and what you are doing.
Everything is synthesised in the game.

> Chora não, meu pequenino, / que a chuvarada passou;
> cada folha guarda um pingo / do carinho que ficou.
> Segue o rio, segue o vento, / segue a luz do vaga-lume;
> quem se perde em noite escura / acha a casa no perfume.
> Se a saudade for comprida, / faz um nó e vem pra cá;
> toda gota encontra um rio, / todo rio encontra o mar.
> *E por onde você ande, / eu vou sempre te esperar.*

## Engineering
- Plain ES modules, no build step, everything in the repo. What is pushed is what runs. A service worker makes it work offline.
- One baked height/biome/water grid is the single source of truth for physics, rendering, planting and the map.
- Water never z-fights: its shader reads terrain depth from the same grid and fades to nothing at the shore.
- Parade positions come from a recorded trail plus a hard separation step, so babies cannot overlap.
- The camera is tested against the terrain along its whole arm.
- Three quality levels plus automatic resolution. Budget on phone: about 150 draw calls and 300k triangles.
