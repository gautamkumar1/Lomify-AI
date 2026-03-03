// lib/utils.js
export const tokenPercent = (used, total) => Math.min(Math.round((used / total) * 100), 100)
