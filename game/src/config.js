// Gilded Tide — tuning, names and world constants.
// One job: every number and name the rest of the game shares.

export const VIEW = { w: 1280, h: 720 };

export const WORLD = { w: 4200, h: 4200 };

// The legend: reach this much gold and you are a Pirate Legend.
export const LEGEND_GOLD = 500;

export const SHIP = {
  name: 'The Salt Wren',
  captain: 'Captain Wren Halloway',
  hullMax: 100,
  crewMax: 24,
  crewStart: 10,
  goldStart: 40,
  rumStart: 6,
  silkStart: 2,
  powderStart: 12,
  turnRate: 1.9, // radians per second at full helm
  accel: 26, // px/s^2 gained from sail
  drag: 0.55, // velocity damping per second
  maxSpeed: 205, // px/s before wind and cargo modifiers
  reloadBase: 1.35, // seconds between volleys with a bare crew
  cannonRange: 300,
  cannonBalls: 3,
  ballSpeed: 460,
  ballDamage: 9,
  powderPerVolley: 1,
};

export const CARGO = {
  rum: { price: 6, weight: 1, label: 'Rum' },
  silk: { price: 12, weight: 2, label: 'Silk' },
  powder: { price: 4, weight: 1, label: 'Powder' },
};

// A full hold is heavy: every 10 weight costs 4% of top speed.
export const CARGO_SPEED_PENALTY = 0.004;

export const TRADE = {
  repairPerGold: 5, // hull points per 1 gold
  repairCost: 1, // gold per 5 hull
  crewCost: 5, // gold per sailor
  wagePerCrew: 0, // wages are folded into the score, not ticked
};

export const WIND = {
  strengthMin: 0.45,
  strengthMax: 1.5,
  shiftSeconds: 26, // wind veers toward a new heading this often
  gustSeconds: 7, // a gust swells and fades this often
  gustBoost: 0.45,
};

// How much of the wind a heading catches: 1 at a beam reach, 0.25 in irons.
export function windFactor(heading, windAngle) {
  let d = Math.abs(heading - windAngle) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  // d = 0 means sailing straight into the wind (in irons).
  const reach = Math.sin(d); // 0 head-to-wind, 1 beam, 0 running... so blend:
  const running = Math.cos(d) * 0.5 + 0.5; // 1 running before the wind
  return 0.25 + 0.55 * reach + 0.35 * running;
}

export const ENEMIES = {
  sloop: {
    label: 'Cutthroat Sloop',
    hull: 34,
    speed: 150,
    range: 250,
    reload: 2.6,
    damage: 5,
    gold: 45,
    sailColor: '#a33327',
    scale: 1.0,
  },
  galleon: {
    label: 'Black Galleon',
    hull: 80,
    speed: 105,
    range: 280,
    reload: 3.4,
    damage: 8,
    gold: 110,
    sailColor: '#4a2b52',
    scale: 1.25,
  },
}; // galleon sails are deep plum: a silhouette you can tell from a sloop's red

export const TREASURE = { gold: 120, digRadius: 78 };

export const ISLANDS = [
  { x: 700, y: 620, r: 150, name: 'Port Gull', port: true },
  { x: 3300, y: 800, r: 190, name: 'Smuggler\u2019s Cay', port: true },
  { x: 3500, y: 3300, r: 170, name: 'Port Wren', port: true },
  { x: 800, y: 3400, r: 140, name: 'Widow\u2019s Rock', port: false },
  { x: 2100, y: 2000, r: 120, name: 'Dead Man\u2019s Tooth', port: false },
  { x: 1500, y: 1500, r: 90, name: 'Turtle Back', port: false },
  { x: 2900, y: 2100, r: 100, name: 'Broken Oar', port: false },
];

export const COLORS = {
  seaDeep: '#0b3d4f',
  seaMid: '#11607a',
  seaLight: '#1b7f96',
  foam: 'rgba(220, 245, 250, 0.55)',
  sand: '#d9b96a',
  palm: '#2e7d4f',
  rock: '#5d5a52',
  hullWood: '#6b4423',
  hullDark: '#4a2d16',
  deckWood: '#a97c50',
  sailWhite: '#f4ead2',
  sailShade: '#d9c9a3',
  gold: '#f2c14e',
  parchment: '#e8d9b0',
  parchmentDark: '#c9b183',
  ink: '#2b2118',
  red: '#c0392b',
  arcGold: 'rgba(242, 193, 78, 0.35)',
  arcLine: 'rgba(242, 193, 78, 0.9)',
};
