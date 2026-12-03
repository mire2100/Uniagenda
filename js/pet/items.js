// Tienda de la mascota (precios iguales a la app de iPhone).
// Se paga solo con monedas 🪙 o diamantes 💎: nunca con dinero real.
//
// kind:
//   food    → se compra y se come al momento (sube energía o felicidad)
//   toy     → se usa al momento: juguetes y cuidados (baño, cepillado, música, siesta)
//   clothes → se compra una vez y se pone o se quita; el color se puede cambiar gratis
//   fur     → color de pelaje
//   decor   → se compra una vez y se arrastra por la habitación
// effect: cuánto sube cada barra (en %). Todo cuidado suma además +3 % de felicidad.

export const ITEMS = {
  // Alimentar
  fresas: { kind: 'food', name: 'Fresas', emoji: '🍓', coins: 3, effect: { energy: 12 } },
  manzana: { kind: 'food', name: 'Manzana', emoji: '🍎', coins: 3, effect: { energy: 12 } },
  onigiri: { kind: 'food', name: 'Onigiri', emoji: '🍙', coins: 5, effect: { energy: 20 } },
  bubbletea: { kind: 'food', name: 'Bubble tea', emoji: '🧋', coins: 6, effect: { energy: 22 } },
  pastelito: { kind: 'food', name: 'Pastelito', emoji: '🍰', coins: 8, effect: { happy: 25 } },
  sushi: { kind: 'food', name: 'Sushi', emoji: '🍣', coins: 10, effect: { energy: 40 } },

  // Jugar (cada juguete tiene su propia animación)
  ovillo: { kind: 'toy', name: 'Ovillo', emoji: '🧶', coins: 4, anim: 'roll', effect: { happy: 15 } },
  pelota: { kind: 'toy', name: 'Pelota', emoji: '⚽', coins: 4, anim: 'bounce', effect: { happy: 15 } },
  cometa: { kind: 'toy', name: 'Cometa', emoji: '🪁', coins: 6, anim: 'kite', effect: { happy: 22 } },
  videojuego: { kind: 'toy', name: 'Videojuego', emoji: '🎮', coins: 10, anim: 'game', effect: { happy: 35 } },

  // Cuidar
  bano: { kind: 'care', name: 'Baño de burbujas', emoji: '🧽', coins: 5, anim: 'bath', effect: { hygiene: 40 } },
  cepillado: { kind: 'care', name: 'Cepillado', emoji: '🪥', coins: 2, anim: 'brush', effect: { hygiene: 15 } },
  musica: { kind: 'care', name: 'Música suave', emoji: '🎧', coins: 3, anim: 'music', effect: { rest: 20 } },
  siesta: { kind: 'care', name: 'Siesta', emoji: '😴', coins: 0, anim: 'nap', effect: { rest: 35 }, oncePerHour: true },

  // Ropa · cabeza
  gorro: { kind: 'clothes', slot: 'head', name: 'Gorrito de lana', emoji: '🧶', coins: 20, color: '#FF9EB5' },
  mono: { kind: 'clothes', slot: 'head', name: 'Lazo', emoji: '🎀', coins: 15, color: '#FF7FAA' },
  boina: { kind: 'clothes', slot: 'head', name: 'Boina', emoji: '🧢', coins: 25, color: 'accent' },
  enfermeria: { kind: 'clothes', slot: 'head', name: 'Gorro de enfermería', emoji: '⛑️', coins: 25, color: '#FFFFFF' },
  flores: { kind: 'clothes', slot: 'head', name: 'Corona de flores', emoji: '🌸', coins: 25, color: '#FFB3C7' },
  birrete: { kind: 'clothes', slot: 'head', name: 'Birrete', emoji: '🎓', coins: 30, color: '#3A3550' },
  copa: { kind: 'clothes', slot: 'head', name: 'Sombrero de copa', emoji: '🎩', coins: 35, color: '#3A3550' },
  mago: { kind: 'clothes', slot: 'head', name: 'Sombrero de mago', emoji: '🧙', coins: 40, color: '#9B7BFF' },
  corona: { kind: 'clothes', slot: 'head', name: 'Corona', emoji: '👑', diamonds: 1, color: '#FFC93C' },
  // Ropa · gafas
  lentes: { kind: 'clothes', slot: 'face', name: 'Gafas redondas', emoji: '👓', coins: 20, color: '#5A4A3A' },
  gafas: { kind: 'clothes', slot: 'face', name: 'Gafas de sol', emoji: '🕶️', coins: 25, color: '#2E2A3A' },
  corazones: { kind: 'clothes', slot: 'face', name: 'Gafas de corazón', emoji: '💗', coins: 30, color: '#FF5D8F' },
  estrellas: { kind: 'clothes', slot: 'face', name: 'Gafas de estrella', emoji: '⭐️', coins: 35, color: '#FFC93C' },
  // Ropa · cuerpo
  bata: { kind: 'clothes', slot: 'body', name: 'Bata de doctor', emoji: '🥼', coins: 50, color: '#FFFFFF' },
  pijama: { kind: 'clothes', slot: 'body', name: 'Pijama quirúrgico', emoji: '🩺', coins: 45, color: '#7FD1C7' },
  sueter: { kind: 'clothes', slot: 'body', name: 'Suéter', emoji: '🧥', coins: 40, color: 'accent' },
  sudadera: { kind: 'clothes', slot: 'body', name: 'Sudadera', emoji: '👕', coins: 40, color: '#9ED8FF' },
  // Ropa · cuello
  estetoscopio: { kind: 'clothes', slot: 'neck', name: 'Estetoscopio', emoji: '🩺', coins: 30, color: '#3A3550' },
  bufanda: { kind: 'clothes', slot: 'neck', name: 'Bufanda', emoji: '🧣', coins: 18, color: '#FF7F7F' },
  corbatin: { kind: 'clothes', slot: 'neck', name: 'Corbatín', emoji: '🎀', coins: 15, color: 'accent' },
  collar: { kind: 'clothes', slot: 'neck', name: 'Collar de corazón', emoji: '💖', coins: 15, color: '#FF5D8F' },

  // Pelaje
  'fur.natural': { kind: 'fur', fur: 'natural', name: 'Natural', emoji: '🐾', coins: 0 },
  'fur.blanco': { kind: 'fur', fur: 'blanco', name: 'Blanco', emoji: '⚪️', coins: 10 },
  'fur.crema': { kind: 'fur', fur: 'crema', name: 'Crema', emoji: '🟡', coins: 15 },
  'fur.gris': { kind: 'fur', fur: 'gris', name: 'Gris nube', emoji: '🩶', coins: 15 },
  'fur.naranja': { kind: 'fur', fur: 'naranja', name: 'Naranja', emoji: '🟠', coins: 20 },
  'fur.cafe': { kind: 'fur', fur: 'cafe', name: 'Café', emoji: '🟤', coins: 20 },
  'fur.negro': { kind: 'fur', fur: 'negro', name: 'Negro', emoji: '⚫️', coins: 25 },
  'fur.acento': { kind: 'fur', fur: 'acento', name: 'Color de tu app', emoji: '🎨', coins: 30 },

  // Decorar (x, y = lugar inicial en la habitación, en %)
  planta: { kind: 'decor', name: 'Planta', emoji: '🪴', coins: 0, x: 12, y: 80 },
  libros: { kind: 'decor', name: 'Libros', emoji: '📚', coins: 0, x: 82, y: 36 },
  vela: { kind: 'decor', name: 'Vela aromática', emoji: '🕯️', coins: 8, x: 92, y: 36 },
  cactus: { kind: 'decor', name: 'Cactus', emoji: '🌵', coins: 10, x: 8, y: 46 },
  cuadro: { kind: 'decor', name: 'Cuadro', emoji: '🖼️', coins: 12, x: 60, y: 14 },
  estrella: { kind: 'decor', name: 'Lámpara estrella', emoji: '⭐️', coins: 15, x: 68, y: 34 },
  peluche: { kind: 'decor', name: 'Peluche', emoji: '🧸', coins: 15, x: 26, y: 86 },
  alfombra: { kind: 'decor', name: 'Alfombra', emoji: '🟣', coins: 20, x: 50, y: 92 },
  esqueleto: { kind: 'decor', name: 'Esqueleto de anatomía', emoji: '💀', coins: 25, x: 92, y: 58 },
  camita: { kind: 'decor', name: 'Camita', emoji: '🛏️', coins: 30, x: 84, y: 76 },
  microscopio: { kind: 'decor', name: 'Microscopio', emoji: '🔬', coins: 30, x: 30, y: 62 },
  escritorio: { kind: 'decor', name: 'Escritorio', emoji: '🖥️', coins: 35, x: 14, y: 64 },
  sofa: { kind: 'decor', name: 'Sofá', emoji: '🛋️', coins: 40, x: 80, y: 88 },
  arcoiris: { kind: 'decor', name: 'Arcoíris', emoji: '🌈', diamonds: 1, x: 50, y: 10 },
};

export const KIND_LABEL = { clothes: 'Ropa', fur: 'Pelaje', decor: 'Decoración' };
export const SLOT_LABEL = { head: 'Cabeza', face: 'Gafas', neck: 'Cuello', body: 'Ropa' };
export const EGG_PRICE_DIAMONDS = 2;
export const priceLabel = (it) => (it.diamonds ? `${it.diamonds} 💎` : it.coins ? `${it.coins} 🪙` : 'Gratis');
