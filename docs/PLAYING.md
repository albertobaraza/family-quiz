# Guía de juego

Cómo llevar una noche de concurso y qué hacer cuando algo falla. Para empezar deprisa, mira el [README](../README.md).

## Arrancar

```bash
./scripts/run.sh prod     # el concurso, tal como se juega
./scripts/run.sh          # el servidor de desarrollo: se reinicia al cambiar su código y recarga las páginas al cambiar public/
```

Se abre <http://localhost:8091>; los móviles entran con el QR de la sala de espera. Ctrl+C lo para.

## Durante la partida

- **Anfitrión:** es un ajuste de la aplicación, no de la partida. «Anfitrión», arriba a la derecha en la pantalla de inicio, enseña
  su QR; se esconde solo cuando ese móvil se conecta, y ese móvil sigue siendo el anfitrión en todas las partidas, incluso después
  de reiniciar. Conéctalo desde el navegador de siempre, no desde una pestaña privada, y no entres con él a jugar: dejaría de ser
  el anfitrión (con M sale un QR nuevo). Desde ese móvil se crean las salas y se lleva toda la partida, con todo lo que puede hacer
  el PC; las respuestas se pueden enseñar todas a la vez o de una en una, y al acabar el tiempo la buena espera al anfitrión. En el
  mismo panel se puede elegir la voz en off en lugar de un anfitrión. Durante la partida, M enseña el QR.
- **Preguntas:** cada partida usa un solo banco, el de la familia o el general, en las dos rondas.
- **Teclas en el PC:** espacio, siguiente; U, otra respuesta; R, el resto de las respuestas o repetir un recuerdo; P, pausa; X, anular
  la pregunta; V, voz; 1/2/3, comodines; N, el concursante no va a jugar; B, sonido; F, pantalla completa. Los controles se esconden
  hasta que se mueve el ratón.
- **Terminar una partida a medias:** «Terminar partida», en el PC o en el móvil del anfitrión, pulsado dos veces, lleva a todos al
  menú. Si ha sido un error, «Recuperar la última partida», en la pantalla de inicio, la devuelve en pausa y con sus puntos,
  mientras no se cree otra sala ni se reinicie el programa.
- **La noche del concurso:** la tele como pantalla y como salida de sonido, y una sola pestaña de <http://localhost:8091>. Volver a
  ejecutar `prod` abre otra: cierra la antigua (si no, hablan las dos) o ejecuta `NO_BROWSER=1 ./scripts/run.sh prod`. Deja el
  terminal abierto; `review` y `dev` paran la partida mientras funcionan.

## Si algo falla

- **Alguien ha cerrado el juego en su móvil:** pon la pausa (P). La tele enseña el QR y quién está sin conexión; al escanearlo, toca su
  nombre y vuelve con sus puntos.
- **Un móvil vuelve y su nombre está ocupado** porque el anterior sigue conectado (otro navegador, una pestaña privada, otro móvil): libera el nombre, en el móvil del
  anfitrión, en «Más», con dos toques, o en la sala de espera del PC con Mayús+clic, y vuelve a elegirlo; los puntos se conservan.
- **El programa se para o el PC se reinicia:** ejecuta otra vez `./scripts/run.sh prod`. La partida sigue donde estaba, en pausa (con P
  continúa), y los móviles vuelven solos.
- **Los móviles no cargan la página:** tienen que estar en la misma wifi, no en una red de invitados. Si la dirección que sale junto al
  QR no es la de este PC, indícala: `LAN_IP=192.168.1.20 ./scripts/run.sh prod`.
- **Un puerto está ocupado:** pon `PHONE_PORT` o `SCREEN_PORT` en `.env`.

## Cómo funciona

Un solo servidor de Node lleva la partida y lo decide todo: el estado, el reloj, los puntos y quién puede responder. La página de la
tele y las de los móviles solo muestran lo que les envía por un WebSocket. Escucha en dos puertos: el de la tele (8091), accesible
solo desde este PC, lleva la partida y enseña las fotos de la familia; el de los móviles (8090) es el único al que llega la wifi.

Las preguntas son filas de dos archivos CSV, que se leen al arrancar: `content/general.csv`, que está en el repo, y
`data/family.csv`, que no. Cada paso de la partida se guarda en SQLite (`data/games.db`), así que tras un reinicio sigue donde estaba.
