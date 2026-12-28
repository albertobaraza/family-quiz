// Noche completa con 20 móviles simulados: Kahoot, comodines, cortes de wifi y reinicio a mitad. Usa datos temporales.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { cargarBanco } from '../server/banks.js';
import { Juego, puntosPorTiempo, KAHOOT_FAMILIAR } from '../server/game.js';

const raiz = path.join(import.meta.dirname, '..'), PUERTO = 3977, PUERTO_PC = 3978, priv = mkdtempSync(path.join(tmpdir(), 'fq-'));
mkdirSync(path.join(priv, 'media'));
for (const f of ['family.csv', 'people.json']) if (existsSync(path.join(raiz, 'data', f))) cpSync(path.join(raiz, 'data', f), path.join(priv, f));
const banco = new Map(['general', 'familiar'].flatMap(b => cargarBanco(b === 'general' ? path.join(raiz, 'content/general.csv') : path.join(priv, 'family.csv'), b, path.join(priv, 'media')).preguntas.map(p => [p.id, p])));
const gente = existsSync(path.join(priv, 'people.json')) ? JSON.parse(readFileSync(path.join(priv, 'people.json'))).slice(0, 20) : [];
const hayFamilia = [...banco.values()].some(p => p.banco === 'familiar');
const KQ = hayFamilia ? KAHOOT_FAMILIAR : 20; // el Kahoot de la familia es siempre de 15; el general, de los 20 que se piden sin decir cuántas
const espera = ms => new Promise(r => setTimeout(r, ms));
async function hasta(f, q, ms = 45000) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('No llega: ' + q); await espera(10); } }

let srv;
// Un fallo dentro de un manejador de mensajes no pasa por el finally: que tampoco deje el servidor vivo ni la copia de data/ en /tmp
process.on('uncaughtException', e => { console.error('\n  FALLO:', e.message, '\n', e.stack); srv?.kill(); rmSync(priv, { recursive: true, force: true }); process.exit(1); });
async function arranca() { srv = spawn('node', ['server/index.js'], { cwd: raiz, env: { ...process.env, DATA_DIR: priv, PHONE_PORT: String(PUERTO), SCREEN_PORT: String(PUERTO_PC), SCREEN_HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => srv.stdout.on('data', d => /Listo/.test(d) && r())); }
class Cliente {
  constructor(o) { Object.assign(this, o); this.v = {}; this.avisos = []; this.estados = 0; this.abre(); }
  abre() {
    this.ws = new WebSocket(`ws://127.0.0.1:${this.puerto ?? (this.rol === 'pc' ? PUERTO_PC : PUERTO)}`); this.vivo = true;
    this.ws.on('open', () => this.di({ t: 'hola', rol: this.rol, codigo: this.codigo, token: this.token }));
    this.ws.on('error', () => {}); this.ws.on('close', () => { if (this.vivo) setTimeout(() => this.vivo && this.abre(), 100); });
    this.ws.on('message', d => { const m = JSON.parse(d); if (m.t === 'token') this.token = m.token; if (m.t === 'aviso') this.avisos.push(m.texto); if (m.t === 'estado') { this.estados++; this.v = m.v; this.mira(m.v); } });
  }
  mira(v) { // la respuesta correcta nunca se adelanta, y a un móvil no le llega ningún archivo de la familia
    if (this.rol !== 'pc') for (const k of ['foto', 'video', 'cancion', 'recuerdo', 'pie', 'medios']) assert.ok(!(k in v) && !(k in (v.q ?? {})), 'un móvil recibe un archivo de la familia: ' + k);
    if (v.q && ['lectura', 'abierta', 'definitiva'].includes(v.fase)) assert.equal(v.q.correcta, undefined, 'se filtra la respuesta');
    // La marca de la correcta: solo al móvil del anfitrión, solo en el Millonario y solo mientras se juega la pregunta
    if (v.q && 'pista' in v.q) assert.ok(v.rol === 'pres' && v.parte === 'millonario' && !v.q.desempate && ['lectura', 'abierta', 'definitiva'].includes(v.fase), 'la marca de la correcta llega a otra pantalla: ' + (v.rol ?? 'la tele'));
    if (v.q && v.fase === 'cerrada' && v.rol !== 'pres') assert.equal(v.q.correcta, undefined, 'la correcta sale antes de descubrirla');
    this.alVer?.(v);
  }
  di(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  corta() { this.vivo = false; this.ws.terminate(); }
}
const buena = q => q.opciones.indexOf(banco.get(q.id).opciones[0]);
let paso = 0; const ok = t => console.log(`  ${++paso}. ${t}`);

try {
  assert.equal(puntosPorTiempo(0), 1000); assert.equal(puntosPorTiempo(10000), 1000); assert.equal(puntosPorTiempo(20000), 750); assert.equal(puntosPorTiempo(30000), 500);
  await arranca();
  const pc = new Cliente({ rol: 'pc', alVer(v) { if (v.fase === 'lectura' && v.automatico && !v.pausa) setTimeout(() => this.di({ t: 'orden', a: 'leido', q: v.q.id, paso: v.paso }), 15); } });
  await hasta(() => pc.v.fase === 'inicio', 'inicio');
  assert.equal(pc.v.anf.modo, 'persona', 'por defecto, las partidas las lleva un anfitrión');
  pc.di({ t: 'ajuste', modo: 'voz' }); await hasta(() => pc.v.anf.modo === 'voz', 'la voz en off, como ajuste de la aplicación');
  pc.di({ t: 'crear', formato: 'noche', bancoK: hayFamilia ? 'familiar' : 'general', bancoM: hayFamilia ? 'familiar' : 'general', premio: 'Bombones' });
  await hasta(() => pc.v.fase === 'sala', 'sala');
  const codigo = pc.v.codigo, nombres = gente.map(g => g.nombre);
  const bots = Array.from({ length: 20 }, (_, i) => new Cliente({ codigo, n: i }));
  await hasta(() => bots.every(b => b.v.rol === 'entrada'), 'entrada');
  bots.forEach((b, i) => b.di({ t: 'entrar', ...(nombres[i] ? { persona: nombres[i] } : { nombre: 'Invitado ' + i }) }));
  await hasta(() => bots.every(b => b.v.rol === 'jugador'), 'todos dentro');
  const intruso = new Cliente({ rol: 'pc', puerto: PUERTO }); await espera(300); assert.equal(intruso.v.fase, undefined, 'un móvil no puede hacer de pantalla'); intruso.corta();
  for (const r of ['/voz?t=A.', '/foto-familia', '/musica-espera', '/medios/x.jpg', '/qr?pres']) assert.equal((await fetch(`http://127.0.0.1:${PUERTO}${r}`)).status, 403);
  for (const r of ['/..%2fdata%2ffamily.csv', '/%2e%2e/package.json', '/screen.html', '/screen.js', '/sound.js', '/voice-lines.js', '/review.html', '/review.js', '/art/start-backdrop.webp']) assert.equal((await fetch(`http://127.0.0.1:${PUERTO}${r}`)).status, 404, r);
  for (const r of ['/', '/phone.js', '/common.js', '/icons.js', '/style.css', '/fonts/bricolage.woff2']) assert.equal((await fetch(`http://127.0.0.1:${PUERTO}${r}`)).status, 200, r);
  assert.equal((await fetch(`http://127.0.0.1:${PUERTO_PC}/art/start-backdrop.webp`)).status, 200, 'la tele sí carga su arte');
  const ciego = new WebSocket(`ws://127.0.0.1:${PUERTO}`); let cortado = false; ciego.on('close', () => (cortado = true)); await new Promise(r => ciego.on('open', r));
  const prueba = i => ciego.send(JSON.stringify({ t: 'hola', codigo: 'x' + i }));
  for (let i = 0; i < 4; i++) prueba(i); await espera(300); assert.ok(!cortado, 'cuatro códigos que no existen aún no cortan'); prueba(4); await hasta(() => cortado, 'se corta al quinto código que no existe');
  ok('Desde la wifi no se puede manejar la partida ni ver los datos de la familia, y quien prueba códigos se queda sin conexión al quinto');
  const extra = new Cliente({ codigo }); await hasta(() => extra.v.rol === 'entrada', 'extra'); extra.di({ t: 'entrar', nombre: 'Veintiuno' }); await hasta(() => extra.avisos.length, 'sala llena'); assert.match(extra.avisos[0], /llena/); extra.corta();
  const ultimo = bots[19]; ultimo.di({ t: 'salir' }); await hasta(() => ultimo.v.rol === 'entrada', 'sale de la sala');
  ultimo.di({ t: 'entrar', ...(nombres[19] ? { persona: nombres[19] } : { nombre: 'Invitado 19' }) }); await hasta(() => ultimo.v.rol === 'jugador', 'vuelve a entrar');
  ok('Entran 20, el número 21 se rechaza, y quien se equivoca de nombre sale y vuelve a entrar');

  // ---- Kahoot ----
  const cuenta = bots.map(() => 0); let pts = bots.map(() => 0);
  pc.di({ t: 'orden', a: 'avanzar' });
  const vistas = new Set();
  for (let n = 1; n <= KQ; n++) {
    await hasta(() => pc.v.fase === 'abierta' && pc.v.q.n === n && !vistas.has(pc.v.q.id), 'pregunta ' + n);
    const id = pc.v.q.id; vistas.add(id);
    assert.equal(pc.v.q.total, KQ, 'cada pregunta sabe cuántas hay');
    if (n === 4) { bots[7].corta(); await espera(60); bots[7].abre(); await hasta(() => bots[7].v.fase === 'abierta' && bots[7].ws.readyState === 1 && bots[7].v.q.id === id, 'vuelve tras el corte'); assert.equal(bots[7].v.yo.puntos, pts[7]); ok('Un móvil pierde la wifi a mitad de pregunta y vuelve con sus puntos'); }
    if (n === 6) {
      bots.slice(0, 5).forEach(b => b.di({ t: 'accion', a: 'responder', op: buena(b.v.q), q: id })); await hasta(() => pc.v.q.respondidos === 5, 'cinco respuestas');
      srv.kill('SIGKILL'); await espera(150); await arranca(); await hasta(() => pc.ws.readyState === 1 && pc.v.pausa && bots.every(b => b.ws.readyState === 1 && b.v.pausa), 'recuperación');
      assert.equal(pc.v.q.id, id); assert.equal(pc.v.q.respondidos, 5); await hasta(() => pc.v.gente.every(g => g.conectado), 'todos vuelven'); pc.di({ t: 'orden', a: 'avanzar' });
      await hasta(() => !pc.v.pausa, 'sigue'); ok('Se reinicia el programa a mitad de pregunta y continúa donde estaba');
    }
    await hasta(() => bots.every(b => b.v.fase === 'abierta' && b.v.q.id === id && !b.v.pausa), 'abierta en todos');
    bots.forEach((b, i) => { const bien = i < 3 || Math.random() < .5, c = buena(b.v.q); const op = bien ? c : (c + 1) % 4; setTimeout(() => { b.di({ t: 'accion', a: 'responder', op, q: id }); b.di({ t: 'accion', a: 'responder', op: (op + 1) % 4, q: id }); }, Math.random() * 40 + i); if (n !== 6 || i > 4) b.espero = op; else b.espero = c; });
    await hasta(() => pc.v.fase === 'resultado' && bots.every(b => b.v.fase === 'resultado'), 'resultado ' + n);
    assert.equal(pc.v.q.reparto.reduce((a, b) => a + b), 20, 'respuestas perdidas o duplicadas');
    bots.forEach((b, i) => { assert.equal(b.v.yo.respuesta, b.espero); assert.equal(b.v.yo.delta.bien, b.espero === b.v.q.correcta); pts[i] += b.v.yo.delta.pts; assert.equal(b.v.yo.puntos, pts[i]); cuenta[i]++; });
    if (n === 2) { // un toque que llega con una vista atrasada solo devuelve el estado
      const e = pc.estados; pc.di({ t: 'orden', a: 'avanzar', fase: 'lectura', paso: 0, pausa: false }); await hasta(() => pc.estados > e, 'estado tras un toque atrasado');
      assert.equal(pc.v.fase, 'resultado', 'un toque atrasado cambia la partida'); assert.equal(pc.v.q.id, id);
    }
    pc.di({ t: 'orden', a: 'avanzar' });
  }
  await hasta(() => pc.v.fase === 'finKahoot' && bots.every(b => b.v.fase === 'finKahoot'), 'fin del Kahoot');
  assert.ok(bots.every(b => b.v.yo.puesto === null && !b.v.yo.frase), 'un móvil sabe su puesto antes que la tele');
  bots[0].di({ t: 'orden', a: 'podioVisto' }); await espera(300); assert.ok(bots.every(b => b.v.yo.puesto === null), 'un móvil descubre el podio');
  pc.di({ t: 'orden', a: 'podioVisto' }); await hasta(() => bots.every(b => b.v.yo.puesto), 'puestos tras el podio');
  assert.ok(cuenta.every(c => c === KQ)); assert.ok(bots.every(b => b.v.yo.frase && !b.v.yo.frase.includes('(persona)')));
  ok(`${KQ} preguntas, ${KQ * 20} respuestas: ninguna perdida ni duplicada, y cada uno con su frase; un toque atrasado no se salta nada`);

  // ---- Millonario ----
  const top = pc.v.ranking.slice(0, 3).map(r => r.nombre).reverse();
  pc.di({ t: 'orden', a: 'avanzar' }); await hasta(() => pc.v.fase === 'presenta', 'millonario');
  assert.deepEqual(pc.v.m.lista.map(t => t.nombre), top); ok('Pasan solos los tres primeros, del tercero al primero');
  const plan = [{ falla: 6, nivel: 5 }, { falla: 9, nivel: 8 }, { nivel: 10 }];
  for (let c = 0; c < 3; c++) {
    await hasta(() => pc.v.fase === 'presenta' && pc.v.m.i === c, 'turno ' + c); const yo = bots.find(b => b.v.yo.nombre === top[c]); pc.di({ t: 'orden', a: 'avanzar' });
    for (let n = 1; n <= 10; n++) {
      await hasta(() => yo.v.fase === 'abierta' && yo.v.q.n === n, `concursante ${c} nivel ${n}`); assert.ok(!vistas.has(yo.v.q.id), 'pregunta repetida'); vistas.add(yo.v.q.id);
      const id = yo.v.q.id, bien = buena(yo.v.q);
      if (c === 0 && n === 2) {
        yo.di({ t: 'accion', a: 'comodin', cual: 'c50' }); await hasta(() => yo.v.q.quitadas.length === 2, '50 %'); assert.ok(!yo.v.q.quitadas.includes(bien));
        yo.di({ t: 'accion', a: 'comodin', cual: 'publico' }); await hasta(() => bots.every(b => b === yo || b.v.yo.vota), 'voto'); bots.forEach(b => b.di({ t: 'accion', a: 'responder', op: bien, q: id }));
        await hasta(() => pc.v.m.voto?.pct, 'porcentajes'); assert.equal(pc.v.m.voto.total, 19); assert.equal(pc.v.m.voto.pct[bien], 100);
        yo.di({ t: 'accion', a: 'comodin', cual: 'ayuda' }); await hasta(() => yo.v.ayudantes, 'ayudantes'); const am = bots.find(b => b !== yo); yo.di({ t: 'accion', a: 'ayudante', id: am.v.yo.id });
        await hasta(() => am.v.yo.ayuda, 'ayuda'); am.di({ t: 'accion', a: 'responder', op: bien, q: id }); await hasta(() => yo.v.m.ayuda.opinion === bien, 'opinión');
        ok('Los tres comodines funcionan en la misma pregunta');
      }
      const op = plan[c].falla === n ? (bien + 1) % 4 : bien;
      yo.di({ t: 'accion', a: 'responder', op, q: id }); await hasta(() => yo.v.q.eleccion === op, 'elección'); yo.di({ t: 'accion', a: 'definitiva' });
      await hasta(() => pc.v.fase === 'definitiva', 'definitiva'); pc.di({ t: 'orden', a: 'avanzar' }); await hasta(() => pc.v.fase === 'resultado', 'resultado'); assert.equal(pc.v.q.bien, op === bien);
      pc.di({ t: 'orden', a: 'avanzar' }); if (plan[c].falla === n || n === 10) break;
    }
    await hasta(() => pc.v.fase === 'finTurno', 'fin de turno'); assert.equal(pc.v.m.lista[c].final, plan[c].nivel); pc.di({ t: 'orden', a: 'avanzar' });
  }
  await hasta(() => pc.v.fase === 'final', 'final'); assert.equal(pc.v.ganador, top[2]); ok('Fallar acaba el turno con lo acertado y gana quien más acierta');
  // Terminar por error tiene vuelta: en el final se puede siempre, con o sin las preguntas de la familia
  const pres = new Cliente({ codigo: pc.v.codigoPres }); await hasta(() => pres.v.rol === 'pres' && pres.v.fase === 'final', 'anfitrión');
  const copia = new Cliente({ codigo: pres.codigo }); await hasta(() => copia.v.rol, 'QR ya usado'); assert.equal(copia.v.rol, 'fuera', 'un QR del anfitrión ya usado sirve otra vez'); assert.equal(pres.v.rol, 'pres'); copia.corta();
  pres.di({ t: 'nueva' }); await hasta(() => pc.v.fase === 'inicio' && pres.v.fase === 'inicio' && bots.every(b => b.v.rol === 'fuera'), 'terminada por error');
  assert.ok(pc.v.recuperable, 'se ofrece recuperar la partida');
  bots[3].corta(); bots[3].v = {}; bots[3].abre(); await hasta(() => bots[3].v.rol === 'fuera', 'un móvil vuelve sin partida'); // y al recuperarla, sigue siendo quien era
  pc.di({ t: 'recuperar' });
  await hasta(() => pc.v.fase === 'final' && pres.v.rol === 'pres' && pres.v.fase === 'final' && bots.every(b => b.v.rol === 'jugador' && b.v.fase === 'final'), 'partida recuperada');
  assert.equal(pc.v.codigo, codigo); assert.equal(pc.v.ganador, top[2]); bots.forEach((b, i) => assert.equal(b.v.yo.puntos, pts[i], 'vuelve con sus puntos')); const antes = bots.map(b => b.v.yo.nombre);
  pc.di({ t: 'orden', a: 'avanzar' }); await hasta(() => pc.v.fase === 'cierre', 'cierre'); ok('Cierre con la frase final, con o sin las preguntas de la familia');
  bots[0].di({ t: 'nueva' }); await espera(300); assert.notEqual(pc.v.fase, 'inicio', 'un jugador no puede terminar la partida');
  pres.di({ t: 'nueva' }); await hasta(() => pc.v.fase === 'inicio', 'vuelta al menú');
  assert.ok(!pc.v.recuperable, 'una partida ya en el cierre no se ofrece recuperar');
  // El anfitrión es de la aplicación: sin partida sigue siéndolo, crea la siguiente desde su móvil, y sigue llevándola
  await hasta(() => pres.v.rol === 'pres' && pres.v.fase === 'inicio', 'el anfitrión sin partida');
  const otro = new Cliente({ codigo: '0000' }); await espera(200); otro.di({ t: 'crear', formato: 'kahoot', bancoK: 'general' }); await espera(300); assert.equal(pc.v.fase, 'inicio', 'un móvil cualquiera no crea partidas'); otro.corta();
  bots[7].corta(); // uno con el móvil bloqueado mientras se crea la siguiente
  pres.di({ t: 'crear', formato: 'kahoot', bancoK: 'general' }); await hasta(() => pc.v.fase === 'sala' && pres.v.rol === 'pres' && pres.v.fase === 'sala', 'partida creada desde el móvil');
  await hasta(() => bots.every((b, i) => i === 7 || (b.v.rol === 'jugador' && b.v.fase === 'sala')), 'los móviles de la partida anterior entran solos');
  bots[7].v = {}; bots[7].abre(); await hasta(() => bots[7].v.rol === 'jugador' && bots[7].v.fase === 'sala', 'y el que vuelve después, también');
  assert.equal(pc.v.gente.length, 20); bots.forEach((b, i) => assert.equal(b.v.yo.nombre, antes[i], 'con su mismo nombre')); assert.ok(bots.every(b => b.v.yo.puntos === 0), 'y de cero');
  assert.notEqual(pc.v.codigoPres, pres.codigo, 'el QR del anfitrión cambia en cuanto se usa'); assert.ok(pc.v.presConectado, 'y sigue conectado');
  pres.di({ t: 'nueva' }); await hasta(() => pc.v.fase === 'inicio', 'y vuelta al menú');
  pres.corta();
  ok('El anfitrión termina la partida, la tele vuelve al menú, la partida se puede recuperar, y crea la siguiente desde su móvil, donde los móviles de la anterior entran solos; su QR ya usado no sirve a nadie más');
  pc.corta(); bots.forEach(b => b.corta());

  // ---- Motor: anular, desempate, anfitrión, sustituir ----
  const F = JSON.parse(readFileSync(path.join(raiz, 'content/final-phrases.json')));
  const todas = [...banco.values()], J = new Juego({ bancos: { general: todas.filter(p => p.banco === 'general'), familiar: todas.filter(p => p.banco === 'familiar') }, frases: F, personas: [] });
  J.crear({ formato: 'kahoot', bancoK: 'general', modo: 'persona' }); const [a, b] = ['Ana', 'Luis'].map(nombre => J.entrar({ nombre }).jugador);
  J.avanzar(); const primera = J.S.q.id; J.orden('leido', { q: primera, paso: 0 }); assert.equal(J.S.paso, 0, 'con anfitrión no avanza sola'); J.avanzar(); J.avanzar(); J.accion(a.id, 'responder', { op: J.correcta(), q: primera }); J.accion(b.id, 'responder', { op: J.correcta(), q: primera });
  assert.equal(J.S.fase, 'abierta', 'con anfitrión no se cierra sola'); J.avanzar();
  assert.equal(J.S.fase, 'cerrada', 'al cerrar, la correcta espera'); assert.equal(J.S.hasta, null, 'con anfitrión, la correcta no sale sola'); assert.equal(a.puntos, 0, 'los puntos no se ven antes que la correcta');
  assert.equal(J.vistaPres().q.correcta, J.correcta(), 'el anfitrión sabe cuál es'); assert.equal(J.vistaPres().q.pista, undefined, 'en la rápida, sin marca'); assert.equal(J.vistaJugador(a.id).q.correcta, undefined); assert.equal(J.vistaPC().q.correcta, undefined);
  J.avanzar(); assert.equal(J.S.fase, 'resultado'); assert.ok(a.puntos === 1000); J.orden('anular'); assert.equal(a.puntos, 0); assert.equal(J.S.k.i, 1); assert.notEqual(J.S.q.id, primera);
  J.orden('respuestas', { cual: 'una' }); assert.equal(J.S.paso, 1, 'una a una'); J.avanzar(); assert.equal(J.S.paso, 2, 'la siguiente');
  J.orden('respuestas', { cual: 'todas' }); assert.equal(J.S.paso, 4, 'el resto'); J.avanzar(); assert.equal(J.S.fase, 'abierta');
  J.orden('avanzar', { fase: 'lectura', paso: 4, pausa: false }); assert.equal(J.S.fase, 'abierta', 'el segundo toque de un doble toque no se salta un paso');
  J.orden('avanzar', { fase: 'abierta', paso: 4, pausa: false }); assert.equal(J.S.fase, 'cerrada');
  const pepe = J.entrar({ nombre: 'Pepe' }).jugador; pepe.puntos = 300; J.orden('expulsar', { id: pepe.id }); assert.equal(J.entrar({ nombre: 'pepe' }).jugador.id, pepe.id, 'un invitado liberado vuelve con sus puntos'); assert.equal(pepe.puntos, 300);
  ok('Anfitrión: respuestas una a una, la correcta espera a que la descubra, y pregunta anulada');
  J.crear({ formato: 'millonario', bancoM: 'general', modo: 'persona' }); const p2 = ['Ana', 'Luis', 'Eva'].map(nombre => J.entrar({ nombre }).jugador); J.avanzar(); assert.equal(J.S.fase, 'sala'); J.orden('elegir', { id: p2[0].id }); J.orden('elegir', { id: p2[1].id }); J.avanzar();
  for (let i = 0; i < 2; i++) { J.avanzar(); J.avanzar(); J.avanzar();
    if (!i) { assert.equal(J.vistaPres().q.pista, J.correcta(), 'en la escalera, el anfitrión ve la marca'); assert.equal(J.vistaPC().q.pista, undefined, 'la tele no'); assert.equal(J.vistaJugador(p2[0].id).q.pista, undefined, 'quien concursa no'); assert.equal(J.vistaJugador(p2[1].id).q.pista, undefined, 'el público no'); }
    if (!i) { J.orden('marcar', { op: J.correcta() }); assert.equal(J.S.q.eleccion, J.correcta(), 'el anfitrión marca la respuesta'); J.avanzar(); assert.equal(J.S.fase, 'definitiva'); J.orden('volver'); assert.equal(J.S.fase, 'abierta', 'la definitiva se puede cambiar'); }
    J.accion(p2[i].id, 'responder', { op: (J.correcta() + 1) % 4, q: J.S.q.id }); J.avanzar(); assert.equal(J.S.fase, 'definitiva'); assert.equal(J.S.hasta, null, 'con anfitrión, la respuesta definitiva se descubre sola'); J.avanzar(); J.avanzar(); J.avanzar(); }
  assert.equal(J.S.fase, 'empate'); J.avanzar(); J.avanzar(); J.avanzar(); const q = J.S.q.id; J.accion(p2[2].id, 'responder', { op: J.correcta(), q }); assert.equal(J.S.fase, 'abierta', 'el público no juega el desempate'); assert.equal(J.vistaPres().q.pista, undefined, 'en la pregunta rápida del Millonario, sin marca de la correcta');
  J.accion(p2[0].id, 'responder', { op: (J.correcta() + 1) % 4, q }); J.accion(p2[1].id, 'responder', { op: J.correcta(), q }); assert.equal(J.S.ganador, p2[1].id); J.avanzar(); assert.equal(J.S.fase, 'final'); clearTimeout(J.timer);
  ok('Con anfitrión, la respuesta definitiva espera a que la descubra; desempate con pregunta rápida');
  const n = k => { for (let i = 0; i < k; i++) J.avanzar(); };
  // Sin nadie al acabar el Kahoot, la noche acaba sin ganador, y no en un Millonario sin concursantes
  J.crear({ formato: 'noche', bancoK: 'general', bancoM: 'general', modo: 'persona' }); const sola = J.entrar({ nombre: 'Ana' }).jugador;
  J.avanzar(); J.orden('expulsar', { id: sola.id }); J.S.k.total = 1; n(5); assert.equal(J.S.fase, 'finKahoot');
  J.avanzar(); assert.equal(J.S.fase, 'final', 'sin nadie, la noche acaba'); assert.equal(J.S.ganador, null); assert.equal(J.vistaPC().ganador, ''); J.orden('sustituir'); assert.equal(J.S.fase, 'final'); J.avanzar(); assert.equal(J.S.fase, 'cierre', 'tras el final, siempre la frase'); J.avanzar(); assert.equal(J.S.fase, 'cierre', 'y con ella acaba');
  // Tras un reinicio, el móvil que vuelve no cierra la pregunta a los que aún no han vuelto
  J.crear({ formato: 'kahoot', bancoK: 'general', modo: 'voz' }); const [r1, r2] = ['Ana', 'Luis'].map(nombre => J.entrar({ nombre }).jugador); n(3);
  J.accion(r1.id, 'responder', { op: 0, q: J.S.q.id }); J.restaurar(JSON.parse(JSON.stringify(J.S))); J.conexion(r1.id, true); J.avanzar();
  assert.equal(J.S.fase, 'abierta', 'vuelve quien ya había respondido'); assert.equal(J.S.pausa, null);
  J.conexion(r2.id, true); J.accion(r2.id, 'responder', { op: 0, q: J.S.q.id }); assert.equal(J.S.fase, 'cerrada', 'responden todos');
  // Con la voz en off y el móvil del anfitrión conectado, la partida sigue yendo sola y quien concursa sigue mandando
  J.crear({ formato: 'kahoot', bancoK: 'general', modo: 'voz' }, { conectado: true }); const v1 = ['Ana', 'Luis'].map(nombre => J.entrar({ nombre }).jugador); n(3);
  v1.forEach(j => J.accion(j.id, 'responder', { op: 0, q: J.S.q.id })); assert.equal(J.S.fase, 'cerrada', 'con la voz, responder todos cierra la pregunta');
  J.crear({ formato: 'millonario', bancoM: 'general', modo: 'voz' }, { conectado: true }); const v2 = ['Ana', 'Luis'].map(nombre => J.entrar({ nombre }).jugador); J.orden('elegir', { id: v2[0].id }); n(4);
  assert.equal(J.S.fase, 'abierta'); assert.ok(J.vistaJugador(v2[0].id).yo.mando, 'quien concursa tiene sus botones');
  J.accion(v2[0].id, 'responder', { op: 0, q: J.S.q.id }); J.accion(v2[0].id, 'definitiva'); assert.equal(J.S.fase, 'definitiva');
  // Si el último clasificado no concursa y no queda nadie, se pasa al resultado, sin repetir el fin de turno del anterior
  J.crear({ formato: 'noche', bancoK: 'general', bancoM: 'general', modo: 'persona' }); ['Ana', 'Luis', 'Eva'].forEach(nombre => J.entrar({ nombre }));
  J.avanzar(); J.S.k.total = 1; n(6); assert.equal(J.S.fase, 'presenta');
  for (let i = 0; i < 2; i++) { n(3); J.orden('marcar', { op: (J.correcta() + 1) % 4 }); n(4); }
  assert.equal(J.S.m.i, 2); J.orden('sustituir'); assert.notEqual(J.S.fase, 'finTurno'); assert.ok(['empate', 'final'].includes(J.S.fase)); clearTimeout(J.timer);
  ok('Sin nadie para el Millonario, la noche acaba; volver no cierra la pregunta; la voz en off sigue mandando con el anfitrión conectado');
  // En pausa, quien ha perdido la partida recupera su nombre y sus puntos desde otra pestaña; sin pausa, o con su móvil aún conectado, no
  J.crear({ formato: 'kahoot', bancoK: 'general', modo: 'persona' }); const [p1, p2b] = ['Ana', 'Luis'].map(nombre => J.entrar({ nombre }).jugador); n(3); p1.puntos = 3000;
  const viejo = p1.token; J.conexion(p1.id, false); assert.ok(J.entrar({ nombre: 'Ana' }).error, 'sin pausa se quita un nombre');
  J.orden('pausar'); assert.ok(J.S.pausa); assert.ok(J.entrar({ nombre: 'Luis' }).error, 'se quita el nombre a un móvil conectado');
  const otra = J.entrar({ nombre: 'ana' }).jugador; assert.equal(otra?.id, p1.id, 'no vuelve como la misma jugadora'); assert.equal(otra.puntos, 3000); assert.notEqual(otra.token, viejo, 'la pestaña perdida sigue valiendo');
  assert.equal(J.jugadores.length, 2); assert.ok(J.S.pausa, 'volver quita la pausa'); J.avanzar(); J.accion(otra.id, 'responder', { op: 0, q: J.S.q.id }); assert.ok(J.S.q.resp[p1.id], 'quien vuelve no puede responder'); clearTimeout(J.timer); assert.ok(p2b.conectado);
  ok('En pausa, quien cerró el juego vuelve con su nombre y sus puntos; nadie le quita el nombre a un móvil conectado');
  // Vota el público que estaba al abrir la votación; quien ayuda vota con el mismo toque, una sola vez
  J.crear({ formato: 'millonario', bancoM: 'general', modo: 'persona' }); const [c1, h1, e1] = ['Ana', 'Luis', 'Eva'].map(nombre => J.entrar({ nombre }).jugador); J.orden('elegir', { id: c1.id }); n(4);
  assert.equal(J.S.fase, 'abierta'); J.orden('comodin', { cual: 'ayuda' }); J.accion(c1.id, 'ayudante', { id: h1.id }); J.orden('comodin', { cual: 'publico' }); const qv = J.S.q.id;
  const tarde = J.entrar({ nombre: 'Pepe' }).jugador; assert.equal(J.vistaJugador(tarde.id).yo.vota, false, 'quien llega con la votación abierta vota'); J.accion(tarde.id, 'responder', { op: 0, q: qv }); assert.equal(J.S.m.voto.votos[tarde.id], undefined);
  J.accion(h1.id, 'responder', { op: 1, q: qv }); J.accion(h1.id, 'responder', { op: 2, q: qv }); assert.equal(J.S.m.ayuda.opinion, 1); assert.equal(J.S.m.voto.votos[h1.id], 1, 'el toque de quien ayuda vale como su voto, y una vez'); assert.ok(!J.S.m.voto.cerrado);
  J.accion(e1.id, 'responder', { op: 1, q: qv }); assert.ok(J.S.m.voto.cerrado, 'han votado todos y no se cierra'); assert.equal(J.vistaPC().m.voto.total, 2); assert.equal(J.vistaPC().m.voto.pct[1], 100); clearTimeout(J.timer);
  // Una pregunta no sale después de la que da su respuesta (no_despues_de)
  const pares = todas.flatMap(p => p.noDespuesDe.map(x => [p.id, x]));
  assert.ok([['G6016', 'G8018'], ['G200001', 'G200005']].every(([a, x]) => pares.some(p => p[0] === a && p[1] === x)), 'faltan los enlaces del banco general');
  for (let r = 0; r < 30; r++) for (const b of hayFamilia ? ['general', 'familiar'] : ['general']) {
    J.crear({ formato: 'kahoot', bancoK: b, modo: 'persona' }); for (let p; (p = J.sacar(b)); ) J.S.usadas.push(p.id);
    const u = J.S.usadas; assert.ok(pares.every(([a, x]) => !u.includes(a) || !u.includes(x) || u.indexOf(a) < u.indexOf(x)), 'una pregunta sale después de la que da su respuesta');
  }
  ok('Vota el público que estaba al abrir la votación, quien ayuda vota con su toque una vez, y una pregunta no sale tras la que da su respuesta');
  // ---- Medios: foto con zoom, vídeo, canción y recuerdos (archivos de mentira, en una carpeta aparte) ----
  const md = path.join(priv, 'medios-prueba'); mkdirSync(md);
  for (const a of ['bebe.jpg', 'boda.mp4', 'tema.mp3', 'r1.jpg', 'r2.webm', 'otro.jpg']) writeFileSync(path.join(md, a), 'x');
  writeFileSync(path.join(md, 'm.csv'), ['id,pregunta,correcta,falsa1,falsa2,falsa3,dificultad,foto,video,zoom,cancion,recuerdo,pie',
    'M1,¿Quién es este bebé?,Ana,Luis,Eva,Pío,fácil,bebe.jpg,,40 30 4,,r1.jpg|r2.webm,En la playa|En la boda',
    'M2,¿Quién es este bebé?,Eva,Luis,Ana,Pío,fácil,otro.jpg,,,,,', 'M3,¿Dónde fue esta boda?,Sevilla,Cádiz,Jaén,Lugo,fácil,,boda.mp4,,,,',
    'M4,¿Qué canción es?,Una,Dos,Tres,Cuatro,fácil,,,,tema.mp3,,', 'M5,¿Y esta?,Una,Dos,Tres,Cuatro,fácil,falta.jpg,,,,,',
    'M6,¿Y este zoom?,Una,Dos,Tres,Cuatro,fácil,bebe.jpg,,cerca,,,', 'M7,¿Y este vídeo?,Una,Dos,Tres,Cuatro,fácil,,boda.jpg,,,,',
    'M8,¿Quién es este bebé?,Pío,Luis,Eva,Ana,fácil,bebe.jpg,,70 20 4,,,', 'M9,¿Qué boda fue?,Una,Dos,Tres,Cuatro,fácil,,boda.mp4,,falta.mp3,,'].join('\n'));
  const mb = cargarBanco(path.join(md, 'm.csv'), 'familiar', md), [m1, , m3, m4] = mb.preguntas;
  assert.deepEqual(mb.preguntas.map(p => p.id), ['M1', 'M2', 'M3', 'M4', 'M8', 'M9'], 'sin su foto, su vídeo o un zoom que se entienda, no se juega; la misma foto con otro zoom es otra pregunta');
  assert.equal(mb.preguntas[5].medios.sonido, '', 'con vídeo, la canción que falta no quita la pregunta');
  assert.equal(mb.avisos.filter(a => /no se usa la pregunta/.test(a)).length, 3);
  assert.deepEqual(m1.medios.visual, { tipo: 'imagen', archivo: 'bebe.jpg', zoom: { x: 40, y: 30, escala: 4, pocoAPoco: false } });
  assert.deepEqual(m1.medios.despues.map(r => [r.tipo, r.archivo, r.pie]), [['imagen', 'r1.jpg', 'En la playa'], ['video', 'r2.webm', 'En la boda']]);
  assert.equal(m3.medios.visual.tipo, 'video'); assert.equal(m4.medios.sonido, 'tema.mp3');
  const JM = new Juego({ bancos: { general: [], familiar: [m1] }, frases: F, personas: [] }), nada = ['bebe', 'r1', 'r2', 'playa', 'boda'];
  JM.crear({ formato: 'kahoot', bancoK: 'familiar', modo: 'persona' }); const mj = JM.entrar({ nombre: 'Ana' }).jugador; JM.avanzar();
  // A los móviles, ni el anfitrión, ningún archivo ni ningún pie: solo qué lleva la pregunta, para decir dónde mirar
  const limpio = () => { for (const x of [JM.vistaJugador(mj.id), JM.vistaPres()]) assert.ok(!nada.some(n => JSON.stringify(x).includes(n)), 'un móvil recibe un medio: ' + x.rol); };
  assert.equal(JM.vistaPC().q.medios.visual.archivo, 'bebe.jpg'); assert.deepEqual(JM.vistaPC().q.medios.despues, [], 'los recuerdos, antes de la buena');
  assert.equal(JM.vistaJugador(mj.id).q.lleva, 'zoom'); limpio();
  JM.avanzar(); JM.avanzar(); JM.accion(mj.id, 'responder', { op: JM.correcta(), q: 'M1' }); JM.avanzar(); JM.avanzar();
  assert.equal(JM.S.fase, 'resultado'); assert.equal(JM.principal().texto, 'Ver recuerdo'); assert.equal(JM.vistaPC().q.medios.despues.length, 2); limpio();
  JM.avanzar(); assert.equal(JM.vistaPC().recuerdo.archivo, 'r1.jpg'); assert.deepEqual(JM.vistaPres().rec, { i: 0, n: 2, video: false }); limpio();
  assert.equal(JM.principal().texto, 'Siguiente recuerdo');
  JM.orden('recuerdoVisto', { q: 'M1', i: 0 }); assert.equal(JM.S.rec.i, 0, 'con anfitrión, cada recuerdo espera a que pase él');
  JM.orden('pausar'); assert.ok(JM.S.pausa, 'un vídeo se puede parar'); JM.avanzar(); assert.ok(!JM.S.pausa); assert.equal(JM.S.rec.i, 0, 'quitar la pausa no pasa de recuerdo');
  const toque = { fase: 'recuerdo', paso: JM.S.paso, pausa: false, rec: 0 };
  JM.orden('avanzar', toque); JM.orden('avanzar', toque); assert.equal(JM.S.rec.i, 1, 'el segundo toque de un doble toque no se salta un recuerdo');
  assert.deepEqual([JM.vistaPC().recuerdo.archivo, JM.vistaPC().recuerdo.pie], ['r2.webm', 'En la boda']);
  JM.orden('repetir'); assert.equal(JM.vistaPC().recuerdo.rep, 1); assert.equal(JM.principal().texto, 'Ver clasificación');
  JM.avanzar(); assert.equal(JM.S.fase, 'finKahoot');
  // Con la voz en off pasa sola, pero solo con el aviso del recuerdo que se ve: uno repetido tras un corte no se salta el siguiente
  const JV = new Juego({ bancos: { general: [], familiar: [m1] }, frases: F, personas: [] });
  JV.crear({ formato: 'kahoot', bancoK: 'familiar', modo: 'voz' }); const vj = JV.entrar({ nombre: 'Ana' }).jugador; JV.avanzar();
  JV.orden('leido', { q: 'M1', paso: 0 }); JV.orden('leido', { q: 'M1', paso: 4 }); JV.accion(vj.id, 'responder', { op: 1, q: 'M1' });
  await hasta(() => JV.S.fase === 'resultado', 'resultado con la voz', 20000); JV.avanzar(); assert.equal(JV.S.fase, 'recuerdo');
  JV.orden('recuerdoVisto', { q: 'M1', i: 0 }); assert.equal(JV.S.rec.i, 1); JV.orden('recuerdoVisto', { q: 'M1', i: 0 }); assert.equal(JV.S.rec.i, 1, 'un aviso repetido se salta un recuerdo');
  JV.orden('recuerdoVisto', { q: 'M1', i: 1 }); assert.equal(JV.S.fase, 'finKahoot'); clearTimeout(JV.timer);
  ok('Fotos con zoom, vídeos, canciones y varios recuerdos: se comprueban al cargar, salen en su momento, no llegan a ningún móvil y se pueden parar');
  // El Kahoot de la familia: siempre de 15, primero las que llevan medios; las que sobran, al Millonario en su nivel
  const texto = [...banco.values()].filter(p => p.banco === 'general').slice(0, 30).map((p, i) => ({ ...p, id: 'T' + i, banco: 'familiar', dificultad: ['facil', 'media', 'dificil'][i % 3], noDespuesDe: [] }));
  const conM = new Set(mb.preguntas.map(p => p.id)), JK = new Juego({ bancos: { general: [], familiar: [...texto, ...mb.preguntas] }, frases: F, personas: [] });
  JK.crear({ formato: 'noche', bancoK: 'familiar', bancoM: 'familiar', modo: 'persona', cuantas: '10' }); assert.equal(JK.S.k.max, 15, 'el Kahoot de la familia no es de 15');
  const salen = []; for (let i = 0; i < 15; i++) { const p = JK.sacar('familiar'); JK.S.usadas.push(p.id); salen.push(p.id); }
  assert.ok(salen.slice(0, conM.size).every(id => conM.has(id)), 'una de solo texto sale antes que una con medios');
  JK.crear({ formato: 'noche', bancoK: 'familiar', bancoM: 'familiar', modo: 'persona' }); JK.S.usadas.push(...[...conM].slice(0, 4)); JK.S.parte = 'millonario';
  const nivel = JK.sacar('familiar', 'facil'); assert.ok(conM.has(nivel.id), 'una con medios que sobra no va al Millonario');
  JK.crear({ formato: 'kahoot', bancoK: 'general', modo: 'persona', cuantas: '10' }); assert.equal(JK.S.k.max, 10, 'el general no respeta cuántas se eligen'); clearTimeout(JK.timer);
  ok('El Kahoot de la familia es de 15 y saca primero las preguntas con foto, vídeo o canción; las que sobran van al Millonario');
  console.log('\n  Todo correcto\n');
} catch (e) { console.error('\n  FALLO:', e.message, '\n', e.stack); process.exitCode = 1; } finally { srv?.kill(); rmSync(priv, { recursive: true, force: true }); setTimeout(() => process.exit(), 200); }
