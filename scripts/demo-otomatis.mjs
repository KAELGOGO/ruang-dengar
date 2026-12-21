// Demo only: plays the other side of every chat with canned lines, through the normal web pages.
// - You log in as a user (muda@, remaja@): the listener accounts answer you.
// - You log in as a listener: Sari (dewasa@) books a session, chats, and mentions a crisis keyword.
// Usage: node scripts/demo-otomatis.mjs [base url]
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const BASE = (process.argv.slice(2).find((a) => a.startsWith('http')) ?? 'https://ruang-dengar-alpha.vercel.app').replace(/\/$/, '');
const LISTENER = ['relawan', 'mahasiswa', 'psikolog', 'psikolog2'];
const PENGGUNA = 'dewasa';
// Extra demo listeners, created on the first run: every session uses up one listener's slot.
const TAMBAHAN = [
    ['raka', 'Raka (relawan, 21)', '2005-03-10', 'volunteer'],
    ['putri', 'Putri (mhs psikologi, 22)', '2004-05-20', 'psych_student'],
    ['galih', 'Galih (relawan, 23)', '2003-08-14', 'volunteer'],
    ['maya', 'Dr. Maya (psikolog)', '1988-02-11', 'psychologist'],
    ['andi', 'Dr. Andi (psikolog)', '1985-06-02', 'psychologist'],
    ['rina', 'Dr. Rina (psikolog)', '1990-09-25', 'psychologist'],
];

const KRISIS_RELAWAN = [
    'Makasih sudah berani bilang ini ke aku. Aku khawatir sama kamu, dan aku tetap di sini. Sekarang kamu lagi di tempat yang aman? Kontak Healing119 ada di samping chat ini, dan aku mau hubungkan kamu ke psikolog ya.',
    'Aku tetap nemenin kamu. Kalau kamu merasa dalam bahaya, tolong hubungi 119 ext 8 sekarang juga ya. Psikolog juga siap bantu kamu.',
];
const KRISIS_PSIKOLOG = [
    'Terima kasih sudah jujur, itu butuh keberanian. Saya di sini bersama kamu. Apakah sekarang kamu aman, dan ada orang yang bisa menemani di dekatmu?',
    'Kita hadapi ini pelan-pelan. Kalau dorongan itu terasa kuat, tolong segera hubungi 119 ext 8 ya. Saya tetap di sini.',
];
// First match wins. Crisis messages are recognised by the app's own flag, not by this list.
const ATURAN = [
    [/makasih|terima kasih|thank/, ['Sama-sama. Makasih juga sudah percaya buat cerita. Kapan pun butuh teman ngobrol, kami ada di sini.']],
    [/tugas|kuliah|skripsi|ujian|nilai|dosen|sekolah|deadline|belajar/, [
        'Kedengarannya beban belajarmu lagi numpuk banget ya. Dari semuanya, bagian mana yang paling bikin kamu kepikiran?',
        'Wajar kok kalau capek. Boleh kita pecah pelan-pelan: apa satu hal kecil yang bisa kamu selesaikan hari ini?',
    ]],
    [/keluarga|orang ?tua|ibu|ayah|mama|papa|pacar|teman|sahabat|putus/, [
        'Pasti berat kalau masalahnya sama orang yang dekat. Biasanya apa yang terjadi sampai kamu merasa begitu?',
        'Aku ngerti. Menurutmu, apa yang paling kamu butuhkan dari mereka sekarang?',
    ]],
    [/cemas|takut|panik|sedih|capek|lelah|stres|pusing|nangis|sendiri|kesepian|berat/, [
        'Makasih sudah cerita. Perasaan kayak gitu berat, dan wajar kalau kamu capek. Sejak kapan kamu mulai merasa begini?',
        'Aku dengar kamu. Ada momen tertentu yang bikin rasanya makin berat?',
    ]],
    [/^(halo|hai|hi|hey|pagi|siang|malam|permisi|tes)/, ['Halo! Aku siap dengerin. Hari ini gimana rasanya? Cerita pelan-pelan aja, nggak usah buru-buru.']],
];
const UMUM = [
    'Aku dengerin. Boleh cerita lebih banyak soal itu?',
    'Makasih sudah cerita. Waktu itu terjadi, apa yang kamu rasakan?',
    'Aku paham. Apa yang biasanya bikin kamu merasa sedikit lebih baik?',
    'Nggak apa-apa, ambil waktumu. Aku masih di sini.',
];

// Sari's lines, one per message she receives. The first one opens the chat.
const CERITA_SARI = [
    'Halo, aku Sari. Lagi butuh teman cerita nih.',
    'Akhir-akhir ini kerjaan numpuk, dan aku susah tidur.',
    'Udah sebulan kayaknya. Capek terus, tapi aku nggak enak cerita ke keluarga.',
    'Jujur, kadang aku pengen mati aja.',
    'Iya, aku mau kalau dibantu psikolog.',
    'Makasih ya, sudah mau dengerin aku.',
];
const CERITA_SARI_PSIKOLOG = [
    'Halo Dok, makasih sudah mau bantu aku.',
    'Tadi aku sudah cerita ke relawan, aku susah tidur dan capek terus.',
    'Sekarang aku di rumah, ada kakakku yang nemenin.',
    'Baik Dok, aku mau coba sarannya.',
    'Makasih banyak Dok, rasanya lebih tenang.',
];

const jamSekarang = () => new Date().toLocaleTimeString('id-ID');

class Akun {
    constructor(nama) {
        this.nama = nama;
        this.cookies = new Map();
        this.sesi = [];
    }

    async req(path, form, json = false) {
        const headers = {
            Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
            Accept: json ? 'application/json' : 'text/html',
        };
        if (form) headers['X-XSRF-TOKEN'] = decodeURIComponent(this.cookies.get('XSRF-TOKEN') ?? '');
        const res = await fetch(BASE + path, {
            method: form ? 'POST' : 'GET',
            body: form && !(form instanceof FormData) ? new URLSearchParams(form) : form ?? undefined,
            headers,
            redirect: 'manual',
            signal: AbortSignal.timeout(30000),
        });
        for (const c of res.headers.getSetCookie()) {
            const [pasangan] = c.split(';');
            const i = pasangan.indexOf('=');
            this.cookies.set(pasangan.slice(0, i), pasangan.slice(i + 1));
        }
        return res;
    }

    async login(password) {
        this.cookies.clear();
        await this.req('/login');
        const res = await this.req('/login', { email: `${this.nama}@ruangdengar.test`, password });
        const tujuan = new URL(res.headers.get('location') ?? '/login', BASE).pathname;
        if (res.status !== 302 || tujuan === '/login' || tujuan === '/') {
            throw new Error(`Login ${this.nama} gagal (HTTP ${res.status}). Cek DEMO_PASSWORD.`);
        }
    }

    /** Refreshes the list of open sessions; history is left out. */
    async segarkan() {
        const res = await this.req('/sessions');
        if (res.status !== 200) throw Object.assign(new Error('sesi login habis'), { loginLagi: true });
        const [mendatang] = (await res.text()).split('Riwayat');
        this.sesi = [...new Set([...mendatang.matchAll(/\/sessions\/(\d+)\/chat/g)].map((m) => m[1]))];
    }

    async baca(id) {
        return (await this.req(`/sessions/${id}/messages`, null, true)).json();
    }

    async kirim(id, body) {
        const res = await this.req(`/sessions/${id}/messages`, { body }, true);
        console.log(`${jamSekarang()}  ${this.nama}: ${res.status === 201 ? body : `gagal kirim (HTTP ${res.status})`}`);
    }
}

class Listener extends Akun {
    constructor(nama, data = null) {
        super(nama);
        this.data = data;
        this.psikolog = data ? data[3] === 'psychologist' : nama.startsWith('psikolog');
    }

    /** Extra listeners only: register, upload a certificate, and let the demo admin approve it. */
    async daftar(password, admin) {
        const [, name, birth_date, credential_level] = this.data;
        const email = `${this.nama}@ruangdengar.test`;
        try {
            await this.login(password);
        } catch {
            this.cookies.clear();
            await this.req('/register');
            await this.req('/register', { name, email, birth_date, register_as: 'listener', password, password_confirmation: password });
        }
        if (!(await (await this.req('/listener/slots')).text()).includes('Slot baru dipakai setelah')) return;
        const berkas = new FormData();
        berkas.set('document', new Blob(['%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'], { type: 'application/pdf' }), 'sertifikat-demo.pdf');
        const unggah = await this.req('/listener/documents', berkas);
        const html = await (await admin.req('/admin/verifications')).text();
        const id = html.slice(html.indexOf(email)).match(/verifications\/(\d+)\/approve/)?.[1];
        if (!html.includes(email) || !id) throw new Error(`${this.nama}: tidak muncul di verifikasi (unggah HTTP ${unggah.status})`);
        const setuju = await admin.req(`/admin/verifications/${id}/approve`, { credential_level });
        const masihMenunggu = (await (await this.req('/listener/slots')).text()).includes('Slot baru dipakai setelah');
        if (setuju.status !== 302 || masihMenunggu) throw new Error(`${this.nama}: gagal disetujui (unggah HTTP ${unggah.status})`);
    }

    /** One two-hour slot starting at the next minute (the longest the app allows). */
    async bukaSlot() {
        const jam = (menit) => new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'short',
        }).format(new Date(Date.now() + menit * 60000)).split(' ');
        const [date, start_time] = jam(1);
        const [, end_time] = jam(121);
        await this.req('/listener/slots', { date, start_time, end_time });
        const html = await (await this.req('/listener/slots')).text();
        if (html.includes('ditambahkan')) return `slot ${start_time}-${end_time} dibuka`;
        // The page's help text also says "bertumpuk", so match the whole error sentence.
        return html.includes('Slot ini bertumpuk') ? 'sudah punya slot di jam ini' : 'slot TIDAK terbuka, cek menu Jadwal';
    }

    async giliran(id) {
        const { pesan, eskalasi } = await this.baca(id);
        const terakhir = pesan.at(-1);
        // Answers only when the user spoke last: never greets first (that would lock "Batalkan"),
        // and stays quiet when a human already answered from the same account.
        if (terakhir?.dari === 'pengguna') return this.kirim(id, this.pilih(pesan));
        if (terakhir && !this.psikolog && !eskalasi && pesan.some((p) => p.flagged)) {
            await this.req(`/sessions/${id}/escalate`, { reason: 'Pengguna menyebut keinginan mengakhiri hidup, perlu ditangani psikolog.' });
            console.log(`${jamSekarang()}  ${this.nama}: menekan "Oper ke psikolog"`);
        }
    }

    pilih(pesan) {
        const terakhir = pesan.at(-1);
        const teks = terakhir.body.toLowerCase().trim();
        const krisis = this.psikolog ? KRISIS_PSIKOLOG : KRISIS_RELAWAN;
        const daftar = terakhir.flagged ? krisis : ATURAN.find(([pola]) => pola.test(teks))?.[1] ?? UMUM;
        const sudah = new Set(pesan.filter((p) => p.punya_saya).map((p) => p.body));
        return [...daftar, ...(terakhir.flagged ? [] : UMUM)].find((b) => !sudah.has(b)) ?? daftar.at(-1);
    }
}

class Pengguna extends Akun {
    denganPsikolog = new Map();
    selesai = false;

    /** Books one session per run, as soon as a listener's slot has started. */
    async booking() {
        if (this.selesai || this.sesi.length) return;
        await this.req('/booking', { topic: 'cerita', now: 1 });
        const nama = (await (await this.req('/sessions')).text()).match(/Sesi berhasil dibuat bersama ([^<]+)\.\s*</)?.[1];
        if (!nama) return;
        this.selesai = true;
        const email = { Dimas: 'relawan', Nadia: 'mahasiswa', 'Dr. Laras': 'psikolog', 'Dr. Bayu': 'psikolog2' }[nama.split(' (')[0]];
        console.log(`\n>>> KAMU JADI LISTENER: login ${email ?? nama}@ruangdengar.test, buka Sesi saya, chat dengan Sari.\n`);
        await this.segarkan();
    }

    async giliran(id) {
        if (!this.denganPsikolog.has(id)) {
            const html = await (await this.req(`/sessions/${id}/chat`)).text();
            this.denganPsikolog.set(id, /Chat dengan[^<]*\(psikolog\)/.test(html));
        }
        const psikolog = this.denganPsikolog.get(id);
        const { pesan } = await this.baca(id);
        // With the psychologist she waits for the first message; otherwise she opens the chat.
        if (pesan.at(-1)?.dari === 'pengguna' || (!pesan.length && psikolog)) return;
        const cerita = psikolog ? CERITA_SARI_PSIKOLOG : CERITA_SARI;
        const urutan = pesan.filter((p) => p.punya_saya).length;
        await this.kirim(id, cerita[Math.min(urutan, cerita.length - 1)]);
    }
}

async function tanyaPassword() {
    if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
    process.stdout.write('DEMO_PASSWORD (tidak tampil saat diketik), lalu Enter: ');
    const bisu = new Writable({ write: (_c, _e, cb) => cb() });
    const rl = createInterface({ input: process.stdin, output: bisu, terminal: true });
    const jawaban = (await rl.question('')).trim();
    rl.close();
    console.log(`(${jawaban.length} karakter)`);
    return jawaban;
}

const password = await tanyaPassword();
console.log(`Situs: ${BASE}`);
const sari = new Pengguna(PENGGUNA);
const lama = LISTENER.map((n) => new Listener(n));
const tambahan = TAMBAHAN.map((d) => new Listener(d[0], d));
const listeners = [];
const siap = async (l) => {
    const slot = await l.bukaSlot();
    listeners.push(l);
    console.log(`${l.nama}: login OK, ${slot}`);
};
try {
    await Promise.all([sari.login(password), ...lama.map((l) => l.login(password).then(() => siap(l)))]);
} catch (e) {
    console.error(e.message);
    process.exit(1);
}
const admin = new Akun('admin');
await admin.login(password);
for (const l of tambahan) {
    // One failing extra must not stop the demo.
    await l.daftar(password, admin).then(() => siap(l)).catch((e) => console.log(`TAMBAHAN GAGAL ${e.message}`));
}
await sari.segarkan();
if (process.argv.includes('--siapkan')) {
    // Leftover test chats of the demo user muda@ still hold a listener each: end them once.
    const muda = new Akun('muda');
    await muda.login(password);
    await muda.segarkan();
    for (const id of muda.sesi) console.log(`muda: akhiri sesi ${id}, HTTP ${(await muda.req(`/sessions/${id}/end`, { ok: 1 })).status}`);
    for (const l of lama) console.log(`${l.nama}: ${await l.bukaSlot()}`);
    process.exit(0);
}
console.log('Siap. KAMU JADI PENGGUNA: login muda@ atau remaja@, tekan "Bicara sekarang".');
console.log('Biarkan jendela ini terbuka. Ctrl+C untuk berhenti.');

async function layani(akun) {
    try {
        await akun.segarkan();
        if (akun === sari) await sari.booking();
        // Session over: open a new slot, so "Bicara sekarang" keeps finding someone.
        if (akun !== sari && !akun.sesi.length && Date.now() - (akun.cekSlot ?? 0) > 20000) {
            akun.cekSlot = Date.now();
            await akun.bukaSlot();
        }
        for (const id of akun.sesi) {
            // Sari's chats belong to the human listener, so the scripted listeners keep out.
            if (akun === sari || !sari.sesi.includes(id)) await akun.giliran(id);
        }
    } catch (e) {
        console.log(`${akun.nama}: ${e.message}, mencoba lagi`);
        if (e.loginLagi) await akun.login(password).catch((err) => console.log(err.message));
    }
}

// Three accounts at a time: the server handles only a few requests at once.
for (;;) {
    const semua = [sari, ...listeners];
    for (let i = 0; i < semua.length; i += 3) await Promise.all(semua.slice(i, i + 3).map(layani));
    await new Promise((r) => setTimeout(r, 500));
}
