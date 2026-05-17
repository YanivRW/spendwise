export function uuid(): string {
  // RFC4122 v4-ish, sufficient for client-side IDs
  const rnd = () => Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
  const a = rnd();
  const b = rnd();
  const c = rnd();
  const d = rnd();
  return `${a.slice(0, 8)}-${b.slice(0, 4)}-4${b.slice(4, 7)}-${(((parseInt(c.slice(0, 1), 16) & 0x3) | 0x8).toString(16)) + c.slice(1, 4)}-${c.slice(4, 12)}${d.slice(0, 4)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
