import { forwardRef } from 'react';
import { Calendar } from 'lucide-react';

export interface DatePickerProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className = '', ...props }, ref) => {
    return (
      <div className="relative">
        <input
          type="date"
          className={`flex h-9 lg:h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 pr-10 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 transition-colors hover:border-ring/50 focus:border-ring date-picker-input ${className}`}
          ref={ref}
          {...props}
        />
        <Calendar className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';

export default DatePicker;
