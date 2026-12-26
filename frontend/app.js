const $ = id => document.getElementById(id);
let token = '';
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

async function api(path, body) {
  const res = await fetch(window.API_URL + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
const run = fn => async e => {
  e.preventDefault(); $('msg').textContent = 'Working…';
  try { await fn(e.target); $('msg').textContent = ''; }
  catch (err) { $('msg').textContent = err.message; }
};
function show(r) {
  $('out').hidden = false;
  $('verdict').textContent = `${r.service} on ${r.deployment} cloud`;
  $('why').replaceChildren(...r.why.map(w => el('li', w)));
  $('costs').replaceChildren(...Object.entries(r.costs).map(([k, v]) => {
    const tr = el('tr', ''); tr.append(el('th', k), el('td', `${r.currency} ${v.toLocaleString('en-IN')}`));
    if (k === r.service) tr.className = 'pick';
    return tr;
  }));
  const top = Math.max(...r.simulation.hours.map(h => h.instances));
  $('chart').replaceChildren(...r.simulation.hours.map(h => {
    const bar = el('div', h.instances);
    bar.style.height = (h.instances / top * 100) + '%';
    bar.title = `${h.hour}:00, ${h.load} req/s, ${h.instances} servers`;
    if (h.overloaded) bar.className = 'over';
    return bar;
  }));
  $('saving').textContent = `Hours 0 to 23. Auto-scaling uses ${r.simulation.savingPercent}% fewer server-hours than running the peak all day. Red bars are over capacity.`;
}
async function history() {
  const list = await api('/api/assessments');
  $('history').replaceChildren(...list.map(r => {
    const b = el('button', `${r.name}: ${r.service}, ${r.deployment}`);
    b.onclick = () => show(r);
    const li = el('li', ''); li.append(b); return li;
  }));
}
$('login').onsubmit = run(async f => {
  token = (await api('/api/login', Object.fromEntries(new FormData(f)))).token;
  f.hidden = true; $('app').hidden = false; await history();
});
$('assess').onsubmit = run(async f => {
  const b = Object.fromEntries(new FormData(f));
  for (const k of ['users', 'storageGB', 'peakRps']) b[k] = Number(b[k]);
  for (const k of ['customCode', 'sensitive', 'variable', 'community']) b[k] = k in b;
  show(await api('/api/assessments', b)); await history();
});
