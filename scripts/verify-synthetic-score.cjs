const fs = require('node:fs');

const file = process.argv[2];
if (!file) throw new Error('Usage: node scripts/verify-synthetic-score.cjs <fixture-predictions.json>');
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
const classes = ['healthy', 'water_stress'];
if (!Array.isArray(rows) || !rows.length || rows.some(row => !row.id || !classes.includes(row.truth) || !classes.includes(row.prediction))) {
  throw new Error('Expected synthetic rows containing id, truth and prediction.');
}
if (new Set(rows.map(row => row.id)).size !== rows.length) throw new Error('Duplicate prediction IDs.');

const confusion = Object.fromEntries(classes.map(truth => [truth, Object.fromEntries(classes.map(prediction => [prediction, 0]))]));
for (const row of rows) confusion[row.truth][row.prediction]++;
const ratio = (numerator, denominator) => denominator ? numerator / denominator : 0;
const perClass = classes.map(label => {
  const truePositive = confusion[label][label];
  const falsePositive = classes.filter(other => other !== label).reduce((sum, other) => sum + confusion[other][label], 0);
  const falseNegative = classes.filter(other => other !== label).reduce((sum, other) => sum + confusion[label][other], 0);
  const precision = ratio(truePositive, truePositive + falsePositive);
  const recall = ratio(truePositive, truePositive + falseNegative);
  return { label, precision, recall, f1: ratio(2 * precision * recall, precision + recall) };
});
const correct = rows.filter(row => row.truth === row.prediction).length;
console.log(JSON.stringify({ n: rows.length, correct, accuracy: correct / rows.length, macroF1: perClass.reduce((sum, row) => sum + row.f1, 0) / perClass.length, confusion, perClass }, null, 2));
