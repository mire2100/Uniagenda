// Almacenamiento de datos en el dispositivo (localStorage).
// Todo el estado de la app vive en un solo objeto `state` que se guarda como JSON.
import { dkey, mondayOf } from './utils.js';

const KEY = 'uniagenda.v1';
export const DATA_VERSION = 1;

export const DEFAULT_TYPES = [
  { id: 'tarea', name: 'Tarea', emoji: '📝', color: '#007AFF' },
  { id: 'investigacion', name: 'Investigación', emoji: '🔬', color: '#AF52DE' },
  { id: 'exposicion', name: 'Exposición', emoji: '🎤', color: '#FF9500' },
  { id: 'leccion', name: 'Lección', emoji: '📖', color: '#34C759' },
  { id: 'examen', name: 'Examen', emoji: '🧪', color: '#FF3B30' },
  { id: 'taller', name: 'Taller', emoji: '🛠️', color: '#32ADE6' },
  { id: 'otro', name: 'Otro', emoji: '📌', color: '#8E8E93' },
];

export function defaults() {
  return {
    version: DATA_VERSION,
    profile: { name: '', accent: '#007AFF', theme: 'auto', scheduleLabel: 'emoji' },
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
    pet: {
      hatched: false, eggMin: 0, taps: 0, species: null, name: '', stage: 0,
      stats: { happy: 85, energy: 85, hygiene: 85, rest: 85 },
      lastDecay: Date.now(), weekStart: dkey(mondayOf(new Date())),
      food: {}, owned: ['esponja', 'cepillo', 'camita'],
      outfit: { head: null, neck: null, face: null }, colors: {},
      decor: [], // {id,item,x,y} en % de la habitación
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
