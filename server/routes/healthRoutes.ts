import { Router, Request, Response } from 'express';
import { config } from '../config';
import { pingDB } from '../db';

const router = Router();

let pendingMonitorProbe: Promise<Awaited<ReturnType<typeof pingDB>>> | null = null;

async function runCoalescedMonitorProbe() {
  if (!pendingMonitorProbe) {
    pendingMonitorProbe = pingDB({
      reconnectIfDisconnected: true,
      touchActivity: true,
    }).finally(() => {
      pendingMonitorProbe = null;
    });
  }
  return pendingMonitorProbe;
}

// Application Health Check Endpoint
router.get('/healthz', async (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const dbStatus = await pingDB();
  const isHealthy = dbStatus.connected || config.NODE_ENV !== 'production';
  return res.status(isHealthy ? 200 : 503).json({
    status: dbStatus.connected ? 'ok' : 'degraded',
    service: 'Obsidian Code',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// Strict MongoDB Atlas Monitor & Keep-Alive Endpoint (for Better Stack Uptime HTTP checks)
router.get('/healthz/db', async (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');

  const dbStatus = await runCoalescedMonitorProbe();
  if (!dbStatus.connected) {
    return res.status(503).json({
      status: 'unavailable',
      service: 'Obsidian Code',
      database: {
        status: dbStatus.status,
        connected: false,
      },
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(200).json({
    status: 'ok',
    service: 'Obsidian Code',
    database: {
      status: dbStatus.status,
      connected: true,
      latencyMs: dbStatus.latencyMs,
    },
    timestamp: new Date().toISOString(),
  });
});

export const healthRoutes = router;
