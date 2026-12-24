const express = require('express');
const { pool } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { classifyGlucose } = require('../../../shared/glucose.js');

const router = express.Router();
router.use(authMiddleware);

function fmt(d) {
  return d.toISOString().slice(0, 10);
}

function buildReport(rows, start, end) {
  const values = rows.map((r) => Number(r.value));
  if (!values.length) {
    return {
      range: { start: fmt(start), end: fmt(end) },
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: rows,
    };
  }
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    range: { start: fmt(start), end: fmt(end) },
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum / values.length) * 10) / 10,
    readings: rows,
  };
}

function getRange(selected, type) {
  const d = new Date(selected);
  d.setHours(0, 0, 0, 0);
  let start, end;
  if (type === 'mtd') {
    start = new Date(d.getFullYear(), d.getMonth(), 1);
    end = d;
  } else if (type === 'monthly') {
    start = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    end = new Date(d.getFullYear(), d.getMonth(), 0);
  } else {
    start = d;
    end = d;
  }
  return { start, end };
}

async function getReportData(userId, date, type) {
  const selected = date ? new Date(date) : new Date();
  if (isNaN(selected)) return null;
  const { start, end } = getRange(selected, type);
  const { rows } = await pool.query(
    `SELECT id, date, slot, value FROM readings
     WHERE user_id = $1 AND date BETWEEN $2 AND $3
     ORDER BY date ASC, slot ASC`,
    [userId, fmt(start), fmt(end)]
  );
  return { rows, start, end };
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildCsv(report) {
  const lines = [];
  lines.push('Sweety Glucose Report');
  lines.push(`Range,${report.range.start} to ${report.range.end}`);
  lines.push(`Readings,${report.count}`);
  lines.push(`Highest (mg/dl),${report.highest ?? ''}`);
  lines.push(`Lowest (mg/dl),${report.lowest ?? ''}`);
  lines.push(`Average (mg/dl),${report.average ?? ''}`);
  lines.push('');
  lines.push('Date,Slot,Value (mg/dl),Status');
  for (const r of report.readings) {
    lines.push([
      csvCell(fmt(new Date(r.date))),
      csvCell(r.slot),
      csvCell(r.value),
      csvCell(classifyGlucose(r.slot, r.value)),
    ].join(','));
  }
  return lines.join('\r\n');
}

// GET /api/reports/export?date=YYYY-MM-DD&type=daily|mtd|monthly
router.get('/export', async (req, res) => {
  const { date, type = 'daily' } = req.query;
  try {
    const data = await getReportData(req.user.id, date, type);
    if (!data) return res.status(400).json({ error: 'Invalid date.' });
    const report = buildReport(data.rows, data.start, data.end);
    const filename = `sweety-report-${report.range.start}-to-${report.range.end}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buildCsv(report));
  } catch {
    res.status(500).json({ error: 'Could not export report.' });
  }
});

// GET /api/reports?date=YYYY-MM-DD&type=daily|mtd|monthly
router.get('/', async (req, res) => {
  const { date, type = 'daily' } = req.query;
  try {
    const data = await getReportData(req.user.id, date, type);
    if (!data) return res.status(400).json({ error: 'Invalid date.' });
    res.json(buildReport(data.rows, data.start, data.end));
  } catch {
    res.status(500).json({ error: 'Could not generate report.' });
  }
});

module.exports = router;
