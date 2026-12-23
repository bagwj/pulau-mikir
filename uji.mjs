// Uji mandiri: `node --test`. Bagian server butuh Postgres lokal lewat DATABASE_URL, tanpa itu bagian tersebut dilewati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { buat, bintang, menang, GIM, USIA, TINGKAT, SOAL, WARNA, BENDA, BENTUK } from './soal.js';
import { MAINAN, HEWAN, EFEK, jarak } from './mainan.js';

/* ---------- Pemecah soal: menghitung ulang jawaban hanya dari yang terlihat di layar ---------- */
const kunci = JSON.stringify;
function nilai(x) {   // angka, teks hitungan, pecahan, atau rangkaian ketiganya
  const js = [x].flat().map(b => b.p ? `(${b.p[0]}/${b.p[1]})` : String(b).replace(/(\d),(\d)/g, '$1.$2').replace(/(\d+)%/g, '($1/100)').replaceAll('×', '*').replaceAll(':', '/').replaceAll('−', '-').replaceAll('dari', '*')).join(' ');
  assert.match(js, /^[\d\s.()*/+-]+$/, js); return Function(`return ${js}`)();
}
const dekat = (a, b) => Math.abs(a - b) < 1e-9;
function aturanDeret(s) {   // semua lanjutan yang masuk akal untuk deret lengkap s: benar kalau s mengikuti salah satunya
  const d = s.slice(1).map((v, i) => v - s[i]), rata = a => a.every(v => dekat(v, a[0]));
  return rata(d) || rata(s.slice(1).map((v, i) => v / s[i])) || rata(d.slice(1).map((v, i) => v - d[i])) || (d.length > 3 && rata(d.filter((_, i) => i % 2 === 0)) && rata(d.filter((_, i) => i % 2))) ||
    s.slice(2).every((v, i) => v === s[i] + s[i + 1]) || (s.length > 7 && [0, 1].every(k => { const e = s.filter((_, i) => i % 2 === k); return rata(e.slice(1).map((v, i) => v - e[i])); }));
}
const cocok = {
  berapa(q, usia) {
    if (usia === 3) { const e = q.tanya.match(/berapa (.+)\?/)[1]; return q.pilih.map(p => p === q.lihat.filter(x => x === e).length); }
    const h = nilai(q.lihat); return q.pilih.map(p => dekat(nilai(p), h));
  },
  lebih(q) { const n = q.pilih.map(p => p.k ?? nilai(p)), cari = /besar|banyak/.test(q.tanya) ? Math.max(...n) : Math.min(...n); return n.map(v => dekat(v, cari)); },
  hilang: q => q.pilih.map(p => q.ingat.includes(p) && !q.lihat.includes(p)),
  urut(q) { const s = /kebalikan/.test(q.tanya) ? [...q.ingat].reverse() : q.ingat; return q.pilih.map(p => kunci(p) === kunci(s)); },
  beda: q => q.pilih.map(p => q.pilih.filter(x => kunci(x) === kunci(p)).length === 1),
  warna(q, usia) {
    if (usia === 3) { const k = q.tanya.split(' '), w = WARNA.findIndex(x => x[0] === k.at(-1)), b = k[1] === 'yang' ? null : k[1]; return q.pilih.map(p => p.w === w && (!b || p.b === b)); }
    const { t, w } = q.lihat[0], cari = /WARNA/.test(q.tanya) ? WARNA[w][0] : t; return q.pilih.map(p => p.t === cari);
  },
  pola(q) {
    const k = q.lihat.indexOf('❓'); if (typeof q.lihat[0] === 'number') return q.pilih.map(p => aturanDeret(q.lihat.map((x, i) => i === k ? p : x)));
    const s = q.lihat.slice(0, k), u = [2, 3, 4].find(u => s.length > u + 1 && s.every((x, i) => i < u || kunci(x) === kunci(s[i - u]))); assert.ok(u, 'pola tidak punya ulangan'); return q.pilih.map(p => kunci(p) === kunci(s[k - u]));
  },
  kotak(q) {
    const n = q.lajur, sel = (i, j) => q.lihat[i * n + j], tebak = {};
    for (const a of ['b', 'w', 'n']) {
      const v = (i, j) => sel(i, j)[a], isi = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i < n - 1 || j < n - 1) isi.push([i, j]);
      const calon = new Set(); if (isi.every(([i, j]) => v(i, j) === v(i, 0))) calon.add(v(n - 1, 0)); if (isi.every(([i, j]) => v(i, j) === v(0, j))) calon.add(v(0, n - 1));
      const semua = [...new Set(isi.map(([i, j]) => v(i, j)))];
      if (n === 3 && semua.length === 3 && [0, 1].every(i => new Set([0, 1, 2].map(j => v(i, j))).size === 3) && [0, 1].every(j => new Set([0, 1, 2].map(i => v(i, j))).size === 3)) calon.add(semua.find(x => x !== v(2, 0) && x !== v(2, 1)));
      assert.equal(calon.size, 1, `kotak: sifat ${a} punya ${calon.size} tebakan`); tebak[a] = [...calon][0];
    }
    return q.pilih.map(p => ['b', 'w', 'n'].every(a => p[a] === tebak[a]));
  },
};

// Satu uji per permainan, supaya bisa dijalankan paralel: node --test --test-name-pattern="soal berapa" uji.mjs
for (const gim in GIM) test(`soal ${gim}: tepat satu jawaban benar, pilihan tidak kembar, benih sama = soal sama`, () => {
  for (const usia of USIA) for (let t = 1; t <= TINGKAT; t++) for (let b = 1; b <= 200; b++) {
    const benih = b * 7919 + t, soal = buat(gim, usia, t, benih), di = `${gim} usia ${usia} tingkat ${t} benih ${benih}`;
    assert.equal(soal.length, SOAL, di); assert.equal(kunci(soal), kunci(buat(gim, usia, t, benih)), di);
    for (const q of soal) {
      const ket = di + ' ' + kunci(q), benar = cocok[gim](q, usia);
      assert.equal(benar.filter(Boolean).length, 1, 'jumlah jawaban benar: ' + ket); assert.ok(benar[q.benar], 'kunci salah: ' + ket);
      if (gim !== 'beda') { assert.equal(new Set(q.pilih.map(kunci)).size, q.pilih.length, 'pilihan kembar: ' + ket); assert.ok(q.pilih.length === 4 || (usia === 3 && q.pilih.length === 3), 'jumlah pilihan: ' + ket); }
      for (const p of q.pilih) assert.ok(typeof p !== 'number' || Number.isInteger(p), 'angka pecah: ' + ket);
    }
  }
});

test('soal: angka sesuai usia, letak jawaban merata, bintang sesuai jumlah benar', () => {
  const letak = [0, 0, 0, 0]; let maks = 0;
  for (let b = 1; b <= 400; b++) {
    for (let t = 1; t <= 10; t++) for (const q of buat('berapa', 3, t, b)) assert.ok(q.pilih.every(p => p >= 1 && p <= 10) && q.lihat.length <= 13);
    for (let t = 1; t <= 4; t++) for (const q of buat('berapa', 6, t, b)) { const n = q.lihat[0].match(/\d+/g).map(Number); maks = Math.max(maks, ...n, q.pilih[q.benar]); }
    for (const q of buat('berapa', 6, 5, b)) letak[q.benar]++;
  }
  assert.ok(maks <= 20, 'tingkat awal usia 6 melewati 20'); assert.ok(letak.every(n => n > 850 && n < 1150), 'letak jawaban condong: ' + letak);
  assert.deepEqual([0, 5, 6, 7, 8, 9, 10].map(bintang), [0, 0, 1, 1, 2, 2, 3]);
});

test('data: nama benda unik dan emoji tidak kembar', () => { assert.equal(new Set(BENDA.map(b => b[0])).size, BENDA.length); assert.equal(new Set(BENDA.map(b => b[1])).size, BENDA.length); assert.equal(new Set(BENTUK).size, 6); });
test('balapan: yang benar lebih banyak menang, waktu hanya pemecah seri', () => {
  const j = (benar, ms) => Array.from({ length:SOAL }, (_, i) => i < benar ? ms : -ms);
  assert.ok(menang(j(9, 9000), j(8, 400))); assert.ok(!menang(j(2, 400), j(8, 9000))); assert.ok(menang(j(8, 1000), j(8, 1001))); assert.ok(!menang(j(8, 1000), j(8, 1000)));
});

/* ---------- Server ---------- */
test('mainan usia 1–2: tidak sampai ke server, data lengkap, bunyi wajar, sentuhan meleset dihitung untuk yang terdekat', () => {
  assert.ok(!USIA.includes(1), 'server memakai daftar USIA ini, dan akun untuk usia 1–2 tidak boleh ada');
  for (const kunci of ['id', 'nama', 'ikon', 'ajak']) assert.equal(new Set(MAINAN.map(m => m[kunci])).size, MAINAN.length, kunci);
  assert.equal(new Set(HEWAN.map(h => h[1])).size, HEWAN.length); assert.ok(HEWAN.filter(h => h[3]).length > 6, 'enam hewan tampil bersamaan, jadi pilihannya harus lebih dari enam');
  for (const n of [...Object.values(EFEK), ...HEWAN.map(h => h[3] ?? [])].flat()) {
    assert.ok(n.d > 0 && (n.t ?? 0) + n.d <= 1.3 && n.v > 0 && n.v <= .8, JSON.stringify(n)); assert.ok((n.w === 'derau' ? n.s : n.f).every(f => f >= 50 && f <= 4200), JSON.stringify(n));
  }
  const kotak = (left, top, right, bottom) => ({ left, top, right, bottom }), a = kotak(0, 0, 100, 100), b = kotak(90, 0, 190, 100);
  assert.ok(jarak(a, 50, 50) < 1); assert.ok(jarak(a, 130, 140) > 49.9 && jarak(a, 130, 140) < 50.2); assert.ok(jarak(b, 97, 50) > jarak(a, 92, 50) && jarak(a, 93, 50) < jarak(b, 93, 50), 'di dua kotak yang bertumpuk, pusat yang lebih dekat menang');
});

const alamat = process.env.DATABASE_URL;
if (alamat && !['localhost', '127.0.0.1'].includes(new URL(alamat).hostname)) throw new Error('Uji server mengosongkan semua tabel. DATABASE_URL harus menunjuk ke Postgres di komputer ini.');
test('server', { skip:!alamat && 'DATABASE_URL tidak diisi' }, async t => {
  const { default:api, tutup } = await import('./server/api.mjs'), { default:pg } = await import('pg'), db = new pg.Pool({ connectionString:alamat });
  const sql = async (q, isi) => (await db.query(q, isi)).rows, SANDI = 'rahasia-panjang';
  const panggil = async (rute, isi = {}, token, kepala = {}, metode = 'POST') => {
    const r = await api.fetch(new Request('https://contoh.test/' + rute, { method:metode, headers:{ origin:'https://bagwj.github.io', 'content-type':'application/json', ...(token && { authorization:'Bearer ' + token }), ...kepala }, ...(metode === 'POST' && { body:typeof isi === 'string' ? isi : JSON.stringify(isi) }) }));
    return { ...(r.status === 204 ? {} : await r.json()), status:r.status, kepala:r.headers };
  };
  const jawab = (benar, ms = 2000) => Array.from({ length:SOAL }, (_, i) => i < benar ? ms : -ms), ronde = o => ({ id:randomUUID(), gim:'berapa', usia:6, tingkat:1, benih:42, jawaban:jawab(10), ...o });
  await db.query('drop table if exists grup, pemain, sesi, kemajuan, main, gagal cascade'); const skema = await readFile(new URL('./server/skema.sql', import.meta.url), 'utf8'); await db.query(skema); await db.query(skema);   // dua kali: harus aman diulang
  const [{ kode }, { kode:kodeLain }] = await sql("insert into grup (nama) values ('Kelas A'), ('Kelas B') returning kode"); assert.match(kode, /^[0-9A-F]{8}$/);
  const daftar = (nama, o = {}) => panggil('daftar', { kode, nama, sandi:SANDI, usia:6, avatar:0, izin:true, kemajuan:{}, ...o }), anak = async (nama, o) => { const j = await daftar(nama, o); assert.equal(j.status, 200, j.pesan); return j.token; };

  await t.test('daftar: kode, persetujuan, nama, dan password diperiksa; rahasia tidak pernah tersimpan apa adanya', async () => {
    for (const [status, o] of [[403, { kode:'SALAH123' }], [403, { kode:undefined }], [400, { izin:false }], [400, { izin:'on' }], [400, { nama:'Budi Santoso' }], [400, { nama:'ab' }], [400, { nama:['tupai-1'] }], [400, { sandi:'pendek' }], [400, { sandi:'x'.repeat(73) }], [400, { nama:'tupai-lincah', sandi:'tupai-lincah' }],
      [400, { usia:7 }], [400, { avatar:8 }], [400, { kemajuan:{ 'berapa:6:1':4 } }], [400, { kemajuan:{ 'toString:6:1':1 } }], [400, { kemajuan:{ 'berapa:6:11':1 } }], [400, { kemajuan:'abc' }]]) assert.equal((await daftar('tupai-1', o)).status, status, JSON.stringify(o));
    assert.equal((await sql('select 1 from pemain')).length, 0);
    await sql("insert into grup (nama, kode) values ('Kelas C', 'KELAS0I2')"); assert.equal((await daftar('tupai-2', { kode:'kelas-oL2' })).status, 200, 'huruf O, I, dan L harus dianggap 0 dan 1');
    const j = await daftar('tupai-1', { kode:` ${kode.slice(0, 4).toLowerCase()}-${kode.slice(4)} `, kemajuan:{ 'berapa:6:1':3, 'pola:10:2':1 } }); assert.equal(j.status, 200); assert.match(j.cadangan, /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
    assert.equal((await daftar('tupai-1')).status, 409); const a = await panggil('aku', {}, j.token); assert.deepEqual([a.nama, a.grup, a.usia, a.kemajuan, a.papan], ['tupai-1', 'Kelas A', 6, { 'berapa:6:1':3, 'pola:10:2':1 }, []]);
    const isi = JSON.stringify([await sql('select * from pemain'), await sql('select * from sesi'), await sql('select * from gagal')]); for (const r of [SANDI, j.token, j.cadangan, j.cadangan.replaceAll('-', '')]) assert.ok(!isi.includes(r));
  });

  await t.test('masuk: salah lima kali mengunci nama, juga kalau percobaannya serentak', async () => {
    await anak('lumba-2'); const salah = () => panggil('masuk', { nama:'lumba-2', sandi:'bukan-ini-ya' }), benar = () => panggil('masuk', { nama:'lumba-2', sandi:SANDI });
    const j = await benar(); assert.equal(j.status, 200); assert.equal((await panggil('aku', {}, j.token)).nama, 'lumba-2');
    const a = await salah(), b = await panggil('masuk', { nama:'tidak-ada', sandi:SANDI }); assert.deepEqual([a.status, a.pesan], [b.status, b.pesan]); assert.equal(a.status, 401);
    const cepat = async (...coba) => { const w = []; for (const f of coba) { const t = performance.now(); await f(); w.push(performance.now() - t); } return Math.min(...w); };
    const ada = await cepat(salah, salah), tiada = await cepat(...[1, 2].map(i => () => panggil('masuk', { nama:'tidak-ada-' + i, sandi:SANDI })));
    assert.ok(Math.abs(ada - tiada) < Math.max(ada, tiada) * .4, `lamanya jawaban membocorkan nama yang terdaftar: ${ada} lawan ${tiada} ms`);
    const status = (await Promise.all(Array.from({ length:12 }, salah))).map(r => r.status); assert.ok(status.filter(s => s === 401).length <= 2, status.join()); assert.ok(status.includes(429));
    while ((await salah()).status !== 429); assert.equal((await benar()).status, 429); assert.equal((await panggil('aku', {}, j.token)).status, 200, 'sesi lama tidak boleh ikut terkunci');
    await sql("update gagal set pada = pada - interval '16 minutes'"); assert.equal((await benar()).status, 200);
  });

  await t.test('kode undangan: tebakan salah dibatasi untuk semua orang', async () => {
    const hasil = []; for (let i = 0; i < 7; i++) hasil.push(...(await Promise.all(Array.from({ length:10 }, () => daftar('penebak-1', { kode:'00000000' })))).map(r => r.status));
    assert.ok(hasil.filter(s => s === 403).length <= 60); assert.ok(hasil.includes(429)); await sql("delete from gagal where kunci = 'kode'");
  });

  await t.test('pulihkan: kode cadangan sekali pakai dan mengeluarkan semua perangkat lama', async () => {
    const { token, cadangan } = await daftar('koala-3'), baru = 'sandi-baru-sekali'; assert.equal((await panggil('pulihkan', { nama:'koala-3', cadangan:'AAAA-AAAA-AAAA-AAAA', sandi:baru })).status, 401);
    assert.equal((await panggil('pulihkan', { nama:'tupai-1', cadangan, sandi:baru })).status, 401, 'kode milik orang lain'); const dua = await Promise.all([1, 2].map(() => panggil('pulihkan', { nama:'koala-3', cadangan:cadangan.toLowerCase(), sandi:baru })));
    assert.deepEqual(dua.map(r => r.status).sort(), [200, 401]); const j = dua.find(r => r.status === 200); assert.equal((await panggil('aku', {}, token)).status, 401); assert.equal((await panggil('aku', {}, j.token)).status, 200);
    assert.equal((await panggil('masuk', { nama:'koala-3', sandi:SANDI })).status, 401); assert.equal((await panggil('masuk', { nama:'koala-3', sandi:baru })).status, 200); assert.notEqual(j.cadangan, cadangan); assert.equal((await panggil('pulihkan', { nama:'koala-3', cadangan, sandi:SANDI })).status, 401);
  });

  await t.test('sesi: token salah, habis, atau sudah keluar ditolak', async () => {
    const a = await anak('rusa-4'); for (const token of [undefined, 'x', 'x'.repeat(43), a.slice(0, 42) + (a.at(-1) === 'A' ? 'B' : 'A')]) assert.equal((await panggil('aku', {}, token)).status, 401);
    const { token:b } = await panggil('masuk', { nama:'rusa-4', sandi:SANDI }); assert.equal((await panggil('keluar', {}, b)).status, 200); assert.equal((await panggil('aku', {}, b)).status, 401); assert.equal((await panggil('aku', {}, a)).status, 200);
    await sql("update sesi set habis = now() - interval '1 second' where pemain_id = (select id from pemain where nama = 'rusa-4')"); assert.equal((await panggil('aku', {}, a)).status, 401);
  });

  await t.test('main: bintang dihitung server, tingkat terkunci dan data rusak ditolak, kiriman ganda dan mengulang tidak menambah nilai', async () => {
    const a = await anak('panda-5'), kirim = o => panggil('main', ronde(o), a), papan = async () => (await panggil('aku', {}, a)).papan.find(p => p.saya)?.bintang;
    assert.equal((await kirim({ tingkat:2 })).status, 409); const r = ronde({ jawaban:jawab(8), bintang:3 }); assert.equal((await panggil('main', r, a)).bintang, 2); assert.equal((await panggil('main', r, a)).status, 200);
    assert.equal((await sql('select 1 from main where id = $1', [r.id])).length, 1); assert.equal(await papan(), 2); await kirim({ jawaban:jawab(8) }); await kirim({ jawaban:jawab(6) }); assert.equal(await papan(), 2); assert.equal((await panggil('aku', {}, a)).kemajuan['berapa:6:1'], 2, 'hasil lebih jelek tidak menurunkan bintang');
    await kirim({}); assert.equal(await papan(), 3); await kirim({ tingkat:2, jawaban:jawab(5) }); assert.equal((await kirim({ tingkat:3 })).status, 409, 'nol bintang tidak membuka tingkat'); await kirim({ tingkat:2, jawaban:jawab(6) }); assert.equal(await papan(), 4);
    for (const o of [{ id:'bukan-uuid' }, { id:undefined }, { gim:'toString' }, { gim:['berapa'] }, { gim:'__proto__' }, { usia:4 }, { tingkat:0 }, { tingkat:1.5 }, { tingkat:11 }, { benih:2 ** 31 }, { benih:'1' }, { jawaban:jawab(10).slice(1) }, { jawaban:[...jawab(9).slice(1), 0] }, { jawaban:[...jawab(9).slice(1), 60001] }, { jawaban:[...jawab(9).slice(1), '5'] }, { jawaban:'1234567890' }]) assert.equal((await kirim(o)).status, 400, JSON.stringify(o));
  });

  await t.test('papan: hanya satu grup, hanya minggu ini, lima teratas dan diri sendiri', async () => {
    const [{ id:g }] = await sql("insert into grup (nama) values ('Papan') returning id"), [{ kode:k }] = await sql('select kode from grup where id = $1', [g]), nama = i => 'papan-' + i;
    await sql(`insert into pemain (grup_id, nama, avatar, usia, sandi, cadangan) select $1, 'papan-' || i, 0, 6, 'x:x', 'x' from generate_series(1, 7) i`, [g]); const saya = await anak('papan-saya', { kode:k }), luar = await anak('luar-1', { kode:kodeLain });
    const catat = (n, tingkat, b, kapan = 'now()') => sql(`insert into main (id, pemain_id, gim, usia, tingkat, benih, jawaban, bintang, pada) select gen_random_uuid(), id, 'pola', 6, $2, 1, array[1], $3, ${kapan} from pemain where nama = $1`, [n, tingkat, b]);
    for (let i = 1; i <= 7; i++) for (let t = 1; t <= i; t++) await catat(nama(i), t, 1); await catat('luar-1', 1, 3);
    const senin = "date_trunc('week', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'"; await catat('papan-saya', 2, 3, `${senin} - interval '1 second'`); await catat('papan-saya', 3, 2, senin);
    const { papan } = await panggil('aku', {}, saya); assert.deepEqual(papan.map(p => [p.urutan, p.nama, p.bintang, p.saya]), [[1, nama(7), 7, false], [2, nama(6), 6, false], [3, nama(5), 5, false], [4, nama(4), 4, false], [5, nama(3), 3, false], [6, 'papan-saya', 2, true]]); assert.deepEqual((await panggil('aku', {}, luar)).papan.map(p => p.nama), ['luar-1']);
    assert.deepEqual(Object.keys(papan[0]).sort(), ['avatar', 'bintang', 'nama', 'piala', 'saya', 'urutan']);
  });

  await t.test('balapan: lawan satu grup dengan soal yang sama, piala dihitung server', async () => {
    const [{ kode:k }] = await sql("insert into grup (nama) values ('Balap') returning kode"), a = await anak('balap-a', { kode:k }), b = await anak('balap-b', { kode:k }), c = await anak('luar-2', { kode:kodeLain }), piala = async x => (await panggil('aku', {}, x)).papan.find(p => p.saya)?.piala;
    assert.equal((await panggil('lawan', { usia:6 }, a)).lawan, null); const rb = ronde({ benih:77, jawaban:jawab(8) }), gagal = ronde({ benih:78, jawaban:jawab(5) }); await panggil('main', rb, b); await panggil('main', gagal, b); await panggil('main', ronde({ tingkat:2, benih:79 }), b); await panggil('main', ronde({ benih:80 }), c);
    for (let i = 0; i < 8; i++) { const { lawan:l } = await panggil('lawan', { usia:6 }, a); assert.deepEqual([l.id, l.nama, l.benih, l.jawaban, l.saya], [rb.id, 'balap-b', 77, rb.jawaban, false], 'hanya rekaman teman yang berbintang dan tingkatnya terbuka'); }
    assert.equal((await panggil('lawan', { usia:10 }, a)).lawan, null); const balas = o => panggil('main', ronde({ benih:77, lawan:rb.id, ...o }), a);
    assert.equal((await balas({ jawaban:jawab(7, 500) })).menang, false, 'cepat tetapi lebih banyak salah'); assert.equal((await balas({ jawaban:jawab(8, 2001) })).menang, false); assert.equal((await balas({ benih:78 })).menang, false, 'soal lain'); assert.equal((await balas({ lawan:gagal.id })).menang, false);
    assert.equal((await panggil('main', ronde({ benih:77, lawan:rb.id }), b)).menang, false, 'melawan diri sendiri'); assert.equal((await panggil('main', ronde({ benih:77, lawan:rb.id }), c)).menang, false, 'grup lain'); assert.equal(await piala(a), 0);
    assert.equal((await balas({ jawaban:jawab(8, 1999) })).menang, true); assert.equal((await balas({ jawaban:jawab(10) })).menang, true); assert.equal(await piala(a), 1, 'rekaman yang sama hanya memberi satu piala'); const { lawan:l } = await panggil('lawan', { usia:6 }, a); assert.notEqual(l.id, rb.id, 'yang sudah dikalahkan tidak muncul lagi');
  });

  await t.test('pintu masuk: asal halaman, cara, ukuran, dan bentuk data', async () => {
    const a = await anak('jago-6'); for (const origin of ['https://jahat.test', 'https://bagwj.github.io.jahat.test', 'null', 'http://bagwj.github.io']) { const j = await panggil('aku', {}, a, { origin }); assert.equal(j.status, 403); assert.equal(j.kepala.get('access-control-allow-origin'), 'https://bagwj.github.io'); }
    assert.equal((await api.fetch(new Request('https://contoh.test/aku', { method:'POST', body:'{}' }))).status, 403); assert.equal((await panggil('aku', {}, a, {}, 'GET')).status, 405); assert.equal((await panggil('constructor', {}, a)).status, 404); assert.equal((await panggil('', {}, a)).status, 404);
    const p = await panggil('masuk', {}, undefined, {}, 'OPTIONS'); assert.deepEqual([p.status, p.kepala.get('access-control-allow-origin'), p.kepala.get('access-control-allow-headers')], [204, 'https://bagwj.github.io', 'authorization, content-type']);
    for (const [status, isi] of [[413, JSON.stringify({ x:'a'.repeat(20001) })], [400, '{rusak'], [400, '[]'], [400, 'null'], [400, '""']]) assert.equal((await panggil('ubah', isi, a)).status, status);
    assert.equal((await panggil('ubah', { avatar:3, usia:10 }, a)).status, 200); assert.equal((await panggil('ubah', { avatar:-1, usia:10 }, a)).status, 400); const j = await panggil('aku', {}, a); assert.deepEqual([j.avatar, j.usia], [3, 10]); assert.ok(!('sandi' in j) && !('cadangan' in j) && !('id' in j));
  });

  await t.test('data lama dibersihkan; hapus akun tidak menyisakan apa pun', async () => {
    const a = await anak('buang-7', { kemajuan:{ 'pola:6:1':2 } }), [{ id }] = await sql("select id from pemain where nama = 'buang-7'"); await panggil('main', ronde(), a); await panggil('main', ronde({ benih:5 }), a); await sql("update main set pada = now() - interval '36 days' where pemain_id = $1 and benih = 5", [id]);
    await panggil('aku', {}, a); assert.equal((await sql('select 1 from main where pemain_id = $1', [id])).length, 1); await panggil('masuk', { nama:'buang-7', sandi:'salah-sekali' }); const lain = (await sql("select count(*)::int n from pemain where nama <> 'buang-7'"))[0].n;
    assert.equal((await panggil('hapus', { sandi:'salah-sekali' }, a)).status, 401); assert.equal((await panggil('hapus', { sandi:SANDI }, a)).status, 200);
    for (const [q, isi] of [['select 1 from pemain where id = $1', [id]], ...['sesi', 'kemajuan', 'main'].map(x => [`select 1 from ${x} where pemain_id = $1`, [id]]), ["select 1 from gagal where kunci like '%buang-7%'"]]) assert.equal((await sql(q, isi)).length, 0, q);
    assert.equal((await sql('select count(*)::int n from pemain'))[0].n, lain); assert.equal((await panggil('aku', {}, a)).status, 401);
  });
  await tutup(); await db.end();
});
