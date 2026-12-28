// Motor del juego. Decide todo: estado, tiempo, puntos y quién puede responder.
import { randomUUID } from 'node:crypto';

export const T = { limite: 30000, pleno: 10000, votar: 30000, suspense: 4500, cerrada: 2800 };
export const NIVELES = 10, MAX_JUGADORES = 20, KAHOOT_FAMILIAR = 15; // el Kahoot de la familia, siempre de 15: elegir cuántas es del general
// Las preguntas que llevan foto, vídeo, canción o recuerdo: en la familia salen antes que las de solo texto
const conMedios = p => !!(p.medios?.visual || p.medios?.sonido || p.medios?.despues?.length);
const dificultadNivel = n => (n <= 3 ? 'facil' : n <= 7 ? 'media' : 'dificil');
const CERCANAS = { facil: ['facil', 'media', 'dificil'], media: ['media', 'dificil', 'facil'], dificil: ['dificil', 'media', 'facil'] };

export function puntosPorTiempo(ms) {
  if (ms <= T.pleno) return 1000;
  return Math.round(1000 - 500 * Math.min(1, (ms - T.pleno) / (T.limite - T.pleno)));
}

export class Juego {
  constructor({ bancos, frases, personas, alCambiar = () => {}, azar = Math.random }) {
    Object.assign(this, { bancos, frases, personas, alCambiar, azar });
    this.porId = new Map(Object.values(bancos).flat().map(p => [p.id, p]));
    this.S = null; this.timer = null;
  }

  // ---------- utilidades ----------
  mezclar(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  codigo() { return String(1000 + Math.floor(this.azar() * 9000)); }
  get jugadores() { return Object.values(this.S.jugadores).filter(j => !j.libre); }
  // Con la voz en off la partida va sola y cada jugador lleva lo suyo, aunque el móvil del anfitrión siga conectado: sus botones son un extra
  get hayPresentador() { return this.S.modo === 'persona'; }
  get automatico() { return !this.hayPresentador; } // S.voz solo dice si la tele habla
  get turno() { return this.S.m?.lista[this.S.m.i] ?? null; }
  get esKahoot() { return this.S.parte === 'kahoot'; }

  cambio() { this.programar(); this.alCambiar(this.S); }

  programar() {
    clearTimeout(this.timer);
    const S = this.S; if (!S || S.pausa) return;
    // Si cambia quién lleva la partida con la correcta o la definitiva esperando, su reloj se pone o se quita
    if (['definitiva', 'cerrada'].includes(S.fase)) S.hasta = this.automatico ? S.hasta || Date.now() + (S.fase === 'cerrada' ? T.cerrada : T.suspense) : null;
    let fin = null;
    if (S.fase === 'abierta' && S.q.limite) fin = S.q.t0 + T.limite;
    if (S.fase === 'abierta' && S.m?.voto?.hasta) fin = S.m.voto.hasta;
    if ((S.fase === 'definitiva' || S.fase === 'cerrada') && S.hasta) fin = S.hasta;
    if (fin === null) return;
    this.timer = setTimeout(() => this.vence(), Math.max(0, fin - Date.now()));
  }
  vence() {
    const S = this.S;
    if (S.pausa) return;
    if (S.fase === 'abierta' && S.m?.voto?.hasta) { this.cerrarVoto(); return this.cambio(); }
    if (S.fase === 'abierta' && S.q.limite) { this.cerrar(); return this.cambio(); }
    if (S.fase === 'definitiva') { this.resolver(); return this.cambio(); }
    if (S.fase === 'cerrada') { this.revelar(); return this.cambio(); }
  }

  // ---------- sala ----------
  // El anfitrión es de la aplicación, no de la partida: llega con su código y su token, y sigue siéndolo en la siguiente
  crear({ formato, bancoK, bancoM, modo, premio, cuantas }, anf = {}) {
    const ok = (v, l, d) => (l.includes(v) ? v : d);
    clearTimeout(this.timer);
    const codigoPres = anf.codigo || this.codigo(); let codigo; do codigo = this.codigo(); while (codigo === codigoPres);
    formato = ok(formato, ['noche', 'kahoot', 'millonario'], 'noche');
    modo = ok(modo, ['persona', 'voz'], 'persona'); bancoK = ok(bancoK, ['familiar', 'general'], 'familiar');
    this.S = {
      codigo, codigoPres, formato, modo, voz: modo === 'voz', presConectado: !!anf.conectado,
      bancoK, bancoM: ok(bancoM, ['familiar', 'general'], 'general'),
      premio: String(premio || '').slice(0, 80), parte: formato === 'millonario' ? 'millonario' : 'kahoot',
      fase: 'sala', paso: 0, pausa: null, jugadores: {}, usadas: [], q: null, k: { i: 0, total: 0, max: bancoK === 'familiar' ? KAHOOT_FAMILIAR : [10, 15, 20].includes(+cuantas) ? +cuantas : 20 }, m: null, elegidos: [], ganador: null, hasta: null,
    };
    this.cambio();
  }
  restaurar(S) {
    this.S = S; S.presConectado = false;
    if (S.fase === 'recuerdo') S.rec ??= { i: 0, rep: 0 }; // una partida guardada antes de que hubiera varios recuerdos
    // vuelve: estaba conectado y su móvil aún no ha vuelto; la pregunta abierta le espera hasta que vuelva o se acabe el tiempo
    for (const j of Object.values(S.jugadores)) { j.vuelve = !!(j.conectado || j.vuelve); j.conectado = false; }
    if (['abierta', 'definitiva', 'lectura', 'cerrada'].includes(S.fase) && !S.pausa) S.pausa = S.guardado || Date.now();
    this.alCambiar(S);
  }

  // En pausa, quien ha perdido la partida (cerró la pestaña, cambió de móvil) recupera su nombre y sus puntos sin que nadie se lo
  // libere, si su móvil anterior ya no está conectado
  recuperable(j) { return !!this.S.pausa && !j.conectado; }
  entrar({ persona, nombre }) {
    const S = this.S;
    let j;
    if (persona) {
      if (!this.personas.some(p => p.nombre === persona)) return { error: 'Ese nombre no está en la lista' };
      j = Object.values(S.jugadores).find(x => x.familia && x.nombre === persona);
      if (j && !j.libre && !this.recuperable(j)) return { error: `${persona} ya está dentro. Si eres tú, pide que liberen tu nombre` };
    } else {
      nombre = String(nombre || '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}\p{Co}<>"'`&]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!nombre) return { error: 'Escribe tu nombre' };
      const clave = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), igual = x => clave(x) === clave(nombre); // sin tildes ni mayúsculas
      j = Object.values(S.jugadores).find(x => !x.familia && (x.libre || this.recuperable(x)) && igual(x.nombre)); // un invitado liberado vuelve con sus puntos
      if (!j && (this.jugadores.some(x => igual(x.nombre)) || this.personas.some(p => igual(p.nombre)))) return { error: 'Ese nombre ya está en uso. Si eres tú, pide que liberen tu nombre' };
    }
    if ((!j || j.libre) && this.jugadores.length >= MAX_JUGADORES) return { error: 'La sala está llena' };
    const nuevo = !j;
    if (j) { j.libre = false; j.token = randomUUID(); }
    else {
      j = { id: randomUUID().slice(0, 8), token: randomUUID(), nombre: persona || nombre, familia: !!persona, puntos: 0, tiempo: 0, aciertos: 0, fallos: {}, libre: false };
      S.jugadores[j.id] = j;
      if (S.q && ['lectura', 'abierta', 'cerrada'].includes(S.fase)) S.q.fuera.push(j.id);
    }
    // Quien llega con el Kahoot ya acabado no pasa al Millonario, y tiene su frase sin cambiar las que ya se han visto
    if (S.formato !== 'millonario' && (S.parte === 'millonario' || ['finKahoot', 'final', 'cierre'].includes(S.fase)) && !j.frase) {
      if (nuevo) j.tarde = true;
      j.frase = this.frase(j, 'media', new Set(this.jugadores.map(x => x.frase)));
    }
    j.conectado = true; j.vuelve = false; this.cambio();
    return { jugador: j };
  }
  // Volver nunca cierra la pregunta ni la votación; irse sí puede, si ya solo faltaba quien se va
  conexion(id, conectado) { const j = this.S?.jugadores[id]; if (j) { j.conectado = conectado; j.vuelve = false; if (!conectado) this.revisar(); this.cambio(); } }
  presentador(conectado) { if (this.S) { this.S.presConectado = conectado; if (!conectado) this.revisar(); this.cambio(); } }

  // ---------- preguntas ----------
  disponibles(banco) {
    const u = new Set(this.S.usadas);
    return this.bancos[banco].filter(p => !u.has(p.id) && !p.noDespuesDe.some(x => u.has(x)));
  }
  sacar(banco, dificultad) {
    let c = [];
    for (const b of [banco, banco === 'familiar' ? 'general' : 'familiar']) {
      const d = this.disponibles(b);
      if (dificultad) for (const x of CERCANAS[dificultad]) { c = d.filter(p => p.dificultad === x); if (c.length) break; }
      else c = d;
      // De la familia, primero las que llevan foto, vídeo, canción o recuerdo: llenan el Kahoot, y las que sobran van al Millonario
      // (en el nivel que toca: la dificultad manda)
      if (b === 'familiar') { const m = c.filter(conMedios); if (m.length) c = m; }
      if (c.length || this.esKahoot) break; // el Kahoot no mezcla bancos
    }
    if (!c.length) return null;
    if (this.esKahoot && banco === 'general') { // reparte las décadas
      const n = {}; for (const id of this.S.usadas) { const d = this.porId.get(id)?.decada; n[d] = (n[d] || 0) + 1; }
      const min = Math.min(...c.map(p => n[p.decada] || 0)); c = c.filter(p => (n[p.decada] || 0) === min);
    }
    return c[Math.floor(this.azar() * c.length)];
  }
  plantear(p, { limite = false, desempate = false } = {}) {
    const S = this.S;
    S.usadas.push(p.id);
    S.q = { id: p.id, orden: this.mezclar([0, 1, 2, 3]), limite, desempate, t0: null, resp: {}, fuera: [], delta: {}, quitadas: [], eleccion: null, vista: false, rep: 0 }; // rep: cuántas veces se ha pedido repetir su vídeo o su canción
    if (S.m) { S.m.voto = null; S.m.ayuda = null; }
    for (const j of Object.values(S.jugadores)) j.vuelve = false;
    S.fase = 'lectura'; S.paso = 0; S.pausa = null;
  }
  correcta() { return this.S.q.orden.indexOf(0); }
  repetible() { const m = this.porId.get(this.S.q.id).medios; return m.visual?.tipo === 'video' || !!m.sonido; }

  siguienteKahoot() {
    const S = this.S;
    const p = S.k.i < S.k.total ? this.sacar(S.bancoK) : null;
    if (!p) return this.finKahoot();
    S.k.i++; this.plantear(p, { limite: true });
    if (!this.disponibles(S.bancoK).length) S.k.total = S.k.i; // las preguntas enlazadas se excluyen entre sí: la última dice «N de N»
  }
  abrir() { this.S.fase = 'abierta'; this.S.q.t0 = Date.now(); }
  participantes() {
    const S = this.S;
    if (S.q?.desempate) return S.m.empatados.map(id => S.jugadores[id]).filter(Boolean);
    return this.jugadores.filter(j => !S.q?.fuera.includes(j.id));
  }
  cierreAutomatico() {
    const S = this.S;
    if (S.fase !== 'abierta' || S.pausa || !S.q.limite) return;
    const p = this.participantes(), falta = p.filter(j => (j.conectado || j.vuelve) && !S.q.resp[j.id]);
    if (S.q.desempate) { if (Object.values(S.q.resp).some(r => r.op === this.correcta()) || (p.length && p.every(j => S.q.resp[j.id]))) this.cerrar(); }
    else if (!this.hayPresentador && Object.keys(S.q.resp).length && !falta.length) this.cerrar();
  }
  // El voto del público se cierra cuando ha votado todo el que sigue conectado; sin ningún voto, no (se habrían ido todos)
  cierreVoto() {
    const S = this.S, v = S.m?.voto;
    if (S.fase === 'abierta' && !S.pausa && v?.hasta && Object.keys(v.votos).length && this.votantes().filter(x => x.conectado || x.vuelve).every(x => v.votos[x.id] !== undefined)) this.cerrarVoto(); // tras un reinicio, espera a los que van a volver
  }
  revisar() { this.cierreAutomatico(); this.cierreVoto(); } // tras una respuesta, una salida, una pausa que acaba o un nombre liberado
  // Se acaba el tiempo: nadie más responde, y la correcta espera. Con la voz en off sale sola; con anfitrión, cuando él quiera.
  cerrar() {
    const S = this.S;
    if (S.q.desempate) return this.revelar(); // en el desempate gana el primero que acierta: sin espera
    S.fase = 'cerrada'; S.hasta = this.automatico ? Date.now() + T.cerrada : null;
  }
  revelar() {
    const S = this.S, q = S.q, ok = this.correcta();
    if (q.desempate) {
      const g = Object.entries(q.resp).filter(([, r]) => r.op === ok).sort((a, b) => a[1].ms - b[1].ms)[0];
      if (g) S.ganador = g[0];
    } else {
      const persona = this.porId.get(q.id).persona;
      // Quien respondió y luego liberó su nombre conserva lo que ganó: al volver a entrar, lo tiene
      for (const j of Object.values(S.jugadores).filter(j => !q.fuera.includes(j.id) && (!j.libre || q.resp[j.id]))) {
        const r = q.resp[j.id], bien = r?.op === ok, pts = bien ? puntosPorTiempo(r.ms) : 0;
        q.delta[j.id] = { pts, ms: bien ? r.ms : 0, bien, persona: bien ? [] : persona };
        j.puntos += pts; j.tiempo += bien ? r.ms : 0; j.aciertos += bien ? 1 : 0;
        if (!bien) for (const x of persona) j.fallos[x] = (j.fallos[x] || 0) + 1;
      }
    }
    S.fase = 'resultado';
  }
  ranking() { return [...this.jugadores].sort((a, b) => b.puntos - a.puntos || a.tiempo - b.tiempo); }
  clasificables() { return this.ranking().filter(j => !j.tarde); } // quien jugó el Kahoot, para el Millonario

  finKahoot() {
    const S = this.S; S.fase = 'finKahoot'; S.q = null; S.podioVisto = false;
    const r = this.ranking(); this.repartirFrases(r);
    if (S.formato === 'kahoot') S.ganador = r[0]?.id ?? null;
  }
  repartirFrases(r) {
    const n = r.length, usadas = new Set();
    const tercio = n > 3 ? Math.min(Math.floor(n / 3), n - 3) : 0;
    r.forEach((j, i) => { j.frase = this.frase(j, i < 3 ? 'podio' : i >= n - tercio ? 'final' : 'media', usadas); usadas.add(j.frase); });
  }
  frase(j, zona, usadas) {
    const F = this.frases[this.S.bancoK];
    const persona = Object.entries(j.fallos).filter(([p]) => p !== j.nombre).sort((a, b) => b[1] - a[1])[0]?.[0];
    const vale = f => !(f.includes('(persona)') && (!persona || !j.familia)) && !(/abuelos/.test(f) && !j.familia);
    const c = this.mezclar(F[zona].filter(vale)).map(f => f.replace('(persona)', persona));
    return c.find(x => !usadas.has(x)) ?? c[0] ?? '';
  }

  // ---------- millonario ----------
  empezarMillonario(ids) {
    const S = this.S; S.parte = 'millonario'; S.q = null; S.fase = 'presenta';
    S.m = { i: 0, voto: null, ayuda: null, empatados: [], lista: ids.map(id => ({ id, nivel: 0, final: null, com: { c50: true, publico: true, ayuda: true } })) };
  }
  siguienteMillonario() {
    const t = this.turno; if (!t) { this.S.fase = 'final'; this.S.q = null; return; } // sin concursantes no hay escalera
    const p = this.sacar(this.S.bancoM, dificultadNivel(t.nivel + 1));
    if (!p) { t.final = t.nivel; this.S.fase = 'finTurno'; this.S.q = null; return; }
    this.plantear(p);
  }
  resolver() {
    const S = this.S, t = this.turno, bien = S.q.eleccion === this.correcta();
    S.fase = 'resultado'; S.q.bien = bien;
    // Fallar acaba el turno con lo acertado hasta ahí: no hay niveles a salvo ni plantarse
    if (bien) { t.nivel++; if (t.nivel === NIVELES) t.final = NIVELES; }
    else t.final = t.nivel;
  }
  usados(t) { return Object.values(t.com).filter(x => !x).length; }
  acabarMillonario() {
    const S = this.S, l = S.m.lista, max = Math.max(...l.map(t => t.final));
    let c = l.filter(t => t.final === max); const min = Math.min(...c.map(t => this.usados(t)));
    c = c.filter(t => this.usados(t) === min);
    if (c.length === 1) { S.ganador = c[0].id; S.fase = 'final'; S.q = null; }
    else { S.m.empatados = c.map(t => t.id); S.fase = 'empate'; S.q = null; }
  }
  cerrarVoto() { const v = this.S.m.voto; v.hasta = null; v.cerrado = true; }
  publico() { const t = this.turno; return this.jugadores.filter(j => j.id !== t?.id); }
  // La ayuda espera a quien la dé: aún sin elegir, o con quien se eligió ya desconectado, se puede elegir a otro
  ayudaLibre() { const S = this.S, a = S.m?.ayuda; return S.fase === 'abierta' && !!a && a.opinion === null && !S.jugadores[a.de]?.conectado; }
  // Un jugador de verdad de esta partida, a partir de un id que llega en un mensaje (no un nombre heredado como '__proto__')
  jugador(id) { return typeof id === 'string' && Object.hasOwn(this.S.jugadores, id) ? this.S.jugadores[id] : null; }
  // Quién vota al público: los que estaban cuando se abrió la votación (una partida guardada de antes, todo el público)
  votantes() { const de = this.S.m?.voto?.de; return de ? this.publico().filter(j => de.includes(j.id)) : this.publico(); }
  puedeVotar(id) { const v = this.S.m?.voto; return !!v?.hasta && v.votos[id] === undefined && this.votantes().some(j => j.id === id); }
  ayudantes() { const l = this.publico().filter(x => x.conectado).map(x => ({ id: x.id, nombre: x.nombre })); return l.length ? l : undefined; }

  // ---------- botón principal ----------
  principal() { // el texto del botón y su icono (public/icons.js)
    const S = this.S, si = (texto, listo = true, ico = 'siguiente') => ({ texto, listo, ico });
    if (S.pausa) return si('Continuar', true, 'play');
    switch (S.fase) {
      case 'sala': return S.parte === 'millonario'
        ? (S.elegidos.length ? si('Empezar', true, 'play') : si('Elige concursantes', false, 'personas')) : si('Empezar', this.jugadores.length > 0, 'play');
      case 'lectura': return S.paso === 0 ? si('Mostrar respuestas', true, 'ojo') : S.paso < 4 ? si('Siguiente respuesta', true, 'unaauna')
        : this.esKahoot || S.q.desempate ? si('Iniciar tiempo', true, 'reloj') : si('Abrir respuestas', true, 'play');
      case 'cerrada': return si('Mostrar la correcta', true, 'check');
      case 'abierta':
        if (S.m?.voto?.hasta) return si('Cerrar votación', true, 'publico');
        if (S.q.limite) return si('Cerrar pregunta', true, 'bandera');
        return si('Respuesta definitiva', S.q.eleccion !== null, 'candado');
      case 'definitiva': return si('Mostrar resultado', true, 'ojo');
      case 'resultado': {
        if (this.recuerdos().length && !S.q.vista) return si('Ver recuerdo', true, 'foto');
        return this.despues();
      }
      // Los recuerdos, uno detrás de otro; tras el último, lo que venía después del resultado
      case 'recuerdo': return (this.S.rec?.i ?? 0) + 1 < this.recuerdos().length ? si('Siguiente recuerdo', true, 'foto') : this.despues();
      default: return this.principalResto();
    }
  }
  recuerdos() { return this.S.q ? this.porId.get(this.S.q.id).medios.despues : []; }
  despues() { // el botón para dejar la pregunta, ya vista entera
    const S = this.S, si = (texto, listo = true, ico = 'siguiente') => ({ texto, listo, ico });
    if (S.q.desempate) return S.ganador ? si('Ver ganador', true, 'corona') : si('Otra pregunta');
    if (this.esKahoot) return S.k.i < S.k.total ? si('Siguiente pregunta') : si('Ver clasificación', true, 'trofeo');
    return this.turno.final === null ? si('Siguiente pregunta') : si('Continuar', true, 'play');
  }
  principalResto() {
    const S = this.S, si = (texto, listo = true, ico = 'siguiente') => ({ texto, listo, ico });
    switch (S.fase) {
      case 'finKahoot': return S.formato === 'noche' && this.clasificables().length ? si('Pasar al Millonario') : S.ganador ? si('Ver ganador', true, 'corona') : si('Terminar', true, 'bandera');
      case 'presenta': return si('Empezar turno', !!this.turno, 'play');
      case 'finTurno': return S.m.i + 1 < S.m.lista.length ? si('Siguiente concursante') : si('Ver resultado', true, 'trofeo');
      case 'empate': return si('Pregunta rápida', true, 'reloj');
      case 'final': return si('Ver la frase final', true, 'estrella'); // siempre: el trofeo sube y queda la frase (public/screen.js, cierre)
      default: return si('Fin', false, 'bandera');
    }
  }

  avanzar() {
    const S = this.S;
    if (!this.principal().listo) return;
    if (S.pausa) return this.pausar();
    switch (S.fase) {
      case 'sala':
        if (S.parte === 'millonario') this.empezarMillonario(S.elegidos);
        else { S.k.total = Math.min(S.bancoK === 'familiar' ? KAHOOT_FAMILIAR : S.k.max ?? 20, this.disponibles(S.bancoK).length); this.siguienteKahoot(); } // cuántas: la familia, 15; el general, lo que se eligió al crearla (10, 15 o 20). También en una partida guardada de antes
        break;
      // paso: cuántas respuestas se ven. El botón principal las enseña todas de una vez, o la siguiente si ya van saliendo una a una
      case 'lectura': if (S.paso === 0) S.paso = 4; else if (S.paso < 4) S.paso++; else this.abrir(); break;
      case 'cerrada': this.revelar(); break;
      case 'abierta':
        if (S.m?.voto?.hasta) this.cerrarVoto();
        else if (S.q.limite) this.cerrar();
        else { S.q.ayudaPend = S.m.ayuda?.opinion == null ? S.m.ayuda : null; S.m.ayuda = S.m.ayuda?.opinion != null ? S.m.ayuda : null; S.fase = 'definitiva'; S.hasta = this.automatico ? Date.now() + T.suspense : null; } // con anfitrión, el resultado lo descubre él
        break;
      case 'definitiva': this.resolver(); break;
      case 'resultado': {
        if (this.recuerdos().length && !S.q.vista) { S.q.vista = true; S.fase = 'recuerdo'; S.rec = { i: 0, rep: 0 }; break; }
        this.trasResultado(); break;
      }
      case 'recuerdo':
        S.rec ??= { i: 0, rep: 0 }; // una partida guardada antes de que hubiera varios recuerdos
        if (S.rec.i + 1 < this.recuerdos().length) S.rec = { i: S.rec.i + 1, rep: 0 }; else this.trasResultado();
        break;
      case 'finKahoot': { // sin nadie que haya jugado el Kahoot, la noche acaba aquí, sin ganador
        const r = this.clasificables().slice(0, 3);
        if (S.formato === 'noche' && r.length) this.empezarMillonario(r.reverse().map(j => j.id));
        else S.fase = 'final';
        break;
      }
      case 'presenta': this.siguienteMillonario(); break;
      case 'finTurno': if (S.m.i + 1 < S.m.lista.length) { S.m.i++; S.q = null; S.fase = 'presenta'; } else this.acabarMillonario(); break;
      case 'empate': this.preguntaRapida(); break;
      case 'final': S.fase = 'cierre'; break;
    }
    this.cambio();
  }
  preguntaRapida() {
    const S = this.S, p = this.sacar(S.bancoM, 'media');
    if (!p) { S.ganador = S.m.empatados[0]; S.fase = 'final'; return; }
    this.plantear(p, { limite: true, desempate: true });
  }
  trasResultado() {
    const S = this.S;
    if (S.q.desempate) { if (S.ganador) { S.fase = 'final'; S.q = null; } else this.preguntaRapida(); }
    else if (this.esKahoot) this.siguienteKahoot();
    else if (this.turno.final === null) this.siguienteMillonario();
    else S.fase = 'finTurno';
  }
  pausar() {
    const S = this.S;
    if (!S.pausa) { if (!['lectura', 'abierta', 'definitiva', 'recuerdo'].includes(S.fase)) return; S.pausa = Date.now(); } // en el recuerdo, para parar un vídeo
    else {
      const d = Date.now() - S.pausa; S.pausa = null;
      if (S.q?.t0) S.q.t0 += d;
      if (S.m?.voto?.hasta) S.m.voto.hasta += d;
      if (S.hasta) S.hasta += d;
      this.revisar();
    }
    this.cambio();
  }

  // Órdenes del anfitrión y del PC. Devuelve un texto si no se puede hacer.
  orden(a, d = {}) {
    const S = this.S; if (!S) return;
    switch (a) {
      case 'avanzar': // quien pulsa dice qué estaba viendo: si ya ha cambiado, el segundo toque de un doble toque no se salta un paso
        if (d.fase !== undefined && (d.fase !== S.fase || d.paso !== S.paso || !!d.pausa !== !!S.pausa)) return false;
        if (S.fase === 'recuerdo' && d.rec !== undefined && d.rec !== (S.rec?.i ?? 0)) return false; // de un recuerdo al siguiente no cambia la fase
        return this.avanzar();
      case 'leido': // el PC ha terminado de leer
        if (this.automatico && !S.pausa && S.fase === 'lectura' && d.q === S.q.id && d.paso === S.paso) this.avanzar();
        return;
      case 'recuerdoVisto': // la tele ha acabado de enseñar uno: dice cuál, para que un aviso repetido tras un corte no se salte el siguiente
        if (this.automatico && !S.pausa && S.fase === 'recuerdo' && d.q === S.q.id && d.i === (S.rec?.i ?? 0)) this.avanzar();
        return;
      case 'podioVisto': if (S.fase === 'finKahoot' && !S.podioVisto) { S.podioVisto = true; this.cambio(); } return; // la tele ya ha descubierto el podio
      case 'repetir': case 'repetirRecuerdo': // otra vez el recuerdo que se ve, o el vídeo o la canción de la pregunta
        if (S.fase === 'recuerdo') { S.rec ??= { i: 0, rep: 0 }; S.rec.rep++; return this.cambio(); }
        if (['lectura', 'abierta'].includes(S.fase) && this.repetible()) { S.q.rep = (S.q.rep || 0) + 1; return this.cambio(); }
        return;
      case 'marcar': // el anfitrión marca la respuesta que dice en voz alta quien concursa, por si su móvil falla
        if (S.fase !== 'abierta' || S.q.limite || S.m?.voto?.hasta || !Number.isInteger(d.op) || d.op < 0 || d.op > 3 || S.q.quitadas.includes(d.op)) return;
        S.q.eleccion = d.op; return this.cambio();
      case 'ayudante': // el anfitrión elige quién ayuda, si quien concursa no puede
        if (!this.ayudaLibre() || !this.jugador(d.id)?.conectado || S.jugadores[d.id].libre || d.id === this.turno?.id) return;
        S.m.ayuda.de = d.id; return this.cambio();
      case 'volver': // con anfitrión, la respuesta definitiva aún se puede cambiar antes de descubrirla
        if (S.fase !== 'definitiva' || this.automatico || S.q.desempate) return;
        if (S.q.ayudaPend) { S.m.ayuda = S.q.ayudaPend; S.q.ayudaPend = null; } // la ayuda que aún pensaba sigue pedida
        S.fase = 'abierta'; S.hasta = null; return this.cambio();
      case 'respuestas': // una a una, o el resto de golpe
        if (S.fase !== 'lectura' || S.pausa || S.paso >= 4 || this.automatico) return; // con la voz en off, las lee ella
        S.paso = d.cual === 'una' ? S.paso + 1 : 4; return this.cambio();
      case 'pausar': return this.pausar();
      case 'voz': S.voz = !S.voz; return this.cambio();
      case 'musica': S.musica = S.musica === false; return this.cambio(); // la música y los efectos de la tele
      case 'calma': S.calma = !S.calma; return this.cambio(); // la tele sin movimientos rápidos, para quien se marea
      case 'anular': return this.anular();
      case 'expulsar': {
        const j = this.jugador(d.id); if (!j) return;
        S.elegidos = S.elegidos.filter(x => x !== j.id);
        const enJuego = S.fase !== 'sala';
        if (j.familia || enJuego) { j.libre = true; j.token = null; j.conectado = false; j.vuelve = false; } else delete S.jugadores[j.id];
        this.revisar(); return this.cambio();
      }
      case 'elegir': // concursantes del Millonario sin Kahoot previo
        if (S.fase !== 'sala' || S.parte !== 'millonario' || !this.jugador(d.id)) return;
        if (S.elegidos.includes(d.id)) S.elegidos = S.elegidos.filter(x => x !== d.id);
        else if (S.elegidos.length < 5) S.elegidos.push(d.id); else return 'Máximo cinco concursantes';
        return this.cambio();
      case 'sustituir': { // el clasificado no quiere concursar
        if (S.fase !== 'presenta' || !this.turno) return;
        S.descartados = [...(S.descartados || []), this.turno.id];
        // En la noche entra el siguiente de la clasificación; en un Millonario suelto, nadie: se le quita de la lista
        const s = S.formato === 'noche' && this.clasificables().find(j => !S.descartados.includes(j.id) && !S.m.lista.some(t => t.id === j.id));
        if (s) this.turno.id = s.id;
        else if (S.m.lista.length > 1) { S.m.lista.splice(S.m.i, 1); if (S.m.i >= S.m.lista.length) { S.m.i = S.m.lista.length - 1; this.acabarMillonario(); } }
        else return 'No queda nadie más para concursar';
        return this.cambio();
      }
      case 'comodin': return this.comodin(d.cual);
    }
  }
  anular() {
    const S = this.S;
    if (!S.q || !['lectura', 'abierta', 'cerrada', 'resultado'].includes(S.fase)) return;
    if (this.esKahoot) {
      for (const [id, x] of Object.entries(S.q.delta)) {
        const j = S.jugadores[id]; if (!j) continue;
        j.puntos -= x.pts; j.tiempo -= x.ms; if (x.bien) j.aciertos--;
        for (const p of x.persona) j.fallos[p]--;
      }
      S.k.i--; if (!this.disponibles(S.bancoK).length) S.k.total = S.k.i;
      this.siguienteKahoot();
    } else if (S.q.desempate) { S.ganador = null; this.preguntaRapida(); }
    else {
      const t = this.turno;
      if (S.fase === 'resultado') { if (S.q.bien) t.nivel--; t.final = null; }
      // los comodines gastados en una pregunta anulada se devuelven
      for (const c of S.q.gastados || []) t.com[c] = true;
      this.siguienteMillonario();
    }
    S.pausa = null; // si no queda otra pregunta, la pausa no pasa a lo que venga después
    this.cambio();
  }
  comodin(cual) {
    const S = this.S, t = this.turno;
    if (!['c50', 'publico', 'ayuda'].includes(cual) || S.fase !== 'abierta' || S.pausa || !t || S.q.desempate || !t.com[cual]) return;
    if (S.m.voto?.hasta) return 'Espera a que termine la votación';
    if (cual !== 'c50' && !this.publico().some(j => j.conectado)) return 'No hay nadie conectado en el público';
    if (cual === 'c50') {
      S.q.quitadas = this.mezclar([0, 1, 2, 3].filter(i => i !== this.correcta())).slice(0, 2);
      if (S.q.quitadas.includes(S.q.eleccion)) S.q.eleccion = null;
    } else if (cual === 'publico') S.m.voto = { hasta: Date.now() + T.votar, votos: {}, cerrado: false, de: this.publico().filter(j => j.conectado || j.vuelve).map(j => j.id) };
    else if (cual === 'ayuda') S.m.ayuda = { de: null, opinion: null };
    t.com[cual] = false; (S.q.gastados ||= []).push(cual);
    this.cambio();
  }

  // ---------- acciones del móvil de un jugador ----------
  accion(id, a, d = {}) {
    const S = this.S, j = S?.jugadores[id]; if (!j || j.libre || S.pausa) return;
    const op = Number.isInteger(d.op) && d.op >= 0 && d.op < 4 ? d.op : null;
    const soy = this.turno?.id === id && !S.q?.desempate, mando = soy && !this.hayPresentador;
    if (a === 'responder') {
      if (S.fase !== 'abierta' || op === null) return;
      if (S.q.limite) {
        if (S.q.resp[id] || !this.participantes().some(x => x.id === id) || d.q !== S.q.id) return;
        const ms = Date.now() - S.q.t0; if (ms > T.limite) return;
        S.q.resp[id] = { op, ms }; this.revisar(); return this.cambio();
      }
      if (S.q.quitadas.includes(op) || d.q !== S.q.id) return;
      if (soy) { if (S.m.voto?.hasta) return; S.q.eleccion = op; return this.cambio(); }
      // Quien ayuda también es público: con la votación abierta, su toque es su opinión y su voto
      if (S.m.ayuda?.de === id && S.m.ayuda.opinion === null) { // quien ayuda opina con un toque, que vale también como su voto si hay votación
        S.m.ayuda.opinion = op;
        if (this.puedeVotar(id)) { S.m.voto.votos[id] = op; this.revisar(); }
        return this.cambio();
      }
      if (this.puedeVotar(id)) { S.m.voto.votos[id] = op; this.revisar(); return this.cambio(); }
      return;
    }
    if (a === 'ayudante' && soy && this.ayudaLibre() && this.jugador(d.id)?.conectado && !S.jugadores[d.id].libre && d.id !== id) { S.m.ayuda.de = d.id; return this.cambio(); }
    if (!mando) return;
    if (a === 'definitiva' && S.fase === 'abierta' && !S.m.voto?.hasta && S.q.eleccion !== null) return this.avanzar();
    if (a === 'comodin') return this.comodin(d.cual);
  }

  // ---------- lo que ve cada pantalla ----------
  comun() {
    const S = this.S, t0 = S.pausa || Date.now(), nombre = id => S.jugadores[id]?.nombre ?? '';
    const v = { codigo: S.codigo, formato: S.formato, parte: S.parte, fase: S.fase, paso: S.paso, pausa: !!S.pausa, voz: S.voz, modo: S.modo, automatico: this.automatico,
      presConectado: S.presConectado, principal: this.principal(), premio: S.premio, restante: null, limite: S.m?.voto?.hasta ? T.votar : T.limite, ganador: nombre(S.ganador), musica: S.musica !== false, calma: !!S.calma };
    if (S.q) {
      const p = this.porId.get(S.q.id), q = S.q, ver = S.fase !== 'lectura' || S.paso > 0, fin = ['resultado', 'recuerdo', 'finTurno'].includes(S.fase);
      if (S.fase === 'abierta') v.restante = S.m?.voto?.hasta ? S.m.voto.hasta - t0 : q.limite ? q.t0 + T.limite - t0 : null;
      const part = q.limite ? this.participantes() : [];
      v.q = { id: q.id, decada: p.decada, tema: p.tema, texto: p.texto, desempate: q.desempate, limite: q.limite,
        n: this.esKahoot ? S.k.i : (this.turno?.nivel ?? 0) + (q.bien ? 0 : 1), total: this.esKahoot ? S.k.total : NIVELES, // acertada, el nivel ya ha subido
        opciones: ver ? q.orden.map(i => p.opciones[i]) : null, quitadas: q.quitadas, eleccion: q.eleccion,
        respondidos: Object.keys(q.resp).length, participantes: part.filter(j => j.conectado || q.resp[j.id]).length,
        // qué lleva, sin sus archivos (que son de la familia y solo van a la tele): para que los móviles digan dónde mirar
        lleva: p.medios.visual ? (p.medios.visual.zoom ? 'zoom' : p.medios.visual.tipo) : p.medios.sonido ? 'audio' : '', repetible: this.repetible() };
      if (fin) {
        v.q.correcta = this.correcta(); v.q.comentario = p.comentario; v.q.bien = q.bien;
      }
      // Cuántos han elegido cada una se ve ya al cerrar, antes de saber cuál es la buena
      if (fin || S.fase === 'cerrada') v.q.reparto = q.limite ? [0, 1, 2, 3].map(o => Object.values(q.resp).filter(r => r.op === o).length) : null;
    }
    if (S.m) {
      const votos = S.m.voto ? Object.values(S.m.voto.votos) : [];
      v.m = { i: S.m.i, lista: S.m.lista.map(t => ({ ...t, nombre: nombre(t.id) })), empatados: S.m.empatados.map(nombre),
        voto: S.m.voto && { abierto: !!S.m.voto.hasta, total: votos.length, de: this.votantes().filter(j => j.conectado).length,
          pct: S.m.voto.cerrado ? [0, 1, 2, 3].map(o => votos.length ? Math.round(100 * votos.filter(x => x === o).length / votos.length) : 0) : null },
        ayuda: S.m.ayuda && { de: this.ayudaLibre() ? '' : nombre(S.m.ayuda.de), opinion: S.m.ayuda.opinion, nadie: this.ayudaLibre() && !this.ayudantes() } };
    }
    return v;
  }
  gente() {
    const S = this.S;
    return this.jugadores.map(j => ({ id: j.id, nombre: j.nombre, conectado: j.conectado, elegido: S.elegidos.includes(j.id) }));
  }
  vistaPC() {
    const S = this.S; if (!S) return { fase: 'inicio' };
    const v = this.comun(); v.codigoPres = S.codigoPres; v.gente = this.gente();
    if (S.q) {
      // Lo que se ve y se oye con la pregunta, desde que empieza; lo de después, en cuanto se sabe la buena (para cargarlo antes)
      const p = this.porId.get(S.q.id), m = p.medios, fin = ['resultado', 'recuerdo'].includes(S.fase);
      v.q.medios = { visual: m.visual, sonido: m.sonido, rep: S.q.rep || 0, despues: fin ? m.despues : [] };
      if (S.fase === 'recuerdo') { const r = S.rec ?? { i: 0, rep: 0 }; v.recuerdo = { ...m.despues[r.i], i: r.i, n: m.despues.length, rep: r.rep }; }
    }
    // La clasificación no sale entre preguntas: quién va ganando se descubre en el podio
    if (this.esKahoot && ['finKahoot', 'final'].includes(S.fase)) v.ranking = this.ranking().map(j => ({ nombre: j.nombre, puntos: j.puntos, frase: j.frase }));
    return v;
  }
  vistaPres() {
    const v = this.comun(); v.rol = 'pres'; v.gente = this.gente();
    // Las respuestas, todas desde el principio de la lectura, para que el anfitrión las lea antes de mostrarlas; la correcta, no
    if (this.S.fase === 'lectura' && v.q && !v.q.opciones) v.q.opciones = this.S.q.orden.map(i => this.porId.get(this.S.q.id).opciones[i]);
    if (this.S.fase === 'recuerdo') { const r = this.S.rec ?? { i: 0 }, d = this.recuerdos(); v.rec = { i: r.i, n: d.length, video: d[r.i]?.tipo === 'video' }; } // cuál va, sin el archivo
    if (this.ayudaLibre()) v.ayudantes = this.ayudantes(); // sin nadie conectado, no llega la lista: una lista vacía dejaría a quien concursa sin respuestas
    if (this.S.fase === 'cerrada') v.q.correcta = this.correcta(); // cerrada ya la pregunta, el anfitrión sabe cuál es antes de descubrirla
    // En el Millonario, y solo a este móvil, la correcta va ya mientras se juega, para una marca diminuta junto a ella: el anfitrión
    // lleva el suspense sabiendo cuál es. Aparte de `correcta`, para que nada la tome por descubierta (CLAUDE.md)
    if (this.S.parte === 'millonario' && !this.S.q?.desempate && ['lectura', 'abierta', 'definitiva'].includes(this.S.fase) && v.q) v.q.pista = this.correcta(); // nunca en la pregunta rápida
    // La clasificación, para que el anfitrión pueda anunciarla; sin frases hasta que la tele haya descubierto el podio
    if (this.esKahoot && ['finKahoot', 'final'].includes(this.S.fase)) v.ranking = this.ranking().map(j => ({ nombre: j.nombre, puntos: j.puntos }));
    return v;
  }
  vistaJugador(id) {
    const S = this.S, j = S.jugadores[id], v = this.comun(), r = this.ranking();
    v.rol = 'jugador';
    // Hasta que la tele no ha descubierto el podio, ningún móvil sabe su puesto ni su frase
    // y durante el Kahoot, ninguno: quién va ganando se descubre en el podio
    const espera = S.fase === 'finKahoot' && !S.podioVisto || S.parte === 'kahoot' && !['finKahoot', 'final', 'cierre'].includes(S.fase);
    v.yo = { id, nombre: j.nombre, puntos: j.puntos, puesto: espera ? null : r.indexOf(j) + 1, de: r.length, frase: !espera && (['finKahoot', 'final', 'cierre'].includes(S.fase) || S.parte === 'millonario') ? j.frase : '', gana: S.ganador === id };
    if (S.q) {
      const x = S.q.resp[id], d = S.q.delta[id];
      v.yo.respuesta = x?.op ?? null; v.yo.juega = S.q.limite && this.participantes().includes(j);
      if (d && S.fase === 'resultado') v.yo.delta = { pts: d.pts, bien: d.bien };
    }
    if (S.m) {
      v.yo.concursa = this.turno?.id === id && !S.q?.desempate; v.yo.mando = v.yo.concursa && !this.hayPresentador;
      v.yo.ayuda = S.m.ayuda?.de === id && S.m.ayuda.opinion === null; v.yo.vota = !!S.m.voto?.hasta && !v.yo.concursa && this.votantes().some(x => x.id === id); v.yo.voto = S.m.voto?.votos[id] ?? null;
      if (v.yo.concursa && this.ayudaLibre()) v.ayudantes = this.ayudantes();
    }
    return v;
  }
}
