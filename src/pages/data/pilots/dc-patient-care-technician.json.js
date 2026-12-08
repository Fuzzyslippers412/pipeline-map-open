import comparison from '../../../../data/pilots/dc-patient-care-technician.json' with { type: 'json' };

export function GET() {
  return Response.json(comparison);
}
