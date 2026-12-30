# Changelog

## [1.1.2] - 2026-12-30

### Added

- An icon for the project, `docs/images/icon.webp`, named in `package.json` for the pages that list it. The game itself is unchanged.

## [1.1.1] - 2026-12-28

### Added

- The MIT licence, and next to the two fonts, theirs.
- The pause screen on the TV shows the room's QR and who is offline. While paused, someone who closed the game on their phone
  scans it and taps their own name to come back with their points, with nobody having to free it first. A name whose phone is
  still connected stays taken.
- Beside each QR on the TV, the host's and the players', a reminder that the phone must be on the same wifi as the PC.

### Changed

- How the voice-over says the words of the family's questions is read from `data/pronunciation.json`, on top of
  `content/pronunciation.json`, which keeps only those of the general questions.
- The reviewers' notes on the general questions are saved in `data/general-notes.json` and no longer in `content/general.csv`,
  so a note never reaches the repo.

### Removed

- The `abuelo` mark in `data/people.json`, which only kept one closing joke from the grandparents. A file that still has it works the same.

## [1.1.0] - 2026-12-24

### Added

- Illustrated backgrounds on the TV, from `public/art/`: the start screen, the waiting room, the ladder stage and its final
  question, the podium and the winner. Today's look stays under each one, so a missing file changes nothing.
- Swipes on the host's phone, to run the game without looking: anywhere on the screen, even starting on a button, up shows the
  next answer or does what the main button says, and down pauses. Each swipe buzzes its own way, and one that does nothing
  buzzes long. The space between the question and the buttons shows what each swipe does now. On the winner's screen a
  swipe up goes on to the closing sentence.
- Questions with photos, videos and songs, in three shapes that each keep their layout from the reading to the result: plain;
  a photo or video on the left with the question and its answers on the right; or a song, with a note above the question. A
  photo can start zoomed in on a detail and zoom out to the whole photo when the right answer is shown, or little by little
  while the time runs, frozen by the pause. A video or song plays once when the question appears (after the voice reads it),
  and the host can repeat it. After the answer, one or more full-screen memories, photos or videos with captions, fade in one
  after another; a video can be paused, and with the voice-over each moves on by itself. Columns `foto`, `zoom`, `video`,
  `cancion`, `recuerdo` and `pie` in `docs/QUESTIONS.md`.
- The TV keeps each photo or video as the same element while the screen is redrawn, so nothing flickers, reloads or restarts;
  it loads the next question's media under the transition and the transition waits for it (3 s at most); the background music
  and the «Sonido» switch apply to it.
- How many questions the general Kahoot has, 10, 15 or 20, in the settings of a new game on the TV and on the host's phone; the
  choice is remembered for the next game. The family Kahoot always has 15, and the choice is not shown for it.
- Family questions with a photo, video, song or memory are drawn before those with text alone: they fill the Kahoot, and those
  left over go to the Millionaire at the level their difficulty says.
- Between games nobody scans again: when a new game is created, every phone from the previous one joins it by itself with
  the same name, from zero; a phone that was locked joins as soon as it comes back.
- «Más» on the host's phone, in sections: what changes on the TV (voice-over, sound, «Calma»), this phone (full screen),
  the game (cancel the question, end the game, in red and with two taps) and the players. Each setting is a switch that says
  what it does and whether it is on. It takes exactly the space above the buttons, with or without the browser's bars or
  full screen; when it does not fit it scrolls, its lower edge fades to show there is more, and scrolling it is not a swipe.
- A song of the family's own on the TV while people wait, on the start screen and in the waiting room:
  `data/waiting-music.mp3`, in a loop, instead of the room's music, with a play and pause button (and the B key on the start
  screen). It fades out when the game starts; only the PC can fetch it.
- «Calma», under «Más» on the host's phone: the TV drops its fast movements, for anyone who gets dizzy, and keeps the same
  pace. The transition becomes a still card that fades in and out over the same time; what moved now fades in at its moment
  (the contestant's name, the 50 %, the closing); the ladder's result keeps its wait; the snow and the confetti stop. The
  same as a system that asks for less motion.
- In the Millonario the host's phone marks the right answer with a faint dot while the question is played, so the host can
  play the suspense; no other screen gets it, and the quick round has no mark.
- The TV's start screen has a full-screen button beside «Anfitrión», as the controls strip has during a game.
- After the winner, one more step for every game, not only with the family's questions: on the same background, the winner
  fades, the trophy grows and rises to the top, and the closing sentence appears in the middle. The family photo is no longer
  shown behind it.

### Changed

- The host panel on the TV shows only the host's QR; the voice-over is now a small switch below it, off unless turned on.
- Two rows with the same text are the same question only if they also show the same photo with the same zoom, video or song,
  both when the bank loads and in the review page.
- Kahoot: no standings between questions, on the TV or the phones, so who is ahead is only found out on the podium. A
  phone still sees its own points.
- Kahoot: the four answers wait from the start as dim tiles in their colours, so the question does not jump when they come,
  and each one turns over like a tile and lights up. The right answer keeps its own colour and grows a little, with a white
  border and a glow, while the others dim; it no longer turns green, which is one of the four, and needs no check mark.
- Kahoot: the transition between questions no longer sweeps the screen with fast colour bands. The screen fades to dark, the
  number rises a little, four short marks in the answers' colours draw beneath it, and it fades again, over 2.6 s.
- The TV's start screen gives the stage to the title: creating the room, recovering the last game and the settings sit in one
  discreet line below it, dimmer still while the host's phone is connected. After a TV reload, the button to go on is a clean
  gold pill with a slow halo, without the box around it.
- Kahoot: nothing on the TV moves when the time ends or the right answer is shown. The answer counts and marks sit in space
  each answer keeps from the start, the line below the answers keeps its height, the question no longer fades in again at the
  result, and the text size is set once per question.
- The phones get no position during the Kahoot, not only none shown.
- The right answer carries a check mark, not only its colour; the ladder's green is darker so its text reads.
- Phones buzz when it is their turn to vote, help or play; the audience keeps the answers in view and sees whose answer is locked.
- The host's main button keeps its place and ignores a double tap; «Más» folds away at each new moment.
- During a game the host's phone keeps one shape: what to read, the swipe space and the buttons always measure the same, a
  button that does not apply leaves its gap, and «Más» opens over them. The buttons stand further apart, so a wrong tap is
  harder.
- The host's phone no longer asks who runs the game before creating the room: the voice-over starts off and is turned on during
  the game under «Más». The TV's start screen still has the choice.
- The ladder has its own transition between questions, slower and darker than the quick round's fade (4.4 s, 5.4 s before the
  last question): the light closes to the centre, a spotlight flickers on over the question's number, and the light opens
  again on the question.
- In the ladder the question and the answers are larger and use the height of the screen; the answers are slimmer, further
  apart, and their letters smaller than the text. Their corners, the question's and the ladder's are less rounded, for a more
  formal look than the quick round.
- The four answers of a question are always the same size, on the TV and the phones: when one needs two lines, all grow,
  so none stands out by its size.
- The ladder of levels is narrower and dimmer, so the eye stays on the question, and it no longer glows or flashes: the gold
  block only slides up one step once the light has opened on the next question.
- In the ladder the four answer places are there from the start, so the question no longer jumps when they come, and each
  answer lights up in its place instead of popping in.
- The ladder's result builds up: the light comes back with the chosen answer still gold, then it turns green, or red with a
  shake and the right one lights up after it; the sound and the check mark wait for it. The line «Correcto» or «se queda
  con…» under the answers is gone, since the colours already say it; only a question's comment stays there.
- The 50 % takes its time: each answer that goes flashes, is struck through and fades slowly, one after the other.
- A tie between three reads «A, B y C»; the same words for the same things on the TV and the phones.
- The TV paints a burst of messages once per frame, and saving a step no longer waits for the disk.

### Fixed

- In questions with media: a text line with an icon (the Ayuda's answer, the winner's line) no longer breaks into a stack,
  the Millonario's countdown sits under the answers, a long Kahoot comment no longer covers the last answer, the audience's
  bars stay through the reveal, and a photo that loads under the transition no longer leaves the question at the wrong size.
- A second tap on the host's phone between two memories no longer skips one, and a second Space under the transition no
  longer skips the reading. With the voice-over, Repetir replays the video or song without reading the answers again.
- A missing song beside a video no longer drops the question, and a game saved on a memory resumes.
- Between questions, the TV showed the new question for a moment before the transition covered it, and its text moved again
  when the transition left: it now keeps the last screen until the transition covers it, and the new one is already still.
- When the spotlight closed on the contestant's name, the line of rules underneath was cut off at both ends by the dark. The
  rules are now three short items, each with its icon, and the spotlight covers them.
- Eight general questions, checked one by one: the Óscars of Penélope Cruz and Javier Bardem name the acting award, so the
  film that won the foreign-language Óscar is no longer arguable; «Malamente» is a song, not an album, and gives way to «Lux»;
  three questions no longer give their answer away (the horror series, the Basque comedy, the Spanish social network), and
  three wrong answers are harder to rule out (Seat 850, Supergigante, Hi5 and Habbo).
- With «Más» open on the host's phone, a tap outside it pressed the button behind or counted as a swipe: now it only closes
  the menu.
- At the end of a game the host's main button showed a greyed-out «Fin»: it is now «Otra partida».
- A TV reloaded during a pause showed only the small «Continuar la partida» notice, not the pause.
- A phone or the TV that lost the wifi, or was locked, sometimes stayed on «Reconectando…» until the page was reloaded: a
  connection that does not finish opening is now dropped and tried again.
- In the Millionaire's quick round the host's phone got the right answer early, as the faint dot; it now gets it only in
  the ladder, and the night test checks it.
- A family game saved in the room before the Kahoot was fixed at 15 started with its old length.
- In the Millionaire, the comment, the vote's clock or the help line under the answers could be cut off at the bottom of
  the TV on a photo or video question: the scene is fitted again when they appear.
- With the voice-over, a song or video replayed or resumed after a pause could be faded out by the time limit of its
  earlier play, and the TV then waited up to a minute; a pause lifted during its fade-out left the media stopped.
- Connecting or disconnecting the host's phone rebuilt the start screen, closing the settings being chosen.
- The host's repeat button said «Repetir vídeo» on a photo question with a song.

## [1.0.0] - 2026-12-23

### Added

- A quiz night on the home network: a Kahoot round for up to 20 phones, whose top three go on to a Millonario round while the
  rest are its audience. Either round can be played on its own.
- Two question banks: the family's, which stays in `data/`, and 120 general questions from the 1960s to the 2010s.
- A voice-over that reads the questions, or a host (anfitrión) who runs everything from their own phone: creating the room,
  showing the answers one by one or all at once, holding the right answer back, pausing, sound and voice. Who runs the games is
  an app setting, and a host phone paired once stays paired for every game.
- A game draws from one bank for both rounds; a game ended by mistake can be brought back from the start screen.
- A game that goes on where it was after a phone loses the wifi or the program is restarted.
- A review page to read, correct, add and retire questions, on the PC or on several phones at
  once, with nothing of the game in sight.
- `./scripts/run.sh` with `dev`, `prod`, `review`, `test` and `voice`, all containerized.
