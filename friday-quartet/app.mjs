import { STORAGE_KEY, watches, reasons, experiences, loadVotes, resultFor } from './model.mjs';

let votes = {};
let storageFailed = false;
try { votes = loadVotes(localStorage.getItem(STORAGE_KEY)); } catch { storageFailed = true; }
const drafts = new Map();
const gallery = document.querySelector('#gallery');
const check = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3.2 3.2L15 6.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const cross = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m6 6 8 8m0-8-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function card(watch, index) {
  const article = document.createElement('article');
  article.className = 'watch-card';
  article.dataset.watch = watch.id;
  article.setAttribute('aria-labelledby', `title-${watch.id}`);
  article.innerHTML = `
    <div class="card-main">
      <div class="watch-photo"><span class="watch-number">0${index + 1}<span> / 04</span></span><img src="./assets/${watch.image}" alt="${watch.brand} ${watch.model}${watch.edition ? ` ${watch.edition}` : ''}" width="1200" height="1200"><span class="photo-caption">${watch.tag}</span></div>
      <div class="card-copy">
        <p class="brand">${watch.brand}</p>
        <h3 id="title-${watch.id}">${watch.model}${watch.edition ? `<span class="edition">${watch.edition}</span>` : ''}</h3>
        <p class="watch-description">${watch.detail}</p>
        <div class="voting-area">
          <p class="vote-question">Would you add this watch<br class="desktop-br"> to your collection?</p>
          <div class="vote-buttons" role="group" aria-label="Your vote for ${watch.brand} ${watch.model}">
            <button class="vote-button" data-choice="yes" aria-pressed="false" aria-expanded="false" aria-controls="ballot-${watch.id}">${check}<span>Vote Yes</span></button>
            <button class="vote-button" data-choice="no" aria-pressed="false" aria-expanded="false" aria-controls="ballot-${watch.id}">${cross}<span>Vote No</span></button>
          </div>
        </div>
        <details class="specs"><summary>View technical specs <span class="plus" aria-hidden="true"></span></summary><div class="spec-content"><h4>Technical specifications</h4><dl>${Object.entries(watch.specs).map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl></div></details>
      </div>
    </div>
    <div class="ballot-expander" id="ballot-${watch.id}" inert><div class="ballot-clip"><form class="ballot" novalidate>
      <div class="ballot-heading"><div><p class="eyebrow">THE COLLECTOR’S PERSPECTIVE</p><h4>What shapes your opinion?</h4></div><span class="ballot-step">ONE MORE STEP</span></div>
      <fieldset><legend>Select at least one reason.</legend><div class="chips">${reasons.map(reason => `<label class="chip"><input type="checkbox" name="reason" value="${reason}"><span>${reason}</span></label>`).join('')}</div></fieldset>
      <fieldset class="experience"><legend>Your experience with this timepiece</legend><div class="experience-options">${experiences.map((experience, i) => `<label class="experience-option"><input type="radio" name="experience-${watch.id}" value="${i}"><span>${experience}</span></label>`).join('')}</div></fieldset>
      <p class="form-error" role="alert"></p><div class="submit-row"><span>Your perspective matters.</span><button class="submit-button" type="submit">Submit vote <span aria-hidden="true">→</span></button></div>
    </form></div></div>`;
  article.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
    if (votes[watch.id]) return;
    const draft = drafts.get(watch.id) || {};
    draft.choice = button.dataset.choice;
    drafts.set(watch.id, draft);
    article.querySelectorAll('[data-choice]').forEach(option => {
      const selected = option === button;
      option.setAttribute('aria-pressed', String(selected));
      option.setAttribute('aria-expanded', 'true');
      option.querySelector('span').textContent = selected ? `Voting ${option.dataset.choice === 'yes' ? 'Yes' : 'No'}` : `Vote ${option.dataset.choice === 'yes' ? 'Yes' : 'No'}`;
    });
    const panel = article.querySelector('.ballot-expander');
    panel.inert = false;
    panel.classList.add('is-open');
    article.classList.add('is-voting');
  }));
  article.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    // A second tab may have submitted or reset votes since this form opened.
    if (!storageFailed) {
      try { syncVotes(loadVotes(localStorage.getItem(STORAGE_KEY))); } catch { storageFailed = true; }
    }
    if (votes[watch.id]) return;
    const form = event.currentTarget;
    const selectedReasons = [...form.querySelectorAll('input[type="checkbox"]:checked')].map(input => input.value);
    const experience = form.querySelector('input[type="radio"]:checked');
    const choice = drafts.get(watch.id)?.choice;
    const error = !choice ? 'Choose YES or NO.' : !selectedReasons.length ? 'Select at least one reason.' : !experience ? 'Tell us your experience with this timepiece.' : '';
    form.querySelector('.form-error').textContent = error;
    if (error) return;
    votes[watch.id] = { choice, reasons: selectedReasons, experience: experiences[Number(experience.value)] };
    save();
    showResults(article, watch, true);
    updateProgress();
    document.querySelector('#announcement').textContent = `Vote submitted for ${watch.brand} ${watch.model}. ${Object.keys(votes).length} of 4 voted.`;
  });
  if (votes[watch.id]) showResults(article, watch);
  return article;
}

function showResults(article, watch, focus = false) {
  const result = resultFor(watch, votes[watch.id]);
  const panel = article.querySelector('.ballot-expander');
  panel.classList.remove('is-open');
  panel.inert = true;
  article.classList.remove('is-voting');
  article.classList.add('has-voted');
  article.querySelector('.voting-area').innerHTML = `<div class="results" tabindex="-1"><div class="results-heading"><h4>Current Results</h4><span class="voted-badge">${check} You voted ${votes[watch.id].choice.toUpperCase()}</span></div>
    ${['yes', 'no'].map(choice => `<div class="result-row ${choice}"><div class="result-label"><strong>${choice.toUpperCase()}</strong><span>${result[choice]} votes</span><b>${result[`${choice}Percent`]}%</b></div><div class="result-track" role="meter" aria-label="${choice.toUpperCase()} votes" aria-valuenow="${result[`${choice}Percent`]}" aria-valuemin="0" aria-valuemax="100"><div style="width:${result[`${choice}Percent`]}%"></div></div></div>`).join('')}</div>`;
  if (focus) article.querySelector('.results').focus({ preventScroll: true });
}
function updateProgress() {
  const count = Object.keys(votes).length;
  document.querySelector('#progress-copy').textContent = `${count} of 4 voted`;
  document.querySelector('.progress-dots').innerHTML = watches.map(watch => `<i class="${votes[watch.id] ? 'filled' : ''}"></i>`).join('');
  document.querySelector('.progress').classList.toggle('is-complete', count === 4);
}
function save() {
  if (storageFailed) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(votes)); } catch { storageFailed = true; }
}
function render() { gallery.replaceChildren(...watches.map(card)); updateProgress(); }
function syncVotes(next) {
  const previous = votes;
  votes = next;
  watches.forEach((watch, index) => {
    if (JSON.stringify(previous[watch.id]) === JSON.stringify(next[watch.id])) return;
    drafts.delete(watch.id);
    gallery.querySelector(`[data-watch="${watch.id}"]`).replaceWith(card(watch, index));
  });
  updateProgress();
}
window.addEventListener('storage', event => {
  if (!storageFailed && (event.key === STORAGE_KEY || event.key === null)) syncVotes(loadVotes(event.newValue));
});
document.querySelector('#reset').addEventListener('click', () => {
  votes = {};
  drafts.clear();
  // Removing the key works even when a larger ballot exhausted the quota.
  try { localStorage.removeItem(STORAGE_KEY); storageFailed = false; } catch { storageFailed = true; }
  render();
  document.querySelector('#announcement').textContent = 'Demo votes reset. All four watches are ready for your vote.';
});
render();
