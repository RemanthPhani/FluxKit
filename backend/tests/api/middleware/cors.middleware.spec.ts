import type { RequestHandler } from 'express';

function makeReq(origin?: string): Record<string, unknown> { return { method: 'GET', headers: origin ? { origin } : {} }; }
function makeRes() { const headers: Record<string, string | number | readonly string[]> = {}; return { headers, setHeader(name: string, value: string | number | readonly string[]) { headers[name.toLowerCase()] = value; }, getHeader(name: string) { return headers[name.toLowerCase()]; }, end: jest.fn() }; }
function loadCors(envValue: string | undefined): RequestHandler {
  let middleware!: RequestHandler;
  jest.isolateModules(() => {
    if (envValue === undefined) delete process.env.ALLOWED_ORIGINS; else process.env.ALLOWED_ORIGINS = envValue;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../../src/api/middleware/cors.middleware') as { corsMiddleware: RequestHandler };
    middleware = mod.corsMiddleware;
  });
  return middleware;
}

describe('corsMiddleware', () => {
  afterEach(() => { delete process.env.ALLOWED_ORIGINS; jest.resetModules(); });

  it('does not set ACAO when ALLOWED_ORIGINS is absent', () => {
    const middleware = loadCors(undefined);
    const res = makeRes();
    middleware(makeReq('http://evil.com') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('reflects a matching origin in ACAO', () => {
    const middleware = loadCors('http://localhost:4200');
    const res = makeRes();
    middleware(makeReq('http://localhost:4200') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:4200');
  });

  it('does not set ACAO for non-listed origin', () => {
    const middleware = loadCors('http://localhost:4200');
    const res = makeRes();
    middleware(makeReq('http://evil.com') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
