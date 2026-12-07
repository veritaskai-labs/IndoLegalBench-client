export function ChoiceButtons<T extends string>({
  options,
  value,
  onChange,
  labelOf,
  className = "mt-2",
}: Readonly<{
  options: readonly T[];
  value: T | "";
  onChange: (option: T) => void;
  labelOf: (option: T) => string;
  className?: string;
}>) {
  return (
    <div className={`${className} flex flex-wrap gap-3`}>
      {options.map((option) => {
        const isSelected = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={isSelected}
            className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
              isSelected
                ? "border-accent bg-accent-wash text-accent-ink font-semibold shadow-xs"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {labelOf(option)}
          </button>
        );
      })}
    </div>
  );
}
