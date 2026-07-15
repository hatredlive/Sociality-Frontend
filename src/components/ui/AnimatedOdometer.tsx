import { useMemo } from 'react';

interface AnimatedOdometerProps {
  value: number;
  className?: string;
  duration?: number;
}

const AnimatedOdometer = ({ value, className = '', duration = 600 }: AnimatedOdometerProps) => {
  const normalizedValue = Math.max(0, Math.floor(Number(value) || 0));
  const stringValue = String(normalizedValue);

  const digits = useMemo(
    () => stringValue.split('').map((digit) => Number(digit) || 0),
    [stringValue]
  );

  return (
    <span aria-live="polite" className={`inline-flex items-center gap-0 ${className}`}>
      {digits.map((digit, index) => (
        <span
          key={`${stringValue}-${index}`}
          className="relative inline-flex h-[2em] min-w-[0.85ch] overflow-hidden text-left"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <span
            className="flex flex-col transition-transform duration-300 ease-out"
            style={{
              transform: `translateY(-${digit * 100}%)`,
              transitionDuration: `${duration}ms`,
            }}
          >
            {Array.from({ length: 10 }).map((_, digitValue) => (
              <span
                key={digitValue}
                className="h-[2em] leading-[2em] text-[inherit] text-left tracking-[-0.02em]"
              >
                {digitValue}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
};

export default AnimatedOdometer;
