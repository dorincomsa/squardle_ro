import { cryptoSeed, fetchWords, systemClock } from './browser';

describe('browser adapters', () => {
  const URLS = { answers: 'a.txt', dictionary: 'd.txt' };

  it('loads the answer list and the dictionary', async () => {
    const stub = vi.fn(async (url: string) => new Response(url === 'a.txt' ? 'carte\n' : 'carte\nradar\n'));
    await expect(fetchWords(URLS, stub as unknown as typeof fetch).load()).resolves.toEqual({
      answers: 'carte\n',
      dictionary: 'carte\nradar\n',
    });
    expect(stub).toHaveBeenCalledWith('a.txt');
    expect(stub).toHaveBeenCalledWith('d.txt');
  });

  it('rejects on an HTTP error for either list', async () => {
    const stub = async (url: string) => new Response('', { status: url === 'd.txt' ? 404 : 200 });
    await expect(fetchWords(URLS, stub as unknown as typeof fetch).load()).rejects.toThrow('HTTP 404');
  });

  it('rejects on a network failure', async () => {
    const stub = async () => Promise.reject(new TypeError('offline'));
    await expect(fetchWords(URLS, stub as unknown as typeof fetch).load()).rejects.toThrow('offline');
  });

  it('gives a clock and 32-bit seeds', () => {
    expect(systemClock.now()).toBeInstanceOf(Date);
    const s = cryptoSeed.next();
    expect(Number.isInteger(s) && s >= 0 && s < 2 ** 32).toBe(true);
  });
});
