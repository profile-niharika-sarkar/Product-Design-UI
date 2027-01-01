import { Check, ChevronDown, CircleAlert } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cx } from '@/utils/cx';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  /** Keeps the label for screen readers only. Use when the surrounding layout already names the field. */
  hideLabel?: boolean;
}

interface ControlProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

const control =
  'tap-target w-full rounded-md border bg-canvas text-ink placeholder:text-muted transition-colors disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:text-[16px]';
const edge = (error?: string) => (error ? 'border-danger-text' : 'border-control hover:border-muted');

function Field({ label, hint, error, hideLabel, children }: FieldProps & { children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const describedBy = cx(hint && `${id}-hint`, error && `${id}-error`) || undefined;
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'font-medium'}>
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-caption text-danger-text">
          <CircleAlert aria-hidden size={14} className="shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

type Native<T> = Omit<T, 'id' | 'className'>;

export function TextField({ label, hint, error, hideLabel, ...rest }: FieldProps & Native<InputHTMLAttributes<HTMLInputElement>>) {
  return (
    <Field {...{ label, hint, error, hideLabel }}>
      {(props) => <input type="text" {...rest} {...props} className={cx(control, edge(error), 'h-10 px-3')} />}
    </Field>
  );
}

export function TextArea({ label, hint, error, hideLabel, rows = 4, ...rest }: FieldProps & Native<TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  return (
    <Field {...{ label, hint, error, hideLabel }}>
      {(props) => <textarea rows={rows} {...rest} {...props} className={cx(control, edge(error), 'resize-y px-3 py-2.5')} />}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  hideLabel,
  options,
  ...rest
}: FieldProps & Native<SelectHTMLAttributes<HTMLSelectElement>> & { options: { value: string; label: string }[] }) {
  return (
    <Field {...{ label, hint, error, hideLabel }}>
      {(props) => (
        <span className="relative block">
          <select {...rest} {...props} className={cx(control, edge(error), 'h-10 appearance-none pr-10 pl-3')}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
        </span>
      )}
    </Field>
  );
}

interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Checkbox({ label, hint, checked, onChange, disabled }: ToggleProps) {
  const id = useId();
  return (
    <label className={cx('flex items-start gap-3 py-1', disabled ? 'opacity-50' : 'cursor-pointer')}>
      <span className="relative mt-0.5 grid size-4 shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? id : undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="peer size-4 appearance-none rounded-sm border border-control bg-canvas checked:border-accent checked:bg-accent"
        />
        <Check aria-hidden size={12} strokeWidth={3.5} className="pointer-events-none absolute hidden text-accent-ink peer-checked:block" />
      </span>
      <ToggleText {...{ id, label, hint }} />
    </label>
  );
}

/** For settings that apply immediately. Use a Checkbox when there is a separate save or submit step. */
export function Switch({ label, hint, checked, onChange, disabled }: ToggleProps) {
  const id = useId();
  return (
    <label className={cx('flex items-start justify-between gap-6', disabled ? 'opacity-50' : 'cursor-pointer')}>
      <ToggleText {...{ id, label, hint }} />
      <span className="relative shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? id : undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="peer block h-6 w-11 appearance-none rounded-full border border-control bg-canvas transition-colors checked:border-accent checked:bg-accent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-accent-ink"
        />
      </span>
    </label>
  );
}

const ToggleText = ({ id, label, hint }: { id: string; label: string; hint?: string }) => (
  <span className="grid gap-1">
    <span className="font-medium">{label}</span>
    {/* aria-hidden: read through aria-describedby instead of as part of the control's name. */}
    {hint && (
      <span id={id} aria-hidden className="text-caption text-muted">
        {hint}
      </span>
    )}
  </span>
);

interface RadioGroupProps<T extends string> {
  label: string;
  hint?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}

/** A short set of mutually exclusive choices, shown side by side. */
export function RadioGroup<T extends string>({ label, hint, value, onChange, options }: RadioGroupProps<T>) {
  const name = useId();
  return (
    <fieldset aria-describedby={hint ? `${name}-hint` : undefined}>
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-md border border-control bg-canvas p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="tap-target flex h-8 cursor-pointer items-center justify-center rounded-sm px-3 font-medium text-muted transition-colors hover:text-ink has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-text"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${name}-hint`} className="mt-2 text-caption text-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
