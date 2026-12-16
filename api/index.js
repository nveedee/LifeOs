// Vercel-Funktion: alle /api/*-Anfragen landen hier (siehe vercel.json).
module.exports = require('../build/api.cjs').default;
