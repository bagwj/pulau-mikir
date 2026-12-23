// Pembuat soal Pulau Mikir. Murni data, tidak menyentuh tampilan: dipakai halaman, server, dan uji.
export const USIA = [3, 6, 10];   // awal rentang: 3–5, 6–9, 10–12 tahun
export const TINGKAT = 10, SOAL = 10;
export const bintang = benar => benar >= 10 ? 3 : benar >= 8 ? 2 : benar >= 6 ? 1 : 0;
// Catatan satu ronde: waktu berpikir tiap soal dalam milidetik, negatif kalau jawabannya salah.
export const nilai = jawaban => [jawaban.filter(v => v > 0).length, jawaban.reduce((a, v) => a + Math.abs(v), 0)];   // [jumlah benar, lama]
export const menang = (a, b) => { const [x, t] = nilai(a), [y, u] = nilai(b); return x === y ? t < u : x > y; };   // yang benar lebih banyak; kalau sama, yang lebih cepat
export const PULAU = [
  { nama:'Hitung', gim:['berapa', 'lebih'] }, { nama:'Ingatan', gim:['hilang', 'urut'] },
  { nama:'Fokus', gim:['beda', 'warna'] }, { nama:'Logika', gim:['pola', 'kotak'] }];
export const GIM = { berapa:'Berapa?', lebih:'Mana lebih?', hilang:'Yang hilang', urut:'Urutan', beda:'Cari beda', warna:'Warna atau kata', pola:'Lanjutkan pola', kotak:'Kotak ajaib' };

// Lima warna ini tetap terbedakan pada tiga jenis buta warna. Hijau sengaja tidak ada: sulit dibedakan dari merah.
export const WARNA = [['merah', '#D7263D'], ['kuning', '#FFC914'], ['biru', '#1D70B8'], ['hitam', '#1F2933'], ['oranye', '#F08A24']];
export const BENTUK = ['lingkaran', 'kotak', 'segitiga', 'bintang', 'hati', 'panah'];
export const BENDA = [['🍎', 'apel'], ['🍌', 'pisang'], ['🍇', 'anggur'], ['🍉', 'semangka'], ['🍓', 'stroberi'], ['🥕', 'wortel'], ['🌽', 'jagung'], ['🍄', 'jamur'],
  ['🐱', 'kucing'], ['🐶', 'anjing'], ['🐰', 'kelinci'], ['🐸', 'katak'], ['🐵', 'monyet'], ['🐔', 'ayam'], ['🐟', 'ikan'], ['🐢', 'kura-kura'], ['🐘', 'gajah'], ['🦋', 'kupu-kupu'], ['🐝', 'lebah'], ['🐙', 'gurita'],
  ['🚗', 'mobil'], ['🚌', 'bus'], ['🚂', 'kereta'], ['🚀', 'roket'], ['⛵', 'perahu'], ['🚲', 'sepeda'], ['⚽', 'bola'], ['🎈', 'balon'], ['🔔', 'lonceng'], ['🔑', 'kunci'],
  ['👑', 'mahkota'], ['🎩', 'topi'], ['👟', 'sepatu'], ['⭐', 'bintang'], ['🌙', 'bulan'], ['🌸', 'bunga'], ['🌵', 'kaktus'], ['🎁', 'kado'], ['🥚', 'telur'], ['🌂', 'payung']];
const EMOJI = BENDA.map(b => b[0]);
const MIRIP = [['🐱', '🐶'], ['🍎', '🍓'], ['🚗', '🚌'], ['🐰', '🐵'], ['🐝', '🦋'], ['🌙', '⭐'], ['🐔', '🐟'], ['🎩', '👑'], ['🍌', '🌽'], ['🔔', '🔑']];
const KEMBAR = ['bd', 'pq', '69', 'OQ', 'EF', 'MN', 'VU', 'CG', '8B', '17', '5S', '2Z'];

/* ---------- Alat ---------- */
export const acak = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const satu = (r, a) => a[int(r, 0, a.length - 1)];
const kocok = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const beberapa = (r, a, n) => kocok(r, a).slice(0, n);
const kunci = JSON.stringify, sama = (a, b) => kunci(a) === kunci(b);
const urutan = (n, f) => Array.from({ length:n }, (_, i) => f(i));
// Jawaban benar ditambah pengecoh yang semuanya berbeda, lalu diacak. Pengecoh utama didahulukan sebelum cadangan.
function opsi(r, benar, utama, n, cadangan = []) {
  const p = [benar]; for (const s of [...kocok(r, utama), ...kocok(r, cadangan)]) if (p.length < n && !p.some(x => sama(x, s))) p.push(s);
  const pilih = kocok(r, p); return { pilih, benar:pilih.findIndex(x => sama(x, benar)) };
}
const dekat = (x, ...langkah) => [1, 2, 3, ...langkah].flatMap(l => [x - l, x + l]).filter(v => v > 0 && v !== x);
const fpb = (a, b) => b ? fpb(b, a % b) : a;
const pecahan = (a, b) => { const f = fpb(a, b); return { p:[a / f, b / f] }; };
const desimal = (v, d) => (v / 10 ** d).toFixed(d).replace('.', ',').replace(/0+$/, '').replace(/,$/, '');
const lisan = s => s.replaceAll('×', 'kali').replaceAll(' : ', ' dibagi ').replaceAll('−', 'dikurangi').replaceAll('+', 'ditambah').replaceAll('%', ' persen').replaceAll('(', '').replaceAll(')', '');

/* ---------- Hitung: berapa? ---------- */
function hitungan(r, usia, t) {   // [teks, hasil, pengecoh khas]
  if (usia === 6) {
    if (t === 10) { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 1, 9); return r() < .5 ? [`${a} × ${b} + ${c}`, a * b + c, [a * (b + c), a * b]] : [`${a} × ${b} − ${Math.min(c, a * b - 1)}`, a * b - Math.min(c, a * b - 1), [a * b, a * b + c]]; }
    if (t >= 7) { const a = satu(r, [[2, 5, 10], [3, 4], [6, 7, 8, 9]][t - 7]), b = int(r, 2, 10); return [`${a} × ${b}`, a * b, [a * (b + 1), a * (b - 1), a + b]]; }
    const m = [10, 10, 20, 20, 100, 100][t - 1];
    if (t % 2) { const h = int(r, m === 10 ? 2 : m / 2 + 1, m), a = int(r, 1, h - 1); return [`${a} + ${h - a}`, h, m > 20 ? [h + 10, h - 10] : []]; }
    const a = int(r, m === 10 ? 3 : m / 2 + 1, m), b = int(r, 1, m > 20 ? Math.min(a - 1, 60) : Math.min(a - 1, 10)); return [`${a} − ${b}`, a - b, m > 20 ? [a - b + 10, a - b - 10] : []];
  }
  switch (t) {
    case 1: { const a = int(r, 11, 25), b = int(r, 3, 9); return [`${a} × ${b}`, a * b, [a * (b + 1), a * (b - 1), a * b + 10, a * b - 10]]; }
    case 2: { const a = int(r, 3, 12), h = int(r, 6, 25); return [`${a * h} : ${a}`, h, [h + 10]]; }
    case 3: { const a = int(r, 3, 20), b = int(r, 2, 9), c = int(r, 2, 9); return [`${a} + ${b} × ${c}`, a + b * c, [(a + b) * c, a + b + c]]; }
    case 4: { const q = satu(r, [2, 3, 4, 5, 8, 10]), p = int(r, 1, q - 1), k = int(r, 2, 10); return [[pecahan(p, q), `dari ${pecahan(p, q).p[1] * k}`], pecahan(p, q).p[0] * k, [k, pecahan(p, q).p[1] * k]]; }
    case 5: { const s = satu(r, [10, 20, 25, 50, 75]), n = int(r, 1, 10) * (s % 25 ? 10 : 20); return [`${s}% dari ${n}`, s * n / 100, [n - s * n / 100, s, s * n / 100 + 10]]; }
    case 6: { const q = satu(r, [5, 7, 9, 11]), a = int(r, 1, q - 2), b = int(r, 1, q - 1 - a); return [[{ p:[a, q] }, '+', { p:[b, q] }], pecahan(a + b, q), [{ p:[a + b, 2 * q] }, { p:[a + b + 1, q] }, { p:[Math.abs(a - b) || q - 1, q] }, { p:[a * b, q] }, { p:[a + b, q + 2] }]]; }
    case 7: { const [a, b] = satu(r, [[2, 4], [2, 3], [3, 6], [2, 5], [4, 8], [2, 6], [5, 10], [3, 4], [2, 8]]); const h = pecahan(a + b, a * b), [x, y] = h.p; return [[{ p:[1, a] }, '+', { p:[1, b] }], h, [{ p:[2, a + b] }, { p:[1, a + b] }, { p:[1, a * b] }, { p:[x - 1, y] }, { p:[x, y + 1] }]]; }
    case 8: { const tambah = r() < .5, a = int(r, 2, 9) * 10, b = int(r, 1, 18) * 5, x = Math.max(a, b), y = Math.min(a, b), h = tambah ? x + y : x - y || 5;
      return [tambah ? `${desimal(x, 2)} + ${desimal(y, 2)}` : `${desimal(h + y, 2)} − ${desimal(y, 2)}`, desimal(h, 2), [h + 10, h + 5, h - 5, h + 50, h * 10, h - 10].filter(v => v > 0).map(v => desimal(v, 2))]; }
    case 9: { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9), d = int(r, 1, 9); return [`${a} × (${b} + ${c}) − ${d}`, a * (b + c) - d, [a * b + c - d, a * (b + c) + d, a * (b + c)]]; }
    default: return hitungan(r, 10, int(r, 3, 9));
  }
}
function berapa(r, usia, t) {
  if (usia === 3) {
    const [e, nama] = satu(r, BENDA), maks = Math.min(10, t + 2), n = int(r, t < 4 ? 1 : t < 7 ? 2 : 4, maks), lain = t < 8 ? [] : Array(int(r, 1, 3)).fill(satu(r, EMOJI.filter(x => x !== e)));
    return { tanya:`Ada berapa ${e}?`, ucap:`Ada berapa ${nama}?`, lihat:kocok(r, [...Array(n).fill(e), ...lain]), titik:t < 5, ...opsi(r, n, dekat(n).filter(v => v <= 10), 3) };
  }
  const [teks, hasil, khas] = hitungan(r, usia, t), angka = typeof hasil === 'number', bagian = [teks].flat();
  // Pengecoh khas = kesalahan yang wajar. Angka diambil dua, sisanya dari sekitar jawaban. Pecahan senilai jawaban dibuang.
  const nilai = p => p[0] / p[1], salah = angka ? beberapa(r, [...new Set(khas)].filter(v => v > 0 && v !== hasil), 2) : hasil.p ? khas.filter((k, i) => k.p[0] > 0 && [hasil, ...khas.slice(0, i)].every(x => Math.abs(nilai(k.p) - nilai(x.p)) > 1e-9)) : khas;
  return { tanya:'Berapa hasilnya?', ucap:'Berapa ' + bagian.map(b => b.p ? `${b.p[0]} per ${b.p[1]}` : lisan(b)).join(' ') + '?', lihat:bagian, rumus:true, ...opsi(r, hasil, salah, 4, angka ? dekat(hasil) : []) };
}

/* ---------- Hitung: mana lebih? ---------- */
function calon(r, usia, t) {   // satu pilihan: [yang ditampilkan, nilainya]
  const kali = (a, b) => [`${a} × ${b}`, a * b], tambah = (a, b) => [`${a} + ${b}`, a + b], kurang = (a, b) => [`${a} − ${b}`, a - b];
  if (usia === 6) switch (t) {
    case 1: { const a = int(r, 1, 20); return [a, a]; }
    case 2: { const a = int(r, 10, 99); return [a, a]; }
    case 4: return tambah(int(r, 1, 10), int(r, 1, 10));
    case 5: { const a = int(r, 6, 20); return kurang(a, int(r, 1, a - 1)); }
    case 6: return tambah(int(r, 10, 50), int(r, 5, 50));
    case 7: return kali(int(r, 2, 5), int(r, 2, 10));
    case 8: { const a = int(r, 20, 50); return r() < .5 ? tambah(int(r, 5, 25), int(r, 5, 25)) : kurang(a, int(r, 3, 19)); }
    case 9: return kali(int(r, 2, 9), int(r, 2, 9));
    default: { const a = int(r, 30, 80); return satu(r, [() => kali(int(r, 3, 9), int(r, 3, 9)), () => tambah(int(r, 10, 40), int(r, 10, 40)), () => kurang(a, int(r, 5, 25))])(); }
  }
  const pec = maks => { const q = int(r, 2, maks), p = int(r, 1, q - 1), f = pecahan(p, q); return [f, p / q]; };
  const des = d => { const v = int(r, 1, 10 ** d - 1); return [desimal(v, d), v / 10 ** d]; }, per = () => { const v = int(r, 1, 19) * 5; return [`${v}%`, v / 100]; };
  switch (t) {
    case 2: { const q = int(r, 2, 12); return [{ p:[1, q] }, 1 / q]; }
    case 3: { const v = int(r, 1, 25); return [desimal(v, 1), v / 10]; }
    case 4: return des(satu(r, [1, 2, 3]));
    case 5: return pec(6);
    case 6: return pec(10);
    case 7: return satu(r, [per, () => des(1), () => des(2)])();
    case 8: { const v = int(r, -9, 9); return [v < 0 ? `−${-v}` : v, v]; }
    default: return satu(r, [per, () => des(satu(r, [1, 2])), () => pec(t === 9 ? 5 : 8)])();
  }
}
function lebih(r, usia, t) {
  const besar = t === 1 || r() < .5;
  if (usia === 3) {
    const e = satu(r, EMOJI), celah = t < 4 ? 2 : 1, maks = Math.min(10, t < 4 ? 6 : t + 2); let n;
    do n = urutan(3, () => int(r, 1, maks)); while (n.some((a, i) => n.some((b, j) => i !== j && Math.abs(a - b) < celah)));
    return { tanya:besar ? 'Mana yang paling banyak?' : 'Mana yang paling sedikit?', contoh:besar ? { k:9, e:'•' } : { k:1, e:'•' }, pilih:n.map(k => ({ k, e })), benar:n.indexOf(besar ? Math.max(...n) : Math.min(...n)) };
  }
  // Bilangan tiga angka dengan angka yang sama, atau pecahan berpenyebut sama, dibuat sekaligus. Sisanya dicari sampai jaraknya cukup.
  const c = usia === 6 && t === 3 ? (() => { const [a, b, d] = beberapa(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3); return beberapa(r, [[a, b, d], [a, d, b], [b, a, d], [b, d, a], [d, a, b], [d, b, a]], 4).map(x => +x.join('')).map(x => [x, x]); })()
    : usia === 10 && t === 1 ? (() => { const q = int(r, 5, 12); return beberapa(r, urutan(q - 1, i => i + 1), 4).map(p => [{ p:[p, q] }, p / q]); })()
    : (() => { const celah = usia === 6 ? 1 : t === 8 ? 1 : t === 2 ? .005 : t < 9 ? .03 : .04, c = []; for (let i = 0; c.length < 4; i++) { if (i > 300) c.length = i = 0; const x = calon(r, usia, t); if (c.every(y => Math.abs(y[1] - x[1]) >= celah - 1e-9)) c.push(x); } return c; })();
  const n = c.map(x => x[1]);
  return { tanya:`Mana yang ${usia === 6 && t > 3 ? 'hasilnya ' : ''}paling ${besar ? 'besar' : 'kecil'}?`, pilih:c.map(x => x[0]), benar:n.indexOf(besar ? Math.max(...n) : Math.min(...n)) };
}

/* ---------- Ingatan ---------- */
function hilang(r, usia, t) {
  const n = usia === 3 ? (t < 6 ? 3 : 4) : (usia === 6 ? 5 : 8) + (t > 7 ? 2 : t > 4 ? 1 : 0), semua = kocok(r, EMOJI), ingat = semua.slice(0, n), h = int(r, 0, n - 1);
  const sisa = ingat.filter((_, i) => i !== h);
  return { tanya:'Mana yang hilang?', ingat, lama:usia === 3 ? 4000 : usia === 6 ? 5000 - 150 * t : 5200 - 200 * t, lihat:usia === 3 ? ingat.map((e, i) => i === h ? '❓' : e) : kocok(r, sisa), ...opsi(r, ingat[h], semua.slice(n, n + 5), usia === 3 ? 3 : 4) };
}
function urut(r, usia, t) {
  const n = usia === 3 ? (t < 5 ? 2 : 3) : usia === 6 ? (t < 6 ? 4 : 5) : t < 7 ? 6 : t < 9 ? 7 : 8, semua = kocok(r, EMOJI), ingat = semua.slice(0, n);
  const balik = usia === 10 && t > 3 && n === 6 && r() < .5, benar = balik ? [...ingat].reverse() : ingat;
  // Pengecoh menukar dua gambar. Mulai tingkat 4 hanya gambar yang bersebelahan, jadi lebih mirip.
  const salah = n === 2 ? [[benar[1], benar[0]], [benar[0], semua[2]], [semua[2], benar[1]]] : urutan(n * n, k => [Math.floor(k / n), k % n]).filter(([i, j]) => i < j && (t < 4 || j === i + 1)).map(([i, j]) => { const a = [...benar]; [a[i], a[j]] = [a[j], a[i]]; return a; });
  return { tanya:balik ? 'Mana urutan kebalikannya?' : 'Mana urutan yang sama?', ingat, lama:n * (usia === 10 ? 800 : 1200), ...opsi(r, benar, salah, usia === 3 ? 3 : 4) };
}

/* ---------- Fokus ---------- */
function beda(r, usia, t) {
  const n = usia === 3 ? [4, 6, 9][t < 4 ? 0 : t < 7 ? 1 : 2] : usia === 6 ? [9, 12, 16][t < 4 ? 0 : t < 7 ? 1 : 2] : [16, 25, 36][t < 4 ? 0 : t < 8 ? 1 : 2], w = int(r, 0, 4), b = satu(r, BENTUK); let x, y;
  if (usia === 3) [x, y] = t < 7 ? beberapa(r, EMOJI, 2) : kocok(r, satu(r, MIRIP));
  else if (usia === 6 && t < 4) [x, y] = beberapa(r, [0, 1, 2, 3, 4], 2).map(w => ({ b, w }));
  else if (usia === 6 && t < 7) [x, y] = beberapa(r, BENTUK, 2).map(b => ({ b, w }));
  else if (usia === 6 || t < 7) { const a = int(r, 0, 3) * 90; [x, y] = [a, a + (usia === 6 ? 180 : t < 4 ? 90 : 45)].map(p => ({ b:'panah', w, r:p % 360 })); }
  else [x, y] = kocok(r, satu(r, KEMBAR).split(''));
  const i = int(r, 0, n - 1);
  return { tanya:'Mana yang berbeda?', pilih:urutan(n, k => k === i ? y : x), benar:i, kolom:{ 4:2, 6:3, 9:3, 12:4, 16:4, 25:5, 36:6 }[n] };
}
function warna(r, usia, t, i) {
  const [a, b, c, d] = kocok(r, [0, 1, 2, 3, 4]);
  if (usia === 3) {
    if (t < 5) return { tanya:`Tunjuk yang ${WARNA[a][0]}`, contoh:{ b:'cat', w:a }, ...opsi(r, { b:'lingkaran', w:a }, [b, c].map(w => ({ b:'lingkaran', w })), 3) };
    const [s, u] = beberapa(r, BENTUK.slice(0, 5), 2), salah = [{ b:s, w:b }, { b:u, w:a }, { b:u, w:b }];
    return { tanya:`Tunjuk ${s} ${WARNA[a][0]}`, contoh:[{ b:'cat', w:a }, { b:s }], ...opsi(r, { b:s, w:a }, t < 8 ? salah.slice(0, 2) : salah, t < 8 ? 3 : 4) };
  }
  // a = kata yang tertulis, b = warna tulisannya. Keduanya selalu muncul sebagai pilihan.
  const tinta = usia === 6 && t < 3 && r() < .3 ? a : b, soalWarna = usia === 6 ? t % 2 === 1 : t < 4 ? i < 5 : t < 7 ? Math.floor(i / 2) % 2 === 0 : r() < .5;
  const nama = [a, b, c, d], menyesatkan = usia === 6 ? t > 6 : t > 3, tint = kocok(r, nama), pilih = kocok(r, nama).map((k, j) => ({ t:WARNA[k][0], ...(menyesatkan && { w:tint[j] === k ? tint[(j + 1) % 4] : tint[j] }) }));
  return { tanya:soalWarna ? 'Apa WARNA tulisannya?' : 'Apa KATA yang tertulis?', aturan:soalWarna ? 'WARNA' : 'KATA', lihat:[{ t:WARNA[a][0], w:tinta }], pilih, benar:pilih.findIndex(p => p.t === WARNA[soalWarna ? tinta : a][0]) };
}

/* ---------- Logika ---------- */
function deret(r, usia, t) {   // [suku-suku, letak yang kosong, langkah khas]
  const naik = (a, l, n = 6) => urutan(n, i => a + l * i);
  if (usia === 6) {
    const l = { 4:[2], 5:[5, 10], 6:[3, 4], 7:[2, 5], 8:[3, 10], 9:[2, 3, 4, 5], 10:[4, 6, 7, 8, 9] }[t], s = satu(r, l);
    return t === 7 || t === 8 ? [naik(s * 5 + int(r, 1, 20), -s), 5, s] : [naik(int(r, 1, 12), s), t > 8 ? int(r, 1, 4) : 5, s];
  }
  switch (t) {
    case 1: { const l = int(r, 6, 12); return [naik(int(r, 2, 20), l), 5, l]; }
    case 2: { const l = int(r, 6, 12); return [naik(l * 5 + int(r, 2, 20), -l), 5, l]; }
    case 3: { const l = int(r, 6, 15); return [naik(int(r, 2, 30), l), int(r, 1, 4), l]; }
    case 4: { const a = int(r, 1, 7); return [urutan(6, i => a * 2 ** i), 5, a]; }
    case 5: { const a = int(r, 1, 4), s = urutan(5, i => a * 3 ** i); return r() < .5 ? [s, 4, a] : [s.reverse(), 4, 1]; }
    case 6: { const a = int(r, 3, 9), b = int(r, 1, a - 1), s = [int(r, 1, 12)]; for (let i = 0; i < 6; i++) s.push(s[i] + (i % 2 ? -b : a)); return [s, 6, a]; }
    case 7: { const s = [int(r, 1, 10)], l = int(r, 1, 3); for (let i = 0; i < 5; i++) s.push(s[i] + l + i); return [s, 5, l]; }
    case 8: { const a = int(r, 1, 5); return [urutan(6, i => (a + i) ** 2), 5, a]; }
    case 9: { const s = [int(r, 1, 5), int(r, 2, 7)]; for (let i = 0; i < 5; i++) s.push(s[i] + s[i + 1]); return [s, 6, s[4]]; }
    default: { const a = int(r, 1, 10), b = int(r, 20, 40), l = int(r, 2, 5), m = int(r, 2, 5); return [urutan(8, i => i % 2 ? b - m * (i >> 1) : a + l * (i >> 1)), 7, l]; }
  }
}
function pola(r, usia, t) {
  const isi = (s, k) => s.map((x, i) => i === k ? '❓' : x);
  if (usia > 3 && (usia === 10 || t > 3)) { const [s, k, l] = deret(r, usia, t); return { tanya:'Angka apa yang hilang?', lihat:isi(s, k), ...opsi(r, s[k], dekat(s[k], l, 10), 4) }; }
  const semua = usia === 3 ? beberapa(r, EMOJI, 5) : kocok(r, BENTUK).slice(0, 5).map((b, i) => ({ b, w:i }));
  const unit = usia === 3 ? (t < 5 ? 'AB' : t < 8 ? 'ABC' : 'ABB') : ['ABC', 'AABB', 'ABCD'][t - 1], n = { AB:5, ABC:6, ABB:6, AABB:8, ABCD:8 }[unit], s = urutan(n, i => semua['ABCD'.indexOf(unit[i % unit.length])]);
  return { tanya:'Apa lanjutannya?', lihat:isi(s, n - 1), ...opsi(r, s[n - 1], s, usia === 3 ? 3 : 4, semua) };   // anggota pola lain jadi pengecoh utama
}
function kotak(r, usia, t) {
  const n = usia === 3 ? 2 : 3, B = beberapa(r, BENTUK.slice(0, 5), 3), W = beberapa(r, [0, 1, 2, 3, 4], 3), latin = (i, j) => (i + j) % 3, latin2 = (i, j) => (i + 2 * j) % 3, baris = i => i, lajur = (_, j) => j, tetap = () => 0;
  const [fb, fw, fn] = usia === 3 ? (t < 4 ? [baris, tetap] : [baris, lajur]) : usia === 6 ? (() => { const f = t < 4 ? baris : t < 7 ? lajur : latin; return satu(r, [[f, tetap], [tetap, f], [tetap, tetap, f]]); })() : t < 4 ? [baris, lajur] : t < 7 ? [latin, baris] : t < 9 ? [latin, latin2] : [latin, lajur, baris];
  const sel = (b, w, k) => ({ b:B[b], w:W[w], ...(fn && { n:k + 1 }) }), semua = urutan(n * n, k => { const i = Math.floor(k / n), j = k % n; return sel(fb(i, j), fw(i, j), fn?.(i, j)); }), akhir = semua.at(-1);
  // Pengecoh berbeda satu sifat dari jawaban. Sifat yang memang berubah di kotak didahulukan.
  const ganti = [[fb, B.slice(0, n).map(b => ({ ...akhir, b }))], [fw, W.slice(0, n).map(w => ({ ...akhir, w }))], [fn ?? tetap, fn ? [1, 2, 3].map(k => ({ ...akhir, n:k })) : []]];
  const ambil = berubah => ganti.filter(([f]) => (f !== tetap) === berubah).flatMap(([, x]) => x);
  return { tanya:'Apa isi kotak yang kosong?', lihat:[...semua.slice(0, -1), '❓'], lajur:n, ...opsi(r, akhir, ambil(true), usia === 3 ? 3 : 4, ambil(false)) };
}

const PEMBUAT = { berapa, lebih, hilang, urut, beda, warna, pola, kotak };
// Mengubah isi berkas ini mengubah soal dari benih lama. Kosongkan tabel `main` sesudahnya, supaya balapan tetap memakai soal yang sama.
export function buat(gim, usia, tingkat, benih) {
  const r = acak(benih), soal = [];
  while (soal.length < SOAL) {
    const isi = q => [q.tanya, q.lihat ?? q.ingat ?? q.pilih]; let q, coba = 0;
    do q = PEMBUAT[gim](r, usia, tingkat, soal.length); while (++coba < 20 && soal.some(s => sama(isi(s), isi(q))));   // hindari soal kembar dalam satu ronde
    soal.push(q);
  }
  return soal;
}
