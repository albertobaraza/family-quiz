const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('main');
// La clave llega en el QR, detrás de #, y se guarda en esta pestaña para que recargar no la pierda
let clave = location.hash.slice(1); try { if (clave) sessionStorage.setItem('clave', clave); else clave = sessionStorage.getItem('clave') || ''; } catch {}
if (location.hash) history.replaceState(null, '', '/');
const CAB = clave ? { 'x-clave': clave } : {};
 let D = { familiar: [], general: [], personas: [] }, edita = null, audio;
const DECADAS = [['60', 'Años 60'], ['70', 'Años 70'], ['80', 'Años 80'], ['90', 'Años 90'], ['2000', 'Años 2000'], ['2010', 'Años 2010']];
const banco = () => $('#banco').value, de = f => (f.persona || '').split('|').filter(Boolean);
const ops = (l, x) => l.map(([k, t]) => `<option value="${esc(k)}"${k === x ? ' selected' : ''}>${esc(t)}</option>`).join('');
function grupos() { const fam = banco() === 'familiar'; $('#de').textContent = fam ? 'Persona' : 'Década'; $('#grupo').innerHTML = ops([['', 'Todas'], ...(fam ? D.personas.map(p => [p, p]) : DECADAS)], ''); }
function visibles() {
  const g = $('#grupo').value, d = $('#dif').value, e = $('#estado').value, b = $('#busca').value.toLowerCase();
  return D[banco()].filter(f => (!g || (banco() === 'familiar' ? de(f).includes(g) : f.decada === g)) && (!d || f.dificultad === d)
    && (e === 'todas' || (e === 'voz' ? !f.voz && f.estado !== 'fuera' : e === 'pendiente' ? !f.estado : f.estado === e)) && (!b || Object.values(f).join(' ').toLowerCase().includes(b)));
}
const campo = (k, t, v, c = '') => `<label class="${c}">${t}<input name="${k}" value="${esc(v)}" maxlength="300" autocomplete="off"></label>`;
function formulario(f) {
  const fam = banco() === 'familiar';
  return `<article><form data-id="${esc(f.id || '')}" data-version="${f.version || ''}">${campo('pregunta', 'Pregunta', f.pregunta, 'todo')}${campo('correcta', 'Respuesta correcta', f.correcta)}${campo('falsa1', 'Falsa', f.falsa1)}${campo('falsa2', 'Falsa', f.falsa2)}${campo('falsa3', 'Falsa', f.falsa3)}
    <label>Dificultad<select name="dificultad">${ops([['fácil', 'fácil'], ['media', 'media'], ['difícil', 'difícil']], f.dificultad || 'media')}</select></label>
    ${fam ? campo('persona', 'De quién trata (si son dos: Ana|Luis)', f.persona ?? $('#grupo').value) + campo('comentario', 'Frase tras la respuesta', f.comentario) : `<label>Década<select name="decada">${ops(DECADAS, f.decada || $('#grupo').value)}</select></label>` + campo('tema', 'Tema', f.tema)}
    ${campo('nota', 'Nota para la revisión', f.nota, 'todo')}<p class="err todo" role="alert"></p><div class="botones todo"><button class="si">Guardar</button><button type="button" data-a="cancelar">Cancelar</button></div></form></article>`;
}
function ficha(f) {
  if (edita === f.id) return formulario(f);
  return `<article class="${f.estado || ''}" data-id="${esc(f.id)}" data-version="${f.version}"><p class="meta"><span>${esc(f.id)}</span><span>${esc(banco() === 'familiar' ? de(f).join(' y ') : `Años ${f.decada}, ${f.tema}`)}</span><span>${esc(f.dificultad)}</span>${f.estado === 'bien' ? '<b>Revisada</b>' : f.estado === 'fuera' ? '<span>Retirada: no sale</span>' : ''}${f.voz ? '' : '<span>Sin voz</span>'}</p>
    <p class="q">${esc(f.pregunta)}</p><ul>${['correcta', 'falsa1', 'falsa2', 'falsa3'].map(k => `<li>${esc(f[k])}</li>`).join('')}</ul>${f.comentario ? `<p>Después: ${esc(f.comentario)}</p>` : ''}${f.nota ? `<p class="nota">${esc(f.nota)}</p>` : ''}<p class="err" role="alert"></p>
    <div class="botones">${f.estado === 'bien' ? '<button data-a="pendiente">Volver a revisar</button>' : f.estado === 'fuera' ? '<button data-a="pendiente">Recuperar</button>' : '<button class="si" data-a="bien">Está bien</button>'}<button data-a="editar">Editar</button>${f.estado === 'fuera' ? '' : '<button data-a="fuera">Retirar</button>'}${f.voz ? '<button data-a="oir">Escuchar</button>' : ''}</div></article>`;
}
function pinta() {
  const t = D[banco()], v = visibles(), sin = t.filter(f => !f.voz && f.estado !== 'fuera').length;
  $('#cuenta').textContent = `${t.filter(f => f.estado).length} de ${t.length} revisadas${sin ? ` · ${sin} sin voz` : ''}`;
  main.innerHTML = (edita === '' ? formulario({}) : '') + (v.map(ficha).join('') || '<p>No hay preguntas con estos filtros.</p>');
}
async function guarda(id, datos, donde) {
  const b = banco(); let r;
  try { r = await (await fetch('/api/pregunta', { method: 'POST', headers: { 'content-type': 'application/json', ...CAB }, body: JSON.stringify({ banco: b, id, datos, version: donde.dataset.version }) })).json(); } catch { r = { error: 'No se ha guardado: el programa no responde' }; }
  if (r.error && r.fila) { D[b][D[b].findIndex(f => f.id === r.fila.id)] = r.fila; edita = null; pinta(); $(`[data-id="${r.fila.id}"] .err`)?.append(r.error); return; }
  if (r.error) { donde.querySelector('.err').textContent = r.error; return; }
  const i = D[b].findIndex(f => f.id === r.fila.id); if (i < 0) D[b].push(r.fila); else D[b][i] = r.fila;
  edita = null; pinta();
}
async function oir(f) { audio?.pause(); const yo = audio = new Audio(); for (const t of [f.pregunta, f.correcta, f.falsa1, f.falsa2, f.falsa3]) { if (audio !== yo) return; yo.src = '/voz?t=' + encodeURIComponent(t) + (clave ? '&k=' + clave : ''); await new Promise(ok => { yo.onended = yo.onerror = yo.onpause = ok; yo.play().catch(ok); }); } }
main.addEventListener('click', e => {
  const a = e.target.dataset.a; if (!a) return; const art = e.target.closest('article'), f = D[banco()].find(x => x.id === art.dataset.id);
  if (a === 'cancelar') { edita = null; return pinta(); }
  if (a === 'editar') { edita = f.id; pinta(); return $('form input').focus(); }
  if (a === 'oir') return oir(f);
  guarda(f.id, { estado: a === 'pendiente' ? '' : a }, art);
});
main.addEventListener('submit', e => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)); guarda(e.target.dataset.id, x, e.target); });
$('#nueva').onclick = () => { edita = ''; pinta(); scrollTo(0, 0); $('form input').focus(); };
$('#banco').onchange = () => { edita = null; grupos(); pinta(); };
for (const s of ['#grupo', '#dif', '#estado']) $(s).onchange = () => { edita = null; pinta(); };
$('#busca').oninput = pinta;
$('#movil').onclick = () => { $('dialog img').src = '/qr'; $('dialog').showModal(); };
let firma = '';
async function carga() {
  let r; try { r = await fetch('/api/preguntas', { headers: CAB }); } catch { return; }
  if (r.status === 401) { edita = null; main.innerHTML = '<p>Para entrar, escanea el QR que muestra el PC.</p>'; $('header').hidden = true; return clearInterval(cada); }
  const t = await r.text(); if (t === firma || edita !== null) return; // mientras alguien escribe no se toca su pantalla
  const primera = !firma; firma = t; D = JSON.parse(t);
  if (primera) { $('#movil').hidden = !D.enlace; if (!D.familiar.length) $('#banco').value = 'general'; grupos(); }
  pinta();
}
const cada = setInterval(carga, 3000); // lo que cambian los demás
await carga();
