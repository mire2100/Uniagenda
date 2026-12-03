// Especies de mascota y su dibujo en SVG.
// Todas comparten la misma base (cuerpo redondo) y la boca en el mismo lugar,
// así la comida siempre "entra" en la boca. Solo el dragón tiene alas.

export const RARITY = {
  comun: { label: 'Común', color: '#8E8E93', weight: 10 },
  poco: { label: 'Poco común', color: '#34C759', weight: 6 },
  raro: { label: 'Rara', color: '#007AFF', weight: 3 },
  legendario: { label: 'Legendaria', color: '#AF52DE', weight: 1 },
};

export const SPECIES = {
  gato: { name: 'Gato', emoji: '🐱', rarity: 'comun', body: '#F4A261', belly: '#FFE3C2', ears: 'pointy', inner: '#F7B2B7', tail: 'cat', mouth: 'w', nose: '#E07A7A', whiskers: true },
  conejo: { name: 'Conejo', emoji: '🐰', rarity: 'comun', body: '#F1EEF0', belly: '#FFFFFF', ears: 'long', inner: '#F7B2C4', mouth: 'w', nose: '#F28CA8', whiskers: true, tail: 'puff' },
  perro: { name: 'Perro', emoji: '🐶', rarity: 'comun', body: '#E0B07A', belly: '#FFF1DC', ears: 'floppy', earColor: '#9C6B43', mouth: 'smile', nose: '#3B2B25', tail: 'stub', spot: '#C08A55' },
  rana: { name: 'Rana', emoji: '🐸', rarity: 'comun', body: '#7DC873', belly: '#DDF3C4', ears: 'none', mouth: 'wide', eyeY: 74, frog: true },
  pinguino: { name: 'Pingüino', emoji: '🐧', rarity: 'comun', body: '#34405E', belly: '#FFFFFF', ears: 'none', mouth: 'beak', beak: '#FFA53A', feet: '#FFA53A', flippers: true, bigBelly: true },
  zorro: { name: 'Zorro', emoji: '🦊', rarity: 'poco', body: '#F08A3E', belly: '#FFF6EE', ears: 'pointy', inner: '#3B2B25', earTip: true, tail: 'fox', mouth: 'w', nose: '#3B2B25', muzzleWhite: true },
  oso: { name: 'Oso', emoji: '🐻', rarity: 'poco', body: '#9C6B4E', belly: '#D9B48F', ears: 'round', inner: '#D9B48F', mouth: 'smile', nose: '#3B2B25', muzzle: '#D9B48F' },
  buho: { name: 'Búho', emoji: '🦉', rarity: 'poco', body: '#8D6E63', belly: '#E8D3B9', ears: 'tufts', mouth: 'beak', beak: '#F2A93B', owl: true, feet: '#F2A93B' },
  mapache: { name: 'Mapache', emoji: '🦝', rarity: 'poco', body: '#9EA3AB', belly: '#E3E5E8', ears: 'round', inner: '#E3E5E8', mouth: 'w', nose: '#2B2B2B', mask: true, tail: 'ringed', whiskers: true },
  nutria: { name: 'Nutria', emoji: '🦦', rarity: 'poco', body: '#8B5A3C', belly: '#E9C9A8', ears: 'small', mouth: 'w', nose: '#3B2B25', muzzle: '#E9C9A8', whiskers: true, tail: 'flat' },
  panda: { name: 'Panda', emoji: '🐼', rarity: 'raro', body: '#FAFAFA', belly: '#FFFFFF', ears: 'round', earColor: '#2B2B2B', inner: '#2B2B2B', mouth: 'smile', nose: '#2B2B2B', patches: true, feet: '#2B2B2B' },
  ciervo: { name: 'Ciervo', emoji: '🦌', rarity: 'raro', body: '#C68B59', belly: '#F4E1C6', ears: 'side', inner: '#F4C7B0', mouth: 'smile', nose: '#3B2B25', antlers: true, spots: true, muzzle: '#F4E1C6' },
  dragon: { name: 'Dragón', emoji: '🐲', rarity: 'legendario', body: '#4FB38A', belly: '#F6E7A8', ears: 'horns', mouth: 'smile', wings: '#2F8A68', tail: 'dragon', stripes: true, nostrils: true },
  unicornio: { name: 'Unicornio', emoji: '🦄', rarity: 'legendario', body: '#FFFFFF', belly: '#FFF4FB', ears: 'pointy', inner: '#F7C6DE', mouth: 'smile', horn: true, mane: true },
};

export const STAGES = ['Huevo', 'Bebé', 'Joven', 'Evolucionado'];
export const STAGE_SCALE = [0.8, 0.72, 0.86, 1];

const darker = (hex, k = 0.25) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * (1 - k)).toString(16).padStart(2, '0');
  return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
};

function ears(sp) {
  const c = sp.earColor || sp.body, inner = sp.inner || sp.belly;
  switch (sp.ears) {
    case 'pointy':
      return `<path d="M46 96 L52 36 L92 68 Z" fill="${c}"/><path d="M154 96 L148 36 L108 68 Z" fill="${c}"/>
        <path d="M56 84 L58 50 L80 68 Z" fill="${inner}"/><path d="M144 84 L142 50 L120 68 Z" fill="${inner}"/>
        ${sp.earTip ? `<path d="M52 36 L50 52 L62 46 Z" fill="#3B2B25"/><path d="M148 36 L150 52 L138 46 Z" fill="#3B2B25"/>` : ''}`;
    case 'long':
      return `<g><ellipse cx="74" cy="44" rx="13" ry="38" transform="rotate(-10 74 44)" fill="${c}"/><ellipse cx="74" cy="46" rx="6.5" ry="27" transform="rotate(-10 74 46)" fill="${inner}"/>
        <ellipse cx="126" cy="44" rx="13" ry="38" transform="rotate(10 126 44)" fill="${c}"/><ellipse cx="126" cy="46" rx="6.5" ry="27" transform="rotate(10 126 46)" fill="${inner}"/></g>`;
    case 'round':
      return `<circle cx="56" cy="74" r="19" fill="${c}"/><circle cx="144" cy="74" r="19" fill="${c}"/><circle cx="56" cy="74" r="10" fill="${inner}"/><circle cx="144" cy="74" r="10" fill="${inner}"/>`;
    case 'small':
      return `<circle cx="60" cy="76" r="11" fill="${darker(sp.body, 0.15)}"/><circle cx="140" cy="76" r="11" fill="${darker(sp.body, 0.15)}"/>`;
    case 'tufts':
      return `<path d="M50 82 L48 46 L80 68 Z" fill="${darker(sp.body, 0.2)}"/><path d="M150 82 L152 46 L120 68 Z" fill="${darker(sp.body, 0.2)}"/>`;
    case 'side':
      return `<ellipse cx="44" cy="90" rx="20" ry="9" transform="rotate(-25 44 90)" fill="${c}"/><ellipse cx="156" cy="90" rx="20" ry="9" transform="rotate(25 156 90)" fill="${c}"/>
        <ellipse cx="45" cy="90" rx="11" ry="4.5" transform="rotate(-25 45 90)" fill="${inner}"/><ellipse cx="155" cy="90" rx="11" ry="4.5" transform="rotate(25 155 90)" fill="${inner}"/>`;
    case 'horns':
      return `<path d="M70 72 Q62 46 74 36 Q78 56 86 68 Z" fill="#F6E7A8"/><path d="M130 72 Q138 46 126 36 Q122 56 114 68 Z" fill="#F6E7A8"/>`;
    default:
      return '';
  }
}

function back(sp) {
  let s = '';
  if (sp.wings) {
    s += `<g class="wings"><path d="M58 112 L8 64 L20 98 L2 108 L26 118 L14 136 L56 132 Z" fill="${sp.wings}"/>
      <path d="M142 112 L192 64 L180 98 L198 108 L174 118 L186 136 L144 132 Z" fill="${sp.wings}"/></g>`;
  }
  switch (sp.tail) {
    case 'cat': s += `<path d="M150 156 Q186 150 182 112" stroke="${sp.body}" stroke-width="11" fill="none" stroke-linecap="round"/>`; break;
    case 'fox': s += `<g transform="rotate(38 166 140)"><ellipse cx="166" cy="140" rx="19" ry="36" fill="${sp.body}"/><ellipse cx="166" cy="110" rx="12" ry="12" fill="#FFF6EE"/></g>`; break;
    case 'ringed': s += `<g transform="rotate(40 166 146)"><ellipse cx="166" cy="146" rx="13" ry="32" fill="${sp.body}"/><rect x="153" y="124" width="26" height="6" fill="#4A4A4A"/><rect x="153" y="140" width="26" height="6" fill="#4A4A4A"/><ellipse cx="166" cy="117" rx="8" ry="5" fill="#4A4A4A"/></g>`; break;
    case 'dragon': s += `<path d="M148 160 Q186 166 188 136" stroke="${sp.body}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M180 134 L196 124 L192 142 Z" fill="${sp.wings}"/>`; break;
    case 'flat': s += `<ellipse cx="158" cy="168" rx="26" ry="9" transform="rotate(-20 158 168)" fill="${darker(sp.body, 0.12)}"/>`; break;
    case 'stub': s += `<ellipse cx="160" cy="146" rx="7" ry="14" transform="rotate(40 160 146)" fill="${sp.body}"/>`; break;
    case 'puff': s += `<circle cx="160" cy="160" r="11" fill="#FFFFFF"/>`; break;
  }
  return s;
}

function face(sp) {
  const ey = sp.eyeY || 112;
  let s = '';
  if (sp.frog) {
    s += `<circle cx="74" cy="${ey}" r="20" fill="${sp.body}"/><circle cx="126" cy="${ey}" r="20" fill="${sp.body}"/>
      <circle cx="74" cy="${ey}" r="13" fill="#fff"/><circle cx="126" cy="${ey}" r="13" fill="#fff"/>`;
  }
  if (sp.patches) s += `<ellipse cx="78" cy="113" rx="13" ry="17" transform="rotate(25 78 113)" fill="#2B2B2B"/><ellipse cx="122" cy="113" rx="13" ry="17" transform="rotate(-25 122 113)" fill="#2B2B2B"/>`;
  if (sp.mask) s += `<path d="M48 108 Q100 88 152 108 Q148 126 124 122 Q100 112 76 122 Q52 126 48 108 Z" fill="#3A3A3A"/>`;
  if (sp.owl) s += `<circle cx="78" cy="${ey}" r="18" fill="#F7EBD9"/><circle cx="122" cy="${ey}" r="18" fill="#F7EBD9"/><circle cx="78" cy="${ey}" r="12" fill="#F2C14E"/><circle cx="122" cy="${ey}" r="12" fill="#F2C14E"/>`;
  if (sp.muzzle) s += `<ellipse cx="100" cy="131" rx="22" ry="15" fill="${sp.muzzle}"/>`;
  if (sp.muzzleWhite) s += `<path d="M58 118 Q100 112 142 118 Q132 150 100 150 Q68 150 58 118 Z" fill="#FFF6EE"/>`;
  if (sp.spot) s += `<ellipse cx="124" cy="108" rx="15" ry="12" fill="${sp.spot}"/>`;

  const ex = sp.frog ? [74, 126] : [80, 120];
  const sclera = sp.patches || sp.mask ? `<circle cx="${ex[0]}" cy="${ey}" r="7.5" fill="#fff"/><circle cx="${ex[1]}" cy="${ey}" r="7.5" fill="#fff"/>` : '';
  s += `<g class="eyes-open">${sclera}
      <ellipse cx="${ex[0]}" cy="${ey}" rx="6" ry="7.5" fill="#222"/><ellipse cx="${ex[1]}" cy="${ey}" rx="6" ry="7.5" fill="#222"/>
      <circle cx="${ex[0] + 2}" cy="${ey - 3}" r="2.4" fill="#fff"/><circle cx="${ex[1] + 2}" cy="${ey - 3}" r="2.4" fill="#fff"/></g>
    <g class="eyes-closed" stroke="${sp.patches || sp.mask ? '#fff' : '#222'}" stroke-width="3" fill="none" stroke-linecap="round">
      <path d="M${ex[0] - 7} ${ey} Q${ex[0]} ${ey + 6} ${ex[0] + 7} ${ey}"/><path d="M${ex[1] - 7} ${ey} Q${ex[1]} ${ey + 6} ${ex[1] + 7} ${ey}"/></g>`;
  s += `<ellipse cx="64" cy="128" rx="9" ry="5.5" fill="#FF8FA3" opacity=".45"/><ellipse cx="136" cy="128" rx="9" ry="5.5" fill="#FF8FA3" opacity=".45"/>`;
  if (sp.nose) s += `<ellipse cx="100" cy="125" rx="5" ry="3.6" fill="${sp.nose}"/>`;
  if (sp.nostrils) s += `<circle cx="95" cy="124" r="1.8" fill="#24604A"/><circle cx="105" cy="124" r="1.8" fill="#24604A"/>`;
  if (sp.whiskers) s += `<g stroke="#5b4a44" stroke-width="1.6" opacity=".55" stroke-linecap="round"><path d="M56 128 L36 124"/><path d="M56 133 L36 136"/><path d="M144 128 L164 124"/><path d="M144 133 L164 136"/></g>`;

  // Boca: cerrada (según especie) y abierta (para comer)
  let closed;
  switch (sp.mouth) {
    case 'w': closed = `<path d="M91 131 Q95.5 137 100 131 Q104.5 137 109 131" stroke="#4a3a35" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; break;
    case 'wide': closed = `<path d="M78 128 Q100 146 122 128" stroke="#2F6B2A" stroke-width="3" fill="none" stroke-linecap="round"/>`; break;
    case 'beak': closed = `<path d="M92 124 L108 124 L100 136 Z" fill="${sp.beak}"/>`; break;
    default: closed = `<path d="M92 132 Q100 140 108 132" stroke="#4a3a35" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  }
  s += `<g class="mouth-closed">${closed}</g><g class="mouth-open"><ellipse cx="100" cy="134" rx="8" ry="7" fill="#7A2E3A"/><ellipse cx="100" cy="137" rx="5" ry="3" fill="#FF8FA3"/></g>`;
  return s;
}

function extras(sp) {
  let s = '';
  if (sp.horn) s += `<path d="M91 68 L100 22 L109 68 Z" fill="#F7D06B"/><path d="M93 58 L107 54 M95 46 L105 42 M97 34 L103 32" stroke="#E0A93B" stroke-width="2"/>`;
  if (sp.mane) s += `<circle cx="72" cy="66" r="11" fill="#FF9EC7"/><circle cx="60" cy="78" r="10" fill="#C3A6FF"/><circle cx="54" cy="94" r="9" fill="#8FD3FF"/><circle cx="86" cy="62" r="9" fill="#FFE08A"/>`;
  if (sp.antlers) s += `<g stroke="#8A5A36" stroke-width="5" fill="none" stroke-linecap="round"><path d="M76 70 L66 40 M70 52 L56 46"/><path d="M124 70 L134 40 M130 52 L144 46"/></g>`;
  if (sp.spots) s += `<g fill="#F4E1C6" opacity=".9"><circle cx="60" cy="150" r="4"/><circle cx="70" cy="162" r="3"/><circle cx="140" cy="150" r="4"/><circle cx="130" cy="162" r="3"/></g>`;
  if (sp.stripes) s += `<g stroke="${darker(sp.belly, 0.15)}" stroke-width="2.5"><path d="M82 150 L118 150"/><path d="M80 160 L120 160"/><path d="M84 170 L116 170"/></g>`;
  return s;
}

/** SVG del accesorio de ropa en su posición. */
export function outfitSvg(slot, item, color, sp) {
  if (!item) return '';
  const c = color || '#FF3B30';
  const ey = (sp && sp.eyeY) || 112;
  const ex = sp && sp.frog ? [74, 126] : [80, 120];
  const d = darker(c, 0.25);
  switch (item) {
    case 'gorro': return `<path d="M58 84 Q100 18 142 84 Z" fill="${c}"/><rect x="54" y="76" width="92" height="16" rx="8" fill="${d}"/><circle cx="100" cy="48" r="10" fill="#fff"/>`;
    case 'corona': return `<path d="M70 70 L72 40 L86 56 L100 32 L114 56 L128 40 L130 70 Z" fill="${c}" stroke="${d}" stroke-width="2"/><circle cx="100" cy="58" r="4" fill="#fff" opacity=".8"/>`;
    case 'mono': return `<g transform="translate(128 66) rotate(15)"><path d="M0 0 L-20 -12 L-20 12 Z" fill="${c}"/><path d="M0 0 L20 -12 L20 12 Z" fill="${c}"/><circle r="6" fill="${d}"/></g>`;
    case 'sombrero': return `<ellipse cx="100" cy="72" rx="58" ry="10" fill="${d}"/><path d="M72 72 Q72 34 100 34 Q128 34 128 72 Z" fill="${c}"/><rect x="72" y="60" width="56" height="7" fill="#fff" opacity=".7"/>`;
    case 'bufanda': return `<path d="M46 146 Q100 166 154 146 L154 160 Q100 180 46 160 Z" fill="${c}"/><rect x="118" y="158" width="15" height="28" rx="5" fill="${d}"/>`;
    case 'bandana': return `<path d="M66 146 L134 146 L100 176 Z" fill="${c}"/><circle cx="92" cy="154" r="2.5" fill="#fff"/><circle cx="108" cy="154" r="2.5" fill="#fff"/><circle cx="100" cy="164" r="2.5" fill="#fff"/>`;
    case 'corbatin': return `<g transform="translate(100 152)"><path d="M0 0 L-16 -9 L-16 9 Z" fill="${c}"/><path d="M0 0 L16 -9 L16 9 Z" fill="${c}"/><circle r="4.5" fill="${d}"/></g>`;
    case 'lentes': return `<g stroke="${c}" stroke-width="3.5" fill="rgba(255,255,255,.15)"><circle cx="${ex[0]}" cy="${ey}" r="13"/><circle cx="${ex[1]}" cy="${ey}" r="13"/><path d="M${ex[0] + 13} ${ey} L${ex[1] - 13} ${ey}" fill="none"/></g>`;
    case 'gafas': return `<g fill="${c}"><rect x="${ex[0] - 15}" y="${ey - 9}" width="30" height="18" rx="7"/><rect x="${ex[1] - 15}" y="${ey - 9}" width="30" height="18" rx="7"/><rect x="${ex[0] + 12}" y="${ey - 4}" width="${ex[1] - ex[0] - 24}" height="4"/></g>`;
    default: return '';
  }
}

export const headphonesSvg = `<g class="headphones"><path d="M46 104 Q46 40 100 40 Q154 40 154 104" stroke="#3A3A3C" stroke-width="7" fill="none"/>
  <rect x="34" y="94" width="20" height="30" rx="9" fill="#FF375F"/><rect x="146" y="94" width="20" height="30" rx="9" fill="#FF375F"/></g>`;

/** Dibuja la mascota completa. */
export function petSvg(speciesId, pet = {}, opts = {}) {
  const sp = SPECIES[speciesId] || SPECIES.gato;
  const out = pet.outfit || {}, col = pet.colors || {};
  const feet = sp.feet || darker(sp.body, 0.12);
  const belly = sp.bigBelly
    ? `<ellipse cx="100" cy="132" rx="46" ry="46" fill="${sp.belly}"/>`
    : `<ellipse cx="100" cy="150" rx="38" ry="28" fill="${sp.belly}"/>`;
  const frontEars = sp.ears === 'floppy'
    ? `<ellipse cx="46" cy="104" rx="15" ry="30" transform="rotate(18 46 104)" fill="${sp.earColor}"/><ellipse cx="154" cy="104" rx="15" ry="30" transform="rotate(-18 154 104)" fill="${sp.earColor}"/>`
    : '';
  const flippers = sp.flippers
    ? `<ellipse cx="38" cy="136" rx="10" ry="26" transform="rotate(20 38 136)" fill="${sp.body}"/><ellipse cx="162" cy="136" rx="10" ry="26" transform="rotate(-20 162 136)" fill="${sp.body}"/>`
    : `<ellipse cx="42" cy="140" rx="10" ry="13" fill="${sp.body}"/><ellipse cx="158" cy="140" rx="10" ry="13" fill="${sp.body}"/>`;
  return `<svg class="pet-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-label="${sp.name}">
    ${back(sp)}${ears(sp)}
    <ellipse cx="74" cy="178" rx="17" ry="9" fill="${feet}"/><ellipse cx="126" cy="178" rx="17" ry="9" fill="${feet}"/>
    ${flippers}
    <ellipse cx="100" cy="122" rx="64" ry="58" fill="${sp.body}"/>
    ${belly}${frontEars}${face(sp)}${extras(sp)}
    ${outfitSvg('neck', out.neck, col.neck, sp)}${outfitSvg('face', out.face, col.face, sp)}${outfitSvg('head', out.head, col.head, sp)}
    ${opts.headphones ? headphonesSvg : ''}
  </svg>`;
}

export function eggSvg(cracks = 0, tint = '#FFF4D6') {
  const crackPaths = [
    'M70 96 L82 104 L76 114 L90 120',
    'M126 84 L116 96 L128 104 L118 114',
    'M84 140 L98 132 L104 144 L118 136',
  ].slice(0, cracks).map((d) => `<path d="${d}" stroke="#7A6A55" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<svg class="pet-svg egg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-label="Huevo">
    <ellipse cx="100" cy="182" rx="50" ry="8" fill="rgba(0,0,0,.12)"/>
    <path d="M100 26 C146 26 162 100 160 128 C158 162 134 182 100 182 C66 182 42 162 40 128 C38 100 54 26 100 26 Z" fill="${tint}" stroke="#E8D7AE" stroke-width="3"/>
    <circle cx="78" cy="78" r="9" fill="#FFC9D6"/><circle cx="124" cy="112" r="12" fill="#C9E6FF"/><circle cx="86" cy="150" r="8" fill="#D8F5C8"/><circle cx="130" cy="64" r="6" fill="#FFE59A"/>
    ${crackPaths}</svg>`;
}

export function pickRandomSpecies() {
  const ids = Object.keys(SPECIES);
  const total = ids.reduce((a, id) => a + RARITY[SPECIES[id].rarity].weight, 0);
  let r = Math.random() * total;
  for (const id of ids) { r -= RARITY[SPECIES[id].rarity].weight; if (r <= 0) return id; }
  return ids[0];
}
