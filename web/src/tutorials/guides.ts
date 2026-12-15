import { entryFormats, type EntryFormat } from '../library/material'
import { modes, type Mode } from '../study/session'
import { mascotAssets, type MascotVariant } from '../components/mascot-assets'

export type Step = { path: string; target: string; text: string; action?: string }
export type Guide = { id: string; title: string; group: string; version: number; steps: Step[]; cat: MascotVariant }
const cats = Object.keys(mascotAssets) as MascotVariant[]
export const guides: Guide[] = []
function register(id: string, title: string, group: string, steps: Step[]) {
  guides.push({ id, title, group, steps, version: 1, cat: cats[guides.length % cats.length] })
}
const step = (path: string, target: string, text: string, action?: string): Step => ({path, target, text, action})
export const library = '/app/library', create = '/app/reviewers/new', editor = '/app/reviewers/:id'
export const study = '/app/study', session = '/app/study/session'
const title = 'main h1', formatControl = '#entry-format'
register('welcome', 'Find your way around Knowit', 'Getting started', [
  step('/app', title, 'Your dashboard brings you back to recent study. Open My library to see where your own material lives.'),
  step(library, '.folder-strip', 'Folders group reviewers by subject. You can start with a folder, or keep a reviewer unfiled.'),
])
register('library', 'Find a reviewer', 'Your library', [
  step(library, '.library-filter input', 'Try a title, description or tag in Search library. Clear it afterward to see everything again.', 'library-search'),
  step(library, '.library-filter', 'Show favorites or archived work, change the sort order, or switch between the grid and list.'),
])
register('folders', 'Create a folder', 'Your library', [
  step(library, '#new-folder', 'Choose New folder, give it a subject name and save it.', 'folder-created'),
  step(library, '.folder-strip', 'Your new folder is selected on the shelf. Folder actions lets you rename it later.'),
])
register('reviewer', 'Create a reviewer', 'Your library', [
  step(create, 'form.editor-fields input', 'Give your reviewer a title. Choose a folder if you like, then save the reviewer.', 'reviewer-created'),
  step(editor, '#editor-content', 'Pick an illustrated format and choose Add question. Fill in the prompt and answer, then wait for Saved.', 'question-saved'),
  step(editor, '#editor-preview', 'Choose Preview to read the saved question as a learner.', 'preview-open'),
])
register('editor', 'Build a section', 'Reviewer editor', [
  step(editor, '#editor-content', 'Open Sections & questions, then choose Add section. Give the section a name. The editor saves your changes.', 'section-saved'),
  step(editor, formatControl, 'Open the format picker next to Add question. Choose a practice format or Study note for a reading passage.'),
])
const formatHints: Record<EntryFormat,string> = {
  flashcard: 'Write a prompt on the front and the answer on the back.',
  multiple_choice: 'Add one option per row. Use the circle beside the correct choice.',
  multiple_select: 'Enter the choices and mark every correct answer.',
  true_false: 'Write a statement and choose whether it is true or false.',
  identification: 'Write a prompt and the short answer you expect.',
  image_identification: 'Supply an HTTPS image address, a prompt and the expected answer.',
  fill_in_the_blanks: 'Use one ___ marker for each blank and enter the answers in order.',
  matching: 'Enter at least two distinct terms and their matching definitions.',
  enumeration: 'Enter the items that make a complete answer, one per line.',
  sequencing: 'Enter at least two steps in the correct order.',
  study_note: 'Give the passage a heading and enter the text to read. Notes stay out of graded practice.',
}
for (const [key,label] of Object.entries(entryFormats)) {
  register('format-'+key, label, 'Questions and notes', [
    step(editor, formatControl, 'In the illustrated picker, choose '+label+' and choose Add question. '+formatHints[key as EntryFormat]+' The guide advances when your entry saves.', 'entry-'+key),
  ])
}
const modeHints: Record<Exclude<Mode,'smart_learn'>,string> = {
  flashcards: 'Recall the answer, reveal the back, then rate how easily you remembered it.',
  quiz: 'Enter or choose an answer and submit it to see your feedback.',
  matching: 'Choose a term, then a definition. Change a pair by selecting the term again. Submit when every term has a match.',
  active_recall: 'Retrieve the answer from memory and submit your response.',
  quick_review: 'Follow the current question format. Submit a response or rate a revealed card.',
  exam_simulation: 'Submit your answer. Scores and explanations appear after the exam.',
  mistake_review: 'Try the missed question again and submit your new response.',
}
for (const [key,label] of Object.entries(modes)) {
  if(key==='smart_learn')continue
  const mistake = key==='mistake_review'
  register('mode-'+key, label, 'Study modes', [
    mistake ? step(session, '#retry-mistakes', 'Open results from a session with incorrect graded answers. Choose Retry incorrect answers.', 'start-'+key)
      : step(study, '#study-mode', 'Choose a notebook, then select '+label+' and start your session.', 'start-'+key),
    step(session, '.practice-sheet', modeHints[key as keyof typeof modeHints], 'response-'+key),
  ])
}
register('results','Read your results','Study modes',[
  step(session,'#study-results dl','Finish a session and choose View results, or open a completed session from Study. Compare correct, incorrect, skipped and self-assessed counts.'),
  step(session,'#study-results h2','Review any missed answers below the summary. Retry incorrect answers starts a separate practice session when misses are available.'),
])
register('settings','Account and appearance','Your account',[
  step('/app/settings','main select','Choose a theme or follow your device. The motion preference is directly below.'),
  step('/app/settings','input[autocomplete="nickname"]','Manage your display name here. Help & Tutorials keeps your learning preferences and progress.'),
])
register('admin','Explore administration','Administration',[
  ...[['','Read the platform totals on Overview.'],['/users','Review the account directory and its status filters.'],['/announcements','Find platform notices and their publication status.'],['/resources','Inspect the available usage measurements.'],['/activity','Read the activity history for administrative changes.'],['/settings','Review maintenance and feature controls. You can finish without changing a setting.']].map(([suffix,text])=>step('/admin'+suffix,title,text)),
])

const review='/app/review'
register('mode-smart_learn','Smart Learn','Study modes',[
  step(review,'#queue-filters','Pick Recommended to practice overdue questions first, then today’s reviews and new material. Needs practice includes early reviews after misses, hints or Hard ratings.', 'choose-focus'),
  step(review,'#review-mastery','Each color counts questions at one stage. Spaced recall builds toward Mastered. A miss brings a question back sooner, even after mastery.'),
  step(review,'.review-plan','Choose a reviewer, section and length. Start review to practice the selection.', 'start-smart_learn'),
  step(session,'.practice-sheet','Answer or rate one question. Strong recall spaces reviews further apart. A hint shortens the next interval.', 'response-smart_learn'),
])
register('recall-ratings','Recall ratings','Study modes',[
  step(session,'#study-reveal','Open a flashcard and reveal the answer after trying to recall it.', 'reveal-card'),
  step(session,'#recall-rating','Choose Again if you missed it, Hard if you struggled, Good for steady recall or Easy if effortless. This is a self-assessment.', 'rate-card'),
])
const analytics='/app/progress',gallery='/app/achievements'
register('insights','Read your progress','Study modes',[
  step(analytics,'#report-filters','Change the date range or choose a reviewer to explore your study history.','filter-report'),
  step(analytics,'#activity-plot','Focus a bar to see attempts and accuracy. Only graded answers count toward accuracy. Compare weeks with Weekly.'),
  step(analytics,'#stage-plot','Select a stage to inspect your current question count. Mastery changes with recall, even after a strong result.','inspect-stage'),
  step(analytics,'#study-calendar','Pick a date to inspect your practice. An answer or self-rating counts as study. Days follow UTC.','inspect-day'),
])
register('collection','Explore achievements','Study modes',[
  step(gallery,'#collection-filters','Choose All to see earned pieces and milestones still to discover.','filter-collection'),
  step(gallery,'#award-shelves','Open a collectible to see its requirement. Progress comes from recorded activity.','open-award'),
])
export function onPath(stepPath:string, pathname:string) {
  return stepPath===editor ? /^\/app\/reviewers\/[^/]+$/.test(pathname) && pathname!==create : pathname===stepPath
}
export function entryPath(path:string) {
  return path===editor ? library : path===session ? study : path
}
export function tutorialAction(action:string) {
  window.dispatchEvent(new CustomEvent('knowit-tutorial-action',{detail:action}))
}
