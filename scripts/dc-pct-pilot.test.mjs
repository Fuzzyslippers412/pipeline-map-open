import assert from 'node:assert/strict';
import test from 'node:test';
import pilot from '../data/pilots/dc-patient-care-technician.json' with {type: 'json'};
import {GET} from '../src/pages/data/pilots/dc-patient-care-technician.json.js';

const routeIds = ['gw-health', 'udc'];
const rowIds = ['admission', 'credential', 'intake', 'pay', 'schedule'];
const statuses = new Set(['listed', 'dated', 'open', 'confirmed']);

function assertText(value, label) {
  assert.ok(typeof value === 'string' && value.trim(), `${label} must have text`);
}

function assertEvidence(record, label, sourceIds) {
  assertText(record.text, label);
  assert.equal(typeof record.question, 'string', `${label} must have a question field`);
  if (record.status === 'open') assertText(record.question, `${label} open question`);
  assert.ok(Array.isArray(record.sourceIds), `${label} must identify its sources`);
  if (record.status !== 'open') assert.ok(record.sourceIds.length, `${label} needs a source`);
  assert.equal(new Set(record.sourceIds).size, record.sourceIds.length, `${label} repeats a source`);
  for (const id of record.sourceIds) {
    assert.ok(sourceIds.has(id), `${label} references unknown source ${id}`);
  }
}

test('the DC patient care technician comparison uses distinct routes and citable records', () => {
  assert.match(pilot.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(pilot.routes.map(route => route.id).sort(), routeIds);
  for (const route of pilot.routes) {
    for (const field of ['title', 'type', 'summary', 'intakeStatus', 'sourceLinkLabel', 'email']) {
      assertText(route[field], `${route.id} ${field}`);
    }
  }

  const sourceIds = new Set(pilot.sources.map(source => source.id));
  assert.equal(sourceIds.size, pilot.sources.length, 'duplicate source IDs');
  for (const route of pilot.routes) {
    assert.ok(pilot.sources.some(source => source.id === route.contactSourceId && source.kind !== 'correspondence'), route.id);
  }
  for (const source of pilot.sources) {
    for (const field of ['id', 'title', 'publisher', 'recordDate', 'locator']) {
      assertText(source[field], `source ${source.id} ${field}`);
    }
    if (source.kind === 'correspondence') {
      assert.ok(!Object.hasOwn(source, 'url'), `${source.id} must not have a public URL`);
      continue;
    }
    const url = new URL(source.url);
    assert.equal(url.protocol, 'https:', source.id);
    assert.ok(!url.username && !url.password, source.id);
  }

  assert.deepEqual(pilot.rows.map(row => row.id).sort(), rowIds);
  for (const row of pilot.rows) {
    assertText(row.label, row.id);
    assert.deepEqual(Object.keys(row.cells).sort(), routeIds, row.id);
    for (const [routeId, cell] of Object.entries(row.cells)) {
      const label = `${row.id} for ${routeId}`;
      assert.ok(statuses.has(cell.status), `${label} needs an evidence status`);
      assertEvidence(cell, label, sourceIds);
    }
  }
  assertEvidence(pilot.shared, 'shared evidence', sourceIds);
});

test('the first-screen decisions have route labels and questions from their matching records', () => {
  for (const route of pilot.routes) {
    assertText(route.shortTitle, `${route.id} short title`);
    assertText(route.nextStepLabel, `${route.id} next step label`);
    for (const rowId of ['intake', 'pay', 'schedule']) {
      const cell = pilot.rows.find(row => row.id === rowId)?.cells[route.id];
      assertText(cell?.question, `${route.id} ${rowId} question`);
      assert.ok(cell.sourceIds.length, `${route.id} ${rowId} question needs a source record`);
    }
  }
});

test('the GW pay figure stays dated and the GW trainee intake remains open to verification', () => {
  assert.deepEqual(Object.fromEntries(pilot.rows.map(row => [row.id, row.cells['gw-health'].status])), {
    intake: 'open', pay: 'dated', schedule: 'dated', admission: 'open', credential: 'dated',
  });
  const pay = pilot.rows.find(row => row.id === 'pay').cells['gw-health'];
  const paySources = pilot.sources.filter(source => pay.sourceIds.includes(source.id));
  const years = paySources.flatMap(source => source.recordDate.match(/\b(?:19|20)\d{2}\b/g) ?? []);
  assert.ok(years.length, 'the GW pay claim needs a source dated to a specific year');
  assert.ok(years.some(year => pay.text.includes(year)), 'the GW pay claim must display the year');
});

test('UDC correspondence confirms the application date and tuition without confirming availability or clinical times', () => {
  assert.equal(pilot.version, 4);
  assert.equal(pilot.updatedOn, '2026-12-07');
  assert.equal(pilot.checkedOn, '2026-12-05');
  const reply = pilot.sources.find(source => source.id === 'udc-admissions-email');
  assert.equal(reply?.kind, 'correspondence');

  const getCell = id => pilot.rows.find(row => row.id === id).cells.udc;
  const intake = getCell('intake');
  assert.equal(intake.status, 'confirmed');
  assert.match(intake.text, /can apply on December 10/i);
  assert.match(intake.text, /seat availability[^.]*unconfirmed/i);
  for (const id of ['udc-intake', 'udc-registrar', reply.id]) assert.ok(intake.sourceIds.includes(id), id);

  const pay = getCell('pay');
  assert.match(pay.text, /no tuition/i);
  assert.match(pay.text, /out-of-pocket costs[^.]*vary by class/i);
  assert.match(pay.text, /PCT total[^.]*unconfirmed/i);
  assert.ok(pay.sourceIds.includes(reply.id));

  const schedule = getCell('schedule');
  assert.match(schedule.text, /lecture only.*catalog[^.]*110 clinical hours/is);
  assert.match(schedule.text, /clinical dates[^.]*unconfirmed/i);
  assert.match(schedule.question, /clinical calendar/i);
  for (const id of ['udc-registrar', 'udc-pct-catalog', reply.id]) assert.ok(schedule.sourceIds.includes(id), id);
});

test('starting points distinguish prior nurse aide experience from a cited CNA starter option', () => {
  const knownSources = new Set(pilot.sources.map(source => source.id));
  assert.deepEqual(pilot.startingPoints.map(point => point.id).sort(), ['experienced', 'new-to-healthcare']);
  for (const point of pilot.startingPoints) {
    for (const field of ['title', 'text', 'nextStep', 'actionLabel']) {
      assertText(point[field], `${point.id} ${field}`);
    }
    assert.ok(point.sourceIds.includes(point.actionSourceId), `${point.id} action needs its own citation`);
    for (const id of point.sourceIds) assert.ok(knownSources.has(id), `${point.id} unknown source ${id}`);
  }
  assert.equal(pilot.startingPoints.find(point => point.id === 'experienced').actionSourceId, 'dc-pct-trainees');
  const starter = pilot.startingPoints.find(point => point.id === 'new-to-healthcare');
  assert.equal(starter.actionSourceId, 'academy-cna');
  assert.ok(starter.sourceIds.includes('dc-cna-list-2025'), 'cite the approval record separately from the program page');
});

test('the credential and outcomes retain separate sources and distinct milestones', () => {
  const credential = pilot.rows.find(row => row.id === 'credential').cells.udc;
  assert.equal(credential.status, 'open');
  assert.ok(credential.sourceIds.includes('udc-pct-catalog-credential'));

  const {stages, byRoute} = pilot.outcomes;
  assert.deepEqual(stages.map(stage => stage.id), ['started', 'completed', 'dc-certified', 'paid-employment']);
  for (const stage of stages) assertText(stage.label, stage.id);
  assert.deepEqual(byRoute.map(outcome => outcome.routeId).sort(), routeIds);

  const knownSources = new Set(pilot.sources.map(source => source.id));
  for (const outcome of byRoute) {
    assertText(outcome.summary, `${outcome.routeId} outcome summary`);
    assert.ok(outcome.sourceIds.length, `${outcome.routeId} outcome needs a source`);
    for (const id of outcome.sourceIds) assert.ok(knownSources.has(id), `${outcome.routeId} unknown source ${id}`);
  }
});

test('the public DC pilot endpoint exports the reviewed dataset', async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json\b/);
  assert.deepEqual(await response.json(), pilot);
});
