// Almacenamiento de datos en el dispositivo (localStorage).
// Todo el estado de la app vive en un solo objeto `state` que se guarda como JSON.
import { dkey, mondayOf } from './utils.js';

const KEY = 'uniagenda.v1';
export const DATA_VERSION = 1;

// Igual que en la app de iPhone. "personal" = no pertenece a una materia (gym, comprar un pastel…).
// "presents" = se presenta o se asiste (examen, exposición); si no, "vence".
export const DEFAULT_TYPES = [
  { id: 'tarea', name: 'Tarea', emoji: '✏️', color: '#5B8DEF' },
  { id: 'investigacion', name: 'Investigación', emoji: '🔎', color: '#A66CFF' },
  { id: 'exposicion', name: 'Exposición', emoji: '🎤', color: '#FF9F43', presents: true },
  { id: 'leccion', name: 'Lección', emoji: '🧑‍🏫', color: '#00C48C', presents: true },
  { id: 'examen', name: 'Examen', emoji: '🧠', color: '#FF6B6B', presents: true },
  { id: 'taller', name: 'Taller', emoji: '🛠️', color: '#00B8D9', presents: true },
  { id: 'personal', name: 'Personal', emoji: '⭐️', color: '#FF6B6B', personal: true },
];
export const TYPE_SUGGESTIONS = [
  { name: 'Caso clínico', emoji: '🩺', presents: true }, { name: 'Seminario', emoji: '🧑‍⚕️', presents: true },
  { name: 'Laboratorio', emoji: '🔬', presents: true }, { name: 'Rotación / Guardia', emoji: '🏥', presents: true },
  { name: 'Historia clínica', emoji: '📋' }, { name: 'Simulación', emoji: '🫀', presents: true },
  { name: 'Práctica', emoji: '🧪', presents: true }, { name: 'Proyecto', emoji: '🛠️' }, { name: 'Lectura', emoji: '📖' }, { name: 'Quiz', emoji: '❓', presents: true },
];

export function defaults() {
  return {
    version: DATA_VERSION,
    profile: { name: '', accent: '#6C5CE7', theme: 'auto', scheduleLabel: 'emoji' },
    settings: { scaleMax: 100, passMark: 70 },
    types: DEFAULT_TYPES.map((t) => ({ ...t })),
    tasks: [], // {id,title,typeId,date,time,duration,reminder,subjectId,notes,done}
    subjects: [], // {id,name,emoji,color,parts:[{id,kind,teacher,room,linkedSubjectId,slots:[{id,day,start,end}],activities:[{id,name,score}],examScore}]}
    topics: {}, // "partId|AAAA-MM-DD" -> texto del tema de clase
    examWeeks: [], // {id,name,start,end,color}
    exams: [], // {id,subjectId,partId,date,time,place,done,grade}
    study: {
      totalMin: 0, coinRemainder: 0, diamondsFromStudy: 0,
      log: {}, // "AAAA-MM-DD" -> minutos estudiados
      method: 'pomodoro', custom: { work: 30, brk: 5, long: 15, every: 4 },
      timer: null,
    },
    wallet: { coins: 0, diamonds: 0 },
    rewardLedger: {}, // clave de nota -> {c,d} ya pagados (evita pagos dobles)
    notified: {}, // recordatorios ya avisados
    // Mascotas: colección de compañeros + cosas compartidas (ropa comprada, decoración…)
    pets: [], // {id,name,eggPattern,eggColor,species,hatched,eggMin,taps,stage,stats,lastDecay,weekStart,outfit,fur,lastNap,gaveFreeEgg}
    activePet: null,
    petShop: {
      owned: ['planta', 'libros', 'fur.natural'],
      decor: [{ id: 'd1', item: 'planta', x: 12, y: 80 }, { id: 'd2', item: 'libros', x: 82, y: 36 }],
      colors: {}, // color elegido para cada prenda
      freeEggs: 0,
    },
  };
}

// Rellena campos que falten (por ejemplo, al importar una copia vieja).
function fill(target, def) {
  for (const k of Object.keys(def)) {
    if (target[k] === undefined || target[k] === null && def[k] !== null) target[k] = def[k];
    else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && typeof target[k] === 'object' && !Array.isArray(target[k]))
      fill(target[k], def[k]);
  }
  return target;
}

export function migrate(s) {
  const d = defaults();
  // Versión 0.1: había una sola mascota en `pet`. Se pasa a la colección.
  if (s.pet && !s.pets) {
    const old = s.pet;
    s.pets = [{
      id: 'p1', name: old.name || 'Lumi', eggPattern: 0, eggColor: '#FFF4D6', species: old.species, hatched: !!old.hatched,
      eggMin: old.eggMin || 0, taps: old.taps || 0, stage: old.stage || 0, stats: old.stats || { happy: 85, energy: 85, hygiene: 85, rest: 85 },
      lastDecay: old.lastDecay || Date.now(), weekStart: old.weekStart || dkey(mondayOf(new Date())), outfit: Object.fromEntries(Object.entries(old.outfit || {}).filter(([, v]) => ['gorro', 'mono', 'corona', 'bufanda', 'corbatin', 'lentes', 'gafas'].includes(v))), fur: 'natural', lastNap: 0, gaveFreeEgg: (old.stage || 0) >= 3,
    }];
    s.activePet = 'p1';
    const known = ['gorro', 'mono', 'corona', 'bufanda', 'corbatin', 'lentes', 'gafas', 'planta', 'cactus', 'libros', 'cuadro', 'sofa', 'microscopio', 'arcoiris'];
    s.petShop = {
      owned: [...new Set(['planta', 'libros', 'fur.natural', ...(old.owned || []).filter((x) => known.includes(x))])],
      decor: (old.decor || []).filter((d) => known.includes(d.item)), colors: old.colors || {}, freeEggs: 0,
    };
    // Las prendas guardan su color por prenda (ya no por parte del cuerpo).
    for (const [slot, item] of Object.entries(old.outfit || {})) if (item && old.colors?.[slot]) s.petShop.colors[item] = old.colors[slot];
    delete s.pet;
  }
  fill(s, d);
  s.study.timer = s.study.timer || null;
  s.version = DATA_VERSION;
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {
    console.error('No se pudieron leer los datos', e);
  }
  return defaults();
}

export let state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    alert('No se pudo guardar. ¿El almacenamiento está lleno?');
  }
}

export function replaceState(next) {
  state = migrate(next);
  save();
}

export function resetAll() {
  state = defaults();
  save();
}

// Pide al navegador que no borre los datos automáticamente.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- Ayudantes de consulta ----------
export const getType = (id) => state.types.find((t) => t.id === id) || state.types[state.types.length - 1] || DEFAULT_TYPES[6];
export const getSubject = (id) => state.subjects.find((s) => s.id === id);
export function findPart(partId) {
  for (const s of state.subjects) {
    const p = s.parts.find((x) => x.id === partId);
    if (p) return { subject: s, part: p };
  }
  return null;
}
