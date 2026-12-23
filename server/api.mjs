// Server Pulau Mikir: satu fungsi Neon. Semua rute memakai POST berisi JSON, lihat RUTE di bawah.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import { GIM, USIA, TINGKAT, SOAL, bintang, menang, nilai } from '../soal.js';

const ASAL = 'https://bagwj.github.io', HARI_SESI = "now() + interval '180 days'";
const db = new pg.Pool({ connectionString:process.env.DATABASE_URL, max:5 });
db.on('error', e => console.error('koneksi database terputus:', e.message));   // tanpa ini, koneksi menganggur yang diputus server mematikan proses
const tanya = async (sql, isi) => (await db.query(sql, isi)).rows;

class Tolak extends Error { constructor(status, pesan) { super(pesan); this.status = status; } }
const tolak = (status, pesan) => { throw new Tolak(status, pesan); };

/* ---------- Password, kode, token ---------- */
const sha = s => createHash('sha256').update(s).digest('hex');
const hitung = (sandi, garam) => promisify(scrypt)(sandi.normalize('NFC'), garam, 32, { N:2 ** 17, r:8, p:1, maxmem:2 ** 28 });
const acakSandi = async sandi => { const g = randomBytes(16); return `${g.toString('hex')}:${(await hitung(sandi, g)).toString('hex')}`; };
const cocokSandi = async (sandi, simpanan) => { const [g, h] = simpanan.split(':').map(x => Buffer.from(x, 'hex')); return timingSafeEqual(await hitung(sandi, g), h); };
const PALSU = '00'.repeat(16) + ':' + '00'.repeat(32);   // bentuknya sah, tapi tidak cocok dengan password mana pun
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // tanpa I, L, O, 0, 1 yang mudah tertukar
const kodeBaru = () => Array.from({ length:16 }, (_, i) => (i && i % 4 === 0 ? '-' : '') + HURUF[randomInt(HURUF.length)]).join('');
const rapikan = kode => typeof kode === 'string' ? kode.slice(0, 40).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1') : '';   // 0 dan O, juga 1, I, dan L, dianggap sama
const tokenBaru = () => randomBytes(32).toString('base64url');

/* ---------- Pemeriksaan masukan ---------- */
const bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const cekNama = v => typeof v === 'string' && /^[a-z0-9-]{3,16}$/.test(v) ? v : tolak(400, 'Nama harus 3 sampai 16 huruf kecil, angka, atau tanda hubung.');
const cekSandi = (v, nama) => typeof v === 'string' && v.length >= 8 && v.length <= 72 && v !== nama ? v : tolak(400, 'Password harus 8 sampai 72 karakter dan berbeda dari nama.');
const cekProfil = d => USIA.includes(d.usia) && bulat(d.avatar, 0, 7) || tolak(400, 'Usia atau hewan tidak dikenal.');
const cekTingkat = d => typeof d.gim === 'string' && Object.hasOwn(GIM, d.gim) && USIA.includes(d.usia) && bulat(d.tingkat, 1, TINGKAT);

// Percobaan dicatat dulu baru dihitung, supaya percobaan yang datang serentak tidak lolos bersama.
async function jatah(kunci, maks) {
  const [{ id }] = await tanya('insert into gagal (kunci) values ($1) returning id', [kunci]);
  const [{ n }] = await tanya("select count(*)::int as n from gagal where kunci = $1 and pada > now() - interval '15 minutes'", [kunci]);
  const lepas = () => tanya('delete from gagal where id = $1', [id]);   // dipanggil kalau percobaannya benar
  if (n > maks) { await lepas(); tolak(429, 'Terlalu banyak percobaan yang salah. Coba lagi 15 menit lagi.'); }
  return lepas;
}

/* ---------- Rute tanpa sesi ---------- */
const TERBUKA = {
  async daftar(d) {
    const nama = cekNama(d.nama), sandi = cekSandi(d.sandi, nama); cekProfil(d);
    if (d.izin !== true) tolak(400, 'Persetujuan orang tua diperlukan.');
    const kemajuan = Object.entries(d.kemajuan ?? {}).map(([k, b]) => { const [gim, usia, tingkat] = k.split(':'); return { gim, usia:+usia, tingkat:+tingkat, bintang:b }; });
    if (!kemajuan.every(k => cekTingkat(k) && bulat(k.bintang, 1, 3))) tolak(400, 'Kemajuan tidak terbaca.');
    const lepas = await jatah('kode', 60), [grup] = await tanya("select id from grup where translate(kode, 'OIL', '011') = $1", [rapikan(d.kode)]);
    if (!grup) tolak(403, 'Kode undangan tidak dikenal.');
    await lepas();
    const cadangan = kodeBaru(), token = tokenBaru();
    try {
      await tanya(`with p as (insert into pemain (grup_id, nama, avatar, usia, sandi, cadangan) values ($1, $2, $3, $4, $5, $6) returning id),
          s as (insert into sesi (token, pemain_id) select $7, id from p)
        insert into kemajuan (pemain_id, gim, usia, tingkat, bintang) select p.id, k.* from p, jsonb_to_recordset($8::jsonb) as k(gim text, usia int, tingkat int, bintang int)
        on conflict (pemain_id, gim, usia, tingkat) do nothing`,
      [grup.id, nama, d.avatar, d.usia, await acakSandi(sandi), sha(rapikan(cadangan)), sha(token), JSON.stringify(kemajuan)]);
    } catch (e) { if (e.code === '23505') tolak(409, 'Nama itu sudah dipakai. Pilih yang lain.'); throw e; }
    return { token, cadangan };
  },
  async masuk(d) {
    const nama = cekNama(d.nama), lepas = await jatah('masuk:' + nama, 5), [p] = await tanya('select id, sandi from pemain where nama = $1', [nama]);
    // Nama yang tidak ada tetap melewati hitungan yang sama, supaya tidak bisa ditebak dari lamanya jawaban.
    if (!await cocokSandi(String(d.sandi).slice(0, 72), p?.sandi ?? PALSU)) tolak(401, 'Nama atau password salah.');
    const token = tokenBaru(); await Promise.all([lepas(), tanya('insert into sesi (token, pemain_id) values ($1, $2)', [sha(token), p.id])]); return { token };
  },
  async pulihkan(d) {
    const nama = cekNama(d.nama), sandi = cekSandi(d.sandi, nama), lepas = await jatah('pulih:' + nama, 5), lama = sha(rapikan(d.cadangan));
    const [p] = await tanya('select id from pemain where nama = $1 and cadangan = $2', [nama, lama]); if (!p) tolak(401, 'Nama atau kode cadangan salah.');
    const cadangan = kodeBaru(), token = tokenBaru();   // kode lama hangus dan semua perangkat lain keluar
    const [s] = await tanya(`with u as (update pemain set sandi = $3, cadangan = $4 where id = $1 and cadangan = $2 returning id), h as (delete from sesi where pemain_id in (select id from u))
      insert into sesi (token, pemain_id) select $5, id from u returning pemain_id`, [p.id, lama, await acakSandi(sandi), sha(rapikan(cadangan)), sha(token)]);
    if (!s) tolak(401, 'Nama atau kode cadangan salah.');
    await lepas(); return { token, cadangan };
  },
};

/* ---------- Rute dengan sesi. p = pemain yang masuk. ---------- */
const MINGGU = "date_trunc('week', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'";   // Senin pukul 00.00 WIB
const RUTE = {
  async aku(p) {
    const [[grup], kemajuan, papan] = await Promise.all([
      tanya('select nama from grup where id = $1', [p.grup_id]),
      tanya('select gim, usia, tingkat, bintang from kemajuan where pemain_id = $1', [p.id]),
      // Yang dihitung hanya hasil terbaik per tingkat. Yang dikirim hanya lima teratas dan pemain ini sendiri.
      tanya(`with m as (select m.* from main m join pemain p on p.id = m.pemain_id where p.grup_id = $1 and m.pada >= ${MINGGU}),
          b as (select pemain_id, sum(bintang)::int as bintang from (select pemain_id, max(bintang) as bintang from m group by pemain_id, gim, usia, tingkat) t group by pemain_id),
          t as (select pemain_id, count(distinct lawan)::int as piala from m where menang group by pemain_id),
          u as (select p.id, p.nama, p.avatar, b.bintang, coalesce(t.piala, 0) as piala, rank() over (order by b.bintang desc, coalesce(t.piala, 0) desc) as urutan, row_number() over (order by b.bintang desc, coalesce(t.piala, 0) desc, p.id) as baris
            from b join pemain p on p.id = b.pemain_id left join t on t.pemain_id = p.id where b.bintang > 0)
        select nama, avatar, bintang, piala, urutan::int, id = $2 as saya from u where baris <= 5 or id = $2 order by baris`, [p.grup_id, p.id]),
      tanya(`update sesi set habis = ${HARI_SESI} where token = $1`, [p.token]),
      tanya("delete from main where pada < now() - interval '35 days'"), tanya('delete from sesi where habis < now()'), tanya("delete from gagal where pada < now() - interval '1 day'"),
    ]);
    return { nama:p.nama, avatar:p.avatar, usia:p.usia, grup:grup.nama, papan, kemajuan:Object.fromEntries(kemajuan.map(k => [`${k.gim}:${k.usia}:${k.tingkat}`, k.bintang])) };
  },
  async main(p, d) {
    const { id, gim, usia, tingkat, benih, jawaban } = d;
    if (!cekTingkat(d) || !UUID.test(id) || !bulat(benih, -(2 ** 31), 2 ** 31 - 1) || !Array.isArray(jawaban) || jawaban.length !== SOAL || !jawaban.every(v => bulat(v, -60000, 60000) && v !== 0)) tolak(400, 'Hasil main tidak terbaca.');
    if (tingkat > 1 && !(await tanya('select 1 from kemajuan where pemain_id = $1 and gim = $2 and usia = $3 and tingkat = $4', [p.id, gim, usia, tingkat - 1])).length) tolak(409, 'Tingkat ini masih terkunci.');
    // Bintang dan pemenang dihitung di sini, bukan dari kiriman. Rekaman lawan harus dari teman satu grup dengan soal yang sama persis.
    const b = bintang(nilai(jawaban)[0]), [l] = UUID.test(d.lawan) ? await tanya(`select m.id, m.jawaban from main m join pemain q on q.id = m.pemain_id
      where m.id = $1 and q.grup_id = $2 and q.id <> $3 and m.gim = $4 and m.usia = $5 and m.tingkat = $6 and m.benih = $7`, [d.lawan, p.grup_id, p.id, gim, usia, tingkat, benih]) : [];
    const unggul = !!l && menang(jawaban, l.jawaban);
    await tanya(`with m as (insert into main (id, pemain_id, gim, usia, tingkat, benih, jawaban, bintang, lawan, menang) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) on conflict (id) do nothing returning 1)
      insert into kemajuan (pemain_id, gim, usia, tingkat, bintang) select $2, $3, $4, $5, $8 from m where $8 > 0
      on conflict (pemain_id, gim, usia, tingkat) do update set bintang = greatest(kemajuan.bintang, excluded.bintang)`, [id, p.id, gim, usia, tingkat, benih, jawaban, b, l?.id ?? null, unggul]);
    return { bintang:b, menang:unggul };
  },
  async lawan(p, d) {   // rekaman teman yang tingkatnya sudah terbuka dan belum dikalahkan; kalau tidak ada, rekaman sendiri
    if (!USIA.includes(d.usia)) tolak(400, 'Usia tidak dikenal.');
    const [lawan = null] = await tanya(`select m.id, q.nama, q.avatar, m.gim, m.usia, m.tingkat, m.benih, m.jawaban, q.id = $1 as saya from main m join pemain q on q.id = m.pemain_id
      where q.grup_id = $2 and m.usia = $3 and m.bintang > 0 and not exists (select 1 from main x where x.pemain_id = $1 and x.lawan = m.id and x.menang)
        and (m.tingkat = 1 or exists (select 1 from kemajuan k where k.pemain_id = $1 and k.gim = m.gim and k.usia = m.usia and k.tingkat = m.tingkat - 1))
      order by q.id = $1, random() limit 1`, [p.id, p.grup_id, d.usia]);
    return { lawan };
  },
  async ubah(p, d) { cekProfil(d); await tanya('update pemain set avatar = $2, usia = $3 where id = $1', [p.id, d.avatar, d.usia]); return {}; },
  async keluar(p) { await tanya('delete from sesi where token = $1', [p.token]); return {}; },
  async hapus(p, d) {
    await jatah('hapus:' + p.nama, 5); if (!await cocokSandi(String(d.sandi).slice(0, 72), p.sandi)) tolak(401, 'Password salah.');
    await tanya('with g as (delete from gagal where kunci = any($2)) delete from pemain where id = $1', [p.id, ['masuk:', 'pulih:', 'hapus:'].map(k => k + p.nama)]); return {};   // sesi, kemajuan, dan catatan main ikut terhapus
  },
};

/* ---------- Pintu masuk ---------- */
async function badan(req) {
  const potongan = []; let n = 0;
  for await (const c of req.body ?? []) { if ((n += c.length) > 20000) tolak(413, 'Data terlalu besar.'); potongan.push(c); }
  try { const d = JSON.parse(Buffer.concat(potongan).toString()); if (d && typeof d === 'object' && !Array.isArray(d)) return d; } catch {}
  tolak(400, 'Data tidak terbaca.');
}
async function siapa(req) {
  const token = sha(/^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') ?? '')?.[1] ?? '');
  const [p] = await tanya('select p.*, s.token from sesi s join pemain p on p.id = s.pemain_id where s.token = $1 and s.habis > now()', [token]);
  return p ?? tolak(401, 'Sesi habis. Masuk lagi.');
}
async function layani(req) {
  if (req.headers.get('origin') !== ASAL) tolak(403, 'Halaman ini tidak diizinkan.');
  if (req.method === 'OPTIONS') return null;
  if (req.method !== 'POST') tolak(405, 'Pakai POST.');
  const rute = new URL(req.url).pathname.slice(1), terbuka = Object.hasOwn(TERBUKA, rute);
  if (!terbuka && !Object.hasOwn(RUTE, rute)) tolak(404, 'Tidak ditemukan.');
  return terbuka ? TERBUKA[rute](await badan(req)) : RUTE[rute](await siapa(req), await badan(req));
}
export default {
  async fetch(req) {
    const kepala = { 'access-control-allow-origin':ASAL, 'access-control-allow-methods':'POST', 'access-control-allow-headers':'authorization, content-type', 'access-control-max-age':'86400', vary:'Origin',
      'cache-control':'no-store', 'content-type':'application/json; charset=utf-8', 'x-content-type-options':'nosniff' };
    try { const isi = await layani(req); return new Response(isi && JSON.stringify(isi), { status:isi ? 200 : 204, headers:kepala }); }
    catch (e) {
      if (!(e instanceof Tolak)) console.error('galat', new URL(req.url).pathname, e.code ?? '', e.message);
      return new Response(JSON.stringify({ pesan:e instanceof Tolak ? e.message : 'Server sedang bermasalah. Coba lagi nanti.' }), { status:e instanceof Tolak ? e.status : 500, headers:kepala });
    }
  },
};
export const tutup = () => db.end();   // untuk uji
