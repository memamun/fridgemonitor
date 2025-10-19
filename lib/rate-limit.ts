/**
 * Rate limiting utilities for API endpoints
 * Implements in-memory rate limiting with configurable limits
 */

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string; // Custom error message
  skipSuccessfulRequests?: boolean; // Don't count successful requests
  skipFailedRequests?: boolean; // Don't count failed requests
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory store for rate limiting (in production, use Redis)
const rateLimitStore = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * Create a rate limiter function
 */
export function createRateLimiter(config: RateLimitConfig) {
  return async (identifier: string): Promise<{
    success: boolean;
    limit: number;
    remaining: number;
    resetTime: number;
    message?: string;
  }> => {
    const now = Date.now();
    const key = identifier;
    const windowStart = now - config.windowMs;
    
    // Get or create rate limit entry
    let entry = rateLimitStore.get(key);
    
    if (!entry || now > entry.resetTime) {
      // Create new entry or reset expired one
      entry = {
        count: 0,
        resetTime: now + config.windowMs,
      };
      rateLimitStore.set(key, entry);
    }
    
    // Increment request count
    entry.count++;
    
    const remaining = Math.max(0, config.maxRequests - entry.count);
    const success = entry.count <= config.maxRequests;
    
    return {
      success,
      limit: config.maxRequests,
      remaining,
      resetTime: entry.resetTime,
      message: success ? undefined : (config.message || 'Too many requests'),
    };
  };
}

/**
 * Rate limiting middleware for Next.js API routes
 */
export function withRateLimit(
  config: RateLimitConfig,
  getIdentifier: (request: NextRequest) => string = (req) => {
    // Default: use IP address + user agent
    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0] : req.ip || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';
    return `${ip}:${userAgent}`;
  }
) {
  const rateLimiter = createRateLimiter(config);
  
  return async (request: NextRequest) => {
    const identifier = getIdentifier(request);
    const result = await rateLimiter(identifier);
    
    if (!result.success) {
      return new Response(
        JSON.stringify({
          error: result.message,
          limit: result.limit,
          remaining: result.remaining,
          resetTime: new Date(result.resetTime).toISOString(),
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': result.limit.toString(),
            'X-RateLimit-Remaining': result.remaining.toString(),
            'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
            'Retry-After': Math.ceil((result.resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }
    
    return null; // No rate limit exceeded
  };
}

/**
 * Predefined rate limiters for common use cases
 */
export const rateLimiters = {
  // Strict rate limiting for authentication endpoints
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 attempts per 15 minutes
    message: 'Too many authentication attempts. Please try again later.',
  }),
  
  // Moderate rate limiting for temperature readings
  temperatureReadings: createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10, // 10 readings per minute
    message: 'Too many temperature readings. Please slow down.',
  }),
  
  // Lenient rate limiting for general API calls
  general: createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60, // 60 requests per minute
    message: 'Too many requests. Please slow down.',
  }),
  
  // Very strict rate limiting for email sending
  email: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 10, // 10 emails per hour
    message: 'Email rate limit exceeded. Please try again later.',
  }),
  
  // Rate limiting for user management operations
  userManagement: createRateLimiter({
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 5, // 5 operations per 5 minutes
    message: 'Too many user management operations. Please slow down.',
  }),
};

/**
 * Get user-based identifier for rate limiting
 */
export function getUserIdentifier(request: NextRequest, userId?: string): string {
  if (userId) {
    return `user:${userId}`;
  }
  
  // Fallback to IP-based identification
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : request.ip || 'unknown';
  return `ip:${ip}`;
}

/**
 * Get fridge-based identifier for rate limiting
 */
export function getFridgeIdentifier(fridgeId: string, userId?: string): string {
  if (userId) {
    return `fridge:${fridgeId}:user:${userId}`;
  }
  return `fridge:${fridgeId}`;
}
