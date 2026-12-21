// Demo only: prints each demo listener's slots, then books and cancels as the demo users.
const B = 'https://ruang-dengar-alpha.vercel.app', P = process.env.DEMO_PASSWORD;
class U { constructor(n) { this.n = n; this.c = new Map(); }
  async r(p, f) { const h = { Cookie: [...this.c].map(([k, v]) => `${k}=${v}`).join('; ') }; if (f) h['X-XSRF-TOKEN'] = decodeURIComponent(this.c.get('XSRF-TOKEN') ?? '');
    const r = await fetch(B + p, { method: f ? 'POST' : 'GET', body: f && !(f instanceof FormData) ? new URLSearchParams(f) : f ?? undefined, headers: h, redirect: 'manual' });
    for (const x of r.headers.getSetCookie()) { const [a] = x.split(';'); const i = a.indexOf('='); this.c.set(a.slice(0, i), a.slice(i + 1)); } return r; }
  async in() { await this.r('/login'); const r = await this.r('/login', { email: `${this.n}@ruangdengar.test`, password: P }); this.ok = r.headers.get('location'); return this; }
  async t(p) { return (await (await this.r(p)).text()); } }
const teks = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
for (const n of ['psikolog', 'psikolog2', 'relawan', 'mahasiswa']) {
  const u = await new U(n).in(); const t = teks(await u.t('/listener/slots')); console.log(`CEK ${n}: ${t.split('Slot mendatang')[1]?.split('Ruang Dengar adalah')[0].trim()}`); }
