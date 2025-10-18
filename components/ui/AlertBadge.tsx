import { AlertSeverity } from '@/lib/types/database';

interface AlertBadgeProps {
  severity: AlertSeverity;
  className?: string;
}

export default function AlertBadge({ severity, className = '' }: AlertBadgeProps) {
  const styles = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    High: 'bg-orange-100 text-orange-800 border-orange-200',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[severity]} ${className}`}>
      {severity}
    </span>
  );
}
