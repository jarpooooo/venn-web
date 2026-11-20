import { iconMap, type IconName } from '@/lib/icon-map';
import { cn } from '@/lib/utils';

type IconProps = {
    name: IconName;
    /** Ukuran dalam px. Desain memakai 13, 14, 16, 18. */
    size?: number;
    className?: string;
    /** Isi kalau ikon berdiri sendiri tanpa teks. */
    label?: string;
};

export function Icon({ name, size = 18, className, label }: IconProps) {
    const Component = iconMap[name];

    return (
        <Component
            width={size}
            height={size}
            strokeWidth={1.75}
            className={cn('shrink-0', className)}
            aria-hidden={label ? undefined : true}
            aria-label={label}
            role={label ? 'img' : undefined}
        />
    );
}
