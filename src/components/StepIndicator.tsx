"use client";

export interface StepItem {
  number: 1 | 2 | 3 | 4 | 5;
  label: string;
}

const STEPS: StepItem[] = [
  { number: 1, label: "City AQI" },
  { number: 2, label: "Household" },
  { number: 3, label: "AI Plan" },
  { number: 4, label: "Impact" },
  { number: 5, label: "Report" },
];

interface StepIndicatorProps {
  currentStep: number;
  maxReachedStep: number;
  onSelectStep: (step: number) => void;
}

export function StepIndicator({
  currentStep,
  maxReachedStep,
  onSelectStep,
}: StepIndicatorProps) {
  return (
    <nav aria-label="Progress steps" className="no-print w-full">
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {STEPS.map((step) => {
          const isCurrent = step.number === currentStep;
          const isCompleted = step.number < currentStep;
          const isClickable = step.number <= maxReachedStep;

          return (
            <li key={step.number}>
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectStep(step.number)}
                className={`w-full flex flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-center transition-colors border ${
                  isCurrent
                    ? "bg-teal-700 text-white border-teal-700 shadow-sm"
                    : isCompleted
                    ? "bg-teal-50 text-teal-900 border-teal-200 hover:bg-teal-100"
                    : isClickable
                    ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    : "bg-slate-100/70 text-slate-400 border-slate-200/70 cursor-not-allowed"
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    isCurrent
                      ? "bg-white text-teal-800"
                      : isCompleted
                      ? "bg-teal-700 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isCompleted ? "✓" : step.number}
                </span>
                <span className="text-[11px] font-medium leading-tight truncate max-w-full">
                  {step.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
