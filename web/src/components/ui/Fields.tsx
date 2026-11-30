import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icon } from '../Icon'

type FieldProps = { label: string; hint?: string; error?: string }
function Field({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return <div className="field">
    <label className="field-label" htmlFor={id}>{label}</label>
    {children}
    {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>
}
function descriptions(id: string, hint?: string, error?: string, extra?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`, extra].filter(Boolean).join(' ') || undefined
}
export function Input({ label, hint, error, id: provided, className = '', trailing, ...props }: ComponentProps<'input'> & FieldProps & { trailing?: ReactNode }) {
  const generated = useId()
  const id = provided ?? generated
  const input = <input {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={descriptions(id, hint, error, props['aria-describedby'])} className={`control ${className}`} />
  const icon = props.type === 'search' ? 'search' : props.type === 'email' ? 'email' : null
  return <Field {...{ id, label, hint, error }}>{trailing || icon ? <div className="field-adorned" data-trailing={Boolean(trailing)}>
    {icon && <Icon name={icon} size={17} />}{input}{trailing}
  </div> : input}</Field>
}
export function Textarea({ label, hint, error, id: provided, className = '', ...props }: ComponentProps<'textarea'> & FieldProps) {
  const generated = useId()
  const id = provided ?? generated
  return <Field {...{ id, label, hint, error }}><textarea {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={descriptions(id, hint, error, props['aria-describedby'])} className={`control ${className}`} /></Field>
}
export function Select({ label, hint, error, id: provided, className = '', ...props }: ComponentProps<'select'> & FieldProps) {
  const generated = useId()
  const id = provided ?? generated
  return <Field {...{ id, label, hint, error }}><select {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={descriptions(id, hint, error, props['aria-describedby'])} className={`control ${className}`} /></Field>
}
export function Checkbox({ label, hint, error, id: provided, className = '', ...props }: Omit<ComponentProps<'input'>, 'type'> & FieldProps) {
  const generated = useId()
  const id = provided ?? generated
  return <div>
    <label className="checkbox-label" htmlFor={id}>
      <input {...props} type="checkbox" id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={descriptions(id, hint, error, props['aria-describedby'])} className={`checkbox-control ${className}`} />
      <span>{label}</span>
    </label>
    {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>
}
