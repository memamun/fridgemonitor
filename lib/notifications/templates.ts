/**
 * Email template functions for various notification types
 */

export interface AlertEmailData {
  fridgeName: string;
  location: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  recordedAt: string;
  alertLink: string;
  companyName?: string;
}

export interface MissedReadingEmailData {
  fridgeName: string;
  location: string;
  lastReadingTime: string;
  expectedTime: string;
  recordingLink: string;
  companyName?: string;
}

export interface DailySummaryEmailData {
  date: string;
  totalReadings: number;
  normalReadings: number;
  outOfRangeReadings: number;
  missedReadings: number;
  activeAlerts: number;
  complianceRate: number;
  dashboardLink: string;
  companyName?: string;
}

/**
 * Base email template wrapper
 */
function emailWrapper(content: string, companyName: string = 'Fridge Monitor'): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName} Alert</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f4f4f4;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #ffffff;
      padding: 30px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 30px 20px;
    }
    .alert-box {
      background: #fef2f2;
      border-left: 4px solid #ef4444;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .warning-box {
      background: #fffbeb;
      border-left: 4px solid #f59e0b;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .info-box {
      background: #eff6ff;
      border-left: 4px solid #3b82f6;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background: #667eea;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 500;
      margin: 10px 0;
    }
    .button:hover {
      background: #5568d3;
    }
    .footer {
      background: #f9fafb;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
      border-top: 1px solid #e5e7eb;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
      margin: 20px 0;
    }
    .stat-card {
      background: #f9fafb;
      padding: 15px;
      border-radius: 6px;
      text-align: center;
    }
    .stat-value {
      font-size: 24px;
      font-weight: 700;
      color: #111827;
      margin: 5px 0;
    }
    .stat-label {
      font-size: 12px;
      color: #6b7280;
      text-transform: uppercase;
    }
    @media only screen and (max-width: 600px) {
      .stats {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${companyName}</h1>
    </div>
    ${content}
    <div class="footer">
      <p>This is an automated notification from ${companyName}.</p>
      <p>If you wish to stop receiving these notifications, please update your preferences in the app.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Temperature threshold breach alert email
 */
export function temperatureAlertEmail(data: AlertEmailData): string {
  const isAbove = data.temperature > data.maxTemp;
  const content = `
    <div class="content">
      <h2 style="color: #dc2626; margin-top: 0;">🚨 Temperature Alert</h2>
      <p>A temperature reading outside the acceptable range has been recorded:</p>
      
      <div class="alert-box">
        <p style="margin: 0;"><strong>Fridge:</strong> ${data.fridgeName}</p>
        <p style="margin: 5px 0 0 0;"><strong>Location:</strong> ${data.location}</p>
      </div>

      <div class="stats">
        <div class="stat-card">
          <div class="stat-label">Current Temperature</div>
          <div class="stat-value" style="color: #dc2626;">${data.temperature}°C</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Acceptable Range</div>
          <div class="stat-value">${data.minTemp}°C - ${data.maxTemp}°C</div>
        </div>
      </div>

      <p style="margin-top: 20px;">
        <strong>Status:</strong> Temperature is ${isAbove ? 'above' : 'below'} the acceptable range by 
        <strong>${Math.abs(isAbove ? data.temperature - data.maxTemp : data.minTemp - data.temperature).toFixed(1)}°C</strong>
      </p>

      <p><strong>Recorded at:</strong> ${data.recordedAt}</p>

      <p style="margin-top: 25px;">
        <a href="${data.alertLink}" class="button">View Alert Details</a>
      </p>

      <p style="font-size: 14px; color: #6b7280; margin-top: 25px;">
        Please investigate this issue immediately to ensure food safety compliance.
      </p>
    </div>
  `;

  return emailWrapper(content, data.companyName);
}

/**
 * Missed reading notification email
 */
export function missedReadingEmail(data: MissedReadingEmailData): string {
  const content = `
    <div class="content">
      <h2 style="color: #f59e0b; margin-top: 0;">⚠️ Missed Temperature Reading</h2>
      <p>A required temperature reading has not been recorded:</p>
      
      <div class="warning-box">
        <p style="margin: 0;"><strong>Fridge:</strong> ${data.fridgeName}</p>
        <p style="margin: 5px 0 0 0;"><strong>Location:</strong> ${data.location}</p>
      </div>

      <div class="stats">
        <div class="stat-card">
          <div class="stat-label">Last Reading</div>
          <div class="stat-value" style="font-size: 14px;">${data.lastReadingTime}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Expected By</div>
          <div class="stat-value" style="font-size: 14px;">${data.expectedTime}</div>
        </div>
      </div>

      <p style="margin-top: 25px;">
        <a href="${data.recordingLink}" class="button">Record Temperature Now</a>
      </p>

      <p style="font-size: 14px; color: #6b7280; margin-top: 25px;">
        Regular temperature monitoring is required for compliance. Please record the temperature as soon as possible.
      </p>
    </div>
  `;

  return emailWrapper(content, data.companyName);
}

/**
 * Daily summary report email
 */
export function dailySummaryEmail(data: DailySummaryEmailData): string {
  const content = `
    <div class="content">
      <h2 style="color: #3b82f6; margin-top: 0;">📊 Daily Summary Report</h2>
      <p>Temperature monitoring summary for <strong>${data.date}</strong></p>
      
      <div class="stats">
        <div class="stat-card">
          <div class="stat-label">Total Readings</div>
          <div class="stat-value">${data.totalReadings}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Normal Readings</div>
          <div class="stat-value" style="color: #10b981;">${data.normalReadings}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Out of Range</div>
          <div class="stat-value" style="color: #dc2626;">${data.outOfRangeReadings}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Missed Readings</div>
          <div class="stat-value" style="color: #f59e0b;">${data.missedReadings}</div>
        </div>
      </div>

      <div class="info-box">
        <p style="margin: 0;"><strong>Compliance Rate:</strong> ${data.complianceRate}%</p>
        <p style="margin: 10px 0 0 0;"><strong>Active Alerts:</strong> ${data.activeAlerts}</p>
      </div>

      <p style="margin-top: 25px;">
        <a href="${data.dashboardLink}" class="button">View Full Dashboard</a>
      </p>

      ${data.complianceRate < 95 ? `
        <p style="font-size: 14px; color: #dc2626; margin-top: 25px;">
          ⚠️ <strong>Action Required:</strong> Compliance rate is below 95%. Please review missed readings and out-of-range alerts.
        </p>
      ` : ''}
    </div>
  `;

  return emailWrapper(content, data.companyName);
}

/**
 * User invitation email
 */
export function userInvitationEmail(
  inviteeEmail: string,
  inviterName: string,
  role: string,
  branchName: string,
  invitationLink: string,
  expiryDays: number = 7,
  companyName: string = 'Fridge Monitor'
): string {
  const content = `
    <div class="content">
      <h2 style="color: #3b82f6; margin-top: 0;">🎉 You've Been Invited!</h2>
      <p><strong>${inviterName}</strong> has invited you to join <strong>${companyName}</strong> as a <strong>${role}</strong> for <strong>${branchName}</strong>.</p>
      
      <div class="info-box">
        <p style="margin: 0;"><strong>Email:</strong> ${inviteeEmail}</p>
        <p style="margin: 5px 0 0 0;"><strong>Role:</strong> ${role}</p>
        <p style="margin: 5px 0 0 0;"><strong>Branch:</strong> ${branchName}</p>
      </div>

      <p style="margin-top: 25px;">Click the button below to accept your invitation and set up your account:</p>

      <p style="margin-top: 15px;">
        <a href="${invitationLink}" class="button">Accept Invitation</a>
      </p>

      <p style="font-size: 14px; color: #6b7280; margin-top: 25px;">
        This invitation will expire in <strong>${expiryDays} days</strong>. If you didn't expect this invitation, you can safely ignore this email.
      </p>
    </div>
  `;

  return emailWrapper(content, companyName);
}

/**
 * Password reset email
 */
export function passwordResetEmail(
  resetLink: string,
  companyName: string = 'Fridge Monitor'
): string {
  const content = `
    <div class="content">
      <h2 style="color: #3b82f6; margin-top: 0;">🔒 Password Reset Request</h2>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>

      <p style="margin-top: 25px;">
        <a href="${resetLink}" class="button">Reset Password</a>
      </p>

      <p style="font-size: 14px; color: #6b7280; margin-top: 25px;">
        This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
      </p>

      <p style="font-size: 14px; color: #6b7280; margin-top: 15px;">
        For security reasons, never share your password with anyone.
      </p>
    </div>
  `;

  return emailWrapper(content, companyName);
}


