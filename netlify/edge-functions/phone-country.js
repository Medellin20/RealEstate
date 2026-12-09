export default function phoneCountry(_request, context) {
  return Response.json(
    { country: context.geo?.country?.code ?? null },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const config = { path: '/api/phone-country' };
