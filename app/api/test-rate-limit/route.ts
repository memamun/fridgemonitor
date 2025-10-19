import { NextRequest, NextResponse } from 'next/server';
import { rateLimiters, getUserIdentifier } from '@/lib/rate-limit';

/**
 * Test endpoint to verify rate limiting is working
 * GET /api/test-rate-limit
 */
export async function GET(request: NextRequest) {
  try {
    const userIdentifier = getUserIdentifier(request);
    const rateLimitResult = await rateLimiters.general(userIdentifier);
    
    return NextResponse.json({
      success: true,
      message: 'Rate limit test successful',
      rateLimit: {
        success: rateLimitResult.success,
        limit: rateLimitResult.limit,
        remaining: rateLimitResult.remaining,
        resetTime: new Date(rateLimitResult.resetTime).toISOString(),
      },
      identifier: userIdentifier,
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'X-RateLimit-Limit': rateLimitResult.limit.toString(),
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Rate limit test failed', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * Test endpoint with strict rate limiting
 * POST /api/test-rate-limit
 */
export async function POST(request: NextRequest) {
  try {
    const userIdentifier = getUserIdentifier(request);
    const rateLimitResult = await rateLimiters.auth(userIdentifier);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          error: rateLimitResult.message,
          limit: rateLimitResult.limit,
          remaining: rateLimitResult.remaining,
          resetTime: new Date(rateLimitResult.resetTime).toISOString(),
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
            'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Strict rate limit test successful',
      rateLimit: {
        success: rateLimitResult.success,
        limit: rateLimitResult.limit,
        remaining: rateLimitResult.remaining,
        resetTime: new Date(rateLimitResult.resetTime).toISOString(),
      },
      identifier: userIdentifier,
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'X-RateLimit-Limit': rateLimitResult.limit.toString(),
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Strict rate limit test failed', details: error.message },
      { status: 500 }
    );
  }
}
