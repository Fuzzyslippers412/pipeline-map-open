// Reader-facing summaries for the DC patient care technician guide.
// The reviewed records stay in data/pilots/dc-patient-care-technician.json;
// every summary here names the row whose cells carry its figures and sources.

const DC_TIME_ZONE = 'America/New_York';

export const applicationWindow = {
  routeId: 'udc',
  date: '2026-12-10',
  label: 'December 10, 2026',
  // First instant of December 11 in Washington, DC (Eastern Standard Time, UTC−5).
  closesAt: Date.UTC(2026, 11, 11, 5),
};

export function dateInDC(instant) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(instant));
  const part = type => parts.find(item => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function applicationWindowState(now = Date.now()) {
  return Number(now) >= applicationWindow.closesAt ? 'past' : 'open';
}

export const routeActions = {
  udc: {
    label: 'How to apply',
    heading: 'How to apply to UDC',
    status: {
      open: 'Apply on December 10, 2026. PCT seat availability is unconfirmed.',
      past: 'The December 10, 2026 application day has passed.',
    },
    pastNote: 'UDC described December 10, 2026 as the final Spring 2027 application opportunity. Call Workforce Development to ask whether another date is planned.',
    recordLabel: 'Dated record: December 10, 2026 application day',
  },
  'gw-health': {
    label: 'Ask the Academy',
    heading: 'Ask the Academy about GW Health',
    status: {
      open: 'Current intake is unverified. The 2024 record describes paid training.',
      past: 'Current intake is unverified. The 2024 record describes paid training.',
    },
  },
};

export const startingPointSummaries = {
  experienced: {
    heading: 'Already a nurse aide?',
    short: 'DC’s trainee rule asks for nurse aide certification and at least one year of documented nursing-related work. Gather proof of both.',
    detailsLabel: 'What to gather',
  },
  'new-to-healthcare': {
    heading: 'New to healthcare?',
    short: 'Start with certified nurse aide (CNA) training. Academy of Hope advertises no-cost CNA training for DC residents, with limited Winter 2027 space when checked December 5, 2026.',
    detailsLabel: 'Program hours and what to ask',
  },
};

export const questions = [
  {
    id: 'q-cost',
    title: 'What does it cost?',
    rows: ['pay'],
    detailsLabel: 'Exact figures, dates, and sources for cost and pay',
    answers: {
      udc: [
        {lead: '$0 tuition', text: 'Confirmed by UDC Admissions on December 7, 2026.'},
        {lead: 'Healthcare costs unknown', text: 'They vary by class, and the PCT total is unconfirmed.'},
      ],
      'gw-health': [
        {lead: 'Current pay unverified', text: 'Ask for today’s rate and which hours are paid.'},
        {lead: '2024 record', text: 'The fall 2024 launch listing described paid training.'},
      ],
    },
  },
  {
    id: 'q-schedule',
    title: 'When would I train?',
    rows: ['schedule'],
    detailsLabel: 'Exact dates, hours, and sources for the schedule',
    answers: {
      udc: [
        {lead: 'Evening lectures, four days a week', text: 'January to April 2027, in the registrar listing checked December 5, 2026.'},
        {lead: 'Clinical dates unconfirmed', text: 'Ask for the Spring 2027 clinical calendar.'},
      ],
      'gw-health': [
        {lead: 'Current schedule unconfirmed', text: 'Ask for the next start date and shift pattern.'},
        {lead: '2024 record', text: 'On-the-job training with online modules, up to full-time hours for up to six months.'},
      ],
    },
  },
  {
    id: 'q-eligibility',
    title: 'Am I eligible?',
    rows: ['admission'],
    showBoard: true,
    detailsLabel: 'Full requirements, the District rule, and sources',
    answers: {
      udc: [
        {lead: 'DC residents', text: 'An undated UDC flyer also lists an information session, assessments, and background, drug, and medical clearances.'},
      ],
      'gw-health': [
        {lead: 'Requirements not published', text: 'The record does not say whether outside applicants can apply.'},
      ],
    },
    sharedAnswer: {lead: 'Both routes', text: 'DC’s trainee rule lists nurse aide certification and at least one year of documented nursing-related work. The regulation PDF was updated September 10, 2021.'},
  },
];
