import type { RequestHandler } from 'express';

function makeReq(origin?: string): Record<string, unknown> {
  return { method: 'GET', headers: origin ? { origin } : {} };
}
function makeRes(): { headers: Record<string, string | number | readonly string[]>; setHeader(n: string, v: string | number | readonly string[]): void; getHeader(n: string): string | number | readonly string[] | undefined; end: jest.Mock } {
  const headers: Record<string, string | number | readonly string[]> = {};
  return { headers, setHeader(name, value) { headers[name.toLowerCase()] = value; }, getHeader(name) { return headers[name.toLowerCase()]; }, end: jest.fn() };
}
function loadCors(envValue: string | undefined): RequestHandler {
  let middleware!: RequestHandler;
  jest.isolateModules(() => {
    if (envValue === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = envValue;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../../src/api/middleware/cors.middleware') as { corsMiddleware: RequestHandler };
    middleware = mod.corsMiddleware;
  });
  return middleware;
}

describe('corsMiddleware', () => {
  afterEach(() => { delete process.env.ALLOWED_ORIGINS; jest.resetModules(); });

  it('does not set ACAO header when ALLOWED_ORIGINS is absent', () => {
    const middleware = loadCors(undefined);
    const res = makeRes();
    middleware(makeReq('http://attacker.com') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not set ACAO header when ALLOWED_ORIGINS is empty string', () => {
    const middleware = loadCors('');
    const res = makeRes();
    middleware(makeReq('http://attacker.com') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('reflects a matching origin in ACAO', () => {
    const middleware = loadCors('http://localhost:4200,http://example.com');
    const res = makeRes();
    middleware(makeReq('http://localhost:4200') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:4200');
  });

  it('does not set ACAO for a non-listed origin', () => {
    const middleware = loadCors('http://localhost:4200');
    const res = makeRes();
    middleware(makeReq('http://evil.com') as never, res as never, jest.fn());
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
