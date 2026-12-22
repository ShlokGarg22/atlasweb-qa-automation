// Independent check of recorded AtlasWeb answers against published city coordinates.
// The coordinates are from GeoNames' India city list and Shimla record (links below).
const fs = require('node:fs');
const path = require('node:path');

const coordinates = {
  Delhi: [28.652, 77.231], Mumbai: [19.073, 72.883], Chennai: [13.088, 80.278],
  Kolkata: [22.563, 88.363], Jaipur: [26.920, 75.788], Shimla: [31.10442, 77.16662],
};
const radians = degrees => degrees * Math.PI / 180;
const [latitude1, longitude1] = coordinates.Delhi.map(radians);
const [latitude2, longitude2] = coordinates.Mumbai.map(radians);
const longitudeDifference = longitude2 - longitude1;
const haversine = Math.sin((latitude2 - latitude1) / 2) ** 2
  + Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(longitudeDifference / 2) ** 2;
const distanceKm = 2 * 6371 * Math.asin(Math.sqrt(haversine));
const bearing = (Math.atan2(Math.sin(longitudeDifference) * Math.cos(latitude2),
  Math.cos(latitude1) * Math.sin(latitude2) - Math.sin(latitude1) * Math.cos(latitude2) * Math.cos(longitudeDifference)) * 180 / Math.PI + 360) % 360;
const round = value => Number(value.toFixed(2));
const result = {
  methodology: 'Haversine distance on a sphere (mean radius 6371 km) and initial great-circle bearing; sampled city centers, not road route distance.',
  sources: ['https://www.geonames.org/IN/largest-cities-in-india.html', 'https://www.geonames.org/1256237/shimla.html'],
  coordinates,
  checks: {
    G08: { north: coordinates.Delhi[0] > coordinates.Mumbai[0] ? 'Delhi' : 'Mumbai', capturedAnswer: 'Delhi' },
    G09: { fartherEast: coordinates.Kolkata[1] > coordinates.Jaipur[1] ? 'Kolkata' : 'Jaipur', capturedAnswer: 'Timed out' },
    G10: { distanceKm: round(distanceKm), bearingDegrees: round(bearing), answerKm: 1150, answerBearingDegrees: 210, absoluteErrorKm: round(Math.abs(distanceKm - 1150)), percentError: round(Math.abs(distanceKm - 1150) / distanceKm * 100), bearingErrorDegrees: round(Math.abs(bearing - 210)) },
    G11: { closerToEquator: Math.abs(coordinates.Chennai[0]) < Math.abs(coordinates.Shimla[0]) ? 'Chennai' : 'Shimla', capturedAnswer: 'Chennai' },
    G19: { north: coordinates.Delhi[0] > coordinates.Chennai[0] ? 'Delhi' : 'Chennai', capturedAnswer: 'Delhi' },
  },
};
const output = path.resolve(__dirname, '..', 'diagnostics', 'extended');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'geospatial-calculation.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
