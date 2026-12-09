import { NextResponse, type NextRequest } from 'next/server';

export function GET(request: NextRequest) {
  const country = request.geo?.country ?? request.headers.get('x-vercel-ip-country');
  return NextResponse.json(
    { country: country && /^[A-Z]{2}$/.test(country) ? country : null },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
