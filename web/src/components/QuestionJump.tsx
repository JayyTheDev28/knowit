import { Icon } from './Icon'

export function QuestionJump({ index, labels, onJump, disabled = false, prefix = '' }: {
  index: number
  labels: string[]
  onJump: (index: number) => void
  disabled?: boolean
  prefix?: string
}) {
  const position = `${prefix}${index + 1} of ${labels.length}`
  if (labels.length === 1) return <strong>{position}</strong>
  return <label className="question-jump">
    <span aria-hidden="true">{position}</span><Icon name="down" size={16}/>
    <select aria-label="Jump to question" disabled={disabled} value={index}
      onChange={event => onJump(Number(event.target.value))}>
      {labels.map((label, i) => <option key={i} value={i}>{i + 1} · {label}</option>)}
    </select>
  </label>
}
