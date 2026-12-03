import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import express from 'express';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { healthRoutes } from '../server/routes/healthRoutes';
import * as dbModule from '../server/db';
import { config } from '../server/config';

describe('Health Check & Better Stack MongoDB Atlas Monitor (/healthz/db)', () => {
  let server: http.Server;
  let baseUrl: string;
  const originalNodeEnv = config.NODE_ENV;

  beforeAll(async () => {
    const app = express();
    app.use(healthRoutes);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    (config as { NODE_ENV: typeof config.NODE_ENV }).NODE_ENV = originalNodeEnv;
    delete (mongoose.connection as { readyState?: unknown }).readyState;
    delete (mongoose.connection as { db?: unknown }).db;
    delete (mongoose.connection as { host?: unknown }).host;
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('returns 503 unavailable on /healthz/db when MongoDB is disconnected even in non-production', async () => {
    (config as { NODE_ENV: typeof config.NODE_ENV }).NODE_ENV = 'development';
    const pingSpy = vi.spyOn(dbModule, 'pingDB').mockResolvedValue({
      status: 'disconnected',
      connected: false,
    });

    const healthRes = await fetch(`${baseUrl}/healthz`);
    expect(healthRes.status).toBe(200);
    expect((await healthRes.json()).status).toBe('degraded');

    const dbRes = await fetch(`${baseUrl}/healthz/db`);
    expect(dbRes.status).toBe(503);
    expect(dbRes.headers.get('cache-control')).toBe('no-store');
    const body = await dbRes.json();
    expect(body).toMatchObject({
      status: 'unavailable',
      service: 'Obsidian Code',
      database: { status: 'disconnected', connected: false },
    });
    expect(pingSpy).toHaveBeenCalledWith({
      reconnectIfDisconnected: true,
      touchActivity: true,
    });
  });

  it('returns 200 ok with latency and omits internal host on /healthz/db when connected', async () => {
    vi.spyOn(dbModule, 'pingDB').mockResolvedValue({
      status: 'connected',
      connected: true,
      host: 'cluster0-shard-00-00.example.mongodb.net',
      latencyMs: 9,
    });

    const res = await fetch(`${baseUrl}/healthz/db`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      status: 'ok',
      service: 'Obsidian Code',
      database: {
        status: 'connected',
        connected: true,
        latencyMs: 9,
      },
    });
    expect(body.database.host).toBeUndefined();

    const headRes = await fetch(`${baseUrl}/healthz/db`, { method: 'HEAD' });
    expect(headRes.status).toBe(200);
  });

  it('coalesces concurrent /healthz/db requests into a single in-flight probe', async () => {
    let resolveProbe!: (val: { status: string; connected: boolean; latencyMs: number }) => void;
    const pingSpy = vi.spyOn(dbModule, 'pingDB').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProbe = resolve;
        })
    );

    const req1 = fetch(`${baseUrl}/healthz/db`);
    const req2 = fetch(`${baseUrl}/healthz/db`);
    await vi.waitFor(() => expect(pingSpy).toHaveBeenCalledTimes(1));

    resolveProbe({ status: 'connected', connected: true, latencyMs: 5 });
    const [r1, r2] = await Promise.all([req1, req2]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
  });

  it('pingDB reconnects when disconnected, runs admin ping and collection probe, and handles ping errors', async () => {
    let readyState = 0;
    const pingMock = vi.fn().mockResolvedValue({ ok: 1 });
    const toArrayMock = vi.fn().mockResolvedValue([{ name: 'projects' }]);
    const listCollectionsMock = vi.fn(() => ({ toArray: toArrayMock }));

    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => readyState,
    });
    Object.defineProperty(mongoose.connection, 'host', {
      configurable: true,
      get: () => 'atlas.example.mongodb.net',
    });
    Object.defineProperty(mongoose.connection, 'db', {
      configurable: true,
      get: () =>
        readyState === 1
          ? ({
              admin: () => ({ ping: pingMock }),
              listCollections: listCollectionsMock,
            } as unknown as typeof mongoose.connection.db)
          : undefined,
    });

    vi.spyOn(mongoose, 'set').mockImplementation(() => mongoose);
    const connectSpy = vi.spyOn(mongoose, 'connect').mockImplementation(async () => {
      readyState = 1;
      return mongoose;
    });

    const okResult = await dbModule.pingDB({
      reconnectIfDisconnected: true,
      touchActivity: true,
    });
    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(pingMock).toHaveBeenCalledTimes(1);
    expect(listCollectionsMock).toHaveBeenCalledTimes(1);
    expect(toArrayMock).toHaveBeenCalledTimes(1);
    expect(okResult.connected).toBe(true);
    expect(okResult.status).toBe('connected');
    expect(typeof okResult.latencyMs).toBe('number');

    pingMock.mockRejectedValueOnce(new Error('Atlas ping timeout'));
    const failedResult = await dbModule.pingDB({ touchActivity: true });
    expect(failedResult.connected).toBe(false);
    expect(failedResult.status).toBe('error');
  });
});
