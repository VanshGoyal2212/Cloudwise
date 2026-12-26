// EDIT: replace with the rate card and personal variant from your problem statement
const RATES = { currency: 'INR', hours: 730,
  iaas: { perInstanceHour: 4, storageGB: 6, opsFixed: 3000 },
  paas: { perInstanceHour: 6, storageGB: 8, opsFixed: 1000 },
  saas: { perUser: 150, storageGB: 2 } };
const VARIANT = { peakRps: 900, capacity: 100, target: 0.7, min: 2, max: 20 };
// share of peak traffic for each hour, 00:00 to 23:00
const CURVE = [10,8,6,5,5,8,15,30,55,75,90,95,80,70,85,90,80,65,60,70,100,85,50,25];

function recommend({ customCode, control, sensitive, variable, community }) {
  const service = !customCode ? 'SaaS' : control === 'high' ? 'IaaS' : 'PaaS';
  const why = [!customCode ? 'No custom code is needed, so use ready-made software.'
    : control === 'high' ? 'You need control of the OS and runtime.'
    : 'You write code but do not want to manage servers.'];
  let deployment = 'Public';
  if (community) deployment = 'Community';
  else if (sensitive) deployment = variable ? 'Hybrid' : 'Private';
  why.push({ Public: 'No special data or sharing limits, so public cloud is cheapest.',
    Community: 'Several organisations with shared concerns use it.',
    Hybrid: 'Keep sensitive data private and burst to public cloud.',
    Private: 'Sensitive data with steady load suits dedicated infrastructure.' }[deployment]);
  return { service, deployment, why };
}

function simulate(v = VARIANT) {
  const hours = CURVE.map((pct, hour) => {
    const load = Math.round(v.peakRps * pct / 100);
    const need = Math.ceil(load / (v.capacity * v.target));
    const instances = Math.min(v.max, Math.max(v.min, need));
    return { hour, load, instances, overloaded: load > instances * v.capacity };
  });
  const scaled = hours.reduce((s, h) => s + h.instances, 0);
  const fixed = Math.max(...hours.map(h => h.instances)) * 24;
  return { hours, instanceHours: scaled, fixedInstanceHours: fixed,
    savingPercent: Math.round((1 - scaled / fixed) * 100) };
}

function costs({ users, storageGB }, sim) {
  const instanceHours = sim.instanceHours / 24 * RATES.hours;
  const hosted = r => Math.round(instanceHours * r.perInstanceHour + storageGB * r.storageGB + r.opsFixed);
  return { IaaS: hosted(RATES.iaas), PaaS: hosted(RATES.paas),
    SaaS: Math.round(users * RATES.saas.perUser + storageGB * RATES.saas.storageGB) };
}

function validate(b = {}) {
  const n = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
  if (typeof b.name !== 'string' || !b.name.trim()) return 'Enter a project name.';
  if (!n(b.users, 1, 1e6)) return 'Users must be between 1 and 1,000,000.';
  if (!n(b.storageGB, 0, 1e6)) return 'Storage must be between 0 and 1,000,000 GB.';
  if (!n(b.peakRps, 1, 1e5)) return 'Peak requests must be between 1 and 100,000 per second.';
  return null;
}

function assess(b) {
  const sim = simulate({ ...VARIANT, peakRps: b.peakRps });
  return { name: b.name.trim().slice(0, 60), ...recommend(b), costs: costs(b, sim),
    currency: RATES.currency, simulation: sim, createdAt: new Date().toISOString() };
}
module.exports = { recommend, simulate, costs, validate, assess, RATES, VARIANT };
