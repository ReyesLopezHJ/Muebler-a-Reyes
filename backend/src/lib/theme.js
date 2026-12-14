const db = require('../db');

const DEFAULT_COLORS = Object.freeze({
  carbon: '#292722',
  nogal: '#69452F',
  bosque: '#35483B',
  marfil: '#E8DDC9',
  arena: '#B89B70',
});

let cachedColors = null;

function loadColorsFromDb() {
  try {
    const rows = db
      .prepare(
        "SELECT token, value FROM design_tokens WHERE category = 'color' ORDER BY sort_order, token"
      )
      .all();

    if (rows.length === 0) return { ...DEFAULT_COLORS };

    const colors = { ...DEFAULT_COLORS };
    for (const row of rows) colors[row.token] = row.value;
    return colors;
  } catch (err) {
    console.error('No se pudo leer la paleta; se usan valores por defecto:', err.message);
    return { ...DEFAULT_COLORS };
  }
}

function getThemeColors() {
  if (cachedColors === null) cachedColors = loadColorsFromDb();
  return cachedColors;
}

function clearThemeCache() {
  cachedColors = null;
}

module.exports = { getThemeColors, clearThemeCache, DEFAULT_COLORS };
