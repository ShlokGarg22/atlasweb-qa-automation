const fs = require('node:fs');
const path = require('node:path');

const directory = path.resolve(__dirname, '..', 'diagnostics', 'extended');
const source = process.argv[2] || path.join(directory, 'atlas-delhi-pm25-daily.csv');
const lines = fs.readFileSync(source, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
const headers = lines.shift().split(',');
const required = ['day', 'model', 'inputs', 'lead_hours', 'n', 'mae', 'rmse', 'bias', 'mae_nothing_changes', 'aqi_band_hit_pct', 'range_coverage_pct'];
if (!required.every(key => headers.includes(key))) throw new Error('Unexpected accuracy export schema.');
// Atlas exports plain comma-separated dates, names, lead bands and numeric fields.
const rows = lines.map(line => {
  const fields = line.split(',');
  if (fields.length !== headers.length) throw new Error('Unexpected comma or missing field in daily export.');
  return Object.fromEntries(headers.map((header, index) => [header, fields[index]]));
});
const round = value => Number(value.toFixed(4));
function weighted(rows, key, square = false) {
  const valid = rows.filter(row => row[key] !== '' && row[key] !== 'null');
  if (!valid.length) return null;
  const count = valid.reduce((sum, row) => sum + Number(row.n), 0);
  const total = valid.reduce((sum, row) => sum + Number(row.n) * (square ? Number(row[key]) ** 2 : Number(row[key])), 0);
  return square ? Math.sqrt(total / count) : total / count;
}
const modelNames = [...new Set(rows.map(row => row.model))];
const model = Object.fromEntries(modelNames.map(name => {
  const group = rows.filter(row => row.model === name);
  return [name, {
    n: group.reduce((sum, row) => sum + Number(row.n), 0),
    mae: round(weighted(group, 'mae')),
    rmse: round(weighted(group, 'rmse', true)),
    bias: round(weighted(group, 'bias')),
    persistenceMae: round(weighted(group, 'mae_nothing_changes')),
    aqiHitPct: round(weighted(group, 'aqi_band_hit_pct')),
    coveragePct: weighted(group, 'range_coverage_pct') === null ? null : round(weighted(group, 'range_coverage_pct')),
  }];
}));
const atlas = model['atlas-100m'];
const cams = model.cams;
const atlasRows = rows.filter(row => row.model === 'atlas-100m');
const dates = [...new Set(rows.map(row => row.day))].sort();
const result = {
  source: 'https://atlaswebapp.paradoxailab.com/accuracy/?days=30&city=delhi&var=pm25',
  methodology: 'Weighted aggregate of published daily summaries using n; RMSE is square root of weighted squared daily RMSE.',
  rows: rows.length, distinctDates: dates.length, firstDay: dates[0], lastDay: dates.at(-1), model,
  atlasSkillVsCamsPct: round(100 * (1 - atlas.mae / cams.mae)),
  atlasSkillVsPersistencePct: round(100 * (1 - atlas.mae / atlas.persistenceMae)),
  atlasLeadBands: ['1-6', '7-12', '13-24'].map(lead => {
    const group = atlasRows.filter(row => row.lead_hours === lead);
    return { lead, count: group.reduce((sum, row) => sum + Number(row.n), 0), mae: round(weighted(group, 'mae')) };
  }),
  caveat: 'Atlas and CAMS counts differ. Aggregated rows do not establish a paired station/hour/lead comparison or independently validate underlying observations.',
};
fs.mkdirSync(directory, { recursive: true });
fs.writeFileSync(path.join(directory, 'forecast-accuracy-recomputed.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
