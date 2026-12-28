# Preguntas

Cómo jugar con las preguntas, las fotos y la voz en off de tu propia familia.

## Los datos de la familia

Todos están en `data/`, que no va ni en git ni en la imagen de Docker. Reinicia el juego después de cambiar algo.

| Archivo | Qué es |
| --- | --- |
| `family.csv` | Las preguntas. Las columnas opcionales se explican abajo, en «Preguntas con fotos, vídeos y canciones»; además están `comentario` (se dice y se muestra con la respuesta) y `no_despues_de` (preguntas que se delatan entre sí) |
| `people.json` | A quién se puede elegir en los móviles; `abuelo` marca a los abuelos |
| `family-photo.jpg` | No se muestra desde la 1.1.0: la frase de cierre mantiene el fondo del ganador |
| `waiting-music.mp3` | Opcional: una canción que se repite en la pantalla de inicio y en la sala de espera de la tele (también `.m4a`, `.ogg`); se para y se reanuda con su botón en la tele o con B |
| `pronunciation.json` | Opcional: cómo dice la voz en off las palabras de las preguntas de la familia, igual que `content/pronunciation.json` con las generales |
| `general-notes.json` | Las notas de quien revisa las preguntas generales; las escribe la página de revisión |
| `media/` | Las fotos, las canciones y los vídeos que nombran las preguntas |
| `voice/` | La voz en off, un archivo por texto |

### Un primer ejemplo

`data/people.json`:

```json
[{ "nombre": "Lucía" }, { "nombre": "Bruno", "abuelo": true }]
```

`data/family.csv`, con la foto en `data/media/nevada.jpg`:

```csv
id,pregunta,correcta,falsa1,falsa2,falsa3,dificultad,persona,foto,comentario
F001,¿Dónde pasamos la Nochebuena de la gran nevada?,En la casa del bosque,En la playa,En un hotel,En una tienda de campaña,media,Lucía,nevada.jpg,Y sin luz
```

Cada pregunta necesita un `id` propio, la respuesta buena, tres falsas distintas y una `dificultad`: `fácil`, `media` o `difícil`. Una
noche completa con tres concursantes necesita al menos 9 fáciles, 12 medias y 9 difíciles; la pantalla de inicio de la tele avisa
si faltan.

## Preguntas con fotos, vídeos y canciones

Cada pregunta tiene una de tres formas, y la mantiene desde la lectura hasta el resultado para que nada salte en la tele: sencilla; con
una foto o un vídeo a la izquierda (la pregunta y sus respuestas, a la derecha); o con una canción (una nota sobre la pregunta). Los
archivos van en `data/media/` y solo se envían a la tele.

| Columna | Qué hace |
| --- | --- |
| `foto` | Una foto que se ve con la pregunta (jpg, png, webp, gif, avif) |
| `zoom` | Para una foto: `x y escala`, como `40 30 2`. La foto empieza acercada a ese punto (en % de su ancho y de su alto) y se aleja hasta verse entera al descubrir la respuesta buena. Con `poco a poco` al final, se va alejando mientras corre el tiempo (solo en la ronda rápida) |
| `video` | Un vídeo que se ve con la pregunta (mp4, webm, m4v, mov), una vez, al aparecer esta |
| `cancion` | Una canción o un sonido que suena una vez al aparecer la pregunta (mp3, m4a, ogg, wav, aac, opus) |
| `recuerdo` | Lo que se ve después de la respuesta, a pantalla completa, antes de seguir: fotos y vídeos separados por `\|`, uno detrás de otro |
| `pie` | Un pie para cada `recuerdo`, separados igual; si hay uno solo, va con todos. La voz en off lo lee en las fotos |

Si a una pregunta le falta la foto, el vídeo o la canción, o el archivo no es de ese tipo, o su `zoom` no se entiende, no se juega, y la
pantalla de inicio de la tele dice por qué. Si falta un `recuerdo`, simplemente se salta. El móvil del anfitrión dice qué lleva cada
pregunta, y puede repetir su vídeo o su canción y pausar el vídeo de un `recuerdo`.

## Revisar y añadir preguntas

```bash
./scripts/run.sh review
```

Una página sencilla para leer, corregir, añadir y retirar preguntas, con un filtro por persona o por década, que no enseña nada de la
partida. Varias personas pueden revisar a la vez desde el móvil, con el QR de «Revisar con el móvil»; su clave cambia en cada arranque.
Guarda directamente en los CSV: `estado` es `bien` cuando la pregunta está revisada y `fuera` cuando no se debe jugar, y `nota` es
para quien revisa (las de las preguntas generales se guardan en `data/general-notes.json`, fuera del repo).

A mano, añade filas a cualquiera de los dos CSV; al arrancar se dice qué filas están mal y por qué.

## La voz en off

```bash
./scripts/run.sh voice
```

Crea los audios que falten, en este PC. Una pregunta corregida pierde el suyo hasta que se vuelve a ejecutar. Una pregunta sin audio se
muestra igual, con una pausa para leerla.

Si un nombre suena mal, escribe cómo se dice en `content/pronunciation.json`, o en `data/pronunciation.json` si es una palabra de las
preguntas de la familia, y ejecuta `./scripts/run.sh voice --all`.
