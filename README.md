<p align="center">
  <img src="docs/images/hero.webp" alt="Family Quiz: una pregunta en la tele, el móvil del anfitrión a la izquierda y el de una jugadora a la derecha" width="100%">
</p>

<p align="center">
  <a href="https://github.com/albertobaraza/family-quiz/actions/workflows/test.yml"><img src="https://github.com/albertobaraza/family-quiz/actions/workflows/test.yml/badge.svg?branch=main" alt="Pruebas"></a>
  <a href="https://github.com/albertobaraza/family-quiz/releases"><img src="https://img.shields.io/github/v/release/albertobaraza/family-quiz?label=versi%C3%B3n&color=f2c14e" alt="Última versión"></a>
  <img src="https://img.shields.io/badge/funciona%20con-Docker-2563d9" alt="Funciona con Docker">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-8d9db5" alt="Licencia MIT"></a>
</p>

**Convierte el salón en un concurso de la tele.** El PC pone el juego en la televisión, cada uno escanea un QR y responde desde su
móvil. Sin instalar ninguna aplicación, sin cuentas y sin salir de la wifi de casa.

[**Empezar a jugar**](#empezar-a-jugar) · [Guía de juego](docs/PLAYING.md) · [Tus propias preguntas](docs/QUESTIONS.md) · [Contribuir](CONTRIBUTING.md)

## Una noche en dos rondas

**Primero, todos contra todos.** Escanea, elige tu nombre y responde antes de que se acabe el tiempo. El podio decide quién sigue.

| La sala de espera | El podio |
| :---: | :---: |
| <img src="docs/images/waiting-room.webp" alt="La sala de espera en la tele: un QR, un código y los jugadores que ya han entrado"> | <img src="docs/images/podium.webp" alt="El podio, con los tres mejores y los puntos de todos"> |

**Después, a solas ante la pregunta.** Los tres mejores suben, de uno en uno, una escalera de diez preguntas con tres comodines. Al
primer fallo, se acaba. Los demás son el público, y votan desde el móvil cuando les piden ayuda.

| La escalera | El ganador |
| :---: | :---: |
| <img src="docs/images/ladder.webp" alt="Una pregunta de la escalera en la tele, con el voto del público bajo las respuestas"> | <img src="docs/images/winner.webp" alt="El nombre de la ganadora entre luces, con el premio"> |

También se puede jugar solo una de las dos rondas.

## Cada móvil tiene su papel

<p align="center">
  <img src="docs/images/phones.webp" alt="Cuatro móviles: elegir el nombre, responder, votar para ayudar a una concursante y presentar el concurso" width="100%">
</p>

Un móvil puede ser el del **anfitrión**: lee las preguntas, descubre las respuestas y lleva todo el concurso deslizando el dedo. Si
nadie quiere presentar, puede hacerlo una [voz en off](docs/QUESTIONS.md#reviewing-and-adding-questions), después de crear sus audios con `./scripts/run.sh voice`.

## Hazlo de tu familia

<img src="docs/images/photo-question.webp" alt="Una pregunta con foto en la tele" width="440" align="right">

Trae 120 preguntas generales, de los años 60 a los 2010. Las mejores son las tuyas: añade preguntas con **fotos, vídeos y
canciones**, y enseña el recuerdo que hay detrás de cada respuesta.

Tus preguntas y tus fotos están en una carpeta que git ignora, y solo se ven dentro de casa.

[Cómo añadir tus preguntas →](docs/QUESTIONS.md)

<br clear="both">

## Empezar a jugar

Necesitas un PC con [Docker](https://docs.docker.com/get-docker/) y Bash, conectado a la tele, y los móviles en la misma wifi.

```bash
git clone https://github.com/albertobaraza/family-quiz.git
cd family-quiz
bash scripts/setup.sh
./scripts/run.sh prod
```

1. El juego se abre en <http://localhost:8091>. Ponlo en la tele, a pantalla completa (F).
2. Si alguien va a presentar, abre «Anfitrión», arriba a la derecha, y escanea su QR con ese móvil.
3. Pulsa «Crear la sala».
4. Todos escanean el QR y empieza el concurso.

La primera vez hace falta internet, para preparar la imagen de Docker. Después, para jugar, ya no. Si un móvil no entra o el PC se
reinicia a mitad de la partida, mira [qué hacer si algo falla](docs/PLAYING.md#if-something-goes-wrong).

## Más información

Estas guías están en inglés.

| Guía | Qué cuenta |
| --- | --- |
| [Playing](docs/PLAYING.md) | El anfitrión, las teclas, una noche sin sorpresas y cómo funciona por dentro |
| [Questions](docs/QUESTIONS.md) | Tus preguntas, fotos, canciones y voz en off, y cómo revisarlas |
| [Contributing](CONTRIBUTING.md) | Las pruebas, los hooks de git y las versiones |
| [Changelog](CHANGELOG.md) | Las novedades de cada versión |

Las personas de las capturas son inventadas.

## Licencia

[MIT](LICENSE). Las dos fuentes de `public/fonts/`, Bricolage Grotesque y Limelight, tienen la suya, la SIL Open Font License, junto a ellas.
