import { describe, expect, test } from 'vitest';
import { OwnAddress } from '../../src/http/own-address.js';

const ownAddress = new OwnAddress();
const PORT = 4317;

/** Whether a request with these headers, come in on the server's port, is let in. */
const allows = (host: string | undefined, origin?: string) =>
  ownAddress.allows({ host, origin, port: PORT });

describe('a request made to the server’s own address', () => {
  test('is let in under each name of this machine', () => {
    expect(allows('localhost:4317')).toBe(true);
    expect(allows('127.0.0.1:4317')).toBe(true);
    expect(allows('[::1]:4317')).toBe(true);
  });

  test('is let in from the server’s own pages', () => {
    expect(allows('localhost:4317', 'http://localhost:4317')).toBe(true);
    expect(allows('localhost:4317', 'http://127.0.0.1:4317')).toBe(true);
  });

  test('may leave the port out only when the server is on the web’s own port', () => {
    expect(ownAddress.allows({ host: 'localhost', origin: undefined, port: 80 })).toBe(true);
    expect(allows('localhost')).toBe(false);
  });
});

describe('a request meant for somewhere else', () => {
  test('is refused when it names another host: a site’s name made to point at this machine', () => {
    expect(allows('attacker.example:4317')).toBe(false);
    expect(allows('localhost.attacker.example:4317')).toBe(false);
  });

  test('is refused when it names another port of this machine', () => {
    expect(allows('localhost:9999')).toBe(false);
  });

  test('is refused when it names no host at all', () => {
    expect(allows(undefined)).toBe(false);
  });

  test('is refused when a page of another site sent it', () => {
    expect(allows('localhost:4317', 'https://attacker.example')).toBe(false);
    expect(allows('localhost:4317', 'http://localhost:9999')).toBe(false);
    expect(allows('localhost:4317', 'null')).toBe(false);
  });
});
