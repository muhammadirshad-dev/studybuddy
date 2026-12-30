'use strict';

const $ = (id) => document.getElementById(id);

let analysis = null;
let version = 0; // changes when the passage changes, so late model answers are ignored
let running = null; // lets "Stop" cancel a model request

const EXAMPLE = `Photosynthesis is the process by which green plants utilise light energy to produce glucose. It takes place predominantly in the chloroplasts, which contain a green pigment called chlorophyll, and these chloroplasts are found in large numbers in the cells near the upper surface of each leaf where light is strongest.

The plant obtains carbon dioxide through small pores called stomata. Water is absorbed by the roots. Oxygen is released as a by-product.`;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text; // never innerHTML: pasted and model text stays text
  if (className) node.className = className;
  return node;
}

function read() {
  analysis = StudyBuddy.analyse($('passage').value);
  const ready = analysis.words > 0;
  $('result').hidden = !ready;
  if (!ready) {
    $('status').textContent = 'Paste a passage first.';
    return;
  }
  const long = analysis.sentences.filter((s) => s.long).length;
  $('status').textContent = `${analysis.words} words in ${analysis.sentences.length} sentences. ${long} long sentence(s) marked. Results are below.`;
  const words = analysis.keyWords.length ? analysis.keyWords : ['No key words stood out.'];
  $('words').replaceChildren(...words.map((w) => element('li', w)));
  $('swaps-title').hidden = !analysis.swaps.length;
  $('swaps').replaceChildren(...analysis.swaps.map(([hard, easy]) => element('li', `${hard}: ${easy}`)));
  $('sentences').replaceChildren(...analysis.sentences.map((s) => {
    const li = element('li', s.text);
    if (s.long) li.append(element('p', `Long sentence (${s.words} words). Try reading it in parts, stopping at each comma.`, 'warn'));
    return li;
  }));
  $('feedback').textContent = '';
}

$('read').addEventListener('click', read);
$('example').addEventListener('click', () => {
  $('passage').value = EXAMPLE;
  forget();
  read();
});

function forget() {
  version += 1;
  running?.abort();
  $('result').hidden = true;
  $('explanations').replaceChildren();
}

$('passage').addEventListener('input', () => {
  forget();
  $('status').textContent = 'Press "Break it down" to update.';
});

$('check').addEventListener('click', () => {
  const { used, missing } = StudyBuddy.coverage($('mine').value, analysis.keyWords);
  $('feedback').textContent = !$('mine').value.trim()
    ? 'Write your explanation first.'
    : `You used ${used.length} of ${analysis.keyWords.length} key words.${missing.length ? ` Not yet used: ${missing.join(', ')}.` : ''} This counts words only; it cannot tell whether your explanation is right.`;
});

$('connect').addEventListener('click', async () => {
  $('ai-status').textContent = 'Looking for Ollama…';
  try {
    const models = await LocalAI.listModels();
    $('model').replaceChildren(...models.map((name) => new Option(name, name)));
    $('model').disabled = $('ask').disabled = !models.length;
    $('ai-status').textContent = models.length ? `Found ${models.length} local model(s). Choose a text model.` : 'Ollama is running but has no local model.';
  } catch {
    $('ai-status').textContent = 'Could not reach Ollama. Check that it is running and that this page is allowed to connect (see the README).';
  }
});

function explanationCard(passage, result, number) {
  const card = element('article', undefined, 'card');
  card.append(element('h3', `Part ${number}`), element('p', result.explanation));
  if (result.terms.length) {
    const list = element('ul');
    list.append(...result.terms.map((t) => element('li', `${t.term}: ${t.meaning}${t.inPassage ? '' : ' (this term is not in the passage)'}`)));
    card.append(list);
  }
  if (result.question) card.append(element('p', `Check yourself: ${result.question}`));
  card.append(...result.warnings.map((w) => element('p', w, 'warn')));
  const original = element('details');
  original.append(element('summary', 'Compare with the original'), element('p', passage));
  card.append(original);
  return card;
}

$('ask').addEventListener('click', async () => {
  const chunks = StudyBuddy.chunk($('passage').value);
  if (!chunks.length) {
    $('ai-status').textContent = 'Paste a passage first.';
    return;
  }
  const asked = ++version;
  const control = (running = new AbortController());
  const [model, level] = [$('model').value, $('level').value];
  $('explanations').replaceChildren();
  $('ask').disabled = true;
  $('stop').hidden = false;
  let done = 0;
  try {
    for (const passage of chunks) {
      $('ai-status').textContent = `Explaining part ${done + 1} of ${chunks.length}…`;
      const answer = await LocalAI.generate(model, StudyBuddy.buildPrompt(passage, level), StudyBuddy.SCHEMA, { signal: control.signal });
      if (asked !== version) break;
      $('explanations').append(explanationCard(passage, StudyBuddy.readAnswer(answer, passage), done + 1));
      done += 1;
    }
    if (asked === version) $('ai-status').textContent = 'Done. Compare each part with the original.';
  } catch (error) {
    const reason = control.signal.aborted ? 'Stopped.' : `The request failed. ${error.message}`;
    $('ai-status').textContent = `${reason} ${done} of ${chunks.length} parts explained.`;
  }
  $('ask').disabled = false;
  $('stop').hidden = true;
});

$('stop').addEventListener('click', () => running?.abort());
