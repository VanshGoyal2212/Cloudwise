require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');
const { assess, validate, RATES } = require('./logic');

const { APP_USER, APP_PASS, TOKEN_SECRET, MONGODB_URI, CORS_ORIGIN, PORT = 3000 } = process.env;
if (!APP_USER || !APP_PASS || !TOKEN_SECRET) throw new Error('Set APP_USER, APP_PASS and TOKEN_SECRET');

const sign = s => crypto.createHmac('sha256', TOKEN_SECRET).update(s).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
const memory = [];

let colPromise;
async function getCol() {
  if (!MONGODB_URI) return null;
  if (!colPromise) {
    colPromise = new MongoClient(MONGODB_URI, {
      tls: true,
      serverSelectionTimeoutMS: 5000,
    })
      .connect()
      .then(client => client.db('cloudwise').collection('assessments'))
      .catch(err => {
        colPromise = null;
        throw err;
      });
  }
  return colPromise;
}

const app = express();
app.use(cors({ origin: CORS_ORIGIN || '*' }), express.json({ limit: '10kb' }));

app.get('/health', async (req, res, next) => {
  try {
    const col = await getCol();
    res.json({ status: 'ok', storage: col ? 'mongodb' : 'memory', uptime: process.uptime() });
  } catch (e) { next(e); }
});

app.get('/api/rates', (req, res) => res.json(RATES));

app.post('/api/login', (req, res) => {
  const { user = '', pass = '' } = req.body || {};
  if (!same(String(user), APP_USER) || !same(String(pass), APP_PASS))
    return res.status(401).json({ error: 'Wrong username or password.' });
  const exp = String(Date.now() + 8 * 3600e3);
  res.json({ token: `${exp}.${sign(exp)}` });
});

// Stateless auth: any instance can verify the token without a session store
app.use('/api', (req, res, next) => {
  const [exp, sig] = (req.headers.authorization || '').replace('Bearer ', '').split('.');
  if (!exp || !sig || Number(exp) < Date.now() || !same(sig, sign(exp)))
    return res.status(401).json({ error: 'Please log in again.' });
  next();
});

app.post('/api/assessments', async (req, res, next) => {
  try {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });
    const result = assess(req.body);
    const col = await getCol();
    if (col) await col.insertOne({ ...result }); else memory.unshift(result);
    memory.length = Math.min(memory.length, 20);
    res.status(201).json(result);
  } catch (e) { next(e); }
});

app.get('/api/assessments', async (req, res, next) => {
  try {
    const col = await getCol();
    res.json(col ? await col.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(20).toArray() : memory);
  } catch (e) { next(e); }
});

app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Request failed.' });
});

if (require.main === module) {
  getCol().then(() => {
    app.listen(PORT, () => console.log(`CloudWise API on ${PORT}`));
  });
}

module.exports = app;