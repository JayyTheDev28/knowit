import type { Json } from '../lib/database.types'

export function tone(key:string) {
  let hash=0
  for(const char of key)hash=(hash*31+char.charCodeAt(0))>>>0
  return ['iris','leaf','clay','lake'][hash%4]
}

export const formats = {
  flashcard: 'Flashcard', multiple_choice: 'Multiple choice', true_false: 'True or false',
  identification: 'Short answer', fill_in_the_blanks: 'Fill in the blanks', matching: 'Matching',
  multiple_select: 'Multiple select', enumeration: 'Enumeration', sequencing: 'Sequencing',
  image_identification: 'Image identification',
} as const
export type Format = keyof typeof formats
export type EntryFormat = Format | 'study_note'
export const entryFormats = {...formats,study_note:'Study note'}
export const entryLabel = (q:Question) => q.properties.kind==='study_note'?'Study note':formats[q.format]
export type Question = {
  id: string; section_id: string | null; prompt: string; format: Format; answer: Json
  properties: Record<string, Json | undefined>; hint: string; explanation: string; is_bookmarked: boolean
}
export type Section = { id: string; title: string }
export type Material = {
  id: string | null; version: string | null; title: string; description: string; tags: string[]
  folder_id: string | null; is_favorite: boolean; archived_at: string | null
  sections: Section[]; questions: Question[]
}
export const newKey = () => 'new-' + crypto.randomUUID()
export function blank(folder_id: string | null): Material {
  return { id: null, version: null, title: '', description: '', tags: [], folder_id, is_favorite: false,
    archived_at: null, sections: [], questions: [] }
}
export function newQuestion(entry: EntryFormat, section_id: string | null): Question {
  const format=entry==='study_note'?'flashcard':entry
  const options = ['multiple_choice', 'multiple_select'].includes(format)
  const list = ['multiple_select','matching','enumeration','sequencing','fill_in_the_blanks'].includes(format)
  return { id: newKey(), section_id, prompt: '', format, answer: format === 'true_false' ? true : list ? [] : '',
    properties: entry==='study_note'?{kind:'study_note'}:options ? { options: ['', ''] } : {}, hint: '', explanation: '', is_bookmarked: false }
}
export const strings = (value: Json | undefined) => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
export function pairs(value: Json) {
  return Array.isArray(value) ? value.map(v => ({
    term: typeof v === 'object' && v && 'term' in v ? String(v.term ?? '') : '',
    definition: typeof v === 'object' && v && 'definition' in v ? String(v.definition ?? '') : '',
  })) : []
}
export function validate(q: Question): string {
  if (!q.prompt.trim()) return 'Enter a prompt.'
  if (q.format === 'true_false') return typeof q.answer === 'boolean' ? '' : 'Choose true or false.'
  if (q.format === 'matching') {
    const rows = pairs(q.answer)
    return rows.length >= 2 && rows.every(v => v.term.trim() && v.definition.trim()) &&
      new Set(rows.map(v => v.term.trim())).size === rows.length ? '' : 'Enter at least two complete pairs with different terms.'
  }
  if (q.format === 'multiple_choice' || q.format === 'multiple_select') {
    const opts = strings(q.properties.options)
    if (opts.length < 2 || opts.some(v => !v.trim()) || new Set(opts.map(v => v.trim())).size !== opts.length) return 'Enter at least two different, nonempty choices.'
    const correct = q.format === 'multiple_select' ? strings(q.answer) : [q.answer]
    return correct.length && correct.every(v => typeof v === 'string' && opts.includes(v)) ? '' : 'Select the correct answer.'
  }
  if (['enumeration','sequencing','fill_in_the_blanks'].includes(q.format)) {
    const answers = strings(q.answer)
    if (!answers.length || answers.some(v => !v.trim())) return 'Enter a response on each line.'
    if (q.format === 'sequencing' && answers.length < 2) return 'Enter at least two ordered steps.'
    if (q.format === 'fill_in_the_blanks' && q.prompt.split('___').length - 1 !== answers.length) return 'Use one ___ marker per answer.'
    return ''
  }
  if (q.format === 'image_identification' && !/^https:\/\/[^\s]+$/i.test(String(q.properties.image_url ?? ''))) return 'Enter an HTTPS image URL.'
  return typeof q.answer === 'string' && q.answer.trim() ? '' : 'Enter an answer.'
}
export function copyMaterial(original: Material): Material {
  const sections = new Map(original.sections.map(s => [s.id, newKey()]))
  return { ...original, id: null, version: null, archived_at: null, is_favorite: false,
    title: original.title.slice(0,195) + ' copy',
    sections: original.sections.map(s => ({...s,id:sections.get(s.id)!})),
    questions: original.questions.map(q => ({...q,id:newKey(),section_id:q.section_id ? sections.get(q.section_id)! : null,is_bookmarked:false})) }
}
