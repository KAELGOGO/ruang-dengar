// Demo only: prints each demo listener's slots, then books and cancels as the demo users.
const B = 'https://ruang-dengar-alpha.vercel.app', P = process.env.DEMO_PASSWORD;
class U { constructor(n) { this.n = n; this.c = new Map(); }
  async r(p, f) { const h = { Cookie: [...this.c].map(([k, v]) => `${k}=${v}`).join('; ') }; if (f) h['X-XSRF-TOKEN'] = decodeURIComponent(this.c.get('XSRF-TOKEN') ?? '');
    const r = await fetch(B + p, { method: f ? 'POST' : 'GET', body: f && !(f instanceof FormData) ? new URLSearchParams(f) : f ?? undefined, headers: h, redirect: 'manual' });
    for (const x of r.headers.getSetCookie()) { const [a] = x.split(';'); const i = a.indexOf('='); this.c.set(a.slice(0, i), a.slice(i + 1)); } return r; }
  async in() { await this.r('/login'); const r = await this.r('/login', { email: `${this.n}@ruangdengar.test`, password: P }); this.ok = r.headers.get('location'); return this; }
  async t(p) { return (await (await this.r(p)).text()); } }
const teks = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const u = await new U('raka').in();
console.log('CEK profil:', teks(await u.t('/listener/profile')).match(/Status verifikasi.{0,60}/)?.[0]);
const d = new FormData(); d.set('document', new Blob(['%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'], { type: 'application/pdf' }), 'sertifikat-demo.pdf');
const r = await u.r('/listener/documents', d); console.log('CEK unggah: HTTP', r.status, r.headers.get('location') ?? teks(await r.text()).slice(0, 200));
console.log('CEK dokumen:', teks(await u.t('/listener/profile')).match(/Dokumen kredensial.{0,220}/)?.[0]);
const a = await new U('admin').in(); const v = teks(await a.t('/admin/verifications')); console.log('CEK admin:', v.slice(v.indexOf('Verifikasi listener'), v.indexOf('Verifikasi listener') + 900));
