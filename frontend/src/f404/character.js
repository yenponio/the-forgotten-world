// Player character creation: option lists, defaults, randomizer, validation and
// conversion to the sprite "look" that art.js draws.
import { LOOKS } from './story.js';
import { uncache } from './art.js';

export const BODIES = [
  { id: 'male', name: 'Male' },
  { id: 'female', name: 'Female' },
];
export const HAIR_STYLES = [
  { id: 'short', name: 'Short' },
  { id: 'long', name: 'Long' },
  { id: 'messy', name: 'Messy' },
  { id: 'spiky', name: 'Spiky' },
  { id: 'curly', name: 'Curly' },
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'bob', name: 'Bob Cut' },
  { id: 'sidepart', name: 'Side Part' },
  { id: 'medium', name: 'Medium' },
  { id: 'bun', name: 'Bun' },
  { id: 'buzz', name: 'Buzz Cut' },
];
export const HAIR_COLORS = [
  { id: '#1c1820', name: 'Black' },
  { id: '#4a2e22', name: 'Dark Brown' },
  { id: '#8a5a3a', name: 'Light Brown' },
  { id: '#e0b84a', name: 'Blonde' },
  { id: '#ecebf6', name: 'White' },
  { id: '#8a8a98', name: 'Gray' },
  { id: '#b8302a', name: 'Red' },
  { id: '#e07a2a', name: 'Orange' },
  { id: '#3a5ac8', name: 'Blue' },
  { id: '#7a4ab8', name: 'Purple' },
  { id: '#e87ab0', name: 'Pink' },
  { id: '#3a9a5a', name: 'Green' },
];
export const SKIN_TONES = [
  { id: '#f6dcc8', name: 'Pale' },
  { id: '#f0d0b8', name: 'Light' },
  { id: '#e0b48e', name: 'Tan' },
  { id: '#c48a62', name: 'Brown' },
  { id: '#8e5a3a', name: 'Dark' },
  { id: '#5e3a26', name: 'Deep' },
];
export const EYE_STYLES = [
  { id: 'round', name: 'Round' },
  { id: 'big', name: 'Big' },
  { id: 'narrow', name: 'Narrow' },
  { id: 'lashes', name: 'Lashes' },
];
export const EYE_COLORS = [
  { id: '#5a3418', name: 'Brown' },
  { id: '#120c1a', name: 'Black' },
  { id: '#2a6ad8', name: 'Blue' },
  { id: '#2a9a4a', name: 'Green' },
  { id: '#7a8090', name: 'Gray' },
  { id: '#d8283a', name: 'Red' },
  { id: '#8a3ad0', name: 'Purple' },
];
export const TOPS = [
  { id: 'tshirt', name: 'T-shirt' },
  { id: 'hoodie', name: 'Hoodie' },
  { id: 'longsleeve', name: 'Long-Sleeved' },
  { id: 'jacket', name: 'Jacket' },
  { id: 'sweater', name: 'Sweater' },
  { id: 'uniform', name: 'Uniform' },
  { id: 'casual', name: 'Casual Shirt' },
];
export const BOTTOMS = [
  { id: 'jeans', name: 'Jeans' },
  { id: 'shorts', name: 'Shorts' },
  { id: 'cargo', name: 'Cargo Pants' },
  { id: 'joggers', name: 'Joggers' },
  { id: 'trousers', name: 'Trousers' },
];
export const SHOES = [
  { id: 'sneakers', name: 'Sneakers' },
  { id: 'boots', name: 'Boots' },
  { id: 'casual', name: 'Casual Shoes' },
  { id: 'hightops', name: 'High-Tops' },
];
export const CLOTH_COLORS = [
  { id: '#4a5a9a', name: 'Navy' },
  { id: '#2a2a44', name: 'Midnight' },
  { id: '#3a6ab8', name: 'Denim' },
  { id: '#5a8ad8', name: 'Sky' },
  { id: '#7a4ab8', name: 'Violet' },
  { id: '#b83a5a', name: 'Crimson' },
  { id: '#c86a3a', name: 'Rust' },
  { id: '#d8b040', name: 'Mustard' },
  { id: '#4a8a5a', name: 'Moss' },
  { id: '#2a5a5a', name: 'Teal' },
  { id: '#6a4a3a', name: 'Brown' },
  { id: '#c8b898', name: 'Khaki' },
  { id: '#d8d8e8', name: 'White' },
  { id: '#5a5a6a', name: 'Gray' },
  { id: '#1a1820', name: 'Black' },
];

export const DEFAULT_CHAR = {
  name: 'PLAYER',
  body: 'male',
  skin: '#f0d0b8',
  hairStyle: 'messy',
  hair: '#2a2440',
  eyeStyle: 'round',
  eyeCol: '#120c1a',
  top: 'hoodie',
  topCol: '#4a5a9a',
  bottom: 'joggers',
  bottomCol: '#2a2a44',
  shoes: 'sneakers',
  shoeCol: '#d8d8e8',
};

const NAMES = ['ROWAN', 'ASH', 'KIT', 'SAGE', 'ECHO', 'NOVA', 'REN', 'JUNE', 'FINN', 'IVY', 'MILO', 'ROBIN', 'SKY', 'ALEX', 'NIKO', 'WREN', 'LUMI', 'CAEL', 'TESS', 'ORIN', 'BYTE', 'PIXEL', 'NULL0', 'SAVE1'];

export const NAME_MAX = 16;
// letters and numbers only (spaces allowed between words)
export function cleanName(s) {
  return String(s || '').replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').replace(/^ /, '').slice(0, NAME_MAX);
}
export function validName(s) { return cleanName(s).trim().length > 0; }
export function randomName() { return NAMES[Math.floor(Math.random() * NAMES.length)]; }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
export function randomChar(name) {
  return {
    name: name || randomName(),
    body: pick(BODIES),
    skin: pick(SKIN_TONES),
    hairStyle: pick(HAIR_STYLES),
    hair: pick(HAIR_COLORS),
    eyeStyle: pick(EYE_STYLES),
    eyeCol: pick(EYE_COLORS),
    top: pick(TOPS),
    topCol: pick(CLOTH_COLORS),
    bottom: pick(BOTTOMS),
    bottomCol: pick(CLOTH_COLORS),
    shoes: pick(SHOES),
    shoeCol: pick(CLOTH_COLORS),
  };
}

// Anything missing or invalid in saved data falls back to the default, so old or broken saves still load.
const isHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const inList = (list, v) => list.some((o) => o.id === v);
export function sanitizeChar(c) {
  const d = DEFAULT_CHAR;
  if (!c || typeof c !== 'object') return { ...d };
  return {
    name: validName(c.name) ? cleanName(c.name).trim() : d.name,
    body: inList(BODIES, c.body) ? c.body : d.body,
    skin: isHex(c.skin) ? c.skin : d.skin,
    hairStyle: inList(HAIR_STYLES, c.hairStyle) ? c.hairStyle : d.hairStyle,
    hair: isHex(c.hair) ? c.hair : d.hair,
    eyeStyle: inList(EYE_STYLES, c.eyeStyle) ? c.eyeStyle : d.eyeStyle,
    eyeCol: isHex(c.eyeCol) ? c.eyeCol : d.eyeCol,
    top: inList(TOPS, c.top) ? c.top : d.top,
    topCol: isHex(c.topCol) ? c.topCol : d.topCol,
    bottom: inList(BOTTOMS, c.bottom) ? c.bottom : d.bottom,
    bottomCol: isHex(c.bottomCol) ? c.bottomCol : d.bottomCol,
    shoes: inList(SHOES, c.shoes) ? c.shoes : d.shoes,
    shoeCol: isHex(c.shoeCol) ? c.shoeCol : d.shoeCol,
  };
}

// character data -> the look object drawHuman() understands
export function toLook(c, child = false) {
  return {
    custom: true,
    child,
    body: c.body,
    skin: c.skin,
    hair: c.hair,
    hairStyle: c.hairStyle,
    eyeStyle: c.eyeStyle,
    eyeCol: c.eyeCol,
    top: c.topCol,
    topStyle: c.top,
    bottom: c.bottomCol,
    bottomStyle: c.bottom,
    shoes: c.shoeCol,
    shoeStyle: c.shoes,
  };
}

// Make every "player" sprite in the game (player, portrait, child self in Block 0, ending figures) use this character.
export function applyPlayerChar(c) {
  const ch = sanitizeChar(c);
  LOOKS.player = toLook(ch);
  LOOKS.kidPlayer = toLook(ch, true);
  uncache((k) => /\|(player|kidPlayer)\|/.test(k) || /^p\|(player|kidPlayer)$/.test(k));
  return ch;
}
