/* Meu treino: app de academia que funciona offline.
   Dados guardados no próprio aparelho (IndexedDB). */
{
const APP_VERSION = '2026.12.18-1508';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const hoje = () => ymd(new Date());
const fmtD = s => { const d = parse(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
const num = v => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmtN = n => n == null ? '' : (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const GRUPOS = ['Peito', 'Costas', 'Ombros', 'Trapézio', 'Bíceps', 'Tríceps', 'Antebraço', 'Quadríceps', 'Posteriores de coxa', 'Glúteos', 'Adutores', 'Abdutores', 'Panturrilha', 'Abdômen', 'Lombar', 'Cardio', 'Mobilidade'];
const PAL = [['#d62828', '#fff', 'light-dark(#c1121f,#ff7a7a)'], ['#1d5fd1', '#fff', 'light-dark(#1d5fd1,#86adff)'], ['#f0b000', '#141414', 'light-dark(#8a6400,#ffcc33)'], ['#1f8a4c', '#fff', 'light-dark(#17733f,#57d394)'], ['#7b3fe4', '#fff', 'light-dark(#6a2fd0,#b99cff)'], ['#e8590c', '#fff', 'light-dark(#c2410c,#ffa066)']];
const PREVIEW = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
const ICON = {
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M12 10l-5 3M12 10l5-2M12 15l-4 6M12 15l4 6"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
  check: '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

/* ---------------- armazenamento ---------------- */
const STORES = ['sessoes', 'bike', 'fichas', 'custom', 'meta'];
const DB = (() => {
  let dbp = null, mem = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    let r; try { r = indexedDB.open('meu-treino', 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => { const d = r.result; for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  }));
  const rq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return {
    get mem() { return !!mem; },
    async init() { try { await open(); } catch (e) { mem = {}; STORES.forEach(s => mem[s] = {}); } },
    async all(s) { if (mem) return Object.values(mem[s]); const d = await open(); return rq(d.transaction(s).objectStore(s).getAll()); },
    async put(s, v) { if (mem) { mem[s][v.id] = clone(v); return; } const d = await open(); return rq(d.transaction(s, 'readwrite').objectStore(s).put(v)); },
    async del(s, id) { if (mem) { delete mem[s][id]; return; } const d = await open(); return rq(d.transaction(s, 'readwrite').objectStore(s).delete(id)); },
    async putMany(s, arr) { if (mem) { arr.forEach(v => mem[s][v.id] = clone(v)); return; } const d = await open(); const t = d.transaction(s, 'readwrite'); const st = t.objectStore(s); arr.forEach(v => st.put(v)); return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  };
})();

/* ---------------- ficha inicial ---------------- */
const I = (ex, s, min, max, d, o, x) => Object.assign({ u: uid(), ex, s, min, max, d, o }, x || {});
function fichaInicial() {
  return {
    id: 'f-' + uid(), nome: 'Fullbody adaptada (joelho)', criada: Date.now(),
    notas: ['Cadência controlada (2s descida / 2s subida), amplitude confortável e zero impacto: sem saltos nem mudanças bruscas de direção.', 'Inferiores divididos para equilibrar a fadiga: agachamento guiado + flexora (A), leg press 45° + adutora/abdutora (B), elevação pélvica + extensora (C).'],
    treinos: [
      { k: 'A', dia: 1, foco: 'Agachamento guiado e mesa flexora + superiores', itens: [
        I('prancha-isometrica', 3, 30, 45, 60, 'Ativação de core e estabilidade pélvica', { nome: 'Mobilidade superior e quadril + prancha isométrica' }),
        I('agachamento-no-smith-barra-guiada', 4, 10, 12, 90, 'Amplitude confortável, pés levemente à frente, cadência controlada'),
        I('supino-reto-com-halteres', 4, 10, 12, 90, 'Escápulas retraídas e apoiadas no banco'),
        I('puxada-alta-frontal-pegada-aberta', 4, 10, 12, 90, 'Puxar até a linha superior do peitoral'),
        I('mesa-flexora', 4, 12, 15, 90, 'Controle total na fase excêntrica, sem trancos'),
        I('desenvolvimento-com-halteres-sentado', 3, 10, 12, 90, 'Costas bem apoiadas no encosto'),
        I('triceps-pulley-com-corda', 3, 12, 15, 60, 'Cotovelos fixos ao lado do tronco'),
        I('rosca-direta-com-barra-w', 3, 12, 15, 60, 'Evitar balanço do tronco'),
        I('panturrilha-sentado', 4, 15, 20, 60, 'Joelho flexionado em 90° (zero estresse ligamentar)')] },
      { k: 'B', dia: 3, foco: 'Leg press 45° e adutora/abdutora + superiores', itens: [
        I('bird-dog-cao-de-apontar', 3, 10, 10, 45, 'Estabilidade lombar e ativação do core', { nome: 'Mobilidade de ombros + bird-dog', rl: '10 cada lado' }),
        I('leg-press-45', 4, 10, 12, 90, 'Amplitude segura (sem tirar a lombar do banco), joelhos alinhados'),
        I('remada-curvada-com-halteres', 4, 10, 12, 90, 'Foco na retração escapular', { alt: ['remada-baixa-com-triangulo'] }),
        I('supino-inclinado-com-halteres', 4, 10, 12, 90, 'Banco inclinado a 30°–45°'),
        I('cadeira-adutora', 3, 12, 15, 0, 'Bi-set: siga direto para a abdutora', { bi: 1 }),
        I('cadeira-abdutora', 3, 12, 15, 60, 'Bi-set com a adutora; descanse depois das duas', { bi: 1 }),
        I('elevacao-lateral-sentado', 4, 12, 15, 60, 'Subida controlada até a linha dos ombros'),
        I('triceps-testa-com-halteres', 3, 12, 15, 60, 'Controle na descida ao lado da cabeça'),
        I('rosca-alternada-com-halteres', 3, 12, 15, 60, 'Rotação controlada do punho (supinação)'),
        I('panturrilha-no-leg-press', 4, 15, 20, 60, 'Joelhos semiflexionados e fixos: mover só o tornozelo')] },
      { k: 'C', dia: 5, foco: 'Elevação pélvica e cadeira extensora + superiores', itens: [
        I('abdominal-infra-no-banco', 3, 15, 15, 60, 'Ativação abdominal sem sobrecarga articular', { nome: 'Mobilidade torácica + abdominal infra no banco' }),
        I('elevacao-pelvica-com-barra', 4, 10, 12, 90, 'Foco em glúteos e posteriores; protege o joelho'),
        I('dips-no-graviton', 4, 10, 12, 90, 'Execução controlada. No graviton, anote o contrapeso', { alt: ['crossover-polia-media'] }),
        I('remada-articulada', 4, 10, 12, 90, 'Amplitude completa no alongamento dorsal', { alt: ['puxada-triangulo'] }),
        I('cadeira-extensora', 4, 12, 15, 90, 'Amplitude confortável, cadência lenta (2s/2s), sem dor patelar'),
        I('crucifixo-invertido-na-maquina-voador-invertido', 3, 12, 15, 60, 'Saúde escapular e deltoide posterior', { alt: ['crucifixo-invertido-com-halteres'] }),
        I('rosca-martelo-com-halteres', 3, 12, 15, 60, 'Foco em braquial e braquiorradial'),
        I('triceps-coice-na-polia', 3, 12, 15, 60, 'Extensão completa do cotovelo', { alt: ['triceps-coice-com-halter'] }),
        I('prancha-lateral', 3, 30, 45, 60, 'Estabilidade lateral do tronco')] }
    ]
  };
}

/* ---------------- estado ---------------- */
const S = { tab: 'treino', fid: null, tk: null, tkSet: false, date: hoje(), ses: {}, bike: {}, fichas: {}, custom: {}, meta: {}, ready: false, ev: null, met: 'max', at: { k: 'bike_erg', int: 'Moderada' }, kdOpen: false, edit: null, open: null, libQ: '', libG: '', libEq: '', libN: 40, warn: '' };
let LIB = [], LIBM = {};
const exOf = id => LIBM[id] || S.custom[id] || null;
const exName = (id, it) => (it && it.nome) || (exOf(id) ? exOf(id).n : 'Exercício');
function rebuildLib() { LIBM = {}; LIB.forEach(e => LIBM[e.id] = e); }
const allEx = () => LIB.concat(Object.values(S.custom));
const ficha = () => S.fichas[S.fid] || null;
const treino = () => { const f = ficha(); return f ? (f.treinos.find(t => t.k === S.tk) || f.treinos[0]) : null; };
const palOf = (f, k) => { const i = Math.max(0, f ? f.treinos.findIndex(t => t.k === k) : 0); return PAL[i % PAL.length]; };
const metaSet = (k, v) => { S.meta[k] = v; DB.put('meta', { id: k, v }).catch(() => {}); };

/* ---------------- sessões ---------------- */
const curId = () => S.date + '_' + S.fid + '_' + S.tk;
function getCur() { const id = curId(); if (!S.ses[id]) S.ses[id] = { id, date: S.date, ficha: S.fid, treino: S.tk, ex: {} }; return S.ses[id]; }
const okSets = en => (en && en.sets || []).filter(x => x && x.ok);
function hist(exId, before) {
  const out = [];
  for (const id in S.ses) { const s = S.ses[id]; if (before && s.date >= before) continue; for (const u in s.ex || {}) { const en = s.ex[u]; if (en.x === exId && okSets(en).length) out.push({ date: s.date, sets: en.sets }); } }
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}
const lastFor = exId => { const h = hist(exId, S.date); return h[h.length - 1] || null; };
const regOf = (it, exId) => it.reg || (exOf(exId) && exOf(exId).reg) || 'kg';
const repL = (it, reg) => it.rl || ((it.min === it.max ? String(it.min) : it.min + '–' + it.max) + (reg === 'seg' ? ' s' : reg === 'min' ? ' min' : ''));
function summary(reg, sets) {
  const ok = sets.filter(x => x && x.ok);
  if (reg === 'seg') return ok.map(x => x.s + ' s').join(' · ');
  if (reg === 'min') return ok.map(x => fmtN(x.m) + ' min').join(' · ');
  if (reg === 'rep') return ok.map(x => x.r).join(' · ') + ' rep';
  const kgs = [...new Set(ok.map(x => x.kg || 0))];
  if (kgs.length === 1) return fmtN(kgs[0]) + ' kg × ' + ok.map(x => x.r).join(' · ');
  return ok.map(x => fmtN(x.kg || 0) + '×' + x.r).join(' · ');
}
function upHint(it, reg, last) {
  if (!last) return ''; const ok = okSets({ sets: last.sets }); if (ok.length < it.s) return '';
  if (reg === 'kg' && ok.every(x => x.r >= it.max)) return 'Hora de subir a carga';
  if (reg === 'seg' && ok.every(x => x.s >= it.max)) return 'Pode aumentar o tempo';
  return '';
}
function autoTreino() {
  const f = ficha(); if (!f || !f.treinos.length) return null;
  const td = Object.values(S.ses).find(s => s.ficha === f.id && s.date === hoje() && Object.values(s.ex || {}).some(en => okSets(en).length) && f.treinos.some(x => x.k === s.treino));
  if (td) return td.treino;
  const dow = new Date().getDay(); const t = f.treinos.find(x => x.dia === dow); if (t) return t.k;
  const l = Object.values(S.ses).filter(s => s.ficha === f.id && s.date <= hoje() && Object.values(s.ex || {}).some(en => okSets(en).length)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  if (l) { const i = f.treinos.findIndex(x => x.k === l.treino); if (i >= 0) return f.treinos[(i + 1) % f.treinos.length].k; }
  return f.treinos[0].k;
}
const pend = new Set(); let saveT = null;
function queueSave(s) { pend.add(s.id); clearTimeout(saveT); saveT = setTimeout(flush, 300); }
async function flush() { const ids = [...pend]; pend.clear(); try { await DB.putMany('sessoes', ids.map(id => S.ses[id]).filter(Boolean)); askPersist(); } catch (e) { ids.forEach(i => pend.add(i)); setTimeout(flush, 3000); } }
let persistAsked = false;
function askPersist() { if (persistAsked) return; persistAsked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }

/* ---------------- calorias ---------------- */
// Gasto energético pelo 2024 Adult Compendium of Physical Activities (Herrmann et al., 2024).
// 1 MET = 3,5 mL de O2/kg/min e 1 L de O2 ≈ 5 kcal  →  kcal/min = MET × 3,5 × peso ÷ 1000 × 5 = MET × peso × 0,0175
const KCAL_MIN = (met, kg) => met * kg * 0.0175;
const perfil = () => S.meta.perfil || {};
const medidas = () => (S.meta.medidas || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
function medidaEm(date) { const M = medidas(); if (!M.length) return null; let m = M[0]; for (const x of M) if (x.date <= date) m = x; return m; }
function idade(date) { const p = perfil(); if (!p.nasc) return null; const a = parse(p.nasc), d = parse(date); let y = d.getFullYear() - a.getFullYear(); if (d.getMonth() < a.getMonth() || (d.getMonth() === a.getMonth() && d.getDate() < a.getDate())) y--; return y; }
// Metabolismo de repouso (kcal/dia): Cunningham (1980) com % de gordura; senão Mifflin-St Jeor (1990); senão 1 kcal/kg/h.
function rmrEm(date) {
  date = date || hoje(); const m = medidaEm(date); if (!m || !m.kg) return null;
  const p = perfil(), kg = m.kg; let bf = m.bf;
  if (bf == null) { const M = medidas().filter(x => x.bf != null && x.date <= date); if (M.length) bf = M[M.length - 1].bf; }
  if (bf != null && bf > 2 && bf < 70) { const mm = kg * (1 - bf / 100); return { kg, day: 500 + 22 * mm, eq: 'equação de Cunningham (massa magra ' + fmtN(mm) + ' kg)' }; }
  const id = idade(date);
  if (p.alt && id != null && p.sexo) return { kg, day: 10 * kg + 6.25 * p.alt - 5 * id + (p.sexo === 'F' ? -161 : 5), eq: 'equação de Mifflin-St Jeor' };
  return { kg, day: kg * 24, eq: '1 kcal por kg por hora (faltam altura, idade ou sexo)' };
}
const VIG = { '02054': [6.0, '02050'], '02052': [6.0, '02050'] };
function metOf(exId, esf) {
  const E = exOf(exId) || {}; let met = E.met, cod = E.cod;
  if (met == null) { if (E.reg === 'min') { met = 5.0; cod = '02035'; } else if (E.eq === 'Peso corporal') { met = 3.8; cod = '02022'; } else { met = 3.5; cod = '02054'; } }
  if (esf === 'vig' && VIG[cod]) [met, cod] = VIG[cod];
  return { met, cod };
}
function kcalDe(met, min, r) { const g = KCAL_MIN(met, r.kg) * min, rest = r.day / 1440 * min; return { gross: g, net: Math.max(0, g - rest) }; }
function itemMap(s) { const f = S.fichas[s.ficha], T = f && f.treinos.find(t => t.k === s.treino), m = {}; if (T) T.itens.forEach(it => m[it.u] = it); return m; }
// Tempo de cada exercício: pelos horários em que as séries foram marcadas; se não der, pela ficha (≈40 s por série + descanso).
function sesTempo(s) {
  const items = itemMap(s), sets = [], cardio = {}; let cmin = 0;
  for (const u in s.ex || {}) {
    const en = s.ex[u], it = items[u] || {}, reg = it.reg || (exOf(en.x) || {}).reg || 'kg';
    (en.sets || []).forEach(x => {
      if (!x || !x.ok) return;
      if (reg === 'min') { const m = x.m || 0; cardio[en.x] = (cardio[en.x] || 0) + m; cmin += m; return; }
      sets.push({ x: en.x, at: x.at || 0, w: reg === 'seg' ? (x.s || 40) : 40, d: it.d ?? 60 });
    });
  }
  sets.sort((a, b) => a.at - b.at);
  let plan = 0; sets.forEach((q, i) => { q.p = q.w + (i ? sets[i - 1].d : 0); plan += q.p; });
  let okT = sets.length > 1 && sets.every(q => q.at), tt = 0;
  if (okT) { sets.forEach((q, i) => { q.t = i ? Math.min(Math.max(0, (q.at - sets[i - 1].at) / 1000), sets[i - 1].d + q.w + 180) : q.w; tt += q.t; }); if (tt < plan * 0.5) okT = false; }
  const k = okT ? 't' : 'p'; let forca = sets.reduce((a, q) => a + q[k], 0) / 60, f = 1;
  if (s.dur && forca > 0) { f = Math.max(1, s.dur - cmin) / forca; forca = Math.max(1, s.dur - cmin); }
  const by = Object.assign({}, cardio); sets.forEach(q => { by[q.x] = (by[q.x] || 0) + q[k] / 60 * f; });
  return { by, min: forca + cmin, how: s.dur ? 'informada por você' : okT ? 'pelos horários das séries' : sets.length ? 'estimada pela ficha' : 'dos minutos de cardio' };
}
function sesKcal(s) {
  const r = rmrEm(s.date); if (!r) return null; const T = sesTempo(s); let gross = 0, net = 0; const by = {};
  for (const x in T.by) { const { met } = metOf(x, s.esf), k = kcalDe(met, T.by[x], r); by[x] = Object.assign({ min: T.by[x], met }, k); gross += k.gross; net += k.net; }
  return { gross, net, min: T.min, how: T.how, by, r };
}
function kcalCard() {
  const el = $('#kcal'); if (!el) return; const cur = getCur();
  if (!rmrEm(cur.date)) { el.innerHTML = `<h2>Calorias</h2><p class="msg" style="margin-top:0">Registre seu peso (e, se quiser, altura, idade, sexo e % de gordura) para ver quanto cada treino gasta.</p><div class="acts"><button type="button" class="sb pri" data-act="medida">Registrar peso</button><button type="button" class="sb" data-act="perfil">Meus dados</button></div>`; return; }
  const k = sesKcal(cur), has = k && k.min > 0;
  const rows = has ? Object.entries(k.by).sort((a, b) => b[1].net - a[1].net).map(([x, v]) => `<tr><td>${esc(exName(x))}</td><td>${Math.round(v.min)}</td><td>${fmtN(v.met)}</td><td>${Math.round(v.net)}</td></tr>`).join('') : '';
  const auto = has ? Math.round(sesTempo(Object.assign({}, cur, { dur: 0 })).min) : '';
  el.innerHTML = `<h2>Calorias deste treino</h2>` +
    (has ? `<p style="margin:0"><span class="big">${Math.round(k.net)}</span> <b>kcal ativas</b></p><p class="msg" style="margin-top:4px">≈ ${Math.round(k.gross)} kcal no total em ${Math.round(k.min)} min (duração ${k.how})</p>` : '<p class="msg" style="margin-top:0">Marque as séries e o gasto aparece aqui.</p>') +
    `<div class="fld" style="margin-top:12px"><label>Esforço nas séries de musculação</label><div class="pill" role="group" aria-label="Esforço"><button type="button" data-act="esf" data-v="" aria-pressed="${cur.esf !== 'vig'}">Moderado</button><button type="button" data-act="esf" data-v="vig" aria-pressed="${cur.esf === 'vig'}">Vigoroso (perto da falha)</button></div></div>
     <div class="fld" style="margin-top:12px"><label for="durin">Duração total (min), se quiser corrigir</label><input id="durin" inputmode="numeric" value="${cur.dur || ''}" placeholder="${auto || '—'}" autocomplete="off"></div>` +
    (has ? `<details class="dir" id="kd" style="background:var(--bg)"${S.kdOpen ? ' open' : ''}><summary>Por exercício</summary><div class="scroll"><table><thead><tr><th>Exercício</th><th>min</th><th>MET</th><th>kcal</th></tr></thead><tbody>${rows}</tbody></table></div></details>` : '') +
    `<div class="acts"><button type="button" class="sb" data-act="kcalinfo">Como o cálculo é feito</button></div>`;
}
function perfilForm() {
  const p = perfil();
  openModal(sheetHead('Calorias', 'Meus dados') + `<form id="pform" class="grid2" style="margin-top:8px">
   <div class="fld"><label for="p-sexo">Sexo</label><select id="p-sexo"><option value="">—</option><option value="M"${p.sexo === 'M' ? ' selected' : ''}>Masculino</option><option value="F"${p.sexo === 'F' ? ' selected' : ''}>Feminino</option></select></div>
   <div class="fld"><label for="p-alt">Altura (cm)</label><input id="p-alt" inputmode="numeric" value="${p.alt || ''}" placeholder="175" autocomplete="off"></div>
   <div class="fld full"><label for="p-nasc">Data de nascimento</label><input type="date" id="p-nasc" value="${esc(p.nasc || '')}"></div>
   <p class="msg full" style="margin:0">Esses dados ficam só no seu celular. Servem para estimar o metabolismo de repouso quando não há % de gordura registrada.</p>
   <button class="go full" type="submit">Salvar</button></form>`);
}
function medidaForm() {
  const l = medidas().slice(-1)[0] || {};
  openModal(sheetHead('Calorias', 'Registrar medida') + `<form id="mform" class="grid2" style="margin-top:8px">
   <div class="fld full"><label for="m-date">Data</label><input type="date" id="m-date" value="${hoje()}"></div>
   <div class="fld"><label for="m-kg">Peso (kg)</label><input id="m-kg" inputmode="decimal" placeholder="${l.kg ? fmtN(l.kg) : '80'}" autocomplete="off"></div>
   <div class="fld"><label for="m-bf">Gordura (%)</label><input id="m-bf" inputmode="decimal" placeholder="opcional" autocomplete="off"></div>
   <p class="msg full" style="margin:0">Para comparar melhor, pese-se sempre do mesmo jeito: de manhã, depois de ir ao banheiro e antes de comer. A % de gordura pode vir da bioimpedância ou da avaliação física.</p>
   <button class="go full" type="submit">Salvar medida</button><p class="msg full" id="mmsg" role="status"></p></form>`);
}
function saveMedida() {
  const kg = num($('#m-kg').value), bf = num($('#m-bf').value), d = $('#m-date').value || hoje(), msg = $('#mmsg');
  if (!kg || kg < 25 || kg > 350) { msg.textContent = 'Informe o peso em kg.'; return; }
  if (bf != null && (bf < 3 || bf > 70)) { msg.textContent = 'A % de gordura parece fora do esperado (3 a 70).'; return; }
  const M = medidas().filter(m => m.date !== d), m = { date: d, kg }; if (bf != null) m.bf = bf; M.push(m); M.sort((a, b) => a.date < b.date ? -1 : 1);
  metaSet('medidas', M); askPersist(); closeModal(); renderAll();
}
function savePerfil() { const a = num($('#p-alt').value); metaSet('perfil', { sexo: $('#p-sexo').value, alt: a && a > 100 && a < 250 ? Math.round(a) : null, nasc: $('#p-nasc').value }); closeModal(); renderAll(); }
function kcalInfo() {
  openModal(sheetHead('Calorias', 'Como o cálculo é feito') + `<div class="txt">
   <p><b>MET</b> (equivalente metabólico) diz quantas vezes uma atividade gasta mais que o repouso. 1 MET equivale a 3,5 mL de oxigênio por kg por minuto, cerca de 1 kcal por kg por hora.</p>
   <p>Cada exercício da biblioteca e cada atividade tem um MET do <b>Compêndio de Atividades Físicas de 2024</b>, que reúne medições de gasto energético publicadas em artigos. Alguns exemplos: musculação com 8 a 15 repetições, 3,5; agachamentos e levantamento terra, 5,0; musculação vigorosa, 6,0; exercícios com o peso do corpo, 3,8; abdominal e prancha, 2,8; alongamento, 2,3.</p>
   <p><b>Gasto total</b> = MET × 3,5 × peso (kg) ÷ 1000 × 5 kcal por litro de oxigênio × minutos.</p>
   <p><b>Calorias ativas</b> = gasto total − o que você gastaria em repouso no mesmo tempo. É a parte que soma para a perda de peso; os relógios esportivos usam o mesmo nome.</p>
   <p><b>Metabolismo de repouso:</b> com % de gordura, equação de Cunningham (500 + 22 × massa magra em kg). Sem ela, equação de Mifflin-St Jeor (peso, altura, idade e sexo), a que mais acertou em adultos não atletas, com e sem obesidade, numa revisão sistemática.</p>
   <p><b>Tempo da musculação:</b> vem dos horários em que você marcou cada série, com o descanso incluído, assim como nos estudos do Compêndio, que mediram a sessão inteira. Se as séries forem marcadas todas de uma vez, o app estima pela ficha: cerca de 40 s por série mais o descanso. Dá para corrigir a duração no fim do treino.</p>
   <p><b>Atividades:</b> caminhada, corrida e bicicleta na rua usam a velocidade (distância ÷ tempo); ergométrica e remo usam a potência em watts, se você informar; as demais usam a intensidade escolhida.</p>
   <p><b>Limites:</b> é uma estimativa. Os valores do Compêndio são médias de grupos, não uma medida do seu corpo, e podem errar para mais ou para menos. Use os números para comparar semanas, não como conta exata. Na perda de peso, a alimentação pesa mais que o gasto do exercício, e a musculação ajuda a manter a massa magra enquanto o peso cai.</p>
   <ol class="refs">
    <li>Herrmann SD et al. 2024 Adult Compendium of Physical Activities: a third update of the energy costs of human activities. Journal of Sport and Health Science, 2024;13(1):6–12.</li>
    <li>Kozey S et al. Errors in MET estimates of physical activities using 3.5 ml·kg⁻¹·min⁻¹ as the baseline oxygen consumption. Journal of Physical Activity and Health, 2010;7(4):508–516.</li>
    <li>Cunningham JJ. A reanalysis of the factors influencing basal metabolic rate in normal adults. American Journal of Clinical Nutrition, 1980;33(11):2372–2374.</li>
    <li>Mifflin MD et al. A new predictive equation for resting energy expenditure in healthy individuals. American Journal of Clinical Nutrition, 1990;51(2):241–247.</li>
    <li>Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. Journal of the American Dietetic Association, 2005;105(5):775–789.</li>
    <li>Cava E, Yeat NC, Mittendorfer B. Preserving healthy muscle during weight loss. Advances in Nutrition, 2017;8(3):511–519.</li>
   </ol></div>`);
}

/* ---------------- tema da faixa ---------------- */
function paint(p) { const r = document.body.style; r.setProperty('--acc', p[0]); r.setProperty('--on', p[1]); r.setProperty('--ai', p[2]); r.setProperty('--load', p[0]); }
const bandTop = () => `<div class="top"><span>Meu treino</span><span class="r"><span class="st" id="st">${S.status || ''}</span><button type="button" class="icb" data-act="settings" aria-label="Ajustes e backup">${ICON.gear}</button></span></div>`;

function renderAll() {
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false'));
  if (S.tab === 'treino') renderTreino(); else if (S.tab === 'fichas') renderFichas(); else if (S.tab === 'lib') renderLib(); else if (S.tab === 'bike') renderAtiv(); else renderEvo();
}
const warnHTML = () => (PREVIEW ? `<p class="note">Prévia dentro do Claude: os registros ficam só neste navegador. Para usar na academia, instale o app pelo link do GitHub Pages.</p>` : '') + (DB.mem ? `<p class="note">Este navegador não permitiu guardar dados. O que você anotar some ao fechar.</p>` : '') + backupNag();
function backupNag() {
  if (PREVIEW || S.tab !== 'treino') return '';
  const n = Object.values(S.ses).filter(s => Object.values(s.ex || {}).some(en => okSets(en).length)).length;
  const lb = S.meta.lastBackup || 0;
  if (n >= 6 && Date.now() - lb > 14 * 864e5) return `<p class="note">Seus registros ficam só neste celular. Faça um backup de vez em quando.<br><button type="button" class="sb" data-act="backup">Fazer backup agora</button></p>`;
  return '';
}

/* ---------------- TREINO ---------------- */
function renderTreino() {
  const f = ficha();
  if (!f || !f.treinos.length) {
    paint(PAL[0]);
    $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Treino</h1><p class="sub">Nenhuma ficha ativa</p></div>`;
    $('#view').innerHTML = warnHTML() + `<div class="card"><h2>Comece por uma ficha</h2><p>Crie ou ative uma ficha na aba Fichas.</p><button class="go" type="button" data-act="goto" data-tab="fichas">Ir para Fichas</button></div>`;
    return;
  }
  if (!f.treinos.some(t => t.k === S.tk)) S.tk = f.treinos[0].k;
  const T = treino(), cur = getCur(), d = parse(S.date);
  paint(palOf(f, T.k));
  $('#band').innerHTML = `<div class="in">${bandTop()}
   <div class="seg" role="group" aria-label="Treino">${f.treinos.map(t => `<button type="button" data-act="tr" data-k="${esc(t.k)}" aria-pressed="${t.k === T.k}">Treino ${esc(t.k)}</button>`).join('')}</div>
   <h1>Treino ${esc(T.k)}</h1>
   <p class="sub">${T.dia != null && T.dia !== '' ? DIAS[T.dia] + ' na ficha · ' : ''}${esc(T.foco || f.nome)}</p>
   <div class="brow"><input type="date" id="dt" value="${S.date}" aria-label="Data do treino"><div class="pg"><small id="pgt"></small><div class="bar"><i id="pgb"></i></div></div></div></div>`;
  let h = warnHTML();
  if (S.date !== hoje()) h += `<p class="note">Registrando no dia ${fmtD(S.date)} (${DIAS[d.getDay()].toLowerCase()}).</p>`;
  if (f.notas && f.notas.length) h += `<details class="dir"><summary>Diretrizes da ficha</summary><ul>${f.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>`;
  h += T.itens.map((it, i) => card(it, i, cur)).join('') || `<div class="card"><p>Este treino ainda não tem exercícios. Adicione na aba Fichas.</p></div>`;
  h += '<section class="card" id="kcal"></section>';
  $('#view').innerHTML = h;
  progress();
}
function card(it, i, cur) {
  const en = cur.ex[it.u] || { x: it.ex, sets: [] }, x = en.x || it.ex, E = exOf(x) || {}, reg = regOf(it, x);
  const last = lastFor(x), up = upHint(it, reg, last), lastOk = last ? okSets({ sets: last.sets }) : [];
  const vars = [it.ex].concat(it.alt || []);
  let h = `<article class="ex" data-u="${esc(it.u)}"><div class="exh"><span class="num">${i + 1}</span><div><div class="g">${esc(E.g || '')}${E.eq ? ' · ' + esc(E.eq) : ''}${it.bi ? ' · <b>bi-set</b>' : ''}</div><h3 class="nm">${esc(vars.length > 1 ? exName(x) : exName(x, it))}</h3><div class="meta">${reg === 'min' ? (it.s > 1 ? it.s + ' blocos × ' : '') + esc(repL(it, reg)) : it.s + ' séries × ' + esc(repL(it, reg))}${reg === 'min' && !it.d ? '' : ' · ' + (it.d ? 'descanso ' + it.d + ' s' : 'sem descanso')} · ${fmtN(metOf(x).met)} MET</div></div></div>`;
  if (vars.length > 1) h += `<div class="vr" role="group" aria-label="Variação">${vars.map(v => `<button type="button" data-act="var" data-x="${esc(v)}" aria-pressed="${v === x}">${esc(exName(v))}</button>`).join('')}</div>`;
  if (it.o) h += `<p class="obs">${esc(it.o)}</p>`;
  h += last ? `<p class="last"><span>Última vez (${fmtD(last.date)}):</span> ${esc(summary(reg, last.sets))}${up ? `<span class="up">${up}</span>` : ''}</p>` : `<p class="last"><span>Sem registro anterior deste exercício.</span></p>`;
  h += `<div class="acts"><button type="button" class="sb" data-act="howto" data-x="${esc(x)}">${ICON.play}Ver execução</button>${it.d ? `<button type="button" class="sb" data-act="rest">${ICON.clock}Descanso ${it.d}s</button>` : ''}</div>`;
  h += '<div class="sets">';
  for (let k = 0; k < it.s; k++) {
    const st = en.sets[k] || {}, pv = (last && last.sets[k] && last.sets[k].ok) ? last.sets[k] : lastOk[lastOk.length - 1];
    const inp = (fl, unit, mode, ph, pvv, lab) => `<label class="f"><input data-f="${fl}" data-k="${k}" inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${st[fl] != null ? esc(fmtN(st[fl])) : ''}" placeholder="${esc(ph)}" data-pv="${pvv != null ? pvv : ''}" aria-label="${lab} da série ${k + 1}"><span>${unit}</span></label>`;
    let fields;
    if (reg === 'kg') fields = inp('kg', 'kg', 'decimal', pv && pv.kg != null ? fmtN(pv.kg) : '–', pv ? pv.kg : null, 'Carga') + inp('r', 'rep', 'numeric', pv && pv.r != null ? pv.r : repL(it, reg), pv ? pv.r : null, 'Repetições');
    else if (reg === 'seg') fields = inp('s', 'seg', 'numeric', pv && pv.s != null ? pv.s : it.min + '–' + it.max, pv ? pv.s : null, 'Tempo');
    else if (reg === 'min') fields = inp('m', 'min', 'decimal', pv && pv.m != null ? fmtN(pv.m) : it.min + '–' + it.max, pv ? pv.m : null, 'Minutos');
    else fields = inp('r', 'rep', 'numeric', pv && pv.r != null ? pv.r : it.min, pv && pv.r != null ? pv.r : it.min, 'Repetições');
    h += `<div class="set${reg === 'kg' ? '' : ' one'}${st.ok ? ' ok' : ''}" data-k="${k}"><span class="sn">${k + 1}</span>${fields}<button type="button" class="chk" data-act="ok" data-k="${k}" aria-label="Concluir série ${k + 1}">${ICON.check}</button></div>`;
  }
  return h + '</div></article>';
}
function progress() {
  const T = treino(); if (!T) return; const cur = getCur(); let tot = 0, done = 0;
  T.itens.forEach(it => { tot += it.s; const en = cur.ex[it.u]; if (en) en.sets.slice(0, it.s).forEach(x => { if (x && x.ok) done++; }); });
  const t = $('#pgt'), b = $('#pgb'); if (t) t.textContent = tot && done === tot ? 'Treino completo!' : done + ' de ' + tot + ' séries'; if (b) b.style.width = (tot ? 100 * done / tot : 0) + '%';
  const k = sesKcal(cur); if (t && k && k.net >= 1) t.textContent += ' · ' + Math.round(k.net) + ' kcal ativas';
  kcalCard();
}
const itemOf = u => { const T = treino(); return T && T.itens.find(x => x.u === u); };
function entryOf(cur, it) { return cur.ex[it.u] || (cur.ex[it.u] = { x: it.ex, sets: [] }); }
function fillTo(en, k) { for (let i = 0; i <= k; i++) if (!en.sets[i]) en.sets[i] = {}; }
function toggleOk(u, k, row) {
  const it = itemOf(u); if (!it) return; const cur = getCur(), en = entryOf(cur, it); fillTo(en, k); const st = en.sets[k]; const reg = regOf(it, en.x);
  if (st.ok) st.ok = false;
  else {
    row.querySelectorAll('input').forEach(inp => { const fl = inp.dataset.f; let v = num(inp.value); if (v == null) v = num(inp.dataset.pv); if (v != null) { st[fl] = v; inp.value = fmtN(v); } });
    const need = reg === 'seg' ? 's' : reg === 'min' ? 'm' : 'r';
    if (st[need] == null) { const i = row.querySelector(`input[data-f="${need}"]`); row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); if (i) i.focus(); return; }
    st.ok = true; st.at = Date.now();
  }
  row.classList.toggle('ok', !!st.ok); queueSave(cur); progress();
  if (st.ok) { ensureAudio(); if (it.d) startRest(it.d, exName(en.x)); }
}
function setVal(u, k, fl, raw) { const it = itemOf(u); if (!it) return; const cur = getCur(), en = entryOf(cur, it); fillTo(en, k); const v = num(raw); if (v == null) delete en.sets[k][fl]; else en.sets[k][fl] = v; queueSave(cur); }

/* ---------------- cronômetro ---------------- */
let rest = null, rInt = null, actx = null, hideT = null;
function ensureAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() { if (!actx) return; try { const t0 = actx.currentTime;[0, .28, .56].forEach((dt, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = i === 2 ? 1320 : 880; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(.4, t0 + dt + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + dt + .2); o.start(t0 + dt); o.stop(t0 + dt + .22); }); } catch (e) {} }
function startRest(sec, label) { clearTimeout(hideT); rest = { end: Date.now() + sec * 1000, tot: sec * 1000 }; const r = $('#rest'); r.hidden = false; r.classList.remove('done'); document.body.classList.add('resting'); $('#rlab').textContent = 'Descanso · ' + label; clearInterval(rInt); rInt = setInterval(tick, 250); tick(); }
function tick() {
  if (!rest) return; const left = rest.end - Date.now();
  if (left <= 0) { clearInterval(rInt); rest = null; $('#rtime').textContent = '0:00'; $('#rlab').textContent = 'Bora! Próxima série'; $('#rest').classList.add('done'); $('#rbar').style.width = '100%'; beep(); try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (e) {} hideT = setTimeout(() => { if (!rest) closeRest(); }, 6000); return; }
  const s = Math.ceil(left / 1000); $('#rtime').textContent = Math.floor(s / 60) + ':' + pad(s % 60); $('#rbar').style.width = Math.min(100, 100 * (1 - left / rest.tot)) + '%';
}
function closeRest() { rest = null; clearInterval(rInt); $('#rest').hidden = true; document.body.classList.remove('resting'); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); wake(); } });

/* ---------------- tela ligada ---------------- */
let lock = null;
async function wake() {
  if (S.meta.wake === false || S.tab !== 'treino' || document.hidden) { if (lock) { try { await lock.release(); } catch (e) {} lock = null; } return; }
  try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; }
}

/* ---------------- modal ---------------- */
let stopAnim = null, modalCb = null;
function openModal(html, onOpen) {
  const m = $('#modal'); const wasOpen = !m.hidden;
  if (stopAnim) { stopAnim(); stopAnim = null; }
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; document.body.classList.add('modal-open');
  if (!wasOpen) { try { history.pushState({ modal: 1 }, ''); } catch (e) {} }
  if (onOpen) onOpen(m);
}
function closeModal(fromPop) {
  const m = $('#modal'); if (m.hidden) return; if (stopAnim) { stopAnim(); stopAnim = null; } m.hidden = true; m.innerHTML = ''; document.body.classList.remove('modal-open'); modalCb = null;
  if (!fromPop) { try { history.back(); } catch (e) {} }
}
window.addEventListener('popstate', () => closeModal(true));
document.addEventListener('toggle', e => { if (e.target.id === 'kd') S.kdOpen = e.target.open; }, true);
const sheetHead = (small, title) => `<div class="shh"><div><small>${small}</small><h2>${title}</h2></div><button type="button" class="icb" data-act="close" aria-label="Fechar" style="color:var(--ink)">${ICON.x}</button></div>`;

function metTxt(id) {
  const m = metOf(id), v = metOf(id, 'vig'), r = rmrEm(hoje());
  return fmtN(m.met) + ' MET (Compêndio 2024, código ' + m.cod + ')' + (v.cod !== m.cod ? '; ' + fmtN(v.met) + ' MET se vigoroso' : '') + (r ? ' · para você, ≈ ' + fmtN(KCAL_MIN(m.met, r.kg)) + ' kcal por minuto' : '');
}
function openEx(id, pick) {
  const E = exOf(id); if (!E) return;
  const a = E.a && ANIM.has(E.a) ? E.a : null;
  const h = hist(id).slice(-3).reverse();
  const q = encodeURIComponent('como fazer ' + E.n);
  const html = sheetHead(esc(E.g) + ' · ' + esc(E.eq), esc(E.n)) +
    `<div class="stage" id="stage">${a ? '' : `<p class="none">Ainda não há animação para este exercício.<br>Veja os vídeos abaixo.</p>`}</div>` +
    (a ? `<p class="vw">Vista ${esc(ANIM.view(a))} · ${ANIM.iso(a) ? 'posição mantida' : 'ritmo 2 s descendo / 2 s subindo'}</p><ol class="cues">${ANIM.cues(a).map(c => `<li>${esc(c)}</li>`).join('')}</ol>` : '') +
    `<dl class="inf"><dt>Músculo principal</dt><dd>${esc(E.g)}</dd>${E.m && E.m.length ? `<dt>Também trabalha</dt><dd>${esc(E.m.join(', '))}</dd>` : ''}<dt>Equipamento</dt><dd>${esc(E.eq)}</dd><dt>Gasto energético</dt><dd>${metTxt(id)}</dd><dt>Tipo</dt><dd>${E.tp === 'composto' ? 'Composto (várias articulações)' : 'Isolado (uma articulação)'}</dd>${E.al && E.al.length ? `<dt>Também chamado</dt><dd>${esc(E.al.join(', '))}</dd>` : ''}${E.en ? `<dt>Em inglês</dt><dd>${esc(E.en)}</dd>` : ''}</dl>` +
    (h.length ? `<p class="msg">Últimos registros: ${h.map(x => fmtD(x.date) + ' ' + esc(summary(E.reg, x.sets))).join(' · ')}</p>` : '') +
    `<div class="acts" style="margin-top:16px"><a class="sb" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Ver vídeos no YouTube</a>${pick ? `<button type="button" class="sb pri" data-act="pickthis" data-x="${esc(id)}">Adicionar à ficha</button>` : ''}</div>` +
    `<p class="msg">Desenho esquemático para lembrar o movimento. Ajuste a execução com o professor da academia.</p><button type="button" class="sb" data-act="kcalinfo">Como as calorias são calculadas</button>`;
  openModal(html, m => { if (a) stopAnim = ANIM.play(m.querySelector('#stage'), a, E.eq); });
  modalCb = pick || null;
}

/* ---------------- BIBLIOTECA ---------------- */
function libControls(mode) {
  const eqs = [...new Set(allEx().map(e => e.eq))].sort((a, b) => a.localeCompare(b, 'pt'));
  return `<div class="srch"><input class="big" type="search" id="lq" placeholder="Buscar exercício (ex.: remada, glúteo, polia)" value="${esc(S.libQ)}" autocomplete="off" aria-label="Buscar exercício">
   <div class="chips" role="group" aria-label="Grupo muscular"><button type="button" data-act="lg" data-g="" aria-pressed="${!S.libG}">Todos</button>${GRUPOS.map(g => `<button type="button" data-act="lg" data-g="${esc(g)}" aria-pressed="${S.libG === g}">${esc(g)}</button>`).join('')}</div>
   <select class="big" id="leq" aria-label="Equipamento"><option value="">Todos os equipamentos</option>${eqs.map(e => `<option${S.libEq === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select></div>
   <div class="lib" id="llist" data-mode="${mode}"></div>`;
}
function libFilter() {
  const q = norm(S.libQ).trim().split(/\s+/).filter(Boolean);
  return allEx().filter(e => (!S.libG || e.g === S.libG || (e.m || []).includes(S.libG)) && (!S.libEq || e.eq === S.libEq) && (!q.length || q.every(w => norm([e.n, e.en, e.g, e.eq, (e.al || []).join(' '), (e.m || []).join(' ')].join(' ')).includes(w))))
    .sort((a, b) => (a.g === S.libG ? 0 : 1) - (b.g === S.libG ? 0 : 1) || GRUPOS.indexOf(a.g) - GRUPOS.indexOf(b.g) || a.n.localeCompare(b.n, 'pt'));
}
function libList() {
  const box = $('#llist'); if (!box) return; const mode = box.dataset.mode; const L = libFilter(); const shown = L.slice(0, S.libN);
  box.innerHTML = `<p class="msg">${L.length} exercício${L.length === 1 ? '' : 's'}</p>` + shown.map(e => {
    const th = e.a && ANIM.has(e.a) ? `<svg viewBox="-10 -30 220 186" aria-hidden="true">${ANIM.svg(e.a, e.eq, 0)}</svg>` : '';
    return `<div class="li" role="button" tabindex="0" data-act="exinfo" data-x="${esc(e.id)}"><span class="th">${th}</span><span><b>${esc(e.n)}</b><small>${esc(e.g)} · ${esc(e.eq)}${S.custom[e.id] ? ' · seu' : ''}</small></span>${mode === 'pick' ? `<button type="button" class="add" data-act="pickthis" data-x="${esc(e.id)}">Adicionar</button>` : ''}</div>`;
  }).join('') + (L.length > shown.length ? `<button type="button" class="go alt" data-act="more">Mostrar mais (${L.length - shown.length})</button>` : '');
}
function renderLib() {
  paint(['var(--ink)', 'var(--bg)', 'var(--ink)']);
  $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Exercícios</h1><p class="sub">${allEx().length} exercícios · ${allEx().filter(e => e.a && ANIM.has(e.a)).length} com execução animada</p></div>`;
  $('#view').innerHTML = warnHTML() + libControls('view') + `<button type="button" class="go alt" data-act="newex">Criar exercício que não está na lista</button>`;
  libList();
}
function openPicker(cb) {
  S.libN = 40;
  openModal(sheetHead('Biblioteca', 'Escolher exercício') + libControls('pick'), () => libList());
  modalCb = cb;
}
function newExForm() {
  const eqs = [...new Set(allEx().map(e => e.eq))].sort((a, b) => a.localeCompare(b, 'pt'));
  openModal(sheetHead('Novo exercício', 'Criar exercício') + `<form id="nxf" class="grid2" style="margin-top:8px">
   <div class="fld full"><label for="nx-n">Nome</label><input id="nx-n" required autocomplete="off"></div>
   <div class="fld"><label for="nx-g">Grupo muscular</label><select id="nx-g">${GRUPOS.map(g => `<option>${g}</option>`).join('')}</select></div>
   <div class="fld"><label for="nx-eq">Equipamento</label><select id="nx-eq">${eqs.map(e => `<option>${esc(e)}</option>`).join('')}</select></div>
   <div class="fld"><label for="nx-r">Registro</label><select id="nx-r"><option value="kg">Carga e repetições</option><option value="rep">Só repetições</option><option value="seg">Tempo (segundos)</option><option value="min">Minutos (cardio)</option></select></div>
   <div class="fld"><label for="nx-a">Animação parecida</label><select id="nx-a"><option value="">Nenhuma</option>${LIB.filter(e => e.a).map(e => `<option value="${e.a}">${esc(e.n)}</option>`).join('')}</select></div>
   <button class="go full" type="submit">Salvar exercício</button></form>`);
}

/* ---------------- FICHAS ---------------- */
function renderFichas() {
  paint(PAL[1]);
  if (S.edit) return renderEditor();
  const L = Object.values(S.fichas).sort((a, b) => (b.id === S.fid) - (a.id === S.fid) || (b.criada || 0) - (a.criada || 0));
  $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Fichas</h1><p class="sub">${ficha() ? 'Ativa: ' + esc(ficha().nome) : 'Nenhuma ficha ativa'}</p></div>`;
  $('#view').innerHTML = warnHTML() + `<section class="card"><div class="rows">${L.map(f => `<div class="row"><div><b>${esc(f.nome)}</b><small>${f.treinos.map(t => 'Treino ' + esc(t.k) + ' (' + t.itens.length + ')').join(' · ')}${f.id === S.fid ? ' · <strong>em uso</strong>' : ''}</small></div><div class="bts">${f.id === S.fid ? '' : `<button type="button" class="sb" data-act="factive" data-id="${esc(f.id)}">Usar</button>`}<button type="button" class="sb" data-act="fedit" data-id="${esc(f.id)}">Editar</button><button type="button" class="sb" data-act="fdup" data-id="${esc(f.id)}">Duplicar</button><button type="button" class="sb del" data-act="fdel" data-id="${esc(f.id)}">Excluir</button></div></div>`).join('') || '<p class="msg">Nenhuma ficha ainda.</p>'}</div></section>
   <button type="button" class="go" data-act="fnew">Criar ficha nova</button>
   <section class="card"><h2>Ficha feita com o Claude</h2><p class="msg" style="margin-top:0">Peça ao Claude uma ficha "no formato do app Meu treino", copie o texto que ele gerar e cole aqui.</p><button type="button" class="go alt" data-act="fimport">Colar ficha em texto</button></section>
   <p class="msg">O histórico fica ligado a cada exercício, não à ficha. Ao trocar de ficha, a evolução de um exercício que se repete continua de onde parou.</p>`;
}
function startEdit(f) { S.edit = clone(f); S.open = null; S.tab = 'fichas'; renderAll(); window.scrollTo(0, 0); }
function renderEditor() {
  const f = S.edit;
  $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Editar ficha</h1><p class="sub">${esc(f.nome || 'Sem nome')}</p></div>`;
  let h = `<section class="card"><div class="fld"><label for="ef-n">Nome da ficha</label><input id="ef-n" data-ef="nome" value="${esc(f.nome)}" autocomplete="off"></div>
   <div class="fld" style="margin-top:12px"><label for="ef-notas">Diretrizes (uma por linha)</label><textarea id="ef-notas" data-ef="notas">${esc((f.notas || []).join('\n'))}</textarea></div></section>`;
  f.treinos.forEach((t, ti) => {
    const p = PAL[ti % PAL.length];
    h += `<section class="tre" data-ti="${ti}" style="border-top:6px solid ${p[0]}">
     <div class="treh"><div class="fld"><label>Letra</label><input data-et="k" value="${esc(t.k)}" maxlength="3" autocomplete="off"></div><div class="fld"><label>Foco do treino</label><input data-et="foco" value="${esc(t.foco || '')}" autocomplete="off" placeholder="Ex.: Peito e tríceps"></div></div>
     <div class="grid2" style="margin-top:10px"><div class="fld"><label>Dia da semana</label><select data-et="dia"><option value="">Livre</option>${DIAS.map((d, i) => `<option value="${i}"${t.dia === i ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
     <div class="fld"><label>&nbsp;</label><div class="mini"><button type="button" data-act="tup" aria-label="Subir treino">↑</button><button type="button" data-act="tdown" aria-label="Descer treino">↓</button><button type="button" data-act="tdel" aria-label="Remover treino">✕</button></div></div></div>
     <div style="margin-top:8px">${t.itens.map((it, ii) => itemEditor(it, ii)).join('')}</div>
     <button type="button" class="go alt" data-act="iadd">Adicionar exercício</button></section>`;
  });
  h += `<button type="button" class="go alt" data-act="tadd">Adicionar treino</button><div class="sticky-save"><button type="button" class="go alt" data-act="ecancel">Cancelar</button><button type="button" class="go" data-act="esave">Salvar ficha</button></div><p class="msg" id="emsg" role="status"></p>`;
  $('#view').innerHTML = h;
}
function itemEditor(it, ii) {
  const reg = regOf(it, it.ex), open = S.open === it.u;
  let h = `<div class="it" data-ii="${ii}"><div class="ith"><span class="sn">${ii + 1}</span><div><b>${esc(exName(it.ex, it))}</b><small>${it.s} × ${esc(repL(it, reg))} · ${it.d ? it.d + ' s' : 'sem descanso'}${it.bi ? ' · bi-set' : ''}${(it.alt || []).length ? ' · +' + it.alt.length + ' variação' : ''}</small></div><div class="mini"><button type="button" data-act="iup" aria-label="Subir">↑</button><button type="button" data-act="idown" aria-label="Descer">↓</button><button type="button" data-act="iopen" aria-label="Editar" aria-expanded="${open}">✎</button><button type="button" data-act="idel" aria-label="Remover">✕</button></div></div>`;
  if (open) h += `<div class="ite">
    <div class="fld"><label>Séries</label><input data-ei="s" inputmode="numeric" value="${it.s}"></div>
    <div class="fld"><label>${({ seg: 'Seg.', min: 'Min.' })[reg] || 'Rep.'} mín.</label><input data-ei="min" inputmode="numeric" value="${it.min}"></div>
    <div class="fld"><label>${({ seg: 'Seg.', min: 'Min.' })[reg] || 'Rep.'} máx.</label><input data-ei="max" inputmode="numeric" value="${it.max}"></div>
    <div class="fld"><label>Pausa (s)</label><input data-ei="d" inputmode="numeric" value="${it.d}"></div>
    <div class="fld w2"><label>Registro</label><select data-ei="reg"><option value="">Padrão (${({ kg: 'carga', rep: 'repetições', seg: 'tempo', min: 'minutos' })[(exOf(it.ex) || {}).reg || 'kg']})</option><option value="kg"${it.reg === 'kg' ? ' selected' : ''}>Carga e repetições</option><option value="rep"${it.reg === 'rep' ? ' selected' : ''}>Só repetições</option><option value="seg"${it.reg === 'seg' ? ' selected' : ''}>Tempo (s)</option><option value="min"${it.reg === 'min' ? ' selected' : ''}>Minutos (cardio)</option></select></div>
    <div class="fld w2"><label>Bi-set</label><label class="chkl" style="height:46px"><input type="checkbox" data-ei="bi"${it.bi ? ' checked' : ''}>Junto do próximo</label></div>
    <div class="fld w4"><label>Nome na ficha (opcional)</label><input data-ei="nome" value="${esc(it.nome || '')}" placeholder="${esc(exName(it.ex))}" autocomplete="off"></div>
    <div class="fld w4"><label>Observações</label><input data-ei="o" value="${esc(it.o || '')}" autocomplete="off"></div>
    <div class="w4"><span class="lbl">Variações (pode escolher no dia)</span><div class="altl">${(it.alt || []).map((a, ai) => `<span>${esc(exName(a))}<button type="button" data-act="altdel" data-ai="${ai}" aria-label="Remover variação">✕</button></span>`).join('')}</div><div class="acts"><button type="button" class="sb" data-act="altadd">Adicionar variação</button><button type="button" class="sb" data-act="iswap">Trocar exercício</button><button type="button" class="sb" data-act="howto" data-x="${esc(it.ex)}">${ICON.play}Execução</button></div></div></div>`;
  return h + '</div>';
}
const edT = el => S.edit.treinos[Number(el.closest('[data-ti]').dataset.ti)];
const edI = el => edT(el).itens[Number(el.closest('[data-ii]').dataset.ii)];
function nextLetter(f) { const used = new Set(f.treinos.map(t => t.k)); for (const c of 'ABCDEFGHIJ') if (!used.has(c)) return c; return 'T' + (f.treinos.length + 1); }
function newItem(exId) { const E = exOf(exId) || {}; if (E.reg === 'min') return { u: uid(), ex: exId, s: 1, min: 10, max: 20, d: 0, o: '' }; return E.reg === 'seg' ? { u: uid(), ex: exId, s: 3, min: 30, max: 45, d: 60, o: '' } : { u: uid(), ex: exId, s: 3, min: 10, max: 12, d: 60, o: '' }; }
async function saveEdit() {
  const f = S.edit, msg = $('#emsg');
  f.nome = (f.nome || '').trim() || 'Minha ficha';
  const ks = f.treinos.map(t => (t.k = String(t.k || '').trim().toUpperCase() || '?'));
  if (new Set(ks).size !== ks.length) { msg.textContent = 'Cada treino precisa de uma letra diferente.'; return; }
  f.treinos.forEach(t => t.itens.forEach(it => { ['s', 'min', 'max', 'd'].forEach(k => { it[k] = Math.max(0, Math.round(num(it[k]) ?? 0)); }); if (it.s < 1) it.s = 1; if (it.max < it.min) it.max = it.min; if (!it.reg) delete it.reg; if (!it.nome) delete it.nome; if (!it.bi) delete it.bi; }));
  S.fichas[f.id] = f; await DB.put('fichas', f);
  if (!S.fid) { S.fid = f.id; metaSet('active', f.id); }
  S.edit = null; S.open = null; renderAll();
}
function exportFichaText(f) {
  const o = { app: 'meu-treino', tipo: 'ficha', nome: f.nome, notas: f.notas || [], treinos: f.treinos.map(t => ({ k: t.k, dia: t.dia, foco: t.foco, itens: t.itens.map(it => { const x = { ex: it.ex, nome: it.nome, s: it.s, min: it.min, max: it.max, d: it.d, o: it.o }; if (it.reg) x.reg = it.reg; if (it.bi) x.bi = 1; if (it.alt && it.alt.length) x.alt = it.alt; return x; }) })) };
  return JSON.stringify(o, null, 1);
}
function matchEx(name) {
  const n = norm(name).trim(); if (!n) return null;
  let e = allEx().find(x => norm(x.n) === n || (x.al || []).some(a => norm(a) === n)); if (e) return e.id;
  e = allEx().find(x => norm(x.n).includes(n) || n.includes(norm(x.n))); return e ? e.id : null;
}
async function importFichaText(txt) {
  let o; try { o = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); } catch (e) { throw new Error('Não reconheci o texto. Cole exatamente o bloco que o Claude gerou.'); }
  if (!o || !Array.isArray(o.treinos) || !o.treinos.length) throw new Error('O texto não tem treinos.');
  const f = { id: 'f-' + uid(), nome: String(o.nome || 'Ficha importada').slice(0, 80), criada: Date.now(), notas: (o.notas || []).map(String).slice(0, 20), treinos: [] };
  const novos = [];
  for (const t of o.treinos.slice(0, 10)) {
    const T = { k: String(t.k || nextLetter(f)).toUpperCase().slice(0, 3), dia: Number.isInteger(t.dia) && t.dia >= 0 && t.dia <= 6 ? t.dia : '', foco: String(t.foco || '').slice(0, 120), itens: [] };
    for (const it of (t.itens || []).slice(0, 30)) {
      let ex = it.ex && exOf(it.ex) ? it.ex : matchEx(it.ex || it.nome || '');
      if (!ex) { const c = { id: 'c-' + slug(it.nome || it.ex || 'exercicio') + '-' + uid().slice(0, 4), n: String(it.nome || it.ex || 'Exercício').slice(0, 80), g: GRUPOS.includes(it.grupo) ? it.grupo : 'Mobilidade', eq: String(it.eq || 'Outro').slice(0, 30), tp: 'isolado', reg: ['kg', 'rep', 'seg', 'min'].includes(it.reg) ? it.reg : 'kg', custom: 1 }; S.custom[c.id] = c; novos.push(c); ex = c.id; }
      const x = { u: uid(), ex, s: Math.max(1, Math.round(num(it.s) ?? 3)), min: Math.round(num(it.min) ?? 10), max: Math.round(num(it.max) ?? num(it.min) ?? 12), d: Math.round(num(it.d) ?? 60), o: String(it.o || '').slice(0, 200) };
      if (it.nome && exOf(ex) && norm(it.nome) !== norm(exOf(ex).n)) x.nome = String(it.nome).slice(0, 80);
      if (['kg', 'rep', 'seg', 'min'].includes(it.reg)) x.reg = it.reg; if (it.bi) x.bi = 1; if (it.rl) x.rl = String(it.rl).slice(0, 30);
      const alt = (it.alt || []).map(a => exOf(a) ? a : matchEx(a)).filter(Boolean); if (alt.length) x.alt = alt;
      T.itens.push(x);
    }
    f.treinos.push(T);
  }
  if (novos.length) await DB.putMany('custom', novos);
  S.fichas[f.id] = f; await DB.put('fichas', f);
  return { f, novos: novos.length };
}

/* ---------------- ATIVIDADES (bike, caminhada, trilha, corrida, natação…) ---------------- */
// Tabelas do Compêndio 2024: [limite superior, MET, código]. Velocidade em km/h; potência em watts.
const VEL = {
  cam: [[3.2, 2.3, '17151'], [4.0, 2.8, '17152'], [4.5, 3.0, '17170'], [5.6, 3.8, '17190'], [6.4, 4.8, '17200'], [7.2, 5.5, '17220'], [8.0, 7.0, '17230'], [999, 8.5, '17231']],
  cor: [[6.4, 6.0, '12010'], [6.9, 6.5, '12028'], [7.8, 7.8, '12029'], [8.5, 8.5, '12030'], [9.4, 9.0, '12045'], [10.2, 9.3, '12050'], [11.0, 10.5, '12060'], [11.7, 11.0, '12070'], [12.5, 11.8, '12080'], [13.5, 12.0, '12090'], [14.2, 12.5, '12100'], [15.0, 13.0, '12110'], [16.7, 14.8, '12120'], [18.6, 16.8, '12130'], [20.2, 18.5, '12132'], [21.8, 19.8, '12134'], [999, 23.0, '12135']],
  bik: [[16.1, 4.0, '01010'], [19.3, 6.8, '01020'], [22.5, 8.0, '01030'], [25.8, 10.0, '01040'], [32.2, 12.0, '01050'], [999, 16.8, '01060']]
};
const WAT = {
  erg: [[36, 3.5, '01210'], [56, 4.0, '01214'], [66, 5.0, '01216'], [86, 5.8, '01218'], [101, 6.0, '01220'], [126, 6.8, '01224'], [151, 8.0, '01228'], [200, 10.3, '01232'], [230, 10.8, '01236'], [261, 12.5, '01240'], [316, 13.8, '01244'], [99999, 16.3, '01248']],
  remo: [[100, 5.0, '02071'], [150, 7.5, '02072'], [200, 11.0, '02073'], [99999, 14.0, '02074']]
};
// [chave, nome, grupo, {Leve, Moderada, Forte: [MET, código]}, extras]
const ATIV = [
  ['bike_erg', 'Bicicleta ergométrica', 'Bicicleta', { L: [4.0, '01214'], M: [6.0, '01220'], F: [8.0, '01228'] }, { w: 'erg' }],
  ['bike_rua', 'Bicicleta na rua', 'Bicicleta', { L: [4.3, '01015'], M: [7.0, '01016'], F: [9.0, '01017'] }, { v: 'bik' }],
  ['bike_mtb', 'Mountain bike (trilha de bike)', 'Bicicleta', { L: [5.8, '01013'], M: [8.5, '01009'], F: [14.0, '01003'] }, {}],
  ['spinning', 'Spinning (aula)', 'Bicicleta', { L: [9.0, '01270'], M: [9.0, '01270'], F: [9.0, '01270'] }, {}],
  ['caminhada', 'Caminhada', 'A pé', { L: [3.0, '17170'], M: [3.8, '17190'], F: [4.8, '17200'] }, { v: 'cam' }],
  ['trilha', 'Trilha (caminhada na natureza)', 'A pé', { L: [3.8, '17081'], M: [5.3, '17082'], F: [7.0, '17035'] }, {}],
  ['trilha_mochila', 'Trilha com mochila', 'A pé', { L: [7.8, '17012'], M: [7.8, '17012'], F: [7.8, '17012'] }, {}],
  ['corrida', 'Corrida', 'A pé', { L: [6.0, '12010'], M: [7.5, '12020'], F: [10.5, '12145'] }, { v: 'cor' }],
  ['escada', 'Subir escadas', 'A pé', { L: [4.5, '17133'], M: [6.8, '17131'], F: [9.3, '17134'] }, {}],
  ['natacao', 'Natação (crawl)', 'Na água', { L: [5.8, '18240'], M: [8.0, '18290'], F: [9.8, '18230'] }, {}],
  ['hidro', 'Hidroginástica', 'Na água', { L: [3.8, '18356'], M: [5.5, '18355'], F: [7.5, '18358'] }, {}],
  ['eliptico', 'Elíptico (transport)', 'Academia', { L: [5.0, '02048'], M: [5.0, '02048'], F: [9.0, '02049'] }, {}],
  ['remo', 'Remo ergômetro', 'Academia', { L: [5.0, '02071'], M: [7.5, '02072'], F: [11.0, '02073'] }, { w: 'remo' }],
  ['simulador_escada', 'Simulador de escada', 'Academia', { L: [9.3, '02065'], M: [9.3, '02065'], F: [9.3, '02065'] }, {}],
  ['corda', 'Pular corda', 'Academia', { L: [9.0, '02069'], M: [11.0, '02068'], F: [11.0, '02068'] }, {}],
  ['circuito', 'Circuito / funcional', 'Academia', { L: [3.5, '02034'], M: [5.0, '02035'], F: [7.5, '02040'] }, {}],
  ['hiit', 'HIIT (intervalado intenso)', 'Academia', { L: [5.0, '02035'], M: [7.0, '02210'], F: [11.0, '02214'] }, {}],
  ['yoga', 'Yoga', 'Corpo e mente', { L: [2.3, '02150'], M: [4.0, '02160'], F: [8.0, '02153'] }, {}],
  ['pilates', 'Pilates', 'Corpo e mente', { L: [1.8, '02103'], M: [2.8, '02105'], F: [2.8, '02105'] }, {}],
  ['alongamento', 'Alongamento', 'Corpo e mente', { L: [2.3, '02101'], M: [2.3, '02101'], F: [2.3, '02101'] }, {}],
  ['futebol', 'Futebol', 'Esportes', { L: [7.0, '15610'], M: [7.0, '15610'], F: [9.5, '15605'] }, {}],
  ['futsal', 'Futsal', 'Esportes', { L: [7.8, '15195'], M: [7.8, '15195'], F: [7.8, '15195'] }, {}],
  ['volei', 'Vôlei', 'Esportes', { L: [4.0, '15710'], M: [4.0, '15710'], F: [4.0, '15710'] }, {}],
  ['volei_praia', 'Vôlei de praia', 'Esportes', { L: [8.0, '15725'], M: [8.0, '15725'], F: [8.0, '15725'] }, {}],
  ['basquete', 'Basquete', 'Esportes', { L: [7.5, '15055'], M: [7.5, '15055'], F: [8.0, '15040'] }, {}],
  ['tenis', 'Tênis', 'Esportes', { L: [6.0, '15680'], M: [6.8, '15675'], F: [8.0, '15676'] }, {}],
  ['outra', 'Outra atividade', 'Outras', { L: [2.5, ''], M: [4.5, ''], F: [7.0, ''] }, {}]
].map(([k, n, g, i, o]) => Object.assign({ k, n, g, i }, o));
const ATM = {}; ATIV.forEach(a => ATM[a.k] = a);
const INT = { Leve: 'L', Moderada: 'M', Forte: 'F' };
const atKey = b => b.at || ({ 'Ergométrica': 'bike_erg', 'Rua': 'bike_rua', 'Trilha': 'bike_mtb' }[b.tipo]) || 'outra';
const faixa = (T, x) => { for (const r of T) if (x < r[0]) return [r[1], r[2]]; const l = T[T.length - 1]; return [l[1], l[2]]; };
function atMet(b) {
  const A = ATM[atKey(b)] || ATM.outra;
  if (A.w && b.w) return faixa(WAT[A.w], b.w).concat('pela potência');
  if (A.v && b.km && b.min) { const v = b.km / (b.min / 60); return faixa(VEL[A.v], v).concat('pela velocidade (' + fmtN(v) + ' km/h)'); }
  const r = A.i[INT[b.int] || 'M']; return [r[0], r[1], r[1] ? 'pela intensidade' : 'estimativa pela faixa de intensidade'];
}
function atKcal(b) { const r = rmrEm(b.date); if (!r) return null; const [met, cod, how] = atMet(b); return Object.assign({ met, cod, how }, kcalDe(met, b.min || 0, r)); }
const ativList = () => Object.values(S.bike).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0));
function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
function renderAtiv() {
  paint(PAL[3]);
  $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Atividades</h1><p class="sub" id="bsub"></p></div>`;
  const grupos = [...new Set(ATIV.map(a => a.g))], A = ATM[S.at.k] || ATIV[0];
  $('#view').innerHTML = warnHTML() + `<form class="card" id="aform"><h2>Nova atividade</h2><div class="grid2">
   <div class="fld full"><label for="a-tipo">Atividade</label><select id="a-tipo">${grupos.map(g => `<optgroup label="${esc(g)}">${ATIV.filter(a => a.g === g).map(a => `<option value="${a.k}"${a.k === A.k ? ' selected' : ''}>${esc(a.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>
   <div class="fld"><label for="a-date">Data</label><input type="date" id="a-date" value="${hoje()}"></div>
   <div class="fld"><label for="a-min">Duração (min)</label><input id="a-min" inputmode="numeric" autocomplete="off" placeholder="40"></div>
   <div class="fld" id="a-km-f"${A.v ? '' : ' hidden'}><label for="a-km">Distância (km)</label><input id="a-km" inputmode="decimal" autocomplete="off" placeholder="opcional"></div>
   <div class="fld" id="a-w-f"${A.w ? '' : ' hidden'}><label for="a-w">Potência média (W)</label><input id="a-w" inputmode="numeric" autocomplete="off" placeholder="opcional"></div>
   <div class="fld full"><label>Intensidade</label><div class="pill" role="group" aria-label="Intensidade">${['Leve', 'Moderada', 'Forte'].map(t => `<button type="button" data-act="aint" data-v="${t}" aria-pressed="${t === S.at.int}">${t}</button>`).join('')}</div></div>
   <div class="fld full"><label for="a-obs">Observações</label><textarea id="a-obs" placeholder="Percurso, como se sentiu…"></textarea></div>
  </div><p class="est" id="a-est"></p><button class="go" type="submit">Salvar atividade</button><p class="msg" id="amsg" role="status"></p></form>
  <section class="card"><h2>Minutos por semana</h2><div id="bweeks"></div></section>
  <section class="card"><h2>Histórico</h2><div class="rows" id="blist"></div></section>`;
  ativEst(); ativParts();
}
function ativForm() { return { at: $('#a-tipo').value, date: $('#a-date').value || hoje(), min: num($('#a-min').value), km: num($('#a-km').value), w: num($('#a-w').value), int: S.at.int }; }
function ativEst() {
  const el = $('#a-est'); if (!el) return; const b = ativForm(), A = ATM[b.at] || ATM.outra;
  $('#a-km-f').hidden = !A.v; $('#a-w-f').hidden = !A.w;
  const r = rmrEm(b.date);
  if (!r) { el.innerHTML = `Registre seu peso para ver as calorias. <button type="button" class="sb" data-act="medida">Registrar peso</button>`; return; }
  const [met, , how] = atMet(Object.assign({}, b, { km: A.v ? b.km : null, w: A.w ? b.w : null }));
  const k = b.min ? kcalDe(met, b.min, r) : null;
  el.textContent = (k ? '≈ ' + Math.round(k.net) + ' kcal ativas (' + Math.round(k.gross) + ' no total) · ' : '') + 'MET ' + fmtN(met) + ', ' + how;
}
function ativParts() {
  const L = ativList(), box = $('#blist'), wb = $('#bweeks'); if (!box) return;
  box.innerHTML = L.length ? L.slice(0, 80).map(b => { const A = ATM[atKey(b)] || ATM.outra, k = atKcal(b), sp = b.km && b.min ? b.km / (b.min / 60) : null; return `<div class="row"><div><b>${fmtD(b.date)} · ${esc(A.n)}</b><small>${b.min || 0} min${b.km ? ' · ' + fmtN(b.km) + ' km' : ''}${sp ? ' · ' + fmtN(sp) + ' km/h' : ''}${b.w ? ' · ' + b.w + ' W' : ''}${b.int ? ' · ' + esc(b.int) : ''}${k ? ' · <strong>' + Math.round(k.net) + ' kcal ativas</strong>' : ''}</small>${b.obs ? `<small>${esc(b.obs)}</small>` : ''}</div><button type="button" class="sb del" data-act="adel" data-id="${esc(b.id)}">Apagar</button></div>`; }).join('') : `<p class="msg">Nenhuma atividade registrada ainda.</p>`;
  const w0 = weekStart(new Date()), weeks = [];
  for (let i = 7; i >= 0; i--) { const a = new Date(w0); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7); weeks.push({ a, m: L.filter(x => x.date >= ymd(a) && x.date < ymd(b)).reduce((s, x) => s + (x.min || 0), 0) }); }
  const mx = Math.max(60, ...weeks.map(w => w.m));
  wb.innerHTML = weeks.map((w, i) => `<div class="wk"><span>${i === 7 ? 'Esta' : fmtD(ymd(w.a))}</span><span class="tr"><i style="width:${100 * w.m / mx}%"></i></span><span>${w.m} min</span></div>`).join('');
  const ws = ymd(w0), wk = L.filter(b => b.date >= ws), wm = wk.reduce((a, b) => a + (b.min || 0), 0), kc = wk.reduce((a, b) => { const k = atKcal(b); return a + (k ? k.net : 0); }, 0);
  $('#bsub').textContent = `Esta semana: ${wm} min${kc ? ' · ' + Math.round(kc) + ' kcal ativas' : ''} em ${wk.length} ${wk.length === 1 ? 'atividade' : 'atividades'}`;
}
async function saveAtiv() {
  const f = ativForm(), msg = $('#amsg'), A = ATM[f.at] || ATM.outra;
  if (!f.min) { msg.textContent = 'Informe a duração em minutos.'; $('#a-min').focus(); return; }
  const b = { id: 'b-' + Date.now().toString(36) + uid().slice(0, 3), date: f.date, at: A.k, min: Math.round(f.min), int: S.at.int, created: Date.now() };
  if (f.km && A.v) b.km = f.km; if (f.w && A.w) b.w = Math.round(f.w);
  const obs = $('#a-obs').value.trim(); if (obs) b.obs = obs.slice(0, 500);
  S.at.k = A.k; S.bike[b.id] = b;
  try { await DB.put('bike', b); askPersist(); msg.textContent = 'Atividade salva.'; } catch (e) { msg.textContent = 'Não consegui salvar.'; }
  ['#a-min', '#a-km', '#a-w', '#a-obs'].forEach(s => { $(s).value = ''; }); ativEst(); ativParts();
}

/* ---------------- EVOLUÇÃO ---------------- */
function exStats(exId) {
  const E = exOf(exId) || {}, reg = E.reg || 'kg';
  return hist(exId).map(o => {
    const ok = okSets({ sets: o.sets }), r = { date: o.date, sets: o.sets };
    if (reg === 'kg') { r.max = Math.max(...ok.map(x => x.kg || 0)); r.e1rm = Math.max(...ok.map(x => (x.kg || 0) * (1 + (x.r || 0) / 30))); r.vol = ok.reduce((a, x) => a + (x.kg || 0) * (x.r || 0), 0); }
    else if (reg === 'seg') r.max = Math.max(...ok.map(x => x.s || 0)); else if (reg === 'min') r.max = ok.reduce((a, x) => a + (x.m || 0), 0); else r.max = Math.max(...ok.map(x => x.r || 0));
    return r;
  });
}
function kcalPeriodo(a, b) { let m = 0, at = 0; for (const id in S.ses) { const s = S.ses[id]; if (s.date >= a && s.date < b) { const k = sesKcal(s); if (k) m += k.net; } } for (const x of Object.values(S.bike)) if (x.date >= a && x.date < b) { const k = atKcal(x); if (k) at += k.net; } return { m, at }; }
function corpoHTML() {
  const M = medidas(), r = rmrEm(hoje()), last = M[M.length - 1];
  if (!M.length) return `<section class="card"><h2>Corpo e calorias</h2><p class="msg" style="margin-top:0">Com seu peso (e, se quiser, altura, idade, sexo e % de gordura), o app calcula as calorias de cada treino e atividade e acompanha a evolução do seu peso.</p><div class="acts"><button type="button" class="sb pri" data-act="medida">Registrar peso</button><button type="button" class="sb" data-act="perfil">Meus dados</button><button type="button" class="sb" data-act="kcalinfo">Como o cálculo é feito</button></div></section>`;
  const first = M[0], dif = last.kg - first.kg;
  return `<section class="card"><h2>Corpo e calorias</h2>
   <div class="kp2"><div><small>Peso</small><b>${fmtN(last.kg)} kg</b><small>${fmtD(last.date)}${M.length > 1 ? ' · ' + (dif <= 0 ? '−' : '+') + fmtN(Math.abs(dif)) + ' kg desde ' + fmtD(first.date) : ''}</small></div>
   <div><small>Gordura</small><b>${last.bf != null ? fmtN(last.bf) + '%' : '—'}</b><small>${last.bf != null ? 'massa magra ' + fmtN(last.kg * (1 - last.bf / 100)) + ' kg' : 'opcional'}</small></div>
   <div><small>Repouso</small><b>${r ? Math.round(r.day).toLocaleString('pt-BR') : '—'}</b><small>kcal por dia</small></div></div>
   ${r ? `<p class="msg">Metabolismo de repouso estimado pela ${esc(r.eq)}.</p>` : ''}
   ${M.length > 1 ? '<div class="fig" id="figp" style="height:200px"></div>' : ''}
   <div class="acts"><button type="button" class="sb pri" data-act="medida">Registrar medida</button><button type="button" class="sb" data-act="perfil">Meus dados</button><button type="button" class="sb" data-act="kcalinfo">Como o cálculo é feito</button></div>
   <details class="dir" style="background:var(--bg)"><summary>Medidas registradas (${M.length})</summary><div class="rows">${M.slice().reverse().map(m => `<div class="row"><div><b>${fmtD(m.date)} · ${fmtN(m.kg)} kg</b>${m.bf != null ? `<small>${fmtN(m.bf)}% de gordura</small>` : ''}</div><button type="button" class="sb del" data-act="mdel" data-d="${esc(m.date)}">Apagar</button></div>`).join('')}</div></details></section>`;
}
function kcalSemHTML() {
  if (!medidas().length) return '';
  const w0 = weekStart(new Date()), W = [];
  for (let i = 7; i >= 0; i--) { const a = new Date(w0); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7); W.push(Object.assign({ a }, kcalPeriodo(ymd(a), ymd(b)))); }
  const mx = Math.max(300, ...W.map(w => w.m + w.at));
  return `<section class="card"><h2>Calorias ativas por semana</h2>${W.map((w, i) => `<div class="wk"><span>${i === 7 ? 'Esta' : fmtD(ymd(w.a))}</span><span class="tr st2"><i style="width:${100 * w.m / mx}%;background:var(--ink)"></i><i style="width:${100 * w.at / mx}%"></i></span><span>${Math.round(w.m + w.at).toLocaleString('pt-BR')} kcal</span></div>`).join('')}<div class="lg"><span><i style="background:var(--ink)"></i>Musculação</span><span><i style="background:var(--K)"></i>Atividades</span></div></section>`;
}
let roP = null;
function renderEvo() {
  paint(['var(--ink)', 'var(--bg)', 'var(--ink)']);
  const days = {}, t = hoje(), f = ficha();
  for (const id in S.ses) { const s = S.ses[id]; if (Object.values(s.ex || {}).some(en => okSets(en).length)) { const fd = S.fichas[s.ficha]; (days[s.date] = days[s.date] || {}).tr = (days[s.date].tr || { k: s.treino, p: palOf(fd, s.treino) }); } }
  for (const id in S.bike) { const b = S.bike[id]; (days[b.date] = days[b.date] || {}).k = 1; }
  const d30 = new Date(); d30.setDate(d30.getDate() - 29); const s30 = ymd(d30);
  let n30 = 0; for (const id in S.ses) { const s = S.ses[id]; if (s.date >= s30 && s.date <= t && Object.values(s.ex || {}).some(en => okSets(en).length)) n30++; }
  const d7 = new Date(); d7.setDate(d7.getDate() - 6); const k7 = kcalPeriodo(ymd(d7), ymd(new Date(Date.now() + 864e5)));
  const M = medidas(), last = M[M.length - 1];
  $('#band').innerHTML = `<div class="in">${bandTop()}<h1>Evolução</h1><p class="sub">Corpo, calorias, frequência e cargas</p><div class="kpis"><div><b>${n30}</b><small>treinos em 30 dias</small></div><div><b>${last ? Math.round(k7.m + k7.at).toLocaleString('pt-BR') : '—'}</b><small>kcal ativas em 7 dias</small></div><div><b>${last ? fmtN(last.kg) : '—'}</b><small>kg, peso atual</small></div></div></div>`;
  const w0 = weekStart(new Date()); let cal = `<div class="cal"><span></span>${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span class="h">${x}</span>`).join('')}`;
  for (let i = 9; i >= 0; i--) { const a = new Date(w0); a.setDate(a.getDate() - 7 * i); cal += `<span class="w">${fmtD(ymd(a))}</span>`; for (let j = 0; j < 7; j++) { const d = new Date(a); d.setDate(d.getDate() + j); const k = ymd(d), x = days[k] || {}, fu = k > t; cal += `<span class="d${fu ? ' fu' : ''}${x.k ? ' k' : ''}${k === t ? ' today' : ''}"${x.tr ? ` style="background:${x.tr.p[0]};color:${x.tr.p[1]}"` : ''} title="${fmtD(k)}">${x.tr ? esc(x.tr.k) : ''}</span>`; } }
  cal += `</div><div class="lg">${f ? f.treinos.map((tt, i) => `<span><i style="background:${PAL[i % PAL.length][0]}"></i>Treino ${esc(tt.k)}</span>`).join('') : ''}<span><i style="background:var(--K)"></i>Atividade</span></div>`;
  const withH = new Set(); for (const id in S.ses) for (const u in S.ses[id].ex || {}) { const en = S.ses[id].ex[u]; if (okSets(en).length) withH.add(en.x); }
  const inF = new Set(); if (f) f.treinos.forEach(tt => tt.itens.forEach(it => { inF.add(it.ex); (it.alt || []).forEach(a => inF.add(a)); }));
  const keys = [...new Set([...withH, ...inF])].filter(exOf).sort((a, b) => (withH.has(b) - withH.has(a)) || exName(a).localeCompare(exName(b), 'pt'));
  if (!S.ev || !exOf(S.ev) || (!withH.has(S.ev) && withH.size)) S.ev = [...withH].find(k => (exOf(k) || {}).reg === 'kg') || keys[0] || null;
  $('#view').innerHTML = warnHTML() + corpoHTML() + kcalSemHTML() + `<section class="card"><h2>Últimas 10 semanas</h2>${cal}</section>
   <section class="card"><h2>Evolução por exercício</h2>${keys.length ? `<select class="big" id="evsel" aria-label="Exercício">${keys.map(k => `<option value="${esc(k)}"${k === S.ev ? ' selected' : ''}>${withH.has(k) ? '' : '(sem registro) '}${esc(exName(k))}</option>`).join('')}</select>` : ''}<div id="evbody"></div></section>`;
  const fp = $('#figp'); if (roP) roP.disconnect(); if (fp) { const pts = M.map(m => ({ d: m.date, y: m.kg })); roP = new ResizeObserver(() => drawChart(fp, pts, 'kg')); roP.observe(fp); }
  evBody();
}

let ro = null;
function evBody() {
  const box = $('#evbody'); if (!box) return; if (!S.ev) { box.innerHTML = '<p class="msg">Sem exercícios ainda.</p>'; return; }
  const E = exOf(S.ev) || {}, reg = E.reg || 'kg', st = exStats(S.ev);
  const mets = reg === 'kg' ? [['max', 'Carga máxima', 'kg'], ['e1rm', '1RM estimado', 'kg'], ['vol', 'Volume', 'kg']] : reg === 'seg' ? [['max', 'Tempo máximo', 's']] : reg === 'min' ? [['max', 'Minutos no dia', 'min']] : [['max', 'Repetições máx.', 'rep']];
  if (!mets.some(m => m[0] === S.met)) S.met = 'max'; const M = mets.find(m => m[0] === S.met);
  const pts = st.map(o => ({ d: o.date, y: o[S.met] }));
  let head = ''; if (pts.length) { const l = pts[pts.length - 1], f0 = pts[0], dif = l.y - f0.y; head = `<p style="margin:14px 0 0"><span class="big">${fmtN(l.y)} ${M[2]}</span><br><span class="msg">${pts.length > 1 ? (dif >= 0 ? '+' : '−') + fmtN(Math.abs(dif)) + ' ' + M[2] + ' desde ' + fmtD(f0.d) : 'Primeiro registro em ' + fmtD(l.d)}</span></p>`; }
  box.innerHTML = (mets.length > 1 ? `<div class="pill" role="group" aria-label="Métrica" style="margin-top:12px">${mets.map(m => `<button type="button" data-act="met" data-m="${m[0]}" aria-pressed="${m[0] === S.met}">${m[1]}</button>`).join('')}</div>` : '') + head +
    `<div class="fig" id="fig"></div>` + (S.met === 'e1rm' ? '<p class="msg">1RM estimado (a carga máxima para uma repetição) pela fórmula de Epley: carga × (1 + repetições ÷ 30), usando a melhor série do dia.</p>' : S.met === 'vol' ? '<p class="msg">Volume = soma de carga × repetições das séries concluídas.</p>' : '') +
    (st.length ? `<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Data</th><th>Séries</th></tr></thead><tbody>${st.slice(-8).reverse().map(o => `<tr><td>${fmtD(o.date)}</td><td>${esc(summary(reg, o.sets))}</td></tr>`).join('')}</tbody></table></div>` : '');
  const fig = $('#fig'); if (ro) ro.disconnect(); const draw = () => drawChart(fig, pts, M[2]); ro = new ResizeObserver(draw); ro.observe(fig);
}
function drawChart(el, pts, unit) {
  const W = el.clientWidth, H = el.clientHeight; if (!W) return;
  if (!pts.length) { el.innerHTML = `<div class="empty">Ainda não há séries concluídas deste exercício.<br>Marque as séries na aba Treino e a evolução aparece aqui.</div>`; return; }
  const L = 46, R = 24, T = 28, B = 30, ys = pts.map(p => p.y); let lo = Math.min(...ys), hi = Math.max(...ys); if (lo === hi) { lo = lo * 0.9; hi = hi * 1.1 || 1; } const pd = (hi - lo) * .12; lo = Math.max(0, lo - pd); hi += pd;
  const step = (() => { const r = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; })();
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const t0 = parse(pts[0].d).getTime(), t1 = parse(pts[pts.length - 1].d).getTime();
  const x = d => pts.length === 1 ? (L + (W - L - R) / 2) : L + (parse(d).getTime() - t0) / (t1 - t0 || 1) * (W - L - R);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  let g = ''; for (let v = lo; v <= hi + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmtN(v)}</text>`;
  const xl = [pts[0]]; if (pts.length > 2 && W >= 420) xl.push(pts[Math.floor(pts.length / 2)]); if (pts.length > 1) xl.push(pts[pts.length - 1]);
  xl.forEach((p, i) => { g += `<text x="${x(p.d)}" y="${H - 8}" text-anchor="${pts.length === 1 ? 'middle' : i === 0 ? 'start' : i === xl.length - 1 ? 'end' : 'middle'}">${fmtD(p.d)}</text>`; });
  const path = pts.map((p, i) => (i ? 'L' : 'M') + x(p.d).toFixed(1) + ' ' + y(p.y).toFixed(1)).join('');
  const area = pts.length > 1 ? `<path d="${path}L${x(pts[pts.length - 1].d)} ${H - B}L${x(pts[0].d)} ${H - B}Z" fill="var(--ink)" opacity=".08"/>` : '';
  const dots = pts.map(p => `<circle cx="${x(p.d)}" cy="${y(p.y)}" r="${pts.length > 30 ? 2.5 : 4}" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/>`).join('');
  const lp = pts[pts.length - 1];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolução">${g}${area}<path d="${path}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>${dots}<text class="v" x="${Math.min(x(lp.d), W - R)}" y="${y(lp.y) - 12}" text-anchor="end">${fmtN(lp.y)} ${unit}</text></svg>`;
}

/* ---------------- AJUSTES, BACKUP ---------------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function openSettings() {
  const lb = S.meta.lastBackup ? new Date(S.meta.lastBackup).toLocaleDateString('pt-BR') : 'nunca';
  openModal(sheetHead('Ajustes', 'Backup e app') + `
   <div class="card"><h3>Backup</h3><p class="msg">Seus registros ficam guardados só neste aparelho. Último backup: <b>${lb}</b>.</p>
    <div class="acts"><button type="button" class="sb pri" data-act="bk-exp">Salvar backup</button>${navigator.canShare ? '<button type="button" class="sb" data-act="bk-share">Enviar backup (Drive, WhatsApp…)</button>' : ''}<label class="sb" for="bk-file">Restaurar backup</label><input type="file" id="bk-file" accept=".json,application/json" hidden></div>
    <p class="msg" id="bk-msg" role="status"></p></div>
   <div class="card"><h3>Dados para análise</h3><p class="msg">Planilhas em CSV (abrem no R, Excel ou Google Planilhas).</p><div class="acts"><button type="button" class="sb" data-act="csv-s">Séries de musculação</button><button type="button" class="sb" data-act="csv-b">Atividades</button><button type="button" class="sb" data-act="csv-k">Calorias por dia</button><button type="button" class="sb" data-act="csv-m">Peso e medidas</button></div></div>
   <div class="card"><h3>Durante o treino</h3><label class="chkl"><input type="checkbox" id="opt-wake"${S.meta.wake === false ? '' : ' checked'}>Manter a tela ligada na aba Treino</label><p class="msg">Assim o cronômetro de descanso toca mesmo com o celular parado.</p></div>
   <div class="card"><h3>App</h3><p class="msg">Versão ${APP_VERSION}${PREVIEW ? ' · prévia no Claude' : ''}</p><div class="acts">${installEvt ? '<button type="button" class="sb pri" data-act="install">Instalar app</button>' : ''}<button type="button" class="sb" data-act="upd-check">Procurar atualização</button></div><p class="msg" id="upd-msg"></p>
   ${installEvt ? '' : '<p class="msg">Para instalar: no Chrome do Android, abra o menu ⋮ e toque em "Instalar app" ou "Adicionar à tela inicial".</p>'}</div>`);
}
async function backupObj() { const o = { app: 'meu-treino', v: 1, versao: APP_VERSION, exportado: new Date().toISOString() }; for (const s of STORES) o[s] = await DB.all(s); return o; }
function download(name, text, type) {
  const blob = new Blob([text], { type }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function doBackup(share) {
  const msg = $('#bk-msg'); const txt = JSON.stringify(await backupObj()); const name = 'meu-treino-backup-' + hoje() + '.json';
  try {
    if (share && navigator.canShare) { const file = new File([txt], name, { type: 'application/json' }); if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup Meu treino' }); } else throw new Error('x'); }
    else download(name, txt, 'application/json');
    metaSet('lastBackup', Date.now()); if (msg) msg.textContent = share ? 'Backup enviado.' : 'Backup salvo na pasta de downloads.';
  } catch (e) { if (msg) msg.textContent = PREVIEW ? 'Na prévia dentro do Claude não dá para baixar arquivos. Use o app instalado.' : 'O backup não foi concluído.'; }
}
async function restore(file) {
  const msg = $('#bk-msg');
  try {
    const o = JSON.parse(await file.text()); if (!o || o.app !== 'meu-treino') throw new Error('arquivo');
    for (const s of STORES) if (Array.isArray(o[s])) await DB.putMany(s, o[s].filter(x => x && x.id));
    await loadAll(); renderAll(); if (msg) msg.textContent = 'Backup restaurado: ' + (o.sessoes || []).length + ' treinos e ' + (o.bike || []).length + ' pedais.';
  } catch (e) { if (msg) msg.textContent = 'Este arquivo não é um backup do Meu treino.'; }
}
const csvCell = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function csvSeries() {
  const rows = [['data', 'ficha', 'treino', 'exercicio_id', 'exercicio', 'grupo', 'equipamento', 'serie', 'carga_kg', 'repeticoes', 'segundos']];
  Object.values(S.ses).sort((a, b) => a.date < b.date ? -1 : 1).forEach(s => { const f = S.fichas[s.ficha]; for (const u in s.ex || {}) { const en = s.ex[u], E = exOf(en.x) || {}; (en.sets || []).forEach((x, i) => { if (x && x.ok) rows.push([s.date, f ? f.nome : '', s.treino, en.x, E.n || '', E.g || '', E.eq || '', i + 1, x.kg ?? '', x.r ?? '', x.s ?? '']); }); } });
  return rows.map(r => r.map(csvCell).join(',')).join('\n');
}
function csvBike() { const rows = [['data', 'atividade', 'minutos', 'km', 'watts', 'intensidade', 'met', 'codigo_compendio', 'kcal_ativas', 'kcal_totais', 'observacoes']]; ativList().reverse().forEach(b => { const k = atKcal(b), [met, cod] = atMet(b); rows.push([b.date, (ATM[atKey(b)] || ATM.outra).n, b.min, b.km ?? '', b.w ?? '', b.int || '', met, cod, k ? Math.round(k.net) : '', k ? Math.round(k.gross) : '', b.obs || '']); }); return rows.map(r => r.map(csvCell).join(',')).join('\n'); }
function csvKcal() { const rows = [['data', 'tipo', 'descricao', 'minutos', 'kcal_ativas', 'kcal_totais', 'peso_kg']]; const L = []; Object.values(S.ses).forEach(s => { const k = sesKcal(s); if (k && k.min > 0) L.push([s.date, 'musculação', (S.fichas[s.ficha] ? S.fichas[s.ficha].nome + ' · ' : '') + 'Treino ' + s.treino, Math.round(k.min), Math.round(k.net), Math.round(k.gross), k.r.kg]); }); ativList().forEach(b => { const k = atKcal(b); if (k) L.push([b.date, 'atividade', (ATM[atKey(b)] || ATM.outra).n, b.min, Math.round(k.net), Math.round(k.gross), rmrEm(b.date).kg]); }); L.sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(r => rows.push(r)); return rows.map(r => r.map(csvCell).join(',')).join('\n'); }
function csvMedidas() { const rows = [['data', 'peso_kg', 'gordura_pct']]; medidas().forEach(m => rows.push([m.date, m.kg, m.bf ?? ''])); return rows.map(r => r.map(csvCell).join(',')).join('\n'); }

/* ---------------- service worker e atualização ---------------- */
let swReg = null;
function showUpdate(w) {
  if ($('#upd')) return; const d = document.createElement('div'); d.id = 'upd';
  d.innerHTML = '<span>Nova versão do app disponível.</span><button type="button">Atualizar</button>';
  d.querySelector('button').onclick = () => { w.postMessage('skip'); };
  document.body.appendChild(d);
}
if (!PREVIEW && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      swReg = await navigator.serviceWorker.register('sw.js');
      if (swReg.waiting && navigator.serviceWorker.controller) showUpdate(swReg.waiting);
      swReg.addEventListener('updatefound', () => { const w = swReg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); }); });
      let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
      setInterval(() => swReg.update().catch(() => {}), 30 * 60e3);
    } catch (e) {}
  });
}

/* ---------------- eventos ---------------- */
document.querySelector('nav.tabs').addEventListener('click', ev => { const b = ev.target.closest('button[data-tab]'); if (!b) return; S.tab = b.dataset.tab; renderAll(); window.scrollTo(0, 0); wake(); });
$('#rest').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.r; if (a === 'x') { closeRest(); return; } if (!rest) return; const d = Number(a) * 1000; rest.end += d; rest.tot = Math.max(1000, rest.tot + d); tick(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeModal(); });

async function onClick(ev) {
  if (ev.target.id === 'modal') { closeModal(); return; }
  const b = ev.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
  switch (act) {
    case 'settings': openSettings(); return;
    case 'backup': openSettings(); return;
    case 'close': closeModal(); return;
    case 'goto': S.tab = b.dataset.tab; renderAll(); return;
    case 'tr': S.tk = b.dataset.k; S.tkSet = true; renderTreino(); return;
    case 'ok': toggleOk(b.closest('.ex').dataset.u, Number(b.dataset.k), b.closest('.set')); return;
    case 'rest': { const it = itemOf(b.closest('.ex').dataset.u); if (it) { ensureAudio(); startRest(it.d, exName(it.ex, it)); } return; }
    case 'var': { const card_ = b.closest('.ex'), it = itemOf(card_.dataset.u); const cur = getCur(), en = entryOf(cur, it); en.x = b.dataset.x; queueSave(cur); const T = treino(); card_.outerHTML = card(it, T.itens.indexOf(it), cur); return; }
    case 'howto': openEx(b.dataset.x); return;
    case 'exinfo': { if (ev.target.closest('.add')) return; const cb = b.closest('#modal') ? modalCb : null; openEx(b.dataset.x, cb); return; }
    case 'pickthis': { const cb = modalCb; closeModal(); if (cb) cb(b.dataset.x); return; }
    case 'lg': S.libG = b.dataset.g; S.libN = 40; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); libList(); return;
    case 'more': S.libN += 60; libList(); return;
    case 'newex': newExForm(); return;
    case 'met': S.met = b.dataset.m; evBody(); return;
    case 'aint': S.at.int = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); ativEst(); return;
    case 'adel': if (!confirm2(b)) return; delete S.bike[b.dataset.id]; await DB.del('bike', b.dataset.id); ativParts(); return;
    case 'medida': medidaForm(); return;
    case 'perfil': perfilForm(); return;
    case 'kcalinfo': kcalInfo(); return;
    case 'mdel': if (!confirm2(b)) return; metaSet('medidas', medidas().filter(m => m.date !== b.dataset.d)); renderAll(); return;
    case 'esf': { const cur = getCur(); if (b.dataset.v) cur.esf = b.dataset.v; else delete cur.esf; queueSave(cur); progress(); return; }
    // fichas
    case 'factive': S.fid = b.dataset.id; metaSet('active', S.fid); S.tkSet = false; S.tk = autoTreino(); renderAll(); return;
    case 'fedit': startEdit(S.fichas[b.dataset.id]); return;
    case 'fdup': { const f = clone(S.fichas[b.dataset.id]); f.id = 'f-' + uid(); f.nome = f.nome + ' (cópia)'; f.criada = Date.now(); f.treinos.forEach(t => t.itens.forEach(it => it.u = uid())); S.fichas[f.id] = f; await DB.put('fichas', f); renderFichas(); return; }
    case 'fdel': if (!confirm2(b)) return; delete S.fichas[b.dataset.id]; await DB.del('fichas', b.dataset.id); if (S.fid === b.dataset.id) { S.fid = Object.keys(S.fichas)[0] || null; metaSet('active', S.fid); S.tk = autoTreino(); } renderFichas(); return;
    case 'fnew': startEdit({ id: 'f-' + uid(), nome: 'Nova ficha', criada: Date.now(), notas: [], treinos: [{ k: 'A', dia: '', foco: '', itens: [] }] }); return;
    case 'fimport': openModal(sheetHead('Fichas', 'Colar ficha em texto') + `<p class="msg">Peça ao Claude: "monte uma ficha no formato do app Meu treino". Cole aqui o bloco de texto que ele devolver.</p><textarea class="big" id="fi-txt" rows="10" placeholder='{"app":"meu-treino","tipo":"ficha", ...}'></textarea><button type="button" class="go" data-act="fimport-go">Importar</button><p class="msg" id="fi-msg" role="status"></p>`); return;
    case 'fimport-go': { const msg = $('#fi-msg'); try { const r = await importFichaText($('#fi-txt').value); closeModal(); startEdit(r.f); setTimeout(() => { const m = $('#emsg'); if (m) m.textContent = 'Ficha importada' + (r.novos ? `; ${r.novos} exercício(s) novo(s) criados` : '') + '. Confira e salve.'; }, 50); } catch (e) { msg.textContent = e.message; } return; }
    // editor
    case 'ecancel': S.edit = null; renderFichas(); return;
    case 'esave': await saveEdit(); return;
    case 'tadd': S.edit.treinos.push({ k: nextLetter(S.edit), dia: '', foco: '', itens: [] }); renderEditor(); return;
    case 'tup': case 'tdown': { const ti = Number(b.closest('[data-ti]').dataset.ti), j = act === 'tup' ? ti - 1 : ti + 1, a = S.edit.treinos; if (j < 0 || j >= a.length) return; [a[ti], a[j]] = [a[j], a[ti]]; renderEditor(); return; }
    case 'tdel': { if (!confirm2(b)) return; S.edit.treinos.splice(Number(b.closest('[data-ti]').dataset.ti), 1); renderEditor(); return; }
    case 'iadd': { const T = edT(b); openPicker(id => { const it = newItem(id); T.itens.push(it); S.open = it.u; renderEditor(); }); return; }
    case 'iup': case 'idown': { const T = edT(b), ii = Number(b.closest('[data-ii]').dataset.ii), j = act === 'iup' ? ii - 1 : ii + 1; if (j < 0 || j >= T.itens.length) return; [T.itens[ii], T.itens[j]] = [T.itens[j], T.itens[ii]]; renderEditor(); return; }
    case 'iopen': { const it = edI(b); S.open = S.open === it.u ? null : it.u; renderEditor(); return; }
    case 'idel': { if (!confirm2(b)) return; edT(b).itens.splice(Number(b.closest('[data-ii]').dataset.ii), 1); renderEditor(); return; }
    case 'altadd': { const it = edI(b); openPicker(id => { (it.alt = it.alt || []).push(id); renderEditor(); }); return; }
    case 'altdel': { const it = edI(b); it.alt.splice(Number(b.dataset.ai), 1); renderEditor(); return; }
    case 'iswap': { const it = edI(b); openPicker(id => { it.ex = id; renderEditor(); }); return; }
    // ajustes
    case 'bk-exp': doBackup(false); return;
    case 'bk-share': doBackup(true); return;
    case 'csv-s': try { download('meu-treino-series-' + hoje() + '.csv', csvSeries(), 'text/csv'); } catch (e) {} return;
    case 'csv-b': try { download('meu-treino-atividades-' + hoje() + '.csv', csvBike(), 'text/csv'); } catch (e) {} return;
    case 'csv-k': try { download('meu-treino-calorias-' + hoje() + '.csv', csvKcal(), 'text/csv'); } catch (e) {} return;
    case 'csv-m': try { download('meu-treino-medidas-' + hoje() + '.csv', csvMedidas(), 'text/csv'); } catch (e) {} return;
    case 'install': if (installEvt) { installEvt.prompt(); installEvt = null; } return;
    case 'upd-check': { const m = $('#upd-msg'); if (!swReg) { m.textContent = 'Atualizações funcionam no app instalado.'; return; } m.textContent = 'Procurando…'; try { await swReg.update(); m.textContent = swReg.waiting || swReg.installing ? 'Nova versão encontrada.' : 'Você já está na versão mais recente.'; } catch (e) { m.textContent = 'Sem conexão para procurar agora.'; } return; }
  }
}
function confirm2(b) {
  if (b.dataset.sure) return true;
  const t = b.textContent; b.dataset.sure = '1'; b.classList.add('sure'); b.textContent = 'Confirmar';
  setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.classList.remove('sure'); b.textContent = t; } }, 4000);
  return false;
}
document.body.addEventListener('click', onClick);
document.body.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.li[role=button]')) { ev.preventDefault(); onClick({ target: ev.target }); } });
document.body.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.id === 'dt' && t.value) { S.date = t.value; renderTreino(); return; }
  if (t.dataset.f && t.closest('.ex')) { setVal(t.closest('.ex').dataset.u, Number(t.dataset.k), t.dataset.f, t.value); const v = num(t.value); if (v != null) t.value = fmtN(v); return; }
  if (t.id === 'evsel') { S.ev = t.value; evBody(); return; }
  if (t.id === 'durin') { const cur = getCur(), v = num(t.value); if (v && v > 0) cur.dur = Math.round(v); else delete cur.dur; queueSave(cur); progress(); return; }
  if (t.closest && t.closest('#aform')) { if (t.id === 'a-tipo') S.at.k = t.value; ativEst(); return; }
  if (t.id === 'leq') { S.libEq = t.value; S.libN = 40; libList(); return; }
  if (t.id === 'opt-wake') { metaSet('wake', t.checked); wake(); return; }
  if (t.id === 'bk-file' && t.files[0]) { restore(t.files[0]); return; }
  if (S.edit) editField(t);
});
document.body.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'lq') { S.libQ = t.value; S.libN = 40; libList(); return; }
  if (t.closest && t.closest('#aform')) { ativEst(); return; }
  if (S.edit && (t.dataset.ef || t.dataset.et || t.dataset.ei) && t.type !== 'checkbox' && t.tagName !== 'SELECT') editField(t);
});
function editField(t) {
  const f = S.edit; if (!f) return;
  if (t.dataset.ef === 'nome') f.nome = t.value;
  else if (t.dataset.ef === 'notas') f.notas = t.value.split('\n').map(s => s.trim()).filter(Boolean);
  else if (t.dataset.et) { const T = edT(t); if (t.dataset.et === 'dia') T.dia = t.value === '' ? '' : Number(t.value); else T[t.dataset.et] = t.value; }
  else if (t.dataset.ei) { const it = edI(t), k = t.dataset.ei; if (k === 'bi') it.bi = t.checked ? 1 : 0; else if (k === 'reg') { it.reg = t.value; renderEditor(); } else it[k] = t.value; }
}
document.body.addEventListener('submit', async ev => {
  ev.preventDefault();
  if (ev.target.id === 'aform') saveAtiv();
  if (ev.target.id === 'pform') savePerfil();
  if (ev.target.id === 'mform') saveMedida();
  if (ev.target.id === 'nxf') {
    const n = $('#nx-n').value.trim(); if (!n) return;
    const c = { id: 'c-' + slug(n) + '-' + uid().slice(0, 4), n, g: $('#nx-g').value, eq: $('#nx-eq').value, tp: 'isolado', reg: $('#nx-r').value, custom: 1 };
    if ($('#nx-a').value) c.a = $('#nx-a').value;
    S.custom[c.id] = c; await DB.put('custom', c); closeModal(); if (S.tab === 'lib') { S.libQ = n; renderLib(); }
  }
});
$('#view').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.f) { ev.preventDefault(); ev.target.blur(); } });

/* ---------------- início ---------------- */
async function loadAll() {
  const [ses, bike, fichas, custom, meta] = await Promise.all(STORES.map(s => DB.all(s).catch(() => [])));
  S.ses = {}; ses.forEach(s => S.ses[s.id] = s); S.bike = {}; bike.forEach(b => S.bike[b.id] = b);
  S.fichas = {}; fichas.forEach(f => S.fichas[f.id] = f); S.custom = {}; custom.forEach(c => S.custom[c.id] = c);
  S.meta = {}; meta.forEach(m => S.meta[m.id] = m.v);
  S.fid = S.fichas[S.meta.active] ? S.meta.active : (Object.keys(S.fichas)[0] || null);
}
async function start() {
  S.status = 'Carregando…'; renderAll();
  await DB.init();
  try { const r = await fetch('exercicios.json'); LIB = await r.json(); } catch (e) { LIB = []; S.warn = 'Não consegui carregar a biblioteca de exercícios.'; }
  rebuildLib();
  await loadAll();
  if (!Object.keys(S.fichas).length && !S.meta.seeded) { const f = fichaInicial(); S.fichas[f.id] = f; S.fid = f.id; await DB.put('fichas', f).catch(() => {}); metaSet('active', f.id); metaSet('seeded', true); }
  S.tk = autoTreino(); S.status = ''; S.ready = true;
  renderAll(); wake();
}
start();
}
