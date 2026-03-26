const insightsService = require('../services/insights.service');

async function dashboardStats(req, res) {
  const stats = await insightsService.getDashboardStats(req.user.id);
  res.json(stats);
}

async function insights(req, res) {
  const data = await insightsService.getInsights(req.user.id);
  res.json(data);
}

async function topPriority(req, res) {
  const contacts = await insightsService.getTopPriorityContacts(req.user.id, 10);
  res.json({ items: contacts });
}

async function stale(req, res) {
  const items = await insightsService.getStaleContacts(req.user.id, 10);
  res.json({ items });
}

module.exports = { dashboardStats, insights, topPriority, stale };

