import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

/** Text for sighted mouse and keyboard users. The control itself carries the accessible name. */
export const GlassTooltip = ({ children }: { children: ReactNode }) => <span className="tooltip" aria-hidden="true">{children}</span>;

export const GlassPanel = ({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) => <div {...rest} className={`glass glass--panel ${className}`} />;

/** A group of controls floating over content or the 3D scene. */
export const GlassFloatingControls = ({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) => <div {...rest} role="group" className={`glass glass--float ${className}`} />;

type IconProps = { icon: LucideIcon; label: string } & ({ to: string } | ButtonHTMLAttributes<HTMLButtonElement>);
/** Icon only, so the label is required. */
export function GlassIconButton({ icon: Icon, label, ...rest }: IconProps) {
  const body = <><Icon aria-hidden="true" /><GlassTooltip>{label}</GlassTooltip></>;
  if ('to' in rest) return <Link to={rest.to} className="icon-btn" aria-label={label}>{body}</Link>;
  return <button type="button" {...rest} className={`icon-btn ${rest.className ?? ''}`} aria-label={label}>{body}</button>;
}

/** An earlier answer, kept in view. Pressing it reopens that question. */
export const GlassChip = ({ icon: Icon, children, ...rest }: { icon: LucideIcon } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...rest} className="chip"><Icon aria-hidden="true" />{children}</button>
);

interface SelectionProps { icon?: LucideIcon; art?: ReactNode; title: string; note?: string; selected: boolean; layout?: 'tile' | 'row'; /** Shown instead of being selectable. */ badge?: ReactNode; onSelect(): void }
/** One answer to the question on screen. */
export function GlassSelectionCard({ icon: Icon, art, title, note, selected, layout = 'tile', badge, onSelect }: SelectionProps) {
  return (
    <button type="button" data-bubble="" className={`option option--${layout} ${badge ? 'is-locked' : ''}`} {...(badge ? { 'aria-haspopup': 'dialog' as const } : { 'aria-pressed': selected })} onClick={onSelect}>
      {Icon && <span className="orb" aria-hidden="true"><Icon /></span>}
      {art && <span className="option__art" aria-hidden="true">{art}</span>}
      <span className="option__text">
        {layout === 'row' && note && <small>{note}</small>}
        <strong>{title}</strong>
        {layout === 'tile' && note && <span>{note}</span>}
        {badge}
      </span>
    </button>
  );
}
