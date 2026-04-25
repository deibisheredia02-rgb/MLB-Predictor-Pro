const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const teamsRouter = require('./routes/teams');
const scheduleRouter = require('./routes/schedule');
const playersRouter = require('./routes/players');
const predictionsRouter = require('./routes/predictions');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST'],
}));

app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

app.use('/api/teams', teamsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/players', playersRouter);
app.use('/api/predict', predictionsRouter);

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
