/* Самоцветье, ядро: блоки, предметы, рецепты, генерация мира, свет и построение сеток.
   Без DOM и WebGL, поэтому проверяется отдельно в Node. */
(function (glob) {
  const CS = 16, H = 64, SEA = 22;

  /* ---------- блоки ---------- */
  const B = {
    AIR: 0, BASE: 1, SOIL: 2, MEADOW: 3, STEPPE: 4, SLATE: 5, SAND: 6, CLAY: 7, SNOW: 8, WATER: 9, RED: 10,
    TRUNK: 11, LEAF: 12, APRI: 13, BLOOM: 14, POPLAR: 15,
    O_SMOL: 16, O_COPPER: 17, O_TURQ: 18, O_AMBER: 19, O_LAPIS: 20, O_GARNET: 21, O_MOON: 22,
    PLANK: 23, CARVED: 24, BRICK: 25, POLISH: 26, PLASTER: 27, GLASS: 28, T_BLUE: 29, T_STAR: 30, T_RED: 31, SUZANI: 32, LAMP: 33,
    H_PLANK: 34, H_POLISH: 35, H_BRICK: 36, DOOR: 37, DOOR_O: 38, BED: 39, CHEST: 40, BEACON: 41, MELON: 42,
    TULIP: 43, GRASS: 44, SHROOM: 45, SAPL: 46, DAISY: 47,
    // дом: номера 48–59 и 73–127 (не больше 127, так устроено сохранение)
    ROOF: 48, COBBLE: 49, MARBLE: 50, DARK: 51, STRAW: 52, COPPERB: 53, C_CORAL: 54, C_PINK: 55, C_LEMON: 56, C_GREEN: 57, C_BLUE: 58, C_PLUM: 59,
    WINDOW: 73, FENCE: 74, CHAND: 75, BOX: 76, TABLE: 77, STOOL: 78, SHELF: 79,
    DOORW: 80, DOORB: 84, S_PLANK: 88, S_BRICK: 92, S_POLISH: 96, S_ROOF: 100, LADDER: 104, TORCH: 112,
    TANDOOR: 114, POT: 115, CARPR: 116, CARPB: 117
  };
  // предметы, которые нельзя поставить
  const I = { WOOL: 60, GRAIN: 61, APRICOT: 62, BREAD: 63, SPARK: 64, SMOL: 65, COPPER: 66, TURQ: 67, AMBER: 68, LAPIS: 69, GARNET: 70, MOON: 71, SLICE: 72,
    SAMSA: 130, PLOV: 131, TEA: 132, CLUB: 140, SABER: 141, SABER2: 142, HAT: 143, HELM: 144, CHAPAN: 145, ARMOR: 146, BOOTS: 147, WINGS: 148, CHARM: 149 };
  // снаряжение: место, урон, защита
  const GEAR = {
    [I.CLUB]: { s: 'arm', dmg: 1.5 }, [I.SABER]: { s: 'arm', dmg: 3 }, [I.SABER2]: { s: 'arm', dmg: 5 }, [I.HAT]: { s: 'head', def: .05 }, [I.HELM]: { s: 'head', def: .15 },
    [I.CHAPAN]: { s: 'body', def: .2 }, [I.ARMOR]: { s: 'body', def: .4 }, [I.BOOTS]: { s: 'feet', def: .05 }, [I.WINGS]: { s: 'back' }, [I.CHARM]: { s: 'charm' }
  };

  // t: [верх, бок, низ] номера слоёв текстуры; h: время добычи; l: нужный уровень кетменя; d: что выпадает; s: звук
  const D = [];
  const def = (id, t, h, l, s, o) => { D[id] = Object.assign({ id, t: Array.isArray(t) ? t : [t, t, t], h, l, s, d: id, op: true, solid: 1 }, o); };
  const TX = ['base', 'soil', 'meadow', 'meadowS', 'steppe', 'steppeS', 'slate', 'sand', 'clay', 'snow', 'snowS', 'water', 'red', 'trunk', 'trunkT', 'leaf', 'apri', 'bloom', 'poplar',
    'oSmol', 'oCopper', 'oTurq', 'oAmber', 'oLapis', 'oGarnet', 'oMoon', 'plank', 'carved', 'brick', 'polish', 'plaster', 'glass', 'tBlue', 'tStar', 'tRed', 'suzani', 'lamp',
    'door', 'doorO', 'bedT', 'bedS', 'chest', 'chestT', 'beacon', 'melon', 'melonT', 'tulip', 'grass', 'shroom', 'sapl', 'daisy',
    'roof', 'cobble', 'marble', 'dark', 'straw', 'copperb', 'cCoral', 'cPink', 'cLemon', 'cGreen', 'cBlue', 'cPlum', 'window', 'iron', 'flame', 'ladder', 'doorW', 'doorWT', 'doorBl', 'doorBT', 'boxS', 'boxT', 'shelf', 'tandS', 'tandT', 'potS', 'petal', 'carpR', 'carpB'];
  const T = {}; TX.forEach((n, i) => T[n] = i);
  def(0, 0, 0, 0, '', { op: false, solid: 0 });
  def(B.BASE, T.base, 1e9, 99, 'stone');
  def(B.SOIL, T.soil, .7, 0, 'soil');
  def(B.MEADOW, [T.meadow, T.meadowS, T.soil], .8, 0, 'soil', { d: B.SOIL });
  def(B.STEPPE, [T.steppe, T.steppeS, T.soil], .8, 0, 'soil', { d: B.SOIL });
  def(B.SLATE, T.slate, 2.4, 1, 'stone');
  def(B.SAND, T.sand, .6, 0, 'soil');
  def(B.CLAY, T.clay, .8, 0, 'soil');
  def(B.SNOW, [T.snow, T.snowS, T.soil], .7, 0, 'soil');
  def(B.WATER, T.water, 1e9, 99, '', { op: false, solid: 0, d: 0 });
  def(B.RED, T.red, 2, 1, 'stone');
  def(B.TRUNK, [T.trunkT, T.trunk, T.trunkT], 1.8, 0, 'wood');
  for (const [b, t] of [[B.LEAF, T.leaf], [B.APRI, T.apri], [B.BLOOM, T.bloom], [B.POPLAR, T.poplar]]) def(b, t, .3, 0, 'leaf', { op: false, leaf: 1 });
  def(B.O_SMOL, T.oSmol, 2.6, 1, 'stone', { d: I.SMOL });
  def(B.O_COPPER, T.oCopper, 3.4, 2, 'stone', { d: I.COPPER });
  def(B.O_TURQ, T.oTurq, 3.4, 2, 'stone', { d: I.TURQ, gem: 1 });
  def(B.O_AMBER, T.oAmber, 2.2, 1, 'stone', { d: I.AMBER, gem: 1 });
  def(B.O_LAPIS, T.oLapis, 4.4, 3, 'stone', { d: I.LAPIS, gem: 1 });
  def(B.O_GARNET, T.oGarnet, 4.4, 3, 'stone', { d: I.GARNET, gem: 1 });
  def(B.O_MOON, T.oMoon, 5.5, 4, 'stone', { d: I.MOON, gem: 1, em: 4 });
  def(B.PLANK, T.plank, 1.2, 0, 'wood');
  def(B.CARVED, T.carved, 1.2, 0, 'wood');
  def(B.BRICK, T.brick, 1.8, 1, 'stone');
  def(B.POLISH, T.polish, 1.8, 1, 'stone');
  def(B.PLASTER, T.plaster, 1, 0, 'stone');
  def(B.GLASS, T.glass, .5, 0, 'glass', { op: false, same: 1 });
  def(B.T_BLUE, T.tBlue, 1.4, 0, 'stone');
  def(B.T_STAR, T.tStar, 1.4, 0, 'stone');
  def(B.T_RED, T.tRed, 1.4, 0, 'stone');
  def(B.SUZANI, T.suzani, .5, 0, 'leaf');
  def(B.LAMP, T.lamp, .5, 0, 'glass', { op: false, em: 10, glow: 1 });
  def(B.H_PLANK, T.plank, .9, 0, 'wood', { op: false, solid: .5 });
  def(B.H_POLISH, T.polish, 1.4, 1, 'stone', { op: false, solid: .5 });
  def(B.H_BRICK, T.brick, 1.4, 1, 'stone', { op: false, solid: .5 });
  def(B.DOOR, T.door, 1, 0, 'wood', { op: false });
  def(B.DOOR_O, T.doorO, 1, 0, 'wood', { op: false, solid: 0, d: B.DOOR });
  def(B.BED, [T.bedT, T.bedS, T.plank], 1, 0, 'wood', { op: false, solid: .5 });
  def(B.CHEST, [T.chestT, T.chest, T.chestT], 1.2, 0, 'wood', { d: 0 });
  def(B.BEACON, T.beacon, 2, 0, 'glass', { op: false, em: 10, glow: 1 });
  def(B.MELON, [T.melonT, T.melon, T.melonT], .7, 0, 'wood', { d: I.SLICE, n: 3 });
  for (const [b, t] of [[B.TULIP, T.tulip], [B.GRASS, T.grass], [B.SHROOM, T.shroom], [B.SAPL, T.sapl], [B.DAISY, T.daisy]]) def(b, t, .05, 0, 'leaf', { op: false, solid: 0, cross: 1 });
  D[B.SHROOM].em = 6; D[B.SHROOM].glow = 1; D[B.GRASS].d = I.GRAIN;

  for (const [b, x, h, l, s] of [[B.ROOF, T.roof, 1.6, 0, 'stone'], [B.COBBLE, T.cobble, 2, 1, 'stone'], [B.MARBLE, T.marble, 1.8, 1, 'stone'], [B.DARK, T.dark, 1.2, 0, 'wood'], [B.STRAW, T.straw, .5, 0, 'leaf'], [B.COPPERB, T.copperb, 2.6, 1, 'stone'],
    [B.C_CORAL, T.cCoral, 1, 0, 'stone'], [B.C_PINK, T.cPink, 1, 0, 'stone'], [B.C_LEMON, T.cLemon, 1, 0, 'stone'], [B.C_GREEN, T.cGreen, 1, 0, 'stone'], [B.C_BLUE, T.cBlue, 1, 0, 'stone'], [B.C_PLUM, T.cPlum, 1, 0, 'stone']]) def(b, x, h, l, s);
  def(B.SHELF, [T.dark, T.shelf, T.dark], 1.2, 0, 'wood');

  /* ---------- фигурные блоки ----------
     mod(nb) отдаёт коробки [x0, y0, z0, x1, y1, z1, слой, светится] в 1/16 блока; nb(dx, dy, dz) — номер соседа.
     fam — семейство с поворотами: base — первый номер, r — поворот. Направления: 0 −z, 1 −x, 2 +z, 3 +x. */
  const turn = (b, r) => b.map(q => { const [x0, y0, z0, x1, y1, z1, t, g] = q; return r === 0 ? q : r === 1 ? [z0, y0, 16 - x1, z1, y1, 16 - x0, t, g] : r === 2 ? [16 - x1, y0, 16 - z1, 16 - x0, y1, 16 - z0, t, g] : [16 - z1, y0, x0, 16 - z0, y1, x1, t, g]; });
  const model = (id, tex, h, l, s, mod, o) => def(id, tex, h, l, s, Object.assign({ op: false, mod }, o));
  const fixed = (id, tex, h, l, s, boxes, o) => model(id, tex, h, l, s, () => boxes, o);
  // дверь: два блока в высоту; r: 0 закрыта вдоль x, 1 закрыта вдоль z, 2 и 3 — те же, но открытые
  for (const [base, lo, hi] of [[B.DOORW, T.doorW, T.doorWT], [B.DOORB, T.doorBl, T.doorBT]]) for (let k = 0; k < 4; k++)
    model(base + k, lo, 1, 0, 'wood', nb => { const x = nb(0, -1, 0) === base + k ? hi : lo; return [k === 0 ? [0, 0, 6.5, 16, 16, 9.5, x] : k === 1 ? [6.5, 0, 0, 9.5, 16, 16, x] : k === 2 ? [0, 0, 6.5, 3, 16, 22.5, x] : [6.5, 0, 0, 22.5, 16, 3, x]]; }, { fam: 'door', base, r: k, d: base });
  // открытая створка не должна выходить за свой блок
  for (const base of [B.DOORW, B.DOORB]) for (const k of [2, 3]) { const f = D[base + k].mod; D[base + k].mod = nb => { const b = f(nb)[0]; return [k === 2 ? [0, 0, 0, 3, 16, 16, b[6]] : [0, 0, 0, 16, 16, 3, b[6]]]; }; }
  for (const [base, x, h, l, s] of [[B.S_PLANK, T.plank, 1, 0, 'wood'], [B.S_BRICK, T.brick, 1.6, 1, 'stone'], [B.S_POLISH, T.polish, 1.6, 1, 'stone'], [B.S_ROOF, T.roof, 1.4, 0, 'stone']])
    for (let k = 0; k < 4; k++) fixed(base + k, x, h, l, s, turn([[0, 0, 0, 16, 8, 16, x], [0, 8, 0, 16, 16, 8, x]], k), { fam: 'stair', base, r: k, d: base });
  for (let k = 0; k < 4; k++) fixed(B.LADDER + k, T.ladder, .5, 0, 'wood', turn([[2, 0, 0, 4, 16, 2, T.plank], [12, 0, 0, 14, 16, 2, T.plank], [2, 2, .5, 14, 4, 2.5, T.plank], [2, 6, .5, 14, 8, 2.5, T.plank], [2, 10, .5, 14, 12, 2.5, T.plank], [2, 14, .5, 14, 16, 2.5, T.plank]], k), { fam: 'ladder', base: B.LADDER, r: k, d: B.LADDER, solid: 0, climb: 1 });
  // фонарик: на стене (108–111), на полу (112), под потолком (113)
  const lant = (y, z) => [[5, y, z, 11, y + 1, z + 6, T.iron], [5.5, y + 1, z + .5, 10.5, y + 6, z + 5.5, T.flame, 1], [5, y + 6, z, 11, y + 7, z + 6, T.iron], [6.5, y + 7, z + 1.5, 9.5, y + 8, z + 4.5, T.iron]];
  for (let k = 0; k < 6; k++) fixed(108 + k, T.flame, .15, 0, 'glass', k < 4 ? turn([[7, 11, 0, 9, 13, 5.5, T.iron], [7, 8, 0, 9, 13, 1, T.iron], ...lant(3, 2)], k) : k === 4 ? lant(0, 5) : [...lant(4, 5), [7.5, 12, 7.5, 8.5, 16, 8.5, T.iron]], { fam: 'lamp', base: 108, r: k, d: B.TORCH, solid: 0, em: 9 });
  fixed(B.CHAND, T.copperb, .5, 0, 'glass', [[7.5, 8, 7.5, 8.5, 16, 8.5, T.iron], [1, 6, 7, 15, 8, 9, T.copperb], [7, 6, 1, 9, 8, 15, T.copperb], ...[[1, 7], [13, 7], [7, 1], [7, 13]].map(([a, b]) => [a, 8, b, a + 2, 12, b + 2, T.flame, 1]), [6.5, 3, 6.5, 9.5, 6, 9.5, T.flame, 1]], { solid: 0, em: 10, hang: 1 });
  fixed(B.BOX, T.boxS, 1.2, 0, 'wood', [[1, 0, 1, 15, 9, 15, T.boxS], [.5, 9, .5, 15.5, 14, 15.5, T.boxT], [7, 6, 15, 9, 10, 16, T.copperb]], {});
  fixed(B.TABLE, T.dark, 1, 0, 'wood', [[0, 13, 0, 16, 16, 16, T.dark], ...[[1, 1], [12, 1], [1, 12], [12, 12]].map(([a, b]) => [a, 0, b, a + 3, 13, b + 3, T.plank])], {});
  fixed(B.STOOL, T.plank, .7, 0, 'wood', [[2, 6, 2, 14, 8, 14, T.carpR], ...[[3, 3], [11, 3], [3, 11], [11, 11]].map(([a, b]) => [a, 0, b, a + 2, 6, b + 2, T.dark])], {});
  fixed(B.TANDOOR, T.tandS, 1.8, 0, 'stone', [[1, 0, 1, 15, 10, 15, T.tandS], [2, 10, 2, 14, 14, 14, T.tandS], [4, 14, 4, 12, 14.5, 12, T.flame, 1], [3, 14, 3, 13, 16, 4, T.tandT], [3, 14, 12, 13, 16, 13, T.tandT], [3, 14, 4, 4, 16, 12, T.tandT], [12, 14, 4, 13, 16, 12, T.tandT]], { em: 7 });
  fixed(B.POT, T.potS, .3, 0, 'glass', [[5, 0, 5, 11, 5, 11, T.potS], [4.5, 5, 4.5, 11.5, 6.5, 11.5, T.potS], [7.5, 6, 7.5, 8.5, 11, 8.5, T.poplar], [6, 11, 6, 10, 15, 10, T.petal], [8.5, 7, 7.5, 12, 8, 8.5, T.poplar], [4, 8, 7.5, 7.5, 9, 8.5, T.poplar]], { solid: 0, floor: 1 });
  for (const [b, x] of [[B.CARPR, T.carpR], [B.CARPB, T.carpB]]) fixed(b, x, .2, 0, 'leaf', [[0, 0, 0, 16, 1, 16, x]], { solid: 0, floor: 1 });
  const joins = (nb, own) => [[0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0]].map(v => { const i = nb(...v), d = D[i]; return !!d && (d.op || i === own || i === B.WINDOW || i === B.FENCE || d.fam === 'door' || d.fam === 'stair'); });
  model(B.FENCE, T.plank, 1, 0, 'wood', nb => { const j = joins(nb, B.FENCE), b = [[6, 0, 6, 10, 16, 10, T.dark]]; for (const y of [4, 10]) { if (j[0]) b.push([7, y, 0, 9, y + 3, 6, T.plank]); if (j[1]) b.push([0, y, 7, 6, y + 3, 9, T.plank]); if (j[2]) b.push([7, y, 10, 9, y + 3, 16, T.plank]); if (j[3]) b.push([10, y, 7, 16, y + 3, 9, T.plank]); } return b; },
    { col: nb => { const j = joins(nb, B.FENCE), b = [[6, 0, 6, 10, 22, 10]]; if (j[0] || j[2]) b.push([7, 0, j[0] ? 0 : 6, 9, 22, j[2] ? 16 : 10]); if (j[1] || j[3]) b.push([j[1] ? 0 : 6, 0, 7, j[3] ? 16 : 10, 22, 9]); return b; } });
  model(B.WINDOW, T.window, .5, 0, 'glass', nb => { let j = joins(nb, B.WINDOW); if (!j.some(Boolean)) j = [0, 1, 0, 1]; const b = []; if (j[1] || j[3]) b.push([j[1] ? 0 : 7, 0, 7, j[3] ? 16 : 9, 16, 9, T.window]); if (j[0] || j[2]) b.push([7, 0, j[0] ? 0 : 7, 9, 16, j[2] ? 16 : 9, T.window]); return b; }, {});
  const FULL = [[0, 0, 0, 16, 16, 16]], HALF = [[0, 0, 0, 16, 8, 16]], NONB = () => 0;
  const boxes = (id, nb) => { const d = D[id]; return d.mod ? d.mod(nb || NONB) : d.solid === .5 ? HALF : FULL; };
  const colBoxes = (id, nb) => { const d = D[id]; return !d || !d.solid ? null : d.col ? d.col(nb || NONB) : boxes(id, nb); };
  // номер, который лежит в рюкзаке, для любого поворота
  const itemOf = id => D[id] && D[id].fam ? D[id].d : id;
  const oriented = (h, face, n) => { // face — куда смотрит игрок, n — грань, к которой ставят
    const d = D[h]; if (!d || !d.fam) return h; const wall = n[2] > 0 ? 0 : n[0] > 0 ? 1 : n[2] < 0 ? 2 : 3;
    if (d.fam === 'stair') return d.base + face; if (d.fam === 'door') return d.base + (face & 1);
    if (d.fam === 'ladder') return n[1] ? 0 : d.base + wall; return n[1] > 0 ? 112 : n[1] < 0 ? 113 : 108 + wall;
  };

  const OP = new Uint8Array(256), EM = new Uint8Array(256), LEAFY = new Uint8Array(256);
  D.forEach(d => { OP[d.id] = d.op ? 1 : 0; EM[d.id] = d.em || 0; LEAFY[d.id] = d.leaf ? 1 : d.id === B.WATER ? 2 : 0; });
  const solidH = id => D[id] ? D[id].solid : 0;

  /* ---------- рецепты: [что, сколько, {из чего}] ---------- */
  const TOOLS = [null, { [B.PLANK]: 6 }, { [B.PLANK]: 4, [B.SLATE]: 12 }, { [B.PLANK]: 4, [I.COPPER]: 8 }, { [I.COPPER]: 4, [I.LAPIS]: 6 }];
  const RECIPES = [
    [B.PLANK, 4, { [B.TRUNK]: 1 }],
    [B.TORCH, 4, { [B.PLANK]: 1, [I.SMOL]: 1 }],
    [B.LAMP, 4, { [B.PLANK]: 1, [I.SMOL]: 1 }],
    [B.DOORW, 1, { [B.PLANK]: 6 }],
    [B.DOORB, 1, { [B.PLANK]: 6, [B.DAISY]: 2 }],
    [B.BOX, 1, { [B.PLANK]: 8 }],
    [B.WINDOW, 4, { [B.GLASS]: 2, [B.PLANK]: 1 }],
    [B.S_PLANK, 4, { [B.PLANK]: 3 }],
    [B.LADDER, 4, { [B.PLANK]: 2 }],
    [B.FENCE, 4, { [B.PLANK]: 2 }],
    [B.TABLE, 1, { [B.PLANK]: 4 }],
    [B.STOOL, 2, { [B.PLANK]: 2 }],
    [B.SHELF, 1, { [B.PLANK]: 6 }],
    [B.CHAND, 1, { [B.TORCH]: 4, [I.COPPER]: 2 }],
    [B.TANDOOR, 1, { [B.CLAY]: 8, [I.SMOL]: 2 }],
    [B.POT, 1, { [B.CLAY]: 2, [B.TULIP]: 1 }],
    [B.CARPR, 4, { [I.WOOL]: 2, [B.TULIP]: 1 }],
    [B.CARPB, 4, { [I.WOOL]: 2, [B.DAISY]: 1 }],
    [B.BED, 1, { [B.PLANK]: 4, [I.WOOL]: 2 }],
    [I.BREAD, 1, { [I.GRAIN]: 3 }],
    [B.DOOR, 2, { [B.PLANK]: 4 }],
    [B.CARVED, 4, { [B.PLANK]: 4 }],
    [B.H_PLANK, 4, { [B.PLANK]: 2 }],
    [B.POLISH, 4, { [B.SLATE]: 4 }],
    [B.H_POLISH, 4, { [B.POLISH]: 2 }],
    [B.BRICK, 4, { [B.CLAY]: 4, [I.SMOL]: 1 }],
    [B.H_BRICK, 4, { [B.BRICK]: 2 }],
    [B.PLASTER, 4, { [B.CLAY]: 2, [B.SAND]: 2 }],
    [B.GLASS, 4, { [B.SAND]: 4, [I.SMOL]: 1 }],
    [B.SUZANI, 4, { [I.WOOL]: 2, [B.TULIP]: 2 }],
    [B.T_BLUE, 8, { [B.CLAY]: 4, [I.TURQ]: 1 }],
    [B.T_STAR, 8, { [B.CLAY]: 4, [I.LAPIS]: 1 }],
    [B.T_RED, 8, { [B.CLAY]: 4, [I.GARNET]: 1 }],
    [B.S_BRICK, 4, { [B.BRICK]: 3 }],
    [B.S_POLISH, 4, { [B.POLISH]: 3 }],
    [B.ROOF, 4, { [B.CLAY]: 4, [I.SMOL]: 1 }],
    [B.S_ROOF, 4, { [B.ROOF]: 3 }],
    [B.DARK, 4, { [B.PLANK]: 4, [I.SMOL]: 1 }],
    [B.COBBLE, 4, { [B.SLATE]: 4 }],
    [B.MARBLE, 4, { [B.SLATE]: 2, [B.PLASTER]: 2 }],
    [B.STRAW, 2, { [I.GRAIN]: 4 }],
    [B.COPPERB, 1, { [I.COPPER]: 4 }],
    [B.C_CORAL, 4, { [B.PLASTER]: 4, [B.TULIP]: 1 }],
    [B.C_PINK, 4, { [B.PLASTER]: 4, [B.BLOOM]: 1 }],
    [B.C_LEMON, 4, { [B.PLASTER]: 4, [I.APRICOT]: 1 }],
    [B.C_GREEN, 4, { [B.PLASTER]: 4, [B.LEAF]: 1 }],
    [B.C_BLUE, 4, { [B.PLASTER]: 4, [B.DAISY]: 1 }],
    [B.C_PLUM, 4, { [B.PLASTER]: 4, [I.SMOL]: 1 }],
    [I.SAMSA, 2, { [I.GRAIN]: 4, [I.SLICE]: 2 }],
    [I.PLOV, 1, { [I.GRAIN]: 4, [B.SHROOM]: 2 }],
    [I.TEA, 1, { [B.DAISY]: 2 }],
    [I.CLUB, 1, { [B.TRUNK]: 1, [B.PLANK]: 4 }],
    [I.SABER, 1, { [B.PLANK]: 1, [I.COPPER]: 6 }],
    [I.SABER2, 1, { [I.LAPIS]: 6, [I.COPPER]: 2, [I.GARNET]: 1 }],
    [I.HAT, 1, { [I.WOOL]: 2, [B.DAISY]: 1 }],
    [I.HELM, 1, { [I.COPPER]: 5 }],
    [I.CHAPAN, 1, { [I.WOOL]: 6, [B.TULIP]: 2 }],
    [I.ARMOR, 1, { [I.COPPER]: 10 }],
    [I.BOOTS, 1, { [I.WOOL]: 2, [I.COPPER]: 2 }],
    [I.WINGS, 1, { [I.WOOL]: 8, [B.PLANK]: 6 }],
    [I.CHARM, 1, { [I.TURQ]: 4, [I.AMBER]: 2 }],
    [B.BEACON, 1, { [I.TURQ]: 3, [I.AMBER]: 3, [I.LAPIS]: 3, [I.GARNET]: 3, [I.MOON]: 3, [I.SPARK]: 5 }]
  ];
  const BUILD = [B.DOORW, B.DOORB, B.WINDOW, B.TORCH, B.CHAND, B.S_PLANK, B.S_BRICK, B.S_POLISH, B.S_ROOF, B.LADDER, B.FENCE, B.TABLE, B.STOOL, B.SHELF, B.BOX, B.TANDOOR, B.POT, B.CARPR, B.CARPB,
    B.ROOF, B.COBBLE, B.MARBLE, B.DARK, B.STRAW, B.COPPERB, B.C_CORAL, B.C_PINK, B.C_LEMON, B.C_GREEN, B.C_BLUE, B.C_PLUM, B.PLANK, B.CARVED, B.TRUNK, B.BRICK, B.POLISH, B.SLATE, B.RED, B.PLASTER, B.GLASS, B.T_BLUE, B.T_STAR, B.T_RED, B.SUZANI, B.LAMP, B.DOOR, B.BED, B.H_PLANK, B.H_POLISH, B.H_BRICK,
    B.MEADOW, B.STEPPE, B.SOIL, B.SAND, B.CLAY, B.SNOW, B.LEAF, B.APRI, B.BLOOM, B.POPLAR, B.MELON, B.TULIP, B.DAISY, B.GRASS, B.SHROOM, B.SAPL, B.O_TURQ, B.O_AMBER, B.O_LAPIS, B.O_GARNET, B.O_MOON, B.BEACON];
  const FOOD = { [I.APRICOT]: 2, [I.SLICE]: 2, [I.BREAD]: 5, [I.SAMSA]: 7, [I.PLOV]: 10, [I.TEA]: 1 };
  // разделы рюкзака
  const HOME = new Set([B.DOORW, B.DOORB, B.DOOR, B.WINDOW, B.BED, B.LADDER, B.FENCE, B.TABLE, B.STOOL, B.SHELF, B.BOX, B.POT, B.CARPR, B.CARPB, B.SUZANI]), LIGHT = new Set([B.TORCH, B.LAMP, B.CHAND, B.TANDOOR, B.SHROOM, B.BEACON]);
  const CATS = ['all', 'home', 'light', 'block', 'gear', 'food', 'mat'];
  const cat = id => typeof id === 'string' || GEAR[id] ? 'gear' : FOOD[id] ? 'food' : HOME.has(id) ? 'home' : LIGHT.has(id) ? 'light' : D[id] ? 'block' : 'mat';

  /* ---------- шум и случайность ---------- */
  function rng(s) { s |= 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash = (x, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return (h ^ h >>> 13) >>> 0; };
  const h01 = (x, z, s) => hash(x, z, s) / 4294967296;
  function Noise(seed) {
    const p = new Uint8Array(512), r = rng(seed), a = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    for (let i = 0; i < 512; i++) p[i] = a[i & 255];
    const f = t => t * t * t * (t * (t * 6 - 15) + 10);
    const g2 = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return x - y; case 2: return -x + y; case 3: return -x - y; case 4: return x * 1.4; case 5: return -x * 1.4; case 6: return y * 1.4; default: return -y * 1.4; } };
    const g3 = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
    this.n2 = (x, y) => {
      const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; const a = X & 255, b = Y & 255, u = f(x), v = f(y), A = p[a] + b, C = p[a + 1] + b;
      const l = g2(p[A], x, y), m = g2(p[C], x - 1, y), n = g2(p[A + 1], x, y - 1), o = g2(p[C + 1], x - 1, y - 1);
      const s = l + u * (m - l), t = n + u * (o - n); return (s + v * (t - s)) * .75;
    };
    this.n3 = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
      const a = X & 255, b = Y & 255, c = Z & 255, u = f(x), v = f(y), w = f(z);
      const A = p[a] + b, AA = p[A] + c, AB = p[A + 1] + c, E = p[a + 1] + b, BA = p[E] + c, BB = p[E + 1] + c;
      const L = (q, s, t) => q + t * (s - q);
      return L(L(L(g3(p[AA], x, y, z), g3(p[BA], x - 1, y, z), u), L(g3(p[AB], x, y - 1, z), g3(p[BB], x - 1, y - 1, z), u), v),
        L(L(g3(p[AA + 1], x, y, z - 1), g3(p[BA + 1], x - 1, y, z - 1), u), L(g3(p[AB + 1], x, y - 1, z - 1), g3(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    };
  }
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  /* ---------- деревья: cb(dx, dy, dz, id) ---------- */
  // 0 карагач, 1 абрикос, 2 цветущая роща, 3 тополь
  function tree(kind, r, cb) {
    const blob = (cx, cy, cz, rx, ry, id) => {
      for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) for (let z = -Math.ceil(rx); z <= Math.ceil(rx); z++)
        if ((x * x + z * z) / (rx * rx) + y * y / (ry * ry) <= .92 + r() * .16) cb(cx + x, cy + y, cz + z, id);
    };
    if (kind === 0) {
      const h = 4 + Math.floor(r() * 3); blob(0, h + 1, 0, 2.9, 2.5, B.LEAF);
      for (let y = 0; y <= h; y++) cb(0, y, 0, B.TRUNK);
      const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r() * 4)]; cb(d[0], h - 1, d[1], B.TRUNK);
    } else if (kind === 1) {
      const h = 3; blob(0, h + 1, 0, 2.7, 1.6, B.APRI);
      for (let y = 0; y <= h; y++) cb(0, y, 0, B.TRUNK);
    } else if (kind === 2) {
      const h = 6 + Math.floor(r() * 2);
      const disk = (y, R) => { for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= R * R + .5) cb(x, y, z, B.BLOOM); };
      disk(h - 2, 2.9); disk(h - 1, 1.5); disk(h, 2.3); disk(h + 1, 1.2);
      for (let y = 0; y <= h; y++) cb(0, y, 0, B.TRUNK);
    } else {
      const h = 9 + Math.floor(r() * 3);
      for (let y = 2; y <= h; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (!(x && z) || (y > 3 && y < h - 2 && r() < .7)) cb(x, y, z, B.POPLAR);
      cb(0, h + 1, 0, B.POPLAR);
      for (let y = 0; y < h - 1; y++) cb(0, y, 0, B.TRUNK);
    }
  }

  /* ---------- мир ---------- */
  const key = (cx, cz) => cx + ',' + cz;
  const ix = (x, y, z) => y << 8 | z << 4 | x;
  function World(seed, edits) {
    this.seed = seed | 0; this.n = new Noise(this.seed); this.m = new Noise(this.seed ^ 0x5bd1e995);
    this.chunks = new Map(); this.edits = new Map();
    if (edits) for (const k in edits) this.edits.set(k, unpack(edits[k]));
    this.onEdit = null; this.cc = new Map();
  }
  const pack = m => { let s = ''; for (const [i, v] of m) s += (i * 128 + v).toString(36).padStart(5, '0'); return s; };
  const unpack = s => { const m = new Map(); for (let i = 0; i + 5 <= s.length; i += 5) { const n = parseInt(s.substr(i, 5), 36); if (n >= 0) m.set(n >> 7, n & 127); } return m; };
  const P = World.prototype;
  P.column = function (x, z) {
    const n = this.n, m = this.m;
    const t = n.n2(x / 210 + 7.3, z / 210 - 3.1), w = m.n2(x / 190 - 5.7, z / 190 + 9.2);
    const cont = n.n2(x / 170, z / 170) * .8 + n.n2(x / 70 + 40, z / 70) * .28;
    const hill = n.n2(x / 34 + 11, z / 34 + 5) * .6 + n.n2(x / 15, z / 15 + 77) * .22;
    const rid = 1 - Math.abs(m.n2(x / 95, z / 95 + 31)) * 2.4, mt = Math.max(0, rid) * smooth(.02, .34, m.n2(x / 240 + 3, z / 240));
    let h = 25.3 + cont * 15 + hill * (4 + 7 * Math.max(0, cont + .2)) + mt * 25;
    const can = smooth(.18, .3, t) * smooth(23, 27, h);
    if (can > 0) { const s = h * 1.15 / 5, st = (Math.floor(s) + smooth(.62, .92, s - Math.floor(s))) * 5 + 2; h += (st - h) * can; }
    h = Math.max(6, Math.min(H - 9, Math.floor(h)));
    const biome = h > 45 ? 'peak' : can > .5 ? 'canyon' : w < -.1 ? 'steppe' : w > .22 ? 'bloom' : 'meadow';
    return { h, biome };
  };
  P.carved = function (x, y, z, h) {
    if (y <= 1 || y > h) return false;
    if (y > h - 4 && (h <= SEA + 2 || this.m.n2(x / 38 + 60, z / 38) < .2)) return false;
    if (h <= SEA + 1 && y > h - 6) return false;
    const a = this.n.n3(x / 21, y / 13, z / 21), b = this.m.n3(x / 21 + 50, y / 13, z / 21);
    if (a * a + b * b < .0135) return true;
    return y < 19 && this.n.n3(x / 27 + 90, y / 13, z / 27) > .47;
  };
  P.ruin = function (rx, rz) { // старые павильоны, один на участок 80×80
    if (h01(rx, rz, this.seed + 5) > .6) return null;
    const x = rx * 80 + 12 + hash(rx, rz, this.seed + 6) % 56, z = rz * 80 + 12 + hash(rx, rz, this.seed + 7) % 56, c = this.column(x, z);
    return c.h > SEA + 1 && c.h < 42 ? { x, z, h: c.h } : null;
  };
  P.gen = function (cx, cz) {
    const d = new Uint8Array(CS * CS * H), X0 = cx * CS, Z0 = cz * CS, M = 4, W = CS + 2 * M, seed = this.seed;
    const cols = new Array(W * W);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) cols[z * W + x] = this.column(X0 + x - M, Z0 + z - M);
    const at = (x, z) => cols[(z + M) * W + x + M];
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const { h, biome } = at(x, z), wx = X0 + x, wz = Z0 + z, r = h01(wx, wz, seed + 1), shore = h <= SEA + 1;
      const depth = 3 + (r * 2 | 0);
      for (let y = 0; y <= h; y++) {
        let id = B.SLATE;
        if (y === 0) id = B.BASE;
        else if (biome === 'canyon') id = y === h && h > SEA + 1 && y % 5 > 2 ? B.SAND : y > 16 ? (y % 7 === 3 ? B.CLAY : B.RED) : B.SLATE;
        else if (biome === 'peak') id = y === h && (h > 48 || r > .5) ? B.SNOW : B.SLATE;
        else if (shore) id = y > h - depth ? (h < SEA - 2 && this.n.n2(wx / 12, wz / 12) > .12 ? B.CLAY : B.SAND) : B.SLATE;
        else if (y === h) id = biome === 'steppe' ? B.STEPPE : B.MEADOW;
        else if (y > h - depth) id = B.SOIL;
        if (y > 1 && this.carved(wx, y, wz, h)) id = 0;
        d[ix(x, y, z)] = id;
      }
      for (let y = h + 1; y <= SEA; y++) d[ix(x, y, z)] = B.WATER;
    }
    // жилы самоцветов
    const r = rng(hash(cx, cz, seed + 2));
    for (const [id, cnt, size, y0, y1] of [[B.O_SMOL, 8, 6, 6, 44], [B.O_COPPER, 6, 5, 4, 34], [B.O_TURQ, 3, 4, 5, 28], [B.O_AMBER, 3, 3, 12, 34], [B.O_LAPIS, 3, 4, 3, 18], [B.O_GARNET, 2, 4, 3, 20], [B.O_MOON, 2, 3, 1, 10]])
      for (let i = 0; i < cnt; i++) {
        let x = r() * 16 | 0, y = y0 + r() * (y1 - y0) | 0, z = r() * 16 | 0;
        for (let k = 0; k < size; k++) {
          const c = d[ix(x, y, z)]; if (c === B.SLATE || c === B.RED || (id === B.O_AMBER && c === B.SAND && y < SEA)) d[ix(x, y, z)] = id;
          const q = r() * 6 | 0; if (q === 0) x = Math.min(15, x + 1); else if (q === 1) x = Math.max(0, x - 1); else if (q === 2) z = Math.min(15, z + 1); else if (q === 3) z = Math.max(0, z - 1); else if (q === 4) y = Math.min(H - 10, y + 1); else y = Math.max(1, y - 1);
        }
      }
    // растения и светогрибы
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const { h, biome } = at(x, z), wx = X0 + x, wz = Z0 + z, q = h01(wx, wz, seed + 3), top = d[ix(x, h, z)];
      if (top === B.MEADOW || top === B.STEPPE) {
        const patch = this.n.n2(wx / 9 + 200, wz / 9); let p = 0;
        if (biome === 'steppe') p = q < .16 + patch * .2 ? B.GRASS : q > .9975 ? B.MELON : 0;
        else p = patch > .22 && q < .35 ? (biome === 'bloom' ? B.DAISY : B.TULIP) : q < .07 ? B.GRASS : q > .985 ? B.DAISY : 0;
        if (p) d[ix(x, h + 1, z)] = p;
      }
      if (q < .3) for (let y = 3; y < h - 6; y++) if (!d[ix(x, y, z)] && OP[d[ix(x, y - 1, z)]] && h01(wx + y * 31, wz, seed + 4) < .06) d[ix(x, y, z)] = B.SHROOM;
    }
    // деревья: по одному кандидату на клетку 5×5
    const put = (wx, y, wz, id, over) => { const x = wx - X0, z = wz - Z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y > H - 2) return; const i = ix(x, y, z), c = d[i]; if (over || !c || D[c].cross || (id === B.TRUNK && D[c].leaf)) d[i] = id; };
    for (let gz = Math.floor((Z0 - 4) / 5); gz <= Math.floor((Z0 + 19) / 5); gz++) for (let gx = Math.floor((X0 - 4) / 5); gx <= Math.floor((X0 + 19) / 5); gx++) {
      const wx = gx * 5 + hash(gx, gz, seed + 8) % 5, wz = gz * 5 + hash(gx, gz, seed + 9) % 5, x = wx - X0, z = wz - Z0;
      if (x < -3 || z < -3 || x > 18 || z > 18) continue;
      const c = at(x, z); if (c.h <= SEA + 1 || c.biome === 'canyon' || c.biome === 'peak') continue;
      const wood = this.m.n2(wx / 45, wz / 45 + 120), q = h01(gx, gz, seed + 10);
      if (q > (c.biome === 'steppe' ? .025 : c.biome === 'bloom' ? .3 : .2 + wood * .8)) continue;
      if (this.carved(wx, c.h, wz, c.h)) continue;
      const k = h01(gx, gz, seed + 11), kind = c.biome === 'steppe' ? (k < .5 ? 3 : 1) : c.biome === 'bloom' ? (k < .75 ? 2 : 1) : k < .62 ? 0 : k < .82 ? 1 : 3;
      tree(kind, rng(hash(gx, gz, seed + 12)), (dx, dy, dz, id) => put(wx + dx, c.h + 1 + dy, wz + dz, id));
    }
    // павильоны
    for (let rz = Math.floor((Z0 - 6) / 80); rz <= Math.floor((Z0 + 22) / 80); rz++) for (let rx = Math.floor((X0 - 6) / 80); rx <= Math.floor((X0 + 22) / 80); rx++) {
      const u = this.ruin(rx, rz); if (!u || u.x < X0 - 5 || u.x > X0 + 20 || u.z < Z0 - 5 || u.z > Z0 + 20) continue;
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
        const ax = Math.abs(dx), az = Math.abs(dz), wx = u.x + dx, wz = u.z + dz, q = h01(wx, wz, seed + 13); if (ax + az > 7) continue;
        for (let y = u.h - 4; y < u.h; y++) put(wx, y, wz, B.BRICK, true);
        put(wx, u.h, wz, ax < 2 && az < 2 ? B.T_BLUE : (dx + dz) & 1 ? B.POLISH : B.PLASTER, true);
        for (let y = 1; y < 8; y++) put(wx, u.h + y, wz, 0, true);
        if (ax === 3 && az === 3) { const t = 3 + (q * 3 | 0); for (let y = 1; y <= t; y++) put(wx, u.h + y, wz, y === t ? B.T_STAR : B.BRICK, true); }
        else if ((ax === 4 || az === 4) && q < .35) put(wx, u.h + 1, wz, B.BRICK, true);
      }
      put(u.x, u.h + 1, u.z, B.CHEST, true); put(u.x + 1, u.h + 1, u.z + 1, B.LAMP, true);
    }
    return d;
  };
  P.chunk = function (cx, cz) { return this.chunks.get(key(cx, cz)); };
  P.load = function (cx, cz) {
    const k = key(cx, cz); let c = this.chunks.get(k); if (c) return c;
    const d = this.gen(cx, cz), e = this.edits.get(k); if (e) for (const [i, v] of e) d[i] = v;
    c = { cx, cz, d, top: 0, sky: null, blk: null }; topOf(c); this.chunks.set(k, c); return c;
  };
  const topOf = c => { let i = c.d.length - 1; while (i > 0 && !c.d[i]) i--; c.top = i >> 8; };
  P.get = function (x, y, z) { if (y < 0) return B.BASE; if (y >= H) return 0; const c = this.chunks.get(key(x >> 4, z >> 4)); return c ? c.d[ix(x & 15, y, z & 15)] : 0; };
  P.has = function (x, z) { return this.chunks.has(key(x >> 4, z >> 4)); };
  P.light = function (x, y, z) { if (y >= H) return [10, 0]; const c = this.chunks.get(key(x >> 4, z >> 4)); if (!c || !c.sky || y < 0) return [10, 0]; const i = ix(x & 15, y, z & 15); return [c.sky[i], c.blk[i]]; };
  P.set = function (x, y, z, id) {
    if (y < 1 || y > H - 2) return false;
    const k = key(x >> 4, z >> 4), c = this.chunks.get(k); if (!c) return false;
    const i = ix(x & 15, y, z & 15); if (c.d[i] === id) return false;
    c.d[i] = id; let e = this.edits.get(k); if (!e) this.edits.set(k, e = new Map()); e.set(i, id); topOf(c);
    if (this.onEdit) this.onEdit(x, y, z); return true;
  };
  // вода затекает в открытую рядом пустоту
  P.flow = function (x, y, z) {
    const q = [[x, y, z]]; let n = 0;
    while (q.length && n < 260) {
      const [a, b, c] = q.shift(); if (b > SEA || this.get(a, b, c) || !this.has(a, c)) continue;
      if (![[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].some(v => this.get(a + v[0], b + v[1], c + v[2]) === B.WATER)) continue;
      this.set(a, b, c, B.WATER); n++; q.push([a, b - 1, c], [a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1]);
    }
    return n;
  };
  P.packEdits = function () { const o = {}; for (const [k, m] of this.edits) if (m.size) o[k] = pack(m); return o; };
  P.spawn = function () {
    let best = null;
    for (let r = 0; r < 60; r++) for (let a = 0; a < 8; a++) {
      const x = Math.round(Math.cos(a * .785) * r * 8), z = Math.round(Math.sin(a * .785) * r * 8), c = this.column(x, z);
      if (c.h > SEA + 2 && c.h < 38 && c.biome !== 'canyon' && !this.carved(x, c.h, z, c.h)) { if (c.biome === 'meadow' || c.biome === 'bloom') return { x: x + .5, y: c.h + 1, z: z + .5 }; best = best || { x: x + .5, y: c.h + 1, z: z + .5 }; }
    }
    return best || { x: .5, y: 50, z: .5 };
  };

  /* ---------- свет и сетка ---------- */
  const M = 10, RW = CS + 2 * M, RY = RW * RW, L = 10;
  const R = new Uint8Array(RY * H), SK = new Uint8Array(RY * H), BL = new Uint8Array(RY * H), Q = new Int32Array(RY * H * 2);
  const NB = [1, -1, RW, -RW, RY, -RY];
  // du × dv = нормаль; порядок вершин против часовой стрелки
  const F = [
    { n: [1, 0, 0], o: [1, 0, 1], u: [0, 0, -1], v: [0, 1, 0], s: .8, t: 1 }, { n: [-1, 0, 0], o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0], s: .8, t: 1 },
    { n: [0, 0, 1], o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], s: .9, t: 1 }, { n: [0, 0, -1], o: [1, 0, 0], u: [-1, 0, 0], v: [0, 1, 0], s: .7, t: 1 },
    { n: [0, 1, 0], o: [0, 1, 1], u: [1, 0, 0], v: [0, 0, -1], s: 1, t: 0 }, { n: [0, -1, 0], o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], s: .55, t: 2 }];
  const off = v => v[0] + v[2] * RW + v[1] * RY;
  F.forEach(f => { f.on = off(f.n); f.ou = off(f.u); f.ov = off(f.v); });
  function Buf() { this.cap = 4096; this.n = 0; this.a = new ArrayBuffer(this.cap * 16); this.i = new Int16Array(this.a); this.b = new Uint8Array(this.a); }
  // вершина 16 байт: xyz в 1/32 (int16), флаги (uint16), u v (в 1/32) слой тень, небо лампа 0 0
  Buf.prototype.v = function (x, y, z, fl, u, v, tex, sh, sk, bl) {
    if (this.n >= this.cap) { this.cap *= 2; const o = this.b; this.a = new ArrayBuffer(this.cap * 16); this.i = new Int16Array(this.a); this.b = new Uint8Array(this.a); this.b.set(o); }
    const k = this.n++, p = k * 8, q = k * 16; this.i[p] = x * 2; this.i[p + 1] = y * 2; this.i[p + 2] = z * 2; this.i[p + 3] = fl;
    const b = this.b; b[q + 8] = u * 2; b[q + 9] = v * 2; b[q + 10] = tex; b[q + 11] = sh; b[q + 12] = sk; b[q + 13] = bl;
  };
  const solidB = new Buf(), waterB = new Buf(), AO = [.52, .7, .85, 1];
  function spread(A, qh, qt) {
    while (qh < qt) {
      const i = Q[qh++], l = A[i] - 1; if (l <= 0) continue; const xz = i % RY, x = xz % RW, z = xz / RW | 0;
      for (let k = 0; k < 6; k++) {
        if ((k === 0 && x === RW - 1) || (k === 1 && !x) || (k === 2 && z === RW - 1) || (k === 3 && !z)) continue;
        const j = i + NB[k]; if (j < 0 || j >= R.length || OP[R[j]]) continue; const v = LEAFY[R[j]] ? l - 1 : l;
        if (v > A[j]) { A[j] = v; if (qt < Q.length) Q[qt++] = j; }
      }
    }
  }
  P.canMesh = function (cx, cz) { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!this.chunk(cx + a, cz + b)) return false; return true; };
  P.mesh = function (cx, cz) {
    let top = 0; const me = this.chunk(cx, cz);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) top = Math.max(top, this.chunk(cx + a, cz + b).top);
    top = Math.min(H - 1, top + 2); const N = RY * (top + 1);
    for (let z = -M; z < CS + M; z++) for (let ax = -1; ax < 2; ax++) {
      const d = this.chunk(cx + ax, cz + (z >> 4)).d, x0 = ax < 0 ? CS - M : 0, x1 = ax > 0 ? M : CS, zz = (z & 15) << 4, to = (z + M) * RW + ax * CS + M;
      for (let y = 0; y <= top; y++) { const s = y << 8 | zz, t = y * RY + to; for (let x = x0; x < x1; x++) R[t + x] = d[s + x]; }
    }
    SK.fill(0, 0, N); BL.fill(0, 0, N); let qt = 0;
    for (let c = 0; c < RY; c++) { let l = L; for (let y = top; y >= 0 && l > 0; y--) { const i = y * RY + c, id = R[i]; if (OP[id]) break; if (LEAFY[id]) l -= LEAFY[id] === 2 ? 1 : 2; if (l > 0) SK[i] = l; } }
    for (let i = 0; i < N; i++) { const s = SK[i]; if (s > 1) { const x = i % RW; for (let k = 0; k < 6; k++) { const j = i + NB[k]; if (j >= 0 && j < N && SK[j] < s - 1 && !OP[R[j]] && !(k === 0 && x === RW - 1) && !(k === 1 && !x)) { Q[qt++] = i; break; } } } }
    spread(SK, 0, qt); qt = 0;
    for (let i = 0; i < N; i++) if (EM[R[i]]) { BL[i] = EM[R[i]]; Q[qt++] = i; }
    if (qt) spread(BL, 0, qt);
    if (!me.sky) { me.sky = new Uint8Array(CS * CS * H).fill(L); me.blk = new Uint8Array(CS * CS * H); }
    solidB.n = waterB.n = 0;
    const sk4 = [0, 0, 0, 0], bl4 = [0, 0, 0, 0], ao4 = [0, 0, 0, 0];
    for (let y = 0; y <= top; y++) for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const i = y * RY + (z + M) * RW + x + M, id = R[i], li = ix(x, y, z); me.sky[li] = SK[i]; me.blk[li] = BL[i];
      if (!id) continue; const d = D[id];
      if (d.cross) {
        const j = h01(cx * 16 + x, cz * 16 + z, 77), ox = (j * 5 | 0) - 2, oz = (j * 25 % 5 | 0) - 2, s = SK[i] * 25, b = BL[i] * 25, fl = 1 | (d.glow ? 2 : 0), x0 = x * 16 + ox, z0 = z * 16 + oz, y0 = y * 16;
        for (const [ax, az, bx, bz] of [[2, 2, 14, 14], [14, 14, 2, 2], [2, 14, 14, 2], [14, 2, 2, 14]]) {
          solidB.v(x0 + ax, y0, z0 + az, fl, 0, 16, d.t[0], 235, s, b); solidB.v(x0 + bx, y0, z0 + bz, fl, 16, 16, d.t[0], 235, s, b);
          solidB.v(x0 + bx, y0 + 16, z0 + bz, fl, 16, 0, d.t[0], 235, s, b); solidB.v(x0 + ax, y0 + 16, z0 + az, fl, 0, 0, d.t[0], 235, s, b);
        }
        continue;
      }
      if (d.mod) { // фигурный блок: каждая коробка отдельно
        const s = SK[i] * 25, bl = BL[i] * 25;
        for (const q of d.mod((a, b, c) => { const j = i + a + c * RW + b * RY; return j >= 0 ? R[j] : 0; })) for (let k = 0; k < 6; k++) {
          const f = F[k], ax = k < 2 ? 0 : k < 4 ? 2 : 1, hi = f.n[ax] > 0;
          if ((hi ? q[ax + 3] === 16 : q[ax] === 0) && i + f.on >= 0 && OP[R[i + f.on]]) continue;
          for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const p = [0, 0, 0]; let tu = 0, tv = 0;
            for (let e = 0; e < 3; e++) { const w = f.o[e] + f.u[e] * cu + f.v[e] * cv; p[e] = w ? q[e + 3] : q[e]; if (f.u[e]) tu = f.u[e] > 0 ? p[e] : 16 - p[e]; if (f.v[e]) tv = f.v[e] > 0 ? 16 - p[e] : p[e]; }
            solidB.v(x * 16 + p[0], y * 16 + p[1], z * 16 + p[2], q[7] ? 2 : 0, tu, tv, q[6], q[7] ? 255 : 255 * f.s, s, bl);
          }
        }
        continue;
      }
      const wat = id === B.WATER, half = d.solid === .5, buf = wat ? waterB : solidB, hy = half ? 8 : wat && R[i + RY] !== B.WATER ? 14 : 16, fl = (d.leaf ? 4 : 0) | (d.glow ? 2 : 0) | (wat ? 8 : 0);
      for (let k = 0; k < 6; k++) {
        const f = F[k], j = i + f.on; if (j < 0) continue; const nb = R[j];
        if (OP[nb] && !(k === 4 && hy < 16)) continue;
        if (nb === id && (wat || d.same || (half && k < 4))) continue;
        const own = k === 4 && hy < 16, b = own ? i : j;
        for (let c = 0; c < 4; c++) {
          const cu = c === 1 || c === 2, cv = c > 1, a1 = b + (cu ? f.ou : -f.ou), a2 = b + (cv ? f.ov : -f.ov);
          let s = SK[b], l = BL[b], n = 1, ao = 3;
          if (!wat && !half && a1 >= 0 && a2 >= 0 && a1 < N && a2 < N) {
            const o1 = OP[R[a1]], o2 = OP[R[a2]], a3 = a1 + a2 - b, o3 = a3 >= 0 && a3 < N ? OP[R[a3]] : 0;
            ao = o1 && o2 ? 0 : 3 - o1 - o2 - o3;
            if (!o1) { s += SK[a1]; l += BL[a1]; n++; } if (!o2) { s += SK[a2]; l += BL[a2]; n++; } if (!o3 && !(o1 && o2) && a3 >= 0 && a3 < N) { s += SK[a3]; l += BL[a3]; n++; }
          }
          sk4[c] = s * 25 / n; bl4[c] = l * 25 / n; ao4[c] = d.glow ? 1 : AO[ao];
        }
        const st = ao4[0] + ao4[2] < ao4[1] + ao4[3] ? 1 : 0;
        for (let q = 0; q < 4; q++) {
          const c = (q + st) & 3, cu = c === 1 || c === 2 ? 1 : 0, cv = c > 1 ? 1 : 0;
          const px = f.o[0] + f.u[0] * cu + f.v[0] * cv, py = f.o[1] + f.u[1] * cu + f.v[1] * cv, pz = f.o[2] + f.u[2] * cu + f.v[2] * cv;
          buf.v((x + px) * 16, y * 16 + py * hy, (z + pz) * 16, fl, cu * 16, k < 4 ? 16 - cv * hy : (1 - cv) * 16, d.t[f.t], 255 * f.s * ao4[c], sk4[c], bl4[c]);
        }
      }
    }
    return { solid: solidB.b.slice(0, solidB.n * 16), water: waterB.b.slice(0, waterB.n * 16) };
  };

  const G = { GEAR, CATS, cat, boxes, colBoxes, itemOf, oriented, CS, H, SEA, B, I, D, T, TX, RECIPES, TOOLS, BUILD, FOOD, World, rng, hash, h01, tree, solidH, key, L };
  glob.GemCore = G; if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
