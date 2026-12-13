import { cryptoSeed, fetchWords, systemClock } from './browser';

describe('browser adapters', () => {
  it('loads the word list text', async () => {
    const stub = vi.fn(async () => new Response('carte\nradar\n'));
    await expect(fetchWords('w.txt', stub as unknown as typeof fetch).load()).resolves.toBe('carte\nradar\n');
    expect(stub).toHaveBeenCalledWith('w.txt');
  });

  it('rejects on an HTTP error', async () => {
    const stub = async () => new Response('', { status: 404 });
    await expect(fetchWords('w.txt', stub as unknown as typeof fetch).load()).rejects.toThrow('HTTP 404');
  });

  it('rejects on a network failure', async () => {
    const stub = async () => Promise.reject(new TypeError('offline'));
    await expect(fetchWords('w.txt', stub as unknown as typeof fetch).load()).rejects.toThrow('offline');
  });

  it('gives a clock and 32-bit seeds', () => {
    expect(systemClock.now()).toBeInstanceOf(Date);
    const s = cryptoSeed.next();
    expect(Number.isInteger(s) && s >= 0 && s < 2 ** 32).toBe(true);
  });
});
