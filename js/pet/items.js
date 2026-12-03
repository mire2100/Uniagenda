// Artículos de la tienda de la mascota. Se pagan solo con monedas 🪙 o diamantes 💎 (nunca dinero real).
// kind: food (se gasta), toy (juguete), care (cuidado), clothes (ropa), decor (decoración)

export const ITEMS = {
  // Comida — sube energía y felicidad
  manzana: { kind: 'food', name: 'Manzana', emoji: '🍎', coins: 5, effect: { energy: 8, happy: 2 } },
  fresa: { kind: 'food', name: 'Fresas', emoji: '🍓', coins: 6, effect: { energy: 8, happy: 4 } },
  zanahoria: { kind: 'food', name: 'Zanahoria', emoji: '🥕', coins: 5, effect: { energy: 9, happy: 2 } },
  galleta: { kind: 'food', name: 'Galleta', emoji: '🍪', coins: 8, effect: { energy: 10, happy: 6 } },
  pescado: { kind: 'food', name: 'Pescado', emoji: '🐟', coins: 10, effect: { energy: 14, happy: 5 } },
  pizza: { kind: 'food', name: 'Pizza', emoji: '🍕', coins: 12, effect: { energy: 16, happy: 8 } },
  miel: { kind: 'food', name: 'Miel', emoji: '🍯', coins: 14, effect: { energy: 14, happy: 10 } },
  sushi: { kind: 'food', name: 'Sushi', emoji: '🍣', coins: 15, effect: { energy: 18, happy: 8 } },
  pastel: { kind: 'food', name: 'Pastel', emoji: '🍰', coins: 20, effect: { energy: 18, happy: 15 } },

  // Juguetes — cada uno con su propia animación
  ovillo: { kind: 'toy', name: 'Ovillo', emoji: '🧶', coins: 40, anim: 'roll', effect: { happy: 15, energy: -3 } },
  pelota: { kind: 'toy', name: 'Pelota', emoji: '⚽', coins: 40, anim: 'bounce', effect: { happy: 15, energy: -4 } },
  cometa: { kind: 'toy', name: 'Cometa', emoji: '🪁', coins: 80, anim: 'kite', effect: { happy: 20, energy: -3 } },
  videojuego: { kind: 'toy', name: 'Videojuego', emoji: '🎮', diamonds: 3, anim: 'game', effect: { happy: 25, rest: -2 } },

  // Cuidado
  esponja: { kind: 'care', name: 'Esponja (baño)', emoji: '🧽', coins: 0, anim: 'bath', effect: { hygiene: 30 } },
  cepillo: { kind: 'care', name: 'Cepillo', emoji: '🪥', coins: 0, anim: 'brush', effect: { hygiene: 15, happy: 3 } },
  camita: { kind: 'care', name: 'Camita (siesta)', emoji: '🛏️', coins: 0, anim: 'nap', effect: { rest: 35, energy: 5 } },
  audifonos: { kind: 'care', name: 'Audífonos (música suave)', emoji: '🎧', coins: 60, anim: 'music', effect: { happy: 12, rest: 10 } },

  // Ropa — color personalizable
  gorro: { kind: 'clothes', slot: 'head', name: 'Gorro de lana', emoji: '🧢', coins: 50 },
  sombrero: { kind: 'clothes', slot: 'head', name: 'Sombrero', emoji: '👒', coins: 70 },
  mono: { kind: 'clothes', slot: 'head', name: 'Moño', emoji: '🎀', coins: 40 },
  corona: { kind: 'clothes', slot: 'head', name: 'Corona', emoji: '👑', diamonds: 5 },
  bufanda: { kind: 'clothes', slot: 'neck', name: 'Bufanda', emoji: '🧣', coins: 50 },
  bandana: { kind: 'clothes', slot: 'neck', name: 'Bandana', emoji: '🔺', coins: 45 },
  corbatin: { kind: 'clothes', slot: 'neck', name: 'Corbatín', emoji: '🎀', coins: 45 },
  lentes: { kind: 'clothes', slot: 'face', name: 'Lentes', emoji: '👓', coins: 60 },
  gafas: { kind: 'clothes', slot: 'face', name: 'Gafas de sol', emoji: '🕶️', coins: 80 },

  // Decoración — se arrastra y se coloca en la habitación
  planta: { kind: 'decor', name: 'Planta', emoji: '🪴', coins: 30 },
  cactus: { kind: 'decor', name: 'Cactus', emoji: '🌵', coins: 20 },
  libros: { kind: 'decor', name: 'Libros', emoji: '📚', coins: 25 },
  cuadro: { kind: 'decor', name: 'Cuadro', emoji: '🖼️', coins: 35 },
  reloj: { kind: 'decor', name: 'Reloj', emoji: '🕰️', coins: 35 },
  osito: { kind: 'decor', name: 'Osito', emoji: '🧸', coins: 45 },
  sofa: { kind: 'decor', name: 'Sofá', emoji: '🛋️', coins: 60 },
  globo: { kind: 'decor', name: 'Globo', emoji: '🎈', coins: 15 },
  estetoscopio: { kind: 'decor', name: 'Estetoscopio', emoji: '🩺', coins: 50 },
  microscopio: { kind: 'decor', name: 'Microscopio', emoji: '🔬', coins: 70 },
  trofeo: { kind: 'decor', name: 'Trofeo', emoji: '🏆', diamonds: 3 },
  arcoiris: { kind: 'decor', name: 'Arcoíris', emoji: '🌈', diamonds: 2 },
  bola: { kind: 'decor', name: 'Bola disco', emoji: '🪩', diamonds: 2 },
};

export const KIND_LABEL = { food: 'Comida', toy: 'Juguetes', care: 'Cuidado', clothes: 'Ropa', decor: 'Decoración' };
export const priceLabel = (it) => (it.diamonds ? `${it.diamonds} 💎` : it.coins ? `${it.coins} 🪙` : 'Gratis');
