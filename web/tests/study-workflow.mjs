import assert from 'node:assert/strict'

export async function verifyStudy({goto,press,click,enter,evaluate,waitFor,reviewScreen,command,auth}){
  await evaluate(`(async()=>{
    const {getSupabaseClient}=await import('/src/lib/supabase.ts')
    const questions=[
      ['identification','What carries genetic information?','DNA'],['flashcard','What does ATP stand for?','Adenosine triphosphate'],
      ['true_false','Cells have membranes.',true],['flashcard','Reading note','Notes only']
    ].map(([format,prompt,answer],i)=>({id:'new-'+i,format,prompt,answer,section_id:null,hint:'Think about nucleic acids.',explanation:'DNA stores genetic information.',properties:i===3?{kind:'study_note'}:{},is_bookmarked:false}))
    const {error}=await getSupabaseClient().rpc('save_reviewer_document',{target:null,expected:null,request_key:crypto.randomUUID(),material:{
      title:'Cell structure',tags:[],sections:[],questions,description:'',is_favorite:false,archived_at:null,folder_id:null}})
    if(error)throw Error(error.message)
  })()`)
  await goto('/app/study','Study')
  await waitFor("document.querySelector('#study-start') && document.body.innerText.includes('Reading notes (1)')")
  assert.equal(await evaluate("document.querySelectorAll('#study-mode .mode-art').length"),6)
  await evaluate("document.querySelector('#study-mode input[value=flashcards]').focus()")
  await waitFor("getComputedStyle(document.querySelector('#study-mode .demo-flip')).animationName === 'show-front'")
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await waitFor("getComputedStyle(document.querySelector('#study-mode .demo-flip')).animationName === 'none'")
  await command('Emulation.setEmulatedMedia',{features:[]})
  await click('.practice-sections input')
  await waitFor("document.querySelector('#study-start').disabled")
  await click('.practice-sections input')
  await waitFor("!document.querySelector('#study-start').disabled")
  await click('[aria-label="Guide to Mixed practice / quick review"]')
  await reviewScreen('phase6-selection');await press('Start studying')
  await waitFor("document.querySelector('#study-submit')")
  await click('#study-hint summary')
  await enter('.practice-inputs input','RNA')
  await press('Next question');await click('#study-navigation button:first-child')
  assert.equal(await evaluate("document.querySelector('.practice-inputs input').value"),'RNA')
  await press('Bookmark question');await waitFor("document.querySelector('.practice-focus button[aria-pressed=true]')?.textContent==='Remove bookmark'")
  auth.controls.loseStudyResponse=true
  await press('Check answer');await press('Retry save')
  await waitFor("document.querySelector('.practice-question [role=status]')?.textContent.includes('Incorrect')")
  await press('Done')
  await reviewScreen('phase6-feedback')
  await click('.focus-layout header a[href="/app/study"]');await press('Leave session')
  await waitFor("document.querySelector('.study-history a')?.textContent.includes('Resume')")
  await click('.study-history a')
  await waitFor("document.querySelector('#study-reveal')")
  const url=await evaluate('location.pathname+location.search')
  await goto(url,'Cell structure')
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await waitFor("parseFloat(getComputedStyle(document.querySelector('.study-card-inner')).transitionDuration)<.001")
  await press('Reveal answer');await reviewScreen('phase6-flashcard')
  await press('Show front')
  assert.ok(await evaluate("document.querySelector('#study-answer').ariaHidden==='true' && !document.querySelector('.practice-question fieldset')"))
  await command('Emulation.setEmulatedMedia',{features:[]})
  await press('Reveal answer');await press('Good')
  await waitFor("document.body.innerText.includes('Self-assessed')")
  await press('Show front');await press('Reveal answer')
  assert.ok(await evaluate("!document.querySelector('.practice-question fieldset') && document.querySelector('.record-count').textContent.includes('2 recorded')"))
  await press('Next question');await press('Skip question');await press('View results')
  await waitFor("document.querySelector('#study-results') && document.body.innerText.includes('0% accuracy across 1 graded answer.')")
  await waitFor("document.querySelector('.answer-comparison[open]')?.innerText.includes('RNA') && document.querySelector('.answer-comparison[open]')?.innerText.includes('DNA')")
  assert.equal(await evaluate("document.querySelector('.result-print').dataset.celebrate"),'false')
  await click('.answer-comparison summary')
  await waitFor("!document.querySelector('.answer-comparison').open")
  await click('.answer-comparison summary')
  await reviewScreen('phase6-results')
  await press('Retry incorrect answers')
  await waitFor("document.querySelector('#study-submit') && document.body.innerText.includes('Question 1 of 1')")
  await enter('.practice-inputs input','DNA');await press('Check answer');await press('View results')
  assert.ok(await evaluate("document.body.innerText.includes('100% accuracy')"))
  await press('Study again');await waitFor("document.querySelector('#study-submit')")
  await goto('/app','Your study space')
  await waitFor("document.querySelector('.study-history a')?.textContent.includes('Cell structure')")
  await waitFor("document.querySelector('.history-score meter[value=\"100\"]') && document.querySelector('.history-score meter[value=\"0\"]')")

  // Exercise the remaining response controls and the exam's deferred feedback.
  await evaluate(`(async()=>{
    const {getSupabaseClient}=await import('/src/lib/supabase.ts')
    const rows=[
      ['multiple_choice','Choose one','Blue',{options:['Blue','Red']}],
      ['multiple_select','Choose two',['A','B'],{options:['A','B','C']}],
      ['matching','Match terms',[{term:'First',definition:'One'},{term:'Second',definition:'Two'}],{}],
      ['enumeration','List both',['North','South'],{}],['sequencing','Order the steps',['Prepare','Finish'],{}],
      ['fill_in_the_blanks','___ and ___',['First','Last'],{}],['image_identification','Identify the subject','Leaf',{image_url:'https://example.invalid/leaf.png'}],
      ['true_false','True statement',true,{}]]
    const questions=rows.map(([format,prompt,answer,properties],i)=>({id:'new-'+i,format,prompt,answer,properties,section_id:null,hint:'Exam hint',explanation:'Exam explanation',is_bookmarked:false}))
    const result=await getSupabaseClient().rpc('save_reviewer_document',{target:null,expected:null,request_key:crypto.randomUUID(),material:{title:'Format practice',tags:[],sections:[],questions}})
    if(result.error)throw Error(result.error.message)
  })()`)
  await goto('/app/study','Study')
  const select=async(selector,value)=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await waitFor("[...document.querySelectorAll('#study-reviewer option')].some(o=>o.text==='Format practice')")
  const linkedReviewer=await evaluate("[...document.querySelectorAll('#study-reviewer option')].find(o=>o.text==='Cell structure').value")
  await goto('/app/library','My library')
  await waitFor(`document.querySelector('a[href="/app/study?reviewer=${linkedReviewer}"]')`)
  await click(`a[href="/app/study?reviewer=${linkedReviewer}"]`)
  await waitFor(`document.querySelector('#study-reviewer')?.value==='${linkedReviewer}'`)
  await select('#study-reviewer',await evaluate("[...document.querySelectorAll('#study-reviewer option')].find(o=>o.text==='Format practice').value"))
  await waitFor("document.body.innerText.includes('8 of 8')")
  await click('#study-mode input[value=exam_simulation]');await press('Start studying')
  for(const format of ['multiple_choice','multiple_select','matching','enumeration','sequencing','fill_in_the_blanks','image_identification','true_false']){
    await waitFor("document.querySelector('#study-submit')")
    if(format==='multiple_choice')await press('Blue')
    if(format==='multiple_select'){await press('A');await press('B')}
    if(format==='matching'){await click('.match-terms button:first-child');await press('One');await click('.match-terms button:nth-child(2)');await press('Two')
      assert.equal(await evaluate("document.querySelectorAll('.match-board path').length"),2)}
    if(format==='enumeration')await enter('.practice-inputs textarea','North\nSouth')
    if(format==='sequencing')await click('button[aria-label="Move up Prepare"]')
    if(format==='fill_in_the_blanks'){await enter('.practice-inputs .field:nth-of-type(1) input','First');await enter('.practice-inputs .field:nth-of-type(2) input','Last')}
    if(format==='image_identification'){assert.ok(await evaluate("!!document.querySelector('.practice-question a[rel=noreferrer]')"));await enter('.practice-inputs input','Leaf')}
    if(format==='true_false')await press('True')
    await press('Record answer');await waitFor("document.querySelector('.practice-question [role=status]')?.textContent.includes('Answer recorded')")
    assert.ok(!await evaluate("document.querySelector('.practice-question').textContent.includes('Exam explanation')"))
    if(format!=='true_false')await press('Next question')
  }
  await press('View results');await waitFor("document.querySelector('#study-results')?.textContent.includes('Exam score 100%')")
  for(const [mode,title] of [['matching','Format practice'],['quiz','Format practice'],['active_recall','Cell structure'],['flashcards','Cell structure']]){
    await goto('/app/study','Study')
    const option=`[...document.querySelectorAll('#study-reviewer option')].find(o=>o.text===${JSON.stringify(title)})`
    await waitFor(option)
    await select('#study-reviewer',await evaluate(option+'.value'))
    const radio='#study-mode input[value='+mode+']:enabled'
    await waitFor(`document.querySelector(${JSON.stringify(radio)})`)
    await click(radio);await press('Start studying')
    await waitFor("document.querySelector('.practice-sheet')")
    await reviewScreen('mode-'+mode)
    if(mode==='flashcards'){
      await select('.session-position select','2')
      await waitFor("document.querySelector('.session-position select').value==='2'")
      const swipe=async (x,y)=>evaluate(`(() => {
        const el=document.querySelector('.study-card')
        for(const [type,clientX,clientY] of [['touchstart',100,100],['touchend',${x},${y}]]){
          const point=new Touch({identifier:1,target:el,clientX,clientY})
          el.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchstart'?[point]:[],changedTouches:[point]}))
        }
      })()`)
      await swipe(180,250)
      assert.equal(await evaluate("document.querySelector('.study-card').dataset.flipped"),'false')
      await swipe(20,100)
      await waitFor("document.querySelector('.study-card').dataset.flipped==='true'")
      await swipe(180,100)
      await waitFor("document.querySelector('.study-card').dataset.flipped==='false'")
    }
  }
  await goto('/app/review','Daily review')
  await waitFor("document.querySelector('#start-review')")
  await reviewScreen('smart-queue')
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.review-books button')).animationName"),'none')
  await command('Emulation.setEmulatedMedia',{features:[]})
  await click('[aria-label="Guide to Smart Learn"]')
  await waitFor("document.body.innerText.includes('Pick Recommended')")
  await click('[data-focus=fresh]')
  await press('Next step')
  const cell=await evaluate("[...document.querySelectorAll('#review-book option')].find(o=>o.text==='Cell structure').value")
  await select('#review-book',cell)
  await enter('#review-length','1')
  await press('Start review')
  await waitFor("document.querySelector('.practice-focus[data-mode=smart_learn]')")
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Answer or rate one question')")
  const smartURL=await evaluate("location.pathname+location.search")
  await goto('/app/review','Daily review')
  await waitFor("document.querySelector('.study-history a')?.textContent.includes('Smart Learn')")
  await click('.study-history a')
  await waitFor("location.pathname+location.search==="+JSON.stringify(smartURL)+" && document.querySelector('.practice-focus')")
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Answer or rate one question')")
  await press('True')
  await press('Check answer')
  await waitFor("document.querySelector('.review-feedback')?.textContent.includes('Learning')")
  await press('Done')
  await press('View results')
  await waitFor("document.querySelector('.review-outcome')")
  await click('.review-outcome summary')
  await reviewScreen('smart-complete')
  await goto('/app/review?reviewer='+cell,'Daily review')
  await waitFor("document.querySelector('#review-book')?.value==="+JSON.stringify(cell))
  assert.ok(await evaluate("document.querySelector('#start-review').disabled"))
  await goto('/app/reviewers/'+cell,'Cell structure')
  await waitFor("document.querySelector('.entry-heading .learning-stage')?.textContent==='Learning'")
}
