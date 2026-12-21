// Demo only: prints each demo listener's slots, then books and cancels as the demo users.
const B = 'https://ruang-dengar-alpha.vercel.app', P = process.env.DEMO_PASSWORD;
class U { constructor(n) { this.n = n; this.c = new Map(); }
  async r(p, f) { const h = { Cookie: [...this.c].map(([k, v]) => `${k}=${v}`).join('; ') }; if (f) h['X-XSRF-TOKEN'] = decodeURIComponent(this.c.get('XSRF-TOKEN') ?? '');
    const r = await fetch(B + p, { method: f ? 'POST' : 'GET', body: f ? new URLSearchParams(f) : undefined, headers: h, redirect: 'manual' });
    for (const x of r.headers.getSetCookie()) { const [a] = x.split(';'); const i = a.indexOf('='); this.c.set(a.slice(0, i), a.slice(i + 1)); } return r; }
  async in() { await this.r('/login'); const r = await this.r('/login', { email: `${this.n}@ruangdengar.test`, password: P }); this.ok = r.headers.get('location'); return this; }
  async t(p) { return (await (await this.r(p)).text()); } }
const teks = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
for (const n of ['relawan', 'mahasiswa', 'raka', 'putri', 'galih', 'psikolog', 'psikolog2', 'maya', 'andi', 'rina']) {
  const u = await new U(n).in(); const s = teks(await u.t('/listener/slots')); console.log(`CEK ${n}: ${s.split('Slot mendatang')[1]?.split('Ruang Dengar adalah')[0].trim() ?? s.slice(0, 80)}`); }
for (const n of ['muda', 'remaja', 'dewasa']) {
  const u = await new U(n).in(); const s = teks(await u.t('/sessions')); console.log(`CEK ${n} sesi: ${s.split('Akan datang')[1]?.split('Riwayat')[0].trim() ?? '-'}`);
  if (n === 'dewasa') continue;
  const lama = new Set([...(await u.t('/sessions')).matchAll(/sessions\/(\d+)\/cancel/g)].map((m) => m[1]));
  const b = await u.r('/booking', { topic: 'cerita', now: 1 }); const h = await u.t(new URL(b.headers.get('location'), B).pathname);
  console.log(`CEK ${n} booking: ${h.match(/Sesi berhasil[^<]*|Belum ada[^<]*/)?.[0].trim() ?? 'HTTP ' + b.status}`);
  const baru = [...(await u.t('/sessions')).matchAll(/sessions\/(\d+)\/cancel/g)].map((m) => m[1]).find((i) => !lama.has(i));
  if (baru) console.log(`CEK ${n} batal: ${(await u.r(`/sessions/${baru}/cancel`, { x: 1 })).status}`); }
