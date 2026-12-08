import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const referralCode = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6,20}$/.test(referralCode)) {
    return NextResponse.redirect(new URL('/plans?referral=invalid', request.url));
  }
  return NextResponse.redirect(new URL(`/plans?ref=${encodeURIComponent(referralCode)}`, request.url));
}
