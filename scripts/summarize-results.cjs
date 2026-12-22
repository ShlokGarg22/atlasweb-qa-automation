const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const report = JSON.parse(fs.readFileSync(path.join(root, 'test-results', 'results.json'), 'utf8'));
const cases = [];
function collect(suite) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const result = test.results.at(-1);
      if (!result) continue;
      const attachment = result.attachments?.find(item => item.name === 'sanitized-observation');
      const observation = attachment?.body ? JSON.parse(Buffer.from(attachment.body, 'base64').toString('utf8')) : null;
      cases.push({
        test: spec.title,
        status: result.status,
        durationMs: result.duration,
        observation: observation ? {
          webgl: observation.state.webgl,
          signIn: observation.signIn,
          bodyCharacters: observation.state.bodyCharacters,
          prematureProtectedRequests: observation.requests.length,
          unauthorizedResponses: observation.unauthorized.length,
          errors: observation.errors,
        } : null,
      });
    }
  }
  for (const child of suite.suites ?? []) collect(child);
}
for (const suite of report.suites) collect(suite);
const summary = { recordedAt: report.stats.startTime, durationMs: report.stats.duration, expected: report.stats.expected, unexpected: report.stats.unexpected, skipped: report.stats.skipped, cases };
fs.writeFileSync(path.join(root, 'reports', 'local-results.json'), JSON.stringify(summary, null, 2) + '\n');
