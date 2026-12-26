'use client';

import { cn } from '../utils/cn';
import type { Field } from '../core/types';
import { ImagePicker } from './ImagePicker';

export interface FieldRendererProps {
  field: Field;
  value: string;
  onChange: (value: string) => void;
  /** Optional upload handler for image fields */
  onUpload?: (file: File) => Promise<string>;
  className?: string;
}

const HEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function FieldRenderer({ field, value, onChange, onUpload, className }: FieldRendererProps) {
  const overridden = value.trim() !== '';

  return (
    <div className={cn('ve-field', className)}>
      <div className="ve-field-header">
        <label className="ve-field-label">
          {field.label}
          {overridden && <span className="ve-field-dot" />}
        </label>
        {overridden && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="ve-field-reset"
            title="Reset to default"
          >
            reset
          </button>
        )}
      </div>

      <Control field={field} value={value} onChange={onChange} onUpload={onUpload} />

      {field.help && <p className="ve-field-help">{field.help}</p>}
    </div>
  );
}

function Control({ field, value, onChange, onUpload }: Omit<FieldRendererProps, 'className'>) {
  switch (field.type) {
    case 'color': {
      const shown = value.trim() || field.default || '';
      const hexForPicker = HEX.test(value.trim()) ? value.trim() : '#888888';

      return (
        <div className="ve-color-control">
          <span className="ve-color-swatch" style={{ background: shown || 'transparent' }} title={shown} />
          <input
            type="color"
            value={hexForPicker}
            onChange={(e) => {
              const v = value.trim();
              if (v === '' || HEX.test(v)) onChange(e.target.value);
            }}
            className="ve-color-picker"
            title="Color picker (hex) — use text field for oklch/rgb"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.default || 'oklch(...) / #hex / rgb(...)'}
            className="ve-input ve-input-mono"
          />
        </div>
      );
    }

    case 'size':
    case 'number': {
      const num = parseFloat(value);
      const hasVal = value.trim() !== '' && !Number.isNaN(num);

      return (
        <div className="ve-range-control">
          <input
            type="range"
            min={field.min ?? 0}
            max={field.max ?? 100}
            step={field.step ?? 1}
            value={hasVal ? num : field.min ?? 0}
            onChange={(e) => onChange(e.target.value)}
            className="ve-range"
          />
          <div className="ve-range-value">
            <input
              type="number"
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="—"
              className="ve-input ve-input-number"
            />
            {field.unit && <span className="ve-unit">{field.unit}</span>}
          </div>
        </div>
      );
    }

    case 'select':
      return (
        <select value={value} onChange={(e) => onChange(e.target.value)} className="ve-select">
          {(field.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );

    case 'toggle': {
      const on = value === 'on' || value === 'true' || value === '1';

      return (
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={() => onChange(on ? '' : 'on')}
          className={cn('ve-toggle', on && 've-toggle-on')}
        >
          <span className="ve-toggle-thumb" />
        </button>
      );
    }

    case 'image':
      return <ImagePicker field={field} value={value} onChange={onChange} onUpload={onUpload} />;

    default:
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.default || '...'}
          className="ve-input ve-input-mono"
        />
      );
  }
}
