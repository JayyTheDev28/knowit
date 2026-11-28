// Development test fixture only: not imported by the application or production build.
import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { Button, LinkButton } from '../../src/components/ui/Button'
import { Checkbox, Input, Select, Textarea } from '../../src/components/ui/Fields'
import { Dialog } from '../../src/components/ui/Dialog'
import { Dropdown } from '../../src/components/ui/Dropdown'
import { Tooltip } from '../../src/components/ui/Tooltip'
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/States'
import { ThemeProvider } from '../../src/context/ThemeProvider'
import { ToastProvider } from '../../src/context/ToastProvider'
import { useToast } from '../../src/context/toast-context'
import '../../src/index.css'

export function Fixture() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [submissions, setSubmissions] = useState(0)
  const [selected, setSelected] = useState('None')
  const [checked, setChecked] = useState(false)
  const [retries, setRetries] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const notify = useToast()
  return <main className="container-width py-10">
    <h1 className="text-2xl">UI verification fixture</h1>
    <form className="mt-8 grid max-w-md gap-5" onSubmit={event => {
      event.preventDefault()
      if (!input.current?.value.trim()) { setError('Enter a title.'); input.current?.focus(); return }
      if (pending) return
      setPending(true)
      setSubmissions(value => value + 1)
      window.setTimeout(() => setPending(false), 500)
    }}>
      <Input id="test-input" ref={input} label="Title" hint="A descriptive title." error={error} onBlur={event => setError(event.target.value.trim() ? '' : 'Enter a title.')} onChange={event => { if (error) setError(event.target.value.trim() ? '' : 'Enter a title.') }} />
      <Textarea label="Notes" id="test-textarea" />
      <Select label="Format" id="test-select"><option>Flashcards</option><option>Quiz</option></Select>
      <Checkbox id="test-checkbox" label="Include explanations" checked={checked} onChange={event => setChecked(event.target.checked)} />
      <Button id="test-submit" type="submit" loading={pending} loadingLabel="Saving...">Save</Button>
      <Button id="test-disabled" disabled>Disabled action</Button>
      <output id="submissions">{submissions}</output>
      <output id="checkbox-result">{checked ? 'Checked' : 'Unchecked'}</output>
    </form>
    <div className="mt-10 flex flex-wrap items-center gap-5">
      <Button id="dialog-trigger" onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Example dialog" description="Keyboard and focus verification.">
        <Input label="Dialog input" id="dialog-input" /><Button id="dialog-done" className="mt-5" onClick={() => setOpen(false)}>Done</Button>
      </Dialog>
      <Dropdown label="Actions" items={[{ label: 'Alpha', onSelect: () => setSelected('Alpha') }, { label: 'Blocked', disabled: true, onSelect: () => setSelected('Blocked') }, { label: 'Gamma', onSelect: () => setSelected('Gamma') }]} />
      <output id="selected-action">{selected}</output>
      <Tooltip content="Additional information."><Button id="tooltip-trigger" variant="secondary">Help</Button></Tooltip>
      <Button id="toast-trigger" onClick={() => notify('Timed notification', { duration: 700 })}>Show toast</Button>
      <Button id="error-toast-trigger" onClick={() => notify('Persistent error', { tone: 'error', duration: 100 })}>Show error toast</Button>
    </div>
    <LoadingState />
    <EmptyState title="Nothing here yet" description="Empty-state verification." action={<LinkButton to="/">Return home</LinkButton>} />
    <ErrorState description="The request could not finish." onRetry={() => setRetries(value => value + 1)} />
    <output id="retries">{retries}</output>
  </main>
}

createRoot(document.getElementById('root')!).render(<StrictMode><MemoryRouter><ThemeProvider><ToastProvider><Fixture /></ToastProvider></ThemeProvider></MemoryRouter></StrictMode>)
