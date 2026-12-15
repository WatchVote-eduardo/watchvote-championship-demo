import { watches, reasons, experiences } from './data.mjs';

const app = document.querySelector('#app');
let token;
try { token = localStorage.getItem('watchvote-friday-v1'); } catch {}
if (!/^[a-f0-9-]{36}$/.test(token || '')) {
  token = crypto.randomUUID();
  try { localStorage.setItem('watchvote-friday-v1', token); } catch {}
}
let state = { votes: {}, counts: Object.fromEntries(watches.map(w => [w.id,w.base])) };
let active = 0;
let summary = false;
let editing = false;
let drafts = {};
let busy = false;
let connected = false;
const openSpecs = new Set();
const complete = () => watches.filter(w => state.votes[w.id]).length;
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function api(method='GET', body) {
  const response = await fetch('/api/votes', {method, headers:{'Content-Type':'application/json','X-Demo-Voter':token}, body:body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error('Voting is temporarily unavailable. Please try again.');
  return response.json();
}
function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('visible'),4500);
}
function specs(w, context='ballot') {
  const key = `${context}-${w.id}`;
  return `<details class="specs" data-specs="${key}" ${openSpecs.has(key)?'open':''}><summary>View technical specs <span aria-hidden="true">+</span></summary><dl>${Object.entries(w.specs).map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl></details>`;
}
function clearResolvedError(draft) {
  const error = app.querySelector('#form-error');
  if (!error) return;
  if ((error.textContent === 'Select at least one reason.' && draft.reasons.length) ||
      (error.textContent === 'Tell us your experience with this timepiece.' && draft.experience)) error.textContent = '';
}
function resultBars(w, compact=false) {
  const counts = state.counts[w.id] || w.base;
  const total = counts.yes + counts.no;
  const yes = Math.round(counts.yes / total * 100);
  return `<div class="results ${compact?'compact':''}" data-results="${w.id}">
    <div class="results-heading"><h3>Current Results</h3><span class="live-label"><span class="live-dot"></span> ${connected?'LIVE DEMO':'RECONNECTING'}</span></div>
    ${['yes','no'].map((choice,i)=>`<div class="result-row ${choice}"><div class="result-label"><strong>${choice.toUpperCase()}</strong><span>${counts[choice]} votes</span><b>${i?100-yes:yes}%</b></div><div class="track" role="meter" aria-label="${w.brand} ${choice.toUpperCase()} percentage" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${i?100-yes:yes}"><div class="fill" style="width:${i?100-yes:yes}%"></div></div></div>`).join('')}
    <p class="result-total">${total} collector votes · including demo votes</p>
  </div>`;
}
function progress() {
  const count = complete();
  return `<nav class="progress" aria-label="Friday watch lineup">${watches.map((w,i)=>`<button class="step ${i===active&&!summary?'active':''} ${state.votes[w.id]?'done':''}" data-jump="${i}" ${i===active&&!summary?'aria-current="step"':''} aria-label="Watch ${i+1} of 4: ${w.brand}, ${state.votes[w.id]?'voted':'not voted'}"><span class="step-number">${state.votes[w.id]?'✓':String(i+1).padStart(2,'0')}</span><span class="step-copy"><span>${i+1} of 4${state.votes[w.id]?' · VOTED':''}</span><strong>${w.brand}</strong></span><span class="step-mobile-name">${w.brand==='Alexandre Martin Watches'?'A. Martin':w.brand==='A Lange & Soehne'?'Lange':w.brand}</span></button>`).join('')}</nav><div class="progress-meta"><span>${summary?'YOUR LINEUP IS COMPLETE':`THE FRIDAY LINEUP <span class="meta-divider">/</span> WATCH ${active+1} OF 4`}</span><span>${count} of 4 votes cast ${count===4?'<button class="text-link" data-summary>View summary ↗</button>':''}</span></div>`;
}
function ballot(w) {
  const draft = drafts[w.id] ||= {choice:null,reasons:[],experience:null};
  return `<form id="ballot" novalidate>
    <h2 class="question">Would you add this watch<br class="desktop-break"> to your collection?</h2>
    <div class="vote-options" role="group" aria-label="Your vote">${['yes','no'].map(c=>`<button type="button" class="vote-button ${draft.choice===c?'selected':''} ${draft.choice&&draft.choice!==c?'unselected':''}" aria-pressed="${draft.choice===c}" data-choice="${c}"><img class="vote-symbol" src="assets/vote-${c}.svg" alt="" width="30" height="30">${draft.choice===c?`VOTING ${c.toUpperCase()}`:`Vote ${c==='yes'?'Yes':'No'}`}</button>`).join('')}</div>
    <div class="follow-up" ${draft.choice?'':'hidden'}>
      <fieldset><legend>What shaped your vote? <span>Choose one or more</span></legend><div class="chips">${reasons.map((r,i)=>`<button type="button" class="chip ${draft.reasons.includes(r)?'selected':''}" data-reason="${i}" aria-pressed="${draft.reasons.includes(r)}">${r}</button>`).join('')}</div></fieldset>
      <fieldset><legend>Your experience with this timepiece</legend><div class="experiences" role="radiogroup" aria-label="Your experience">${experiences.map((e,i)=>`<label class="experience"><input type="radio" name="experience" value="${i}" ${draft.experience===e?'checked':''}><span>${esc(e)}</span></label>`).join('')}</div></fieldset>
      <p class="form-error" id="form-error" role="alert"></p>
      <div class="submit-row"><button class="primary submit" type="submit" ${busy?'disabled':''}>${busy?'Submitting…':'Submit vote'} <span aria-hidden="true">→</span></button>${editing?'<button type="button" class="text-link" data-cancel>Cancel</button>':''}</div>
    </div>
    ${!draft.choice?'<p class="ballot-note"><span aria-hidden="true">◌</span> Your taste. Your say. No account needed.</p>':''}
  </form>`;
}
function watchCard() {
  const w = watches[active];
  const vote = state.votes[w.id];
  let next = watches.findIndex((item,i)=>i>active&&!state.votes[item.id]);
  if(next<0) next=watches.findIndex(item=>!state.votes[item.id]);
  return `<article class="watch-card" aria-label="${esc(w.brand+' '+w.name)}"><div class="watch-visual"><div class="image-eyebrow"><span>${w.category}</span><span>${String(active+1).padStart(2,'0')} / 04</span></div><div class="watch-image-wrap"><img class="watch-image" src="assets/${w.image}" alt="${esc(w.brand+' '+w.name+' '+w.subtitle)}" width="1200" height="1200"></div><p class="watch-note">${w.note}</p><div class="image-bottom"><span>THE FRIDAY EDIT</span><span>WATCHVOTE</span></div></div>
    <div class="watch-content"><div class="watch-status"><span class="live-dot"></span> ${vote&&!editing?'YOUR VOICE IS IN':'VOTING OPEN'}<span class="watch-order">${active+1} / 4</span></div><p class="brand">${w.brand}</p><h2 class="watch-name" tabindex="-1">${w.name}${w.subtitle?`<span>${w.subtitle}</span>`:''}</h2>${specs(w)}
    <div class="ballot-area">${vote&&!editing?`<div class="vote-receipt"><span class="receipt-check">✓</span><div><strong>You voted ${vote.choice.toUpperCase()}</strong><span>${complete()===4?'All four votes are in. Your lineup is complete.':'One more collector’s voice. Yours.'}</span></div><button class="text-link" data-edit>Edit vote</button></div>${resultBars(w)}<button class="primary continue" ${next>=0?`data-next="${next}"`:'data-summary'}>${next>=0?`Continue to Watch ${next+1} of 4`:'View your Friday Summary'} <span aria-hidden="true">→</span></button><p class="next-hint">${next>=0?`Up next: ${watches[next].brand}`:'All four opinions. One personal lineup.'}</p>`:ballot(w)}</div>
    </div></article><div class="below-card"><span>Four perspectives on what makes a watch worth collecting.</span><span>${active>0?'<button class="text-link" data-back>← Previous watch</button>':'Take your time. There’s no wrong answer.'}</span></div>`;
}
function summaryView() {
  const yesCount = watches.filter(w=>state.votes[w.id]?.choice==='yes').length;
  return `<section class="summary-view"><div class="summary-intro"><span class="completion-seal" aria-hidden="true">✓</span><p class="eyebrow">FOUR WATCHES. FOUR OPINIONS. ALL YOURS.</p><h2 tabindex="-1">Your Friday Summary</h2><p class="completion-message" role="status">All four votes are in. Your Friday lineup is complete.</p><p>You made room for <strong>${yesCount} of 4</strong>. Here’s how your taste meets the community.</p></div><div class="summary-grid">${watches.map((w,i)=>`<article class="summary-card"><div class="summary-image"><span class="summary-number">0${i+1}</span><img src="assets/${w.image}" width="1200" height="1200" alt="${esc(w.brand+' '+w.name)}"></div><div class="summary-body"><p class="summary-brand">${w.brand}</p><h3>${w.name}${w.subtitle?` ${w.subtitle}`:''}</h3><span class="vote-badge ${state.votes[w.id]?.choice}">You voted ${state.votes[w.id]?.choice.toUpperCase()}</span>${resultBars(w,true)}<button class="revisit" data-jump="${i}">Revisit this watch <span aria-hidden="true">↗</span></button>${specs(w,'summary')}</div></article>`).join('')}</div><div class="summary-signoff"><span class="eyebrow">A GOOD FRIDAY, WELL SPENT.</span><h3>Different watches. A stronger collector’s voice.</h3><p>Thanks for being part of the conversation.</p><button class="text-link" data-jump="0">Explore the lineup again →</button></div></section>`;
}
function render() {
  // Capture native disclosure state before replacing ballot markup.
  for (const details of app.querySelectorAll('[data-specs]')) {
    if (details.open) openSpecs.add(details.dataset.specs);
    else openSpecs.delete(details.dataset.specs);
  }
  app.innerHTML = progress() + (summary?summaryView():watchCard());
}
function navigate(index, toSummary=false) {
  active=index; summary=toSummary&&complete()===4; editing=false;
  history.replaceState(null,'',summary?'#summary':`#watch-${index+1}`);
  render();
  const target=app.querySelector(summary?'.summary-intro h2':'.watch-name');
  target?.focus({preventScroll:true});
  app.querySelector(summary?'.summary-view':'.watch-card')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-lineup-watch]');
  if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
  const index=watches.findIndex(w=>w.id===Number(link.dataset.lineupWatch));
  if(index<0) return;
  event.preventDefault();
  if(!busy) navigate(index);
});
app.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||busy) return;
  if(button.hasAttribute('data-jump')) return navigate(Number(button.dataset.jump));
  if(button.hasAttribute('data-next')) return navigate(Number(button.dataset.next));
  if(button.hasAttribute('data-summary')) return navigate(active,true);
  if(button.hasAttribute('data-back')) return navigate(Math.max(0,active-1));
  const w=watches[active];
  if(button.hasAttribute('data-edit')) {
    drafts[w.id]=structuredClone(state.votes[w.id]); editing=true; render();
    app.querySelector(`[data-choice="${drafts[w.id].choice}"]`)?.focus({preventScroll:true});
    return;
  }
  if(button.hasAttribute('data-cancel')) { editing=false; render(); app.querySelector('[data-edit]')?.focus({preventScroll:true}); return; }
  const draft=drafts[w.id];
  if(button.hasAttribute('data-choice')) {
    draft.choice=button.dataset.choice;
    // Keep chips and experience when switching Yes / No, matching WatchVote.
    render();
    app.querySelector(`[data-choice="${draft.choice}"]`)?.focus({preventScroll:true});
  }
  if(button.hasAttribute('data-reason')) {
    const reason=reasons[Number(button.dataset.reason)];
    draft.reasons=draft.reasons.includes(reason)?draft.reasons.filter(r=>r!==reason):[...draft.reasons,reason];
    button.classList.toggle('selected',draft.reasons.includes(reason));
    button.setAttribute('aria-pressed',String(draft.reasons.includes(reason)));
    clearResolvedError(draft);
  }
});
app.addEventListener('change',event=>{
  if(event.target.name==='experience') {
    const draft=drafts[watches[active].id];
    draft.experience=experiences[Number(event.target.value)];
    clearResolvedError(draft);
  }
});
app.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy) return;
  const w=watches[active], draft=drafts[w.id];
  const error=!draft.choice?'Choose YES or NO.':!draft.reasons.length?'Select at least one reason.':!draft.experience?'Tell us your experience with this timepiece.':'';
  if(error) {document.querySelector('#form-error').textContent=error;return;}
  busy=true;render();
  try {
    state=await api('POST',{id:w.id,...draft}); connected=true;editing=false;
    render();
    app.querySelector('.continue')?.focus({preventScroll:true});
    app.querySelector('.ballot-area')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  } catch(error) {busy=false;render();document.querySelector('#form-error').textContent=error.message;app.querySelector('.submit')?.focus({preventScroll:true});}
  finally {busy=false; const submit=app.querySelector('.submit');if(submit){submit.disabled=false;submit.innerHTML='Submit vote <span aria-hidden="true">→</span>';}}
});
document.querySelector('#reset').addEventListener('click',async()=>{
  if(busy||!confirm('Reset your four demo votes and start the Friday lineup again? Other visitors’ votes stay unchanged.'))return;
  busy=true;
  try {state=await api('DELETE');drafts={};busy=false;navigate(0);toast('Your demo votes have been reset. A fresh Friday starts here.');}
  catch(error){toast(error.message);}finally{busy=false;}
});
try {
  state=await api();connected=true;
  const requested=Number(location.hash.match(/^#watch-([1-4])$/)?.[1]);
  active=requested?requested-1:0;
  summary=complete()===4&&!requested;
  render();
} catch {render();toast('Couldn’t load live demo votes. You can explore while we reconnect.');}
setInterval(async()=>{
  if(busy||document.hidden)return;
  try {state=await api();connected=true;
    // Update only result blocks: never interrupt a ballot, focus, or open specs.
    for(const block of app.querySelectorAll('[data-results]')) {const w=watches.find(w=>w.id===Number(block.dataset.results));block.outerHTML=resultBars(w,block.classList.contains('compact'));}
  } catch {connected=false;app.querySelectorAll('.live-label').forEach(el=>el.textContent='RECONNECTING');}
},10000);
