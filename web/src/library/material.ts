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
export function questionIssue(q: Question): {field:string; message:string} | undefined {
  const note=q.properties.kind==='study_note'
  if (!q.prompt.trim()) return {field:'prompt',message:note?'Enter a note title.':q.format==='flashcard'?'Fill in the front of the card.':'Enter a prompt.'}
  if (q.format === 'true_false') return typeof q.answer === 'boolean' ? undefined : {field:'answer',message:'Choose true or false.'}
  if (q.format === 'matching') {
    const rows = pairs(q.answer)
    const seen=new Set<string>()
    for (const [i,row] of rows.entries()) {
      if (!row.term.trim() || seen.has(row.term.trim())) return {field:'term-'+i,message:'Give pair '+(i+1)+' a unique term.'}
      if (!row.definition.trim()) return {field:'definition-'+i,message:'Add a definition for pair '+(i+1)+'.'}
      seen.add(row.term.trim())
    }
    if(rows.length<2)return {field:'add-pair',message:'Add at least two matching pairs.'}
    return
  }
  if (q.format === 'multiple_choice' || q.format === 'multiple_select') {
    const opts = strings(q.properties.options)
    if(opts.length<2)return {field:'add-choice',message:'Add at least two choices.'}
    const seen=new Set<string>()
    for(const [i,option] of opts.entries()){
      if(!option.trim() || seen.has(option.trim()))return {field:'choice-'+i,message:'Give choice '+(i+1)+' a unique, nonempty answer.'}
      seen.add(option.trim())
    }
    const correct = q.format === 'multiple_select' ? strings(q.answer) : [q.answer]
    if(!correct.length || !correct.every(v => typeof v === 'string' && opts.includes(v)))return {field:'correct-choice',message:'Select the correct answer.'}
    return
  }
  if (['enumeration','sequencing','fill_in_the_blanks'].includes(q.format)) {
    const answers = strings(q.answer)
    if (!answers.length || answers.some(v => !v.trim())) return {field:'answer',message:'Enter a response on each line and remove empty lines.'}
    if (q.format === 'sequencing' && answers.length < 2) return {field:'answer',message:'Enter at least two ordered steps.'}
    if (q.format === 'fill_in_the_blanks' && q.prompt.split('___').length - 1 !== answers.length) return {field:'prompt',message:'Use one ___ marker per answer.'}
    return
  }
  if (q.format === 'image_identification' && !/^https:\/\/[^\s]+$/i.test(String(q.properties.image_url ?? ''))) return {field:'image',message:'Enter an HTTPS image URL.'}
  if(typeof q.answer !== 'string' || !q.answer.trim())return {field:'answer',message:note?'Enter the note body.':q.format==='flashcard'?'Fill in the back of the card.':'Enter an answer.'}
}
export function validate(q: Question): string {
  return questionIssue(q)?.message ?? ''
}

// The RPC replaces the entire document. Omitting a saved row would delete it.
// Retain its last confirmed contents until the incomplete edit is ready.
export function saveSnapshot(draft: Material, baseline: Material): Material | null {
  if (draft === baseline) return null
  const previousSections = new Map(baseline.sections.map(s => [s.id,s]))
  const previousQuestions = new Map(baseline.questions.map(q => [q.id,q]))
  const sections = draft.sections.flatMap(s => s.title.trim() ? s : previousSections.get(s.id) ?? [])
  const ids = new Set(sections.map(s => s.id))
  const questions = draft.questions.flatMap(q => {
    if ((!q.section_id || ids.has(q.section_id)) && !validate(q)) return q
    const saved = previousQuestions.get(q.id)
    if (!saved) return []
    // A deleted section moves even unfinished entries to Unsectioned.
    return saved.section_id && !ids.has(saved.section_id) ? {...saved,section_id:null} : saved
  })
  const title = draft.title.trim() ? draft.title : baseline.title
  // Editor updates are immutable. Compare row references so a partial save
  // cannot trigger another write for the same unfinished draft.
  const matches = (doc: Material) => title === doc.title &&
    sections.length === doc.sections.length && sections.every((s,i) => s === doc.sections[i]) &&
    questions.length === doc.questions.length && questions.every((q,i) => q === doc.questions[i])
  if (matches(draft)) return draft
  if (matches(baseline) && draft.description === baseline.description && draft.folder_id === baseline.folder_id &&
      draft.tags === baseline.tags && draft.archived_at === baseline.archived_at && draft.is_favorite === baseline.is_favorite) return null
  return {...draft,title,sections,questions}
}
export function copyMaterial(original: Material): Material {
  const sections = new Map(original.sections.map(s => [s.id, newKey()]))
  return { ...original, id: null, version: null, archived_at: null, is_favorite: false,
    title: original.title.slice(0,195) + ' copy',
    sections: original.sections.map(s => ({...s,id:sections.get(s.id)!})),
    questions: original.questions.map(q => ({...q,id:newKey(),section_id:q.section_id ? sections.get(q.section_id)! : null,is_bookmarked:false})) }
}
