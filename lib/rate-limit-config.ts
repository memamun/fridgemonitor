/**
 * Rate limiting configuration for different endpoints
 * Centralized configuration for easy management
 */

export const RATE_LIMIT_CONFIG = {
  // Authentication endpoints (login, password reset, etc.)
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 attempts per 15 minutes
    message: 'Too many authentication attempts. Please try again later.',
  },
  
  // Temperature readings (POST requests)
  temperatureReadings: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10, // 10 readings per minute
    message: 'Too many temperature readings. Please slow down.',
  },
  
  // General API calls (GET requests, etc.)
  general: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60, // 60 requests per minute
    message: 'Too many requests. Please slow down.',
  },
  
  // Email sending (test emails, notifications)
  email: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 10, // 10 emails per hour
    message: 'Email rate limit exceeded. Please try again later.',
  },
  
  // User management operations (create, update, delete users)
  userManagement: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 5, // 5 operations per 5 minutes
    message: 'Too many user management operations. Please slow down.',
  },
  
  // Fridge management operations
  fridgeManagement: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 10, // 10 operations per 5 minutes
    message: 'Too many fridge management operations. Please slow down.',
  },
  
  // Report generation
  reports: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 5, // 5 reports per 5 minutes
    message: 'Too many report requests. Please slow down.',
  },
  
  // Alert management
  alerts: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 20, // 20 alert operations per minute
    message: 'Too many alert operations. Please slow down.',
  },
} as const;

/**
 * Get rate limit configuration for a specific endpoint type
 */
export function getRateLimitConfig(type: keyof typeof RATE_LIMIT_CONFIG) {
  return RATE_LIMIT_CONFIG[type];
}

/**
 * Check if rate limiting should be applied to a specific path
 */
export function shouldApplyRateLimit(pathname: string): boolean {
  // Skip rate limiting for certain paths
  const skipPaths = [
    '/api/health',
    '/api/status',
    '/api/cron/', // Cron jobs have their own authentication
  ];
  
  return !skipPaths.some(path => pathname.startsWith(path));
}

/**
 * Get the appropriate rate limit type for a given path
 */
export function getRateLimitType(pathname: string): keyof typeof RATE_LIMIT_CONFIG {
  if (pathname.includes('/auth/') || pathname.includes('/login') || pathname.includes('/reset-password')) {
    return 'auth';
  }
  
  if (pathname.includes('/temperature-readings') && pathname.includes('POST')) {
    return 'temperatureReadings';
  }
  
  if (pathname.includes('/admin/users') || pathname.includes('/admin/')) {
    return 'userManagement';
  }
  
  if (pathname.includes('/fridges') && (pathname.includes('POST') || pathname.includes('PUT') || pathname.includes('DELETE'))) {
    return 'fridgeManagement';
  }
  
  if (pathname.includes('/reports') || pathname.includes('/export')) {
    return 'reports';
  }
  
  if (pathname.includes('/alerts')) {
    return 'alerts';
  }
  
  if (pathname.includes('/test-alert-email') || pathname.includes('/notifications/send')) {
    return 'email';
  }
  
  return 'general';
}
