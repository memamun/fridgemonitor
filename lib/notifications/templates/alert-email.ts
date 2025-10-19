import { AlertSeverity } from '@/lib/types/database';

export interface AlertEmailData {
  severity: AlertSeverity;
  alertTitle: string;
  alertMessage: string;
  fridgeName: string;
  fridgeLocation: string;
  currentTemperature: number;
  minTemperature: number;
  maxTemperature: number;
  alertTime: string;
  branchName: string;
  dashboardUrl: string;
  supportUrl: string;
}

export function generateAlertEmailTemplate(data: AlertEmailData): string {
  // Define colors based on severity
  const severityColors = {
    Critical: {
      alertColor: '#fef2f2',
      alertBorderColor: '#dc2626',
      alertTextColor: '#991b1b',
      temperatureColor: '#dc2626'
    },
    High: {
      alertColor: '#fff7ed',
      alertBorderColor: '#ea580c',
      alertTextColor: '#9a3412',
      temperatureColor: '#ea580c'
    },
    Medium: {
      alertColor: '#fffbeb',
      alertBorderColor: '#d97706',
      alertTextColor: '#92400e',
      temperatureColor: '#d97706'
    },
    Low: {
      alertColor: '#eff6ff',
      alertBorderColor: '#2563eb',
      alertTextColor: '#1e40af',
      temperatureColor: '#2563eb'
    }
  };

  const colors = severityColors[data.severity];

  // Enhanced beautiful HTML template
  const template = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Temperature Alert - Fridge Monitor</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        
        .email-wrapper {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
        }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px 32px;
            text-align: center;
            position: relative;
            overflow: hidden;
        }
        
        .header::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
            animation: float 6s ease-in-out infinite;
        }
        
        @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-20px) rotate(180deg); }
        }
        
        .logo {
            width: 60px;
            height: 60px;
            background: rgba(255, 255, 255, 0.25);
            border-radius: 16px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 20px;
            position: relative;
            z-index: 1;
            backdrop-filter: blur(10px);
            border: 2px solid rgba(255, 255, 255, 0.4);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        .logo svg {
            width: 32px;
            height: 32px;
            fill: white;
            filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
            stroke: white;
            stroke-width: 1;
        }
        
        .header h1 {
            font-size: 28px;
            font-weight: 700;
            margin: 0 0 8px 0;
            position: relative;
            z-index: 1;
            text-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .header p {
            font-size: 16px;
            opacity: 0.9;
            font-weight: 400;
            position: relative;
            z-index: 1;
        }
        
        .content {
            padding: 40px 32px;
        }
        
        .alert-card {
            background: ${colors.alertColor};
            border: 1px solid ${colors.alertBorderColor};
            border-radius: 16px;
            padding: 24px;
            margin: 32px 0;
            position: relative;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        
        .alert-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 4px;
            height: 100%;
            background: ${colors.alertBorderColor};
        }
        
        .alert-severity {
            display: inline-block;
            background: ${colors.alertBorderColor};
            color: white;
            padding: 8px 16px;
            border-radius: 25px;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 16px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .alert-title {
            font-size: 20px;
            font-weight: 600;
            margin: 0 0 12px 0;
            color: ${colors.alertTextColor};
        }
        
        .alert-message {
            font-size: 15px;
            margin: 0;
            color: ${colors.alertTextColor};
            opacity: 0.9;
            line-height: 1.5;
        }
        
        .details-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin: 32px 0;
        }
        
        .detail-item {
            background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
            padding: 20px;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
        }
        
        .detail-item::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 2px;
            background: linear-gradient(90deg, #667eea, #764ba2);
            transform: scaleX(0);
            transition: transform 0.3s ease;
        }
        
        .detail-item:hover::before {
            transform: scaleX(1);
        }
        
        .detail-item:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px -5px rgba(0, 0, 0, 0.1);
        }
        
        .detail-label {
            font-size: 11px;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 8px;
        }
        
        .detail-value {
            font-size: 15px;
            font-weight: 500;
            color: #1e293b;
        }
        
        .temperature-value {
            font-size: 24px;
            font-weight: 700;
            color: ${colors.temperatureColor};
            text-shadow: 0 1px 2px rgba(0,0,0,0.1);
        }
        
        .action-section {
            text-align: center;
            margin: 40px 0;
        }
        
        .action-button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #ffffff;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 12px;
            font-weight: 700;
            font-size: 16px;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
            position: relative;
            overflow: hidden;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
            border: 2px solid rgba(255, 255, 255, 0.2);
        }
        
        .action-button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
            transition: left 0.5s;
        }
        
        .action-button:hover::before {
            left: 100%;
        }
        
        .action-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(102, 126, 234, 0.6);
            color: #ffffff;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
            border-color: rgba(255, 255, 255, 0.4);
        }
        
        .recommendations {
            background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
            border: 1px solid #f59e0b;
            border-radius: 16px;
            padding: 24px;
            margin: 32px 0;
            position: relative;
            overflow: hidden;
        }
        
        .recommendations::before {
            content: '💡';
            position: absolute;
            top: 20px;
            right: 20px;
            font-size: 24px;
            opacity: 0.3;
        }
        
        .recommendations h3 {
            margin: 0 0 16px 0;
            color: #92400e;
            font-size: 16px;
            font-weight: 600;
        }
        
        .recommendations ul {
            margin: 0;
            padding-left: 20px;
            color: #92400e;
            font-size: 14px;
            line-height: 1.6;
        }
        
        .recommendations li {
            margin-bottom: 8px;
        }
        
        .footer {
            background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
            padding: 32px;
            text-align: center;
            border-top: 1px solid #e2e8f0;
        }
        
        .footer p {
            margin: 0 0 8px 0;
            font-size: 13px;
            color: #64748b;
        }
        
        .footer a {
            color: #667eea;
            text-decoration: none;
            font-weight: 500;
        }
        
        .footer a:hover {
            text-decoration: underline;
        }
        
        .divider {
            height: 1px;
            background: linear-gradient(90deg, transparent, #e2e8f0, transparent);
            margin: 32px 0;
        }
        
        @media (max-width: 600px) {
            body {
                padding: 10px;
            }
            
            .email-wrapper {
                border-radius: 16px;
            }
            
            .details-grid {
                grid-template-columns: 1fr;
                gap: 16px;
            }
            
            .content {
                padding: 32px 24px;
            }
            
            .header {
                padding: 32px 24px;
            }
            
            .header h1 {
                font-size: 24px;
            }
            
            .footer {
                padding: 24px;
            }
        }
        
        @media (prefers-reduced-motion: reduce) {
            .header::before,
            .action-button::before,
            .detail-item::before {
                animation: none;
                transition: none;
            }
            
            .detail-item:hover,
            .action-button:hover {
                transform: none;
            }
        }
    </style>
</head>
<body>
    <div class="email-wrapper">
        <div class="header">
            <div class="logo">
                <svg viewBox="0 0 24 24">
                    <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>
                </svg>
            </div>
            <h1>Temperature Alert</h1>
            <p>Fridge Monitor System</p>
        </div>
        
        <div class="content">
            <div class="alert-card">
                <div class="alert-severity">${data.severity}</div>
                <h2 class="alert-title">${data.alertTitle}</h2>
                <p class="alert-message">${data.alertMessage}</p>
            </div>
            
            <div class="details-grid">
                <div class="detail-item">
                    <div class="detail-label">Fridge Name</div>
                    <div class="detail-value">${data.fridgeName}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Location</div>
                    <div class="detail-value">${data.fridgeLocation}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Current Temperature</div>
                    <div class="detail-value temperature-value">${data.currentTemperature}°C</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Expected Range</div>
                    <div class="detail-value">${data.minTemperature}°C - ${data.maxTemperature}°C</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Alert Time</div>
                    <div class="detail-value">${data.alertTime}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Branch</div>
                    <div class="detail-value">${data.branchName}</div>
                </div>
            </div>
            
            <div class="action-section">
                <a href="${data.dashboardUrl}" class="action-button">View Dashboard</a>
            </div>
            
            <div class="divider"></div>
            
            <div class="recommendations">
                <h3>Recommended Actions</h3>
                <ul>
                    <li>Check fridge door seals and ensure proper closure</li>
                    <li>Verify temperature settings and thermostat functionality</li>
                    <li>Inspect for any mechanical issues or power problems</li>
                    <li>Contact maintenance if temperature doesn't normalize</li>
                </ul>
            </div>
        </div>
        
        <div class="footer">
            <p>This is an automated alert from your Fridge Monitor System.</p>
            <p>For support, contact your system administrator or visit <a href="${data.supportUrl}">our support page</a>.</p>
        </div>
    </div>
</body>
</html>
  `;

  return template;
}
