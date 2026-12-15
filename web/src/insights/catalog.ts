import type { IconName } from '../components/Icon'

export const groups=['Getting started','Learning milestones','Consistency','Exploration'] as const

// The database supplies order, thresholds and earned timestamps. Display metadata only.
type Design=[group:number,name:string,description:string,shape:'book'|'medal'|'cup'|'ribbon',icon:IconName,tone:string]
export const designs={
  notebook:[0,'First edition','Create a reviewer.','book','pencil','iris'],
  session:[0,'First finish','Complete a session with at least one answer or rating.','medal','check','leaf'],
  smart:[0,'Smart start','Finish Smart Learn with an unassisted correct answer, Good or Easy.','ribbon','orbit','lake'],
  practice:[1,'Practice journal','Record {n} responses. Skips stay out of the count.','book','study','clay'],
  subjects:[1,'Bookshelf','Practice in {n} different reviewers.','medal','library','lake'],
  mastery:[1,'Long memory','Bring {n} questions to Mastered at the same time.','cup','star','iris'],
  recovery:[1,'Second wind','Recall {n} different questions without a hint after two misses or Again ratings on each.','ribbon','flip','leaf'],
  days:[2,'Study days','Practice on {n} different UTC dates. They can be any days.','medal','planner','iris'],
  perfect:[2,'Clean sweep','Finish a session with at least five graded answers and no incorrect answers.','cup','check','clay'],
  spacing:[2,'Return ticket','Record {n} reviews of questions last practiced on an earlier UTC date.','ribbon','layers','lake'],
  modes:[3,'Explorer','Record a response in {n} different study modes.','cup','orbit','leaf'],
  guide:[3,'Study companion','Complete a study mode guide and record a response in that mode.','book','book','iris'],
  saved:[3,'Page keeper','Bookmark a question.','medal','bookmarks','clay'],
} as const satisfies Record<string,Design>
export type Award={code:keyof typeof designs;amount:number;goal:number;earned:string|null}
export function earnedFirst(items:Award[]){
  return items.filter(a=>a.earned && designs[a.code]).sort((a,b)=>Date.parse(b.earned!)-Date.parse(a.earned!))
}
