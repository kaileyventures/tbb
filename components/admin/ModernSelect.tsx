'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface Option { value: string; label: string; }
interface Props {
  value: string | number;
  onChange: (e: { target: { value: string } }) => void;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  className?: string;
}

function collectOptions(children: React.ReactNode, out: Option[] = []): Option[] {
  React.Children.forEach(children, child => {
    if (!React.isValidElement(child)) return;
    const props: any = child.props;
    if (child.type === 'option') {
      const label = React.Children.toArray(props.children).join('');
      out.push({ value: String(props.value ?? label), label });
    } else if (props?.children) {
      collectOptions(props.children, out);
    }
  });
  return out;
}

export const ModernSelect: React.FC<Props> = ({ value, onChange, style, children }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const options = useMemo(() => collectOptions(children), [children]);
  const selected = options.find(o => o.value === String(value));

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, []);

  const { width, ...restStyle } = style || {};
  return (
    <div ref={ref} style={{ position: 'relative', width: width || '100%', minWidth: 0 }}>
      <button type="button" onClick={() => setOpen(v => !v)}
        style={{ ...restStyle, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: '8px', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
          borderRadius: (restStyle as any)?.borderRadius || '10px',
          boxShadow: open ? '0 0 0 3px rgba(245,158,11,0.25)' : 'none',
          transition: 'box-shadow 0.15s ease, border-color 0.15s ease' }}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected?.label ?? String(value)}
        </span>
        <ChevronDown size={14} style={{ flexShrink: 0, opacity: 0.7,
          transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }} />
      </button>
      {open && (
        <div className="tbb-modern-dropdown" style={{ position: 'absolute', left: 0, top: 'calc(100% + 6px)',
          minWidth: '100%', width: 'max-content', maxWidth: '320px', maxHeight: '260px', overflowY: 'auto',
          background: 'rgba(17,24,39,0.98)', backdropFilter: 'blur(14px)',
          border: '1px solid rgba(255,255,255,0.14)', borderRadius: '12px', padding: '5px',
          boxShadow: '0 18px 45px rgba(0,0,0,0.55)', zIndex: 99999 }}>
          {options.map(o => {
            const active = o.value === String(value);
            return (
              <button key={o.value} type="button"
                onClick={() => { onChange({ target: { value: o.value } }); setOpen(false); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: '12px', padding: '8px 10px', border: 'none', borderRadius: '8px', cursor: 'pointer',
                  fontFamily: 'inherit', fontSize: '13px', fontWeight: active ? 700 : 500, textAlign: 'left',
                  background: active ? 'rgba(245,158,11,0.18)' : 'transparent',
                  color: active ? '#fbbf24' : '#e2e8f0' }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
                <span style={{ whiteSpace: 'nowrap' }}>{o.label}</span>
                {active && <Check size={14} style={{ flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
