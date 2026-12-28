# Questions

How to play with your own family's questions, photos and voice-over. The interface and the general questions are in Spanish.

## The family's data

All of it is in `data/`, which is in neither git nor the image. Restart after changing any of it.

| File | What it is |
| --- | --- |
| `family.csv` | The questions. Optional columns are described under «Questions with photos, videos and songs» below, plus `comentario` (said and shown with the answer) and `no_despues_de` (questions that give each other away) |
| `people.json` | Who can be picked on the phones; `abuelo` marks the grandparents |
| `family-photo.jpg` | Not shown since 1.1.0: the closing sentence keeps the winner's background |
| `waiting-music.mp3` | Optional: a song that loops on the TV's start screen and in the waiting room while people wait (also `.m4a`, `.ogg`); the TV has a play and pause button for it, and B |
| `pronunciation.json` | Optional: how the voice-over says the words of the family's questions, as `content/pronunciation.json` does for the general ones |
| `general-notes.json` | The reviewers' notes on the general questions, written by the review page |
| `media/` | Photos, songs and videos the questions name |
| `voice/` | The voice-over, one file per text |

### A first example

`data/people.json`:

```json
[{ "nombre": "Lucía" }, { "nombre": "Bruno", "abuelo": true }]
```

`data/family.csv`:

```csv
id,pregunta,correcta,falsa1,falsa2,falsa3,dificultad,persona,foto,comentario
F001,¿Dónde pasamos la Nochebuena de la gran nevada?,En la casa del bosque,En la playa,En un hotel,En una tienda de campaña,media,Lucía,nevada.jpg,Y sin luz
```

Every question needs an `id` of its own, the right answer, three different wrong ones and a `dificultad`: `fácil`, `media` or
`difícil`. A full night with three contestants needs at least 9 easy, 12 medium and 9 hard ones; the TV's start screen says when
there are too few.

## Questions with photos, videos and songs

Each question has one of three shapes, which it keeps from the reading to the result so nothing on the TV jumps: plain; with a
photo or a video on the left (the question and its answers on the right); or with a song (a note above the question). Files
go in `data/media/` and are only ever sent to the TV.

| Column | What it does |
| --- | --- |
| `foto` | A photo shown with the question (jpg, png, webp, gif, avif) |
| `zoom` | For a photo: `x y scale`, such as `40 30 2`. The photo starts zoomed in on that point (in % of its width and height) and zooms out to the whole photo when the right answer is shown. Add `poco a poco` to make it zoom out while the time runs (quick round only) |
| `video` | A video shown with the question (mp4, webm, m4v, mov), played once when the question appears |
| `cancion` | A song or sound played once when the question appears (mp3, m4a, ogg, wav, aac, opus) |
| `recuerdo` | What is seen after the answer, full screen, before going on: photos and videos separated by `\|`, one after another |
| `pie` | A caption for each `recuerdo`, separated the same way; a single one goes with all of them. The voice-over reads it on photos |

A question whose photo, video or song is missing, is not of its kind, or has a `zoom` that cannot be read is not played, and
the TV's start screen lists why. A missing `recuerdo` is just skipped. The host's phone says what each question carries, can
repeat its video or song, and can pause a `recuerdo` video.

## Reviewing and adding questions

```bash
./scripts/run.sh review
```

A plain page to read, correct, add and retire questions, with a filter by person or decade, that shows nothing of the game. Several
people can review at once from their phones, with the QR of "Revisar con el móvil"; its key changes at every start. It saves
straight to the CSV files: `estado` is `bien` once a question is reviewed and `fuera` when it is not to be played, and `nota` is for
the reviewers (those on the general questions are kept in `data/general-notes.json`, out of the repo). A corrected question loses its audio until `./scripts/run.sh voice` makes it again.

By hand, add rows to either CSV; the start says which rows are wrong and why. Then `./scripts/run.sh voice` makes their audio. A
question with no audio is still shown, with a pause to read it. When a name sounds wrong, put how it is said in
`content/pronunciation.json`, or in `data/pronunciation.json` if it is a word of the family's questions, and run `./scripts/run.sh voice --all`.
