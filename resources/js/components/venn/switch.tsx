import { cn } from '@/lib/utils';

/** Toggle on/off (W15 "Notify me on"). */
export function Switch({
    checked,
    onChange,
    label,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            // Phones: 40px tall hit area around the 20px track.
            className="group inline-flex h-5 w-9 shrink-0 items-center rounded-full focus-visible:outline-none max-md:h-10"
        >
            <span
                className={cn(
                    'relative h-5 w-9 rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring',
                    checked ? 'bg-brand' : 'bg-line-strong',
                )}
            >
                <span
                    className={cn(
                        'absolute top-[3px] size-[14px] rounded-full bg-surface shadow-sm transition-[left]',
                        checked ? 'left-[19px]' : 'left-[3px]',
                    )}
                />
            </span>
        </button>
    );
}
