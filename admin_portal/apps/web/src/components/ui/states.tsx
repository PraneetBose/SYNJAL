import { AlertTriangle, Inbox, Plug, type LucideIcon } from "lucide-react";
import { Button } from "./Button";

function Panel({ icon: Icon, title, children, tone = "text-muted" }: { icon: LucideIcon; title: string; children?: React.ReactNode; tone?: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white px-6 py-10 text-center">
      <Icon size={28} className={tone} aria-hidden />
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

export const EmptyState = ({ title, description }: { title: string; description?: string }) => (
  <Panel icon={Inbox} title={title}>{description}</Panel>
);

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div role="alert">
    <Panel icon={AlertTriangle} title="Something went wrong" tone="text-danger">
      <p>{message}</p>
      {onRetry && <Button variant="secondary" className="mt-4" onClick={onRetry}>Try again</Button>}
    </Panel>
  </div>
);

/** For modules whose backend endpoint or integration does not exist yet. Never shows invented data. */
export const IntegrationPending = ({ title, description }: { title: string; description: string }) => (
  <Panel icon={Plug} title={title}>{description}</Panel>
);

export function FixtureBanner() {
  return (
    <p role="status" className="rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-xs font-medium text-[#8a5a0b]">
      Development data: sample values for layout review only, not production figures.
    </p>
  );
}
