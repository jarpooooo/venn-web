/** Two-column settings block (W18, W23, W24): title on the left, rows in a card. */
export function SettingsSection({
    title,
    body,
    children,
}: {
    title: string;
    body: string;
    children: React.ReactNode;
}) {
    return (
        <section className="grid gap-4 md:grid-cols-[320px_1fr] md:gap-8">
            <div>
                <h2 className="text-body font-semibold">{title}</h2>
                <p className="mt-1 text-small text-text-muted">{body}</p>
            </div>
            <div className="divide-y divide-line rounded-card border border-line bg-surface">
                {children}
            </div>
        </section>
    );
}

export function SettingsRow({
    label,
    hint,
    children,
}: {
    label: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
            <div>
                <p className="text-body font-medium">{label}</p>
                {hint && <p className="text-caption text-text-muted">{hint}</p>}
            </div>
            {children}
        </div>
    );
}
