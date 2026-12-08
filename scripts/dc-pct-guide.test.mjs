import assert from 'node:assert/strict';
import test from 'node:test';
import pilot from '../data/pilots/dc-patient-care-technician.json' with {type: 'json'};
import {
  applicationWindow, applicationWindowState, dateInDC, questions, routeActions, startingPointSummaries,
} from '../src/lib/dc-pct-guide.js';

const routeIds = pilot.routes.map(route => route.id);
const rowIds = new Set(pilot.rows.map(row => row.id));
const answerText = (question, routeId) => question.answers[routeId].map(answer => `${answer.lead} ${answer.text}`).join(' ');

test('the UDC application day turns past when December 10, 2026 ends in Washington, DC', () => {
  const {closesAt, date} = applicationWindow;
  assert.equal(dateInDC(closesAt - 1), date);
  assert.equal(dateInDC(closesAt), '2026-12-11');
  assert.equal(applicationWindowState(closesAt - 1), 'open');
  assert.equal(applicationWindowState(closesAt), 'past');
  assert.equal(applicationWindowState(Date.UTC(2026, 11, 11, 2)), 'open', 'December 11 in UTC is still December 10 in DC');
  assert.equal(applicationWindowState(new Date('2026-12-07T12:00:00-05:00')), 'open');
});

test('each route has one action and a dated status for both window states', () => {
  assert.deepEqual(Object.keys(routeActions).sort(), [...routeIds].sort());
  assert.equal(routeActions.udc.label, 'How to apply');
  assert.equal(routeActions['gw-health'].label, 'Ask the Academy');
  assert.match(routeActions.udc.status.open, /December 10, 2026/);
  assert.match(routeActions.udc.status.open, /unconfirmed/);
  assert.match(routeActions.udc.status.past, /December 10, 2026[^.]*passed/);
  assert.match(routeActions.udc.recordLabel, /December 10, 2026/);
  assert.match(routeActions['gw-health'].status.open, /unverified/);
  assert.match(routeActions['gw-health'].status.open, /2024/);
});

test('short answers cover cost, schedule, and eligibility for both routes and point to reviewed rows', () => {
  assert.deepEqual(questions.map(question => question.id), ['q-cost', 'q-schedule', 'q-eligibility']);
  for (const question of questions) {
    assert.ok(question.rows.length, question.id);
    for (const rowId of question.rows) assert.ok(rowIds.has(rowId), `${question.id} references unknown row ${rowId}`);
    assert.deepEqual(Object.keys(question.answers).sort(), [...routeIds].sort(), question.id);
    for (const routeId of routeIds) {
      for (const answer of question.answers[routeId]) {
        assert.ok(answer.lead.trim() && answer.text.trim(), `${question.id} ${routeId}`);
      }
    }
  }
});

test('the cost summary separates $0 tuition from unknown healthcare costs and 2024 pay from current pay', () => {
  const cost = questions.find(question => question.id === 'q-cost');
  const [tuition, healthcare] = cost.answers.udc;
  assert.match(tuition.lead, /\$0 tuition/);
  assert.match(tuition.text, /December 7, 2026/);
  assert.match(healthcare.lead, /healthcare costs unknown/i);
  assert.doesNotMatch(answerText(cost, 'udc'), /\bfree\b|no cost/i);

  const [current, dated] = cost.answers['gw-health'];
  assert.match(current.lead, /current pay unverified/i);
  assert.match(dated.lead, /2024/);
  assert.doesNotMatch(current.text, /\$\d/);
  const record = pilot.rows.find(row => row.id === 'pay').cells['gw-health'];
  assert.match(record.text, /\$17\.50–\$21\.42/, 'the exact 2024 figure stays in the reviewed record');
});

test('starting points keep the reader-facing headings tied to the reviewed records', () => {
  assert.deepEqual(Object.keys(startingPointSummaries).sort(), pilot.startingPoints.map(point => point.id).sort());
  assert.equal(startingPointSummaries.experienced.heading, 'Already a nurse aide?');
  assert.equal(startingPointSummaries['new-to-healthcare'].heading, 'New to healthcare?');
  assert.match(startingPointSummaries['new-to-healthcare'].short, /checked December 5, 2026/);
});
