const express = require('express');
const router = express.Router();
const { version } = require('../../package.json');

// GET /health/live — liveness: is the process alive?
router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// GET /health/ready — readiness: is the app ready to serve traffic?
// Add dependency checks here (DB, cache, external APIs, etc.)
router.get('/ready', async (req, res) => {
    const checks = await runChecks();
    const allHealthy = checks.every((c) => c.status === 'ok');

    res.status(allHealthy ? 200 : 503).json({
        status: allHealthy ? 'ok' : 'degraded',
        version,
        environment: process.env.NODE_ENV || 'development',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        checks,
    });
});

// GET /health — combined summary (convenience endpoint)
router.get('/', async (req, res) => {
    const checks = await runChecks();
    const allHealthy = checks.every((c) => c.status === 'ok');

    res.status(allHealthy ? 200 : 503).json({
        status: allHealthy ? 'ok' : 'degraded',
        version,
        environment: process.env.NODE_ENV || 'development',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        checks,
    });
});

/**
 * Run all dependency checks.
 * Add a check object per external dependency you want to monitor.
 * Each check must return: { name, status: 'ok'|'error', [message] }
 */
async function runChecks() {
    const results = await Promise.allSettled([
        // Example: checkDatabase(),
        // Example: checkRedis(),
    ]);

    return results.map((r) =>
        r.status === 'fulfilled'
            ? r.value
            : { name: 'unknown', status: 'error', message: r.reason?.message }
    );
}

module.exports = router;
