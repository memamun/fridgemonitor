import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sendTemperatureAlert } from '@/lib/notifications/send';
import { sendAlertEmail } from '@/lib/notifications/email';
import { formatDateTime } from '@/lib/utils/format';
import { rateLimiters, getUserIdentifier, getFridgeIdentifier } from '@/lib/rate-limit';
import { getAllowedEmailRecipients } from '@/lib/notifications/email-config';

/**
 * API endpoint to record temperature readings
 * POST /api/temperature-readings
 * 
 * This handles:
 * 1. Recording the temperature in the database
 * 2. Checking if temperature is out of range
 * 3. Creating alerts for out-of-range temperatures
 * 4. Sending notifications to managers
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();

    // Check authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Apply rate limiting
    const userIdentifier = getUserIdentifier(request, session.user.id);
    const rateLimitResult = await rateLimiters.temperatureReadings(userIdentifier);
    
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

    const body = await request.json();
    const { fridge_id, temperature, notes } = body;

    // Validate input
    if (!fridge_id || temperature === undefined || temperature === null) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get user profile
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('organization_id, branch_id, email, full_name')
      .eq('id', session.user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    if (!profile.branch_id) {
      return NextResponse.json({ error: 'User must be assigned to a branch to record temperature readings' }, { status: 400 });
    }

    // Get fridge details
    const { data: fridge, error: fridgeError } = await supabase
      .from('fridges')
      .select('id, name, location, type, min_temp, max_temp, branch_id, organization_id')
      .eq('id', fridge_id)
      .single();

    if (fridgeError || !fridge) {
      return NextResponse.json({ error: 'Fridge not found' }, { status: 404 });
    }

    // Insert temperature reading
    const { data: reading, error: readingError } = await supabase
      .from('temperature_readings')
      .insert({
        fridge_id,
        temperature: parseFloat(temperature),
        notes: notes || null,
        organization_id: profile.organization_id,
        branch_id: profile.branch_id,
        user_id: session.user.id,
      })
      .select()
      .single();

    if (readingError) {
      console.error('Error inserting temperature reading:', readingError);
      return NextResponse.json({ error: readingError.message }, { status: 500 });
    }

    // Check if temperature is out of range
    const isOutOfRange =
      temperature < fridge.min_temp || temperature > fridge.max_temp;

    console.log('Temperature check:', {
      temperature,
      min_temp: fridge.min_temp,
      max_temp: fridge.max_temp,
      isOutOfRange
    });

    let alertCreated = false;
    let alertId: string | null = null;

    if (isOutOfRange) {
      // Create alert
      const alertMessage = `${fridge.name} temperature is ${temperature}°C (${
        temperature > fridge.max_temp ? 'above maximum' : 'below minimum'
      } of ${fridge.min_temp}°C to ${fridge.max_temp}°C)`;

      const { data: alert, error: alertError } = await supabase
        .from('alerts')
        .insert({
          fridge_id: fridge.id,
          alert_type: temperature > fridge.max_temp ? 'temperature_high' : 'temperature_low',
          severity: 'High',
          message: alertMessage,
          status: 'Active',
          organization_id: fridge.organization_id,
          branch_id: fridge.branch_id,
          metadata: {
            temperature,
            min_temp: fridge.min_temp,
            max_temp: fridge.max_temp,
            reading_id: reading.id,
          },
        })
        .select()
        .single();

      if (!alertError && alert) {
        alertCreated = true;
        alertId = alert.id;

        // Get branch and organization details for email
        const { data: branch } = await supabase
          .from('branches')
          .select('name')
          .eq('id', fridge.branch_id)
          .single();

        // Send notifications to branch managers and HQ admins
        const { data: managers } = await supabase
          .from('user_profiles')
          .select('id, email, role')
          .eq('branch_id', fridge.branch_id)
          .in('role', ['branch_manager', 'hq_admin']);

        console.log('Managers found:', {
          branch_id: fridge.branch_id,
          managers: managers,
          managerCount: managers?.length || 0
        });

        if (managers && managers.length > 0) {
          // Prepare alert email data
          const alertEmailData = {
            severity: 'High' as const,
            alertTitle: `Temperature Alert: ${fridge.name}`,
            alertMessage: alertMessage,
            fridgeName: fridge.name,
            fridgeLocation: fridge.location,
            currentTemperature: temperature,
            minTemperature: fridge.min_temp,
            maxTemperature: fridge.max_temp,
            alertTime: formatDateTime(new Date(reading.recorded_at)),
            branchName: branch?.name || 'Unknown Branch',
            dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            supportUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/support`,
          };

          // Send beautiful alert emails - only to allowed recipients
          const recipientEmails = getAllowedEmailRecipients();
          console.log('Email recipients (filtered):', recipientEmails);
          
          console.log('Sending alert emails...');
          sendAlertEmail(alertEmailData, recipientEmails)
            .then((results) => {
              const successCount = results.filter(r => r.success).length;
              console.log(`Alert emails sent: ${successCount}/${results.length} successful`);
              console.log('Email results:', results);
            })
            .catch((error) => console.error('Error sending alert emails:', error));

          // Also send legacy notifications (for backward compatibility)
          Promise.all(
            managers.map((manager) =>
              sendTemperatureAlert({
                userId: manager.id,
                userEmail: manager.email,
                fridgeName: fridge.name,
                location: fridge.location,
                temperature,
                minTemp: fridge.min_temp,
                maxTemp: fridge.max_temp,
                recordedAt: new Date(reading.recorded_at),
                alertId: alert.id,
              })
            )
          ).catch((error) => console.error('Error sending legacy notifications:', error));
        }
      } else {
        console.log('Alert creation failed:', alertError);
      }
    } else {
      console.log('Temperature is within range, no alert needed');
    }

    return NextResponse.json({
      success: true,
      reading: {
        id: reading.id,
        temperature: reading.temperature,
        recorded_at: reading.recorded_at,
      },
      isOutOfRange,
      alertCreated,
      alertId,
      message: isOutOfRange
        ? 'Temperature recorded. Alert created due to out-of-range reading.'
        : 'Temperature recorded successfully.',
    });
  } catch (error: any) {
    console.error('Error recording temperature:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to retrieve temperature readings
 * GET /api/temperature-readings?fridge_id=xxx&limit=10
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();

    // Check authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Apply rate limiting for GET requests
    const userIdentifier = getUserIdentifier(request, session.user.id);
    const rateLimitResult = await rateLimiters.general(userIdentifier);
    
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

    const searchParams = request.nextUrl.searchParams;
    const fridgeId = searchParams.get('fridge_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    let query = supabase
      .from('temperature_readings')
      .select('*, fridge:fridges(name, location, type, min_temp, max_temp)')
      .order('recorded_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (fridgeId) {
      query = query.eq('fridge_id', fridgeId);
    }

    const { data: readings, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      readings: readings || [],
      count: readings?.length || 0,
    });
  } catch (error: any) {
    console.error('Error fetching temperature readings:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}


