// Tampilan dan alur Pulau Mikir. Soal dari soal.js; akun, papan, dan rekaman lawan dari server/api.mjs.
import { USIA, TINGKAT, SOAL, PULAU, GIM, WARNA, BENDA, acak, buat, bintang, nilai, menang } from './soal.js';
import { MAINAN, mulai } from './mainan.js';

const API = 'https://br-flat-surf-bidzouke-api.compute.c-5.ap-southeast-1.aws.neon.tech/';   // harus sama dengan connect-src di index.html
const $ = q => document.querySelector(q), isi = $('#isi'), panel = $('#panel');
const jeda = ms => new Promise(s => setTimeout(s, ms));
const aman = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const RENTANG = { 1:'1–2', 3:'3–5', 6:'6–9', 10:'10–12' };
const HEWAN = [['🦌', 'Kancil'], ['🐢', 'Penyu'], ['🦅', 'Elang'], ['🦎', 'Komodo'], ['🐯', 'Harimau'], ['🦏', 'Badak'], ['🐘', 'Gajah'], ['🐳', 'Paus']], PER_HEWAN = 15;
const PENJELASAN = { berapa:'Hitung, lalu pilih hasilnya.', lebih:'Bandingkan, lalu pilih satu.', hilang:'Ingat gambarnya, lalu cari yang hilang.', urut:'Ingat urutannya dari kiri ke kanan.',
  beda:'Temukan satu yang berbeda.', warna:'Tunjuk warna atau kata yang diminta.', pola:'Tebak lanjutannya.', kotak:'Cari isi kotak yang kosong.' };

/* ---------- Simpanan di perangkat. Kemajuan tamu dan kemajuan akun sengaja dipisah. ---------- */
const POLA_KUNCI = new RegExp(`^(${Object.keys(GIM).join('|')}):(${USIA.join('|')}):([1-9]|10)$`);
const bacaKemajuan = o => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => POLA_KUNCI.test(k) && bulat(v, 1, 3)));
const ambil = k => { try { return JSON.parse(localStorage.getItem(k)) ?? {}; } catch { return {}; } };   // bisa rusak, atau diblokir browser
const taruh = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
const profil = o => ({ usia:USIA.includes(o.usia) ? o.usia : 6, avatar:bulat(o.avatar, 0, HEWAN.length - 1) ? o.avatar : 0, kemajuan:bacaKemajuan(o.kemajuan) });
const mentah = ambil('pulaumikir'), mentahAkun = ambil('pulaumikir:akun');
const tamu = { ...profil(mentah), bunyi:mentah.bunyi !== false, kecil:mentah.kecil === true };   // kecil = tab usia 1–2 terpilih. Hanya dicatat di perangkat ini, tidak pernah dikirim ke server.
let akun = typeof mentahAkun.nama === 'string' ? { ...profil(mentahAkun), nama:mentahAkun.nama, token:String(mentahAkun.token ?? ''), grup:mentahAkun.grup, ubah:mentahAkun.ubah, antre:Array.isArray(mentahAkun.antre) ? mentahAkun.antre : [] } : null;
const simpan = () => { taruh('pulaumikir', tamu); taruh('pulaumikir:akun', akun); };
const aktif = () => akun ?? tamu;
const jumlah = (a = aktif()) => Object.values(a.kemajuan).reduce((x, y) => x + y, 0);
const capaian = (gim, usia, t) => aktif().kemajuan[`${gim}:${usia}:${t}`] ?? 0;
const catat = (k, r) => { const b = bintang(nilai(r.jawaban)[0]), i = `${r.gim}:${r.usia}:${r.tingkat}`; if (b > (k[i] ?? 0)) k[i] = b; return b; };

/* ---------- Gambar ---------- */
const poli = (n, R, r) => Array.from({ length:n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r : R; return `${(20 + d * Math.cos(a)).toFixed(1)} ${(21 + d * Math.sin(a)).toFixed(1)}`; }).join(' ');
const JALUR = { lingkaran:'<circle cx="20" cy="20" r="16"/>', kotak:'<rect x="5" y="5" width="30" height="30" rx="2"/>', segitiga:'<path d="M20 4 37 35H3Z"/>', bintang:`<polygon points="${poli(5, 18, 7.6)}"/>`,
  hati:'<path d="M20 36C-9 17 7-2 20 10 33-2 49 17 20 36Z"/>', panah:'<path d="M20 3 36 20H26V37H14V20H4Z"/>', cat:'<path d="M8 10C14 2 24 8 29 5 38 2 39 14 34 19 40 27 32 36 24 32 18 40 6 36 8 27 0 23 2 14 8 10Z"/>' };
const namaBenda = new Map(BENDA);
const nama = x => Array.isArray(x) ? x.map(nama).join(', ') : typeof x !== 'object' ? namaBenda.get(x) ?? String(x) : x.k ? `${x.k} ${nama(x.e)}` : x.p ? `${x.p[0]} per ${x.p[1]}` : x.t
  ?? [x.n > 1 && x.n, x.b, x.w >= 0 && WARNA[x.w][0], x.r > 0 && `diputar ${x.r} derajat`].filter(Boolean).join(' ');
function gambar(x) {   // satu isi soal (lihat bentuk datanya di soal.js) menjadi HTML
  if (Array.isArray(x)) return `<span class="deret">${x.map(gambar).join('')}</span>`;
  if (typeof x !== 'object') return `<span class="angka">${x}</span>`;
  if (x.k) return `<span class="tumpuk">${`<span>${x.e}</span>`.repeat(x.k)}</span>`;
  if (x.p) return `<span class="pecahan" role="img" aria-label="${nama(x)}"><span>${x.p[0]}</span><span>${x.p[1]}</span></span>`;
  if (x.t) return x.w >= 0 ? `<span class="kata angka" style="color:${WARNA[x.w][1]}">${x.t}</span>` : `<span class="angka">${x.t}</span>`;
  const n = x.n ?? 1, svg = `<svg class="b" viewBox="0 0 40 40" aria-hidden="true" style="fill:${x.w >= 0 ? WARNA[x.w][1] : '#e3eaec'}${x.r ? `;transform:rotate(${x.r}deg)` : ''}">${JALUR[x.b]}</svg>`;
  return `<span class="bentuk n${n}" role="img" aria-label="${x.b === 'cat' ? 'warna ' + WARNA[x.w][0] : nama(x)}">${svg.repeat(n)}</span>`;
}
const gambarBintang = (n, label = `${n} dari 3 bintang`) => `<span class="bintang" role="img" aria-label="${label}">${[1, 2, 3].map(i => `<svg viewBox="0 0 40 40" class="${i <= n ? 'on' : ''}" style="--i:${i}">${JALUR.bintang}</svg>`).join('')}</span>`;

const palem = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q5-22-2-42" fill="none" stroke="#8a5a33" stroke-width="7" stroke-linecap="round"/><g fill="#2f8a55"><path d="M-2-42Q-24-56-34-34-20-44-2-42Z"/><path d="M-2-42Q18-60 32-38 16-46-2-42Z"/><path d="M-2-42Q-20-66-6-74-8-56-2-42Z"/><path d="M-2-42Q12-72 22-62 8-54-2-42Z"/></g><circle cx="2" cy="-38" r="4" fill="#6b4323"/><circle cx="-6" cy="-37" r="4" fill="#6b4323"/></g>`;
const stupa = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-9 0Q-9-14 0-15 9-14 9 0ZM-2-15V-23H2V-15Z"/>`;
const BANGUNAN = [
  // Hitung: sempoa
  palem(42, 108, .9) + '<rect x="66" y="30" width="80" height="66" rx="7" fill="#8f4f26"/><rect x="73" y="37" width="66" height="52" rx="2" fill="#fff3d6"/>' + [[47, [80, 92, 128], '#d7263d'], [63, [80, 116, 128], '#1d70b8'], [79, [80, 92, 104], '#f0a020']].map(([y, xs, c]) => `<path d="M73 ${y}H139" stroke="#8f4f26" stroke-width="2.5"/>${xs.map(x => `<circle cx="${x + 2}" cy="${y}" r="6.5" fill="${c}"/>`).join('')}`).join(''),
  // Ingatan: peti berisi kartu gambar
  palem(158, 104, .8) + '<g transform="rotate(-13 82 40)"><rect x="66" y="16" width="32" height="44" rx="5" fill="#fff"/><g transform="translate(70 26) scale(.6)" fill="#d7263d">' + JALUR.hati + '</g></g><g transform="rotate(12 112 40)"><rect x="98" y="14" width="32" height="44" rx="5" fill="#fff"/><g transform="translate(102 24) scale(.6)" fill="#ffc43d">' + JALUR.bintang + '</g></g><path d="M58 66Q58 48 98 48T138 66Z" fill="#6f3d1b"/><rect x="58" y="62" width="80" height="38" rx="5" fill="#b56a35"/><path d="M58 76H138" stroke="#6f3d1b" stroke-width="4"/><rect x="91" y="69" width="14" height="16" rx="3" fill="#ffc43d"/>',
  // Fokus: mercusuar
  '<path d="M104 32 14 12V56Z" fill="#fff1b0" opacity=".8"/>' + palem(150, 106, .85) + '<path d="M88 102 95 42H115L122 102Z" fill="#fff"/><path d="M92.700 62H117.300L119.200 78H90.800ZM88 102 89.200 92H120.800L122 102Z" fill="#d7263d"/><rect x="92" y="24" width="26" height="18" rx="2" fill="#ffd970" stroke="#24434b" stroke-width="3"/><path d="M88 25 105 10 122 25Z" fill="#24434b"/>',
  // Logika: candi berundak
  palem(34, 106, .8) + '<g fill="#8794a0"><rect x="50" y="86" width="104" height="16"/><rect x="66" y="58" width="72" height="14"/></g><g fill="#a5b1bb"><rect x="58" y="72" width="88" height="14"/><rect x="76" y="46" width="52" height="12"/></g><g fill="#6d7a86">' + stupa(102, 46, 1.35) + stupa(70, 58, .55) + stupa(134, 58, .55) + stupa(62, 72, .5) + stupa(142, 72, .5) + '</g><path d="M95 102V80Q102 72 109 80V102Z" fill="#46525d"/>'];
const gambarPulau = i => `<svg class="pulau" viewBox="0 0 200 142" aria-hidden="true"><ellipse cx="100" cy="116" rx="97" ry="25" fill="#fff" opacity=".2"/><ellipse cx="100" cy="112" rx="86" ry="21" fill="#f8dfae"/><path d="M30 108Q40 84 82 88 124 78 150 90 170 96 170 108 100 124 30 108Z" fill="#5fae74"/>${BANGUNAN[i]}</svg>`;

function monster(benih, raja) {
  const r = acak(benih), satu = a => a[r() * a.length | 0], c = satu(['#8e5bd0', '#dd4f8b', '#23958a', '#6c9e2c', '#e06c33', '#4774d3']), gelap = 'rgb(0 0 0/.2)', t = '#0d2f38';
  const badan = satu(['M18 106C10 54 28 24 60 24S110 54 102 106Q92 98 82 106T60 106 38 106 18 106Z', 'M60 24C94 24 108 50 108 74S90 108 60 108 12 98 12 74 26 24 60 24Z', 'M60 18C82 18 84 46 96 64 110 90 92 108 60 108S10 90 24 64C36 46 38 18 60 18Z', 'M30 38Q32 26 44 26H78Q90 26 91 38L101 94Q102 108 88 108H32Q18 108 19 94Z']);
  const atas = satu([`<path d="M34 40Q18 30 20 10 38 14 46 30ZM86 40Q102 30 100 10 82 14 74 30Z" fill="#fff3d6" stroke="${t}" stroke-width="3"/>`, `<g fill="${c}" stroke="${t}" stroke-width="3"><ellipse cx="28" cy="34" rx="12" ry="18" transform="rotate(-30 28 34)"/><ellipse cx="92" cy="34" rx="12" ry="18" transform="rotate(30 92 34)"/></g>`,
    `<g fill="${c}" stroke="${t}" stroke-width="3"><path d="M46 30Q42 14 32 10M74 30Q78 14 88 10" fill="none"/><circle cx="30" cy="9" r="6"/><circle cx="90" cy="9" r="6"/></g>`, `<path d="M36 34 40 12 52 26 60 6 68 26 80 12 84 34Z" fill="${c}" stroke="${t}" stroke-width="3" stroke-linejoin="round"/>`]);
  const n = 1 + (r() * 3 | 0), R = [16, 11.5, 9][n - 1], mata = Array.from({ length:n }, (_, i) => { const x = 58 + (i - (n - 1) / 2) * [0, 27, 21][n - 1], y = 56 + (n === 3 && i !== 1 ? 5 : 0); return `<circle cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="${t}" stroke-width="2.500"/><circle cx="${x - R * .3}" cy="${y + 1}" r="${R * .48}" fill="${t}"/><circle cx="${x - R * .45}" cy="${y - 2}" r="${R * .16}" fill="#fff"/>`; }).join('');
  const mulut = satu([`<path d="M42 80Q58 94 76 80" fill="none" stroke="${t}" stroke-width="3.500" stroke-linecap="round"/><path d="M50 84.500l3 7 5-5.500Z" fill="#fff" stroke="${t}" stroke-width="1.500"/>`, `<path d="M40 78H78Q74 98 59 98T40 78Z" fill="#5a1030" stroke="${t}" stroke-width="3"/><path d="M46 79h8v6h-8ZM63 79h8v6h-8Z" fill="#fff"/>`, `<path d="M40 84l6-5 6 5 6-5 6 5 6-5 6 5" fill="none" stroke="${t}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/>`, `<ellipse cx="58" cy="85" rx="9" ry="7" fill="#5a1030" stroke="${t}" stroke-width="3"/>`]);
  const totol = r() < .6 ? `<g fill="${gelap}"><circle cx="30" cy="78" r="5"/><circle cx="90" cy="70" r="6"/><circle cx="86" cy="90" r="4"/><circle cx="36" cy="94" r="3.500"/></g>` : `<path d="M26 98Q60 82 94 98" fill="none" stroke="${gelap}" stroke-width="7" stroke-linecap="round"/>`;
  return `<svg viewBox="0 ${raja ? -22 : 0} 124 ${raja ? 138 : 116}" aria-hidden="true">${atas}<g fill="${gelap}"><ellipse cx="42" cy="110" rx="15" ry="5"/><ellipse cx="78" cy="110" rx="15" ry="5"/></g><path d="${badan}" fill="${c}" stroke="${t}" stroke-width="3" stroke-linejoin="round"/>${totol}${mata}${mulut}
    ${raja ? `<path d="M36 26 30-10 48 6 60-16 72 6 90-10 84 26Q60 16 36 26Z" fill="#ffc43d" stroke="${t}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="10" r="4" fill="#d7263d"/>` : ''}<g class="bendera"><path d="M112 112V44" stroke="#6b4323" stroke-width="5" stroke-linecap="round"/><path d="M112 44Q98 36 84 44V66Q98 58 112 66Z" fill="#fff" stroke="${t}" stroke-width="2.500"/></g></svg>`;
}
const benihMonster = r => Object.keys(GIM).indexOf(r.gim) * 1009 + r.usia * 101 + r.tingkat * 7;

/* ---------- Suara ---------- */
let ac, suaraId;   // suaraId = suara Bahasa Indonesia di perangkat ini. Suara bahasa lain tidak pernah dipakai.
const nyala = () => { ac ??= new AudioContext(); if (ac.state !== 'running') ac.resume(); return ac; };
document.addEventListener('pointerup', () => ac && nyala());   // di layar sentuh, browser baru mengizinkan bunyi saat jari diangkat
function sfx(f, dur, type = 'triangle', to = f, tunda = 0, vol = .09) {
  if (tamu.bunyi) try {
    nyala(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + tunda;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch {}   // perangkat tanpa Web Audio tetap bisa main, hanya tanpa bunyi
}
const lagu = (...n) => n.forEach((f, i) => sfx(f, .22, 'triangle', f, i * .11));
const cariSuara = () => { suaraId = (window.speechSynthesis?.getVoices() ?? []).filter(v => /^(id|in)\b/i.test(v.lang.replace('_', '-'))).sort((a, b) => b.localService - a.localService)[0]; };
cariSuara(); window.speechSynthesis?.addEventListener?.('voiceschanged', cariSuara);
function ucap(teks) {
  if (!suaraId) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks); u.voice = suaraId; u.lang = suaraId.lang; u.rate = .9; speechSynthesis.speak(u);
}

/* ---------- Pindah tampilan. Tombol kembali di ponsel ikut bekerja. ---------- */
let ronde = null;   // ronde yang sedang berjalan; ronde lama berhenti sendiri begitu nilainya berganti
function tampil(v) {
  ronde = null; if (sembarang) { sembarang = null; akhirKecil = Date.now(); } window.speechSynthesis?.cancel(); isi.className = '';
  ({ beranda, pulau, main:pulau, papan, mainan })[v?.di in { pulau:1, main:1, papan:1, mainan:1 } ? v.di : 'beranda'](v?.i);
  scrollTo(0, 0); $('#isi h1, #isi h2').focus({ preventScroll:true });
  if (v?.di === 'main' || v?.di === 'balap') history.back();   // ronde tidak bisa dilanjutkan setelah dimuat ulang, jadi langkah riwayatnya dilewati
}
const buka = v => { history.pushState(v, ''); tampil(v); };
addEventListener('popstate', e => tampil(e.state));

const tombolBunyi = () => `<button class="bulat" data-aksi="bunyi" aria-pressed="${tamu.bunyi}" aria-label="Suara">${tamu.bunyi ? '🔊' : '🔇'}</button>`;
function beranda() {
  const a = aktif(), [gb, nm] = HEWAN[a.avatar];
  isi.innerHTML = `<section>
    <div class="kepala"><button class="aku" data-aksi="avatar" aria-label="Ganti hewan. Sekarang ${nm}, ${jumlah()} bintang."><span aria-hidden="true">${gb}</span><span><b>${aman(akun?.nama ?? nm)}</b><small>⭐ ${jumlah()}</small></span></button>
      <div class="baris">${tombolBunyi()}<button data-aksi="akun">${!akun ? 'Masuk' : akun.token ? 'Akun' : 'Masuk lagi'}</button></div></div>
    <h1 class="judul" tabindex="-1" aria-label="Pulau Mikir">${[...'Pulau Mikir'].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join('')}</h1>
    <div class="baris usia" role="group" aria-label="Pilih usia"><b>Usia</b>${[1, ...USIA].map(u => `<button class="tab" data-aksi="usia" data-u="${u}" aria-pressed="${u === (tamu.kecil ? 1 : a.usia)}" aria-label="${RENTANG[u]} tahun">${RENTANG[u]}</button>`).join('')}</div>
    ${tamu.kecil ? `<div class="rak">${MAINAN.map((m, i) => `<button data-aksi="mainan" data-i="${i}" style="--c:${m.warna}"><span aria-hidden="true">${m.ikon}</span>${m.nama}</button>`).join('')}</div>
    <p class="pesan"><b>Untuk orang tua:</b> temani anak, sebut nama bendanya, dan tirukan bunyinya bersama. WHO tidak menganjurkan layar untuk usia 1 tahun, dan paling lama 1 jam sehari untuk usia 2 tahun. Mainan ini berhenti sendiri setelah 10 menit.</p></section>` : `<div class="peta">${PULAU.map((p, i) => { const n = p.gim.reduce((s, g) => { for (let t = 1; t <= TINGKAT; t++) s += capaian(g, a.usia, t); return s; }, 0); return `<button data-aksi="pulau" data-i="${i}">${gambarPulau(i)}<b>${p.nama}</b><span>⭐ ${n} dari ${p.gim.length * TINGKAT * 3}</span></button>`; }).join('')}</div>
    <div class="baris aksi"><button class="utama" data-aksi="balapan">🏁 Balapan</button><button data-aksi="papan">🏆 Peringkat</button></div></section>`}`;
}
const CONTOH = { berapa:['🍎', '🍎', '🍎'], lebih:['🎈', '|', '🎈', '🎈'], hilang:['🐱', '❓', '🐶'], urut:['🚗', '🌙', '⭐'], beda:['lingkaran', 'lingkaran', 'bintang', 'lingkaran'].map(b => ({ b, w:2 })), warna:[0, 2, 1].map(w => ({ b:'cat', w })),
  pola:[{ b:'segitiga', w:4 }, { b:'kotak', w:2 }, { b:'segitiga', w:4 }, '❓'], kotak:[{ b:'hati', w:0 }, { b:'hati', w:2 }, '❓'] };
function pulau(i) {
  const p = PULAU[i] ?? PULAU[0], { usia } = aktif();
  isi.innerHTML = `<section><div class="atas"><button data-aksi="mundur">‹ Peta</button><h2 tabindex="-1">${p.nama}, ${RENTANG[usia]} tahun</h2>${tombolBunyi()}</div>
    ${usia === 3 && !suaraId ? '<p class="kartu">Perangkat ini belum punya suara Bahasa Indonesia, jadi soal tidak dibacakan. Bacakan soalnya untuk anak, atau pasang suaranya di pengaturan perangkat.</p>' : ''}
    <div class="gim2">${p.gim.map(g => { let kini = 0; return `<div class="kartu gim"><div class="baris"><div><h3>${GIM[g]}</h3><p>${PENJELASAN[g]}</p></div><div class="mini" aria-hidden="true">${CONTOH[g].map(gambar).join('')}</div></div><div class="jalur">
      ${Array.from({ length:TINGKAT }, (_, k) => { const t = k + 1, b = capaian(g, usia, t), buka = t === 1 || capaian(g, usia, k) > 0; if (buka && !b) kini ||= t; return `<button data-aksi="main" data-g="${g}" data-t="${t}" ${buka ? '' : 'disabled'} class="${kini === t ? 'kini' : ''}" aria-label="${GIM[g]}, tingkat ${t}${t === TINGKAT ? ', monster raja' : ''}, ${buka ? b + ' bintang' : 'terkunci'}">${t === TINGKAT ? '👑' : t}${b ? gambarBintang(b) : `<small>${buka ? 'Main' : '🔒'}</small>`}</button>`; }).join('')}</div></div>`; }).join('')}</div></section>`;
}

/* ---------- Mainan usia 1–2 tahun: tanpa skor dan tanpa server ---------- */
let mulaiKecil = 0, akhirKecil = 0, sembarang = null;   // sembarang = satu gerakan acak di mainan yang terbuka, untuk tombol huruf di papan ketik
function mainan(i) {
  const m = MAINAN[i] ?? MAINAN[0]; if (Date.now() - akhirKecil > 5 * 60e3) mulaiKecil = Date.now();
  isi.innerHTML = `<section><h2 class="sr" tabindex="-1">${m.nama}</h2><div id="mainan" class="${m.id}"></div><button id="keluar"><span aria-hidden="true">✕</span> tahan<span class="sr"> untuk keluar</span></button><p id="kata"></p></section>`;
  const w = $('#mainan'), keluar = $('#keluar'), kata = $('#kata'); let giliran = 0, tahan;
  // Kata yang dibacakan juga ditulis, supaya orang tua bisa membacakannya kalau perangkat ini tidak punya suara Bahasa Indonesia.
  const bilang = (teks, tunda = 0) => { const ini = ++giliran; kata.textContent = teks; window.speechSynthesis?.cancel(); const baca = () => ini === giliran && w.isConnected && tamu.bunyi && ucap(teks); tunda ? setTimeout(baca, tunda) : baca(); };
  sembarang = mulai(m, w, { ac:() => tamu.bunyi ? nyala() : null, bilang }); bilang(m.ajak);
  // Tombol keluar harus ditahan, karena anak kecil mengetuk apa saja, dan batal kalau jari lain sedang bermain. Papan ketik dan pembaca layar (detail 0) tidak perlu menahan.
  const lepas = () => { clearTimeout(tahan); keluar.classList.remove('tahan'); };
  keluar.addEventListener('pointerdown', () => { lepas(); keluar.classList.add('tahan'); tahan = setTimeout(() => history.back(), 1200); }); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) keluar.addEventListener(x, lepas); for (const x of ['pointerdown', 'pointermove']) w.addEventListener(x, lepas);
  keluar.addEventListener('click', e => { if (e.detail) kata.textContent = 'Tahan ✕ untuk keluar'; else history.back(); }); keluar.addEventListener('contextmenu', e => e.preventDefault());
  setTimeout(() => {
    if (!w.isConnected) return; sembarang = null; akhirKecil = 0;   // boleh lanjut kalau orang tua membukanya lagi
    isi.className = 'main'; isi.innerHTML = '<section><div class="kartu hasil"><p style="font-size:84px;line-height:1.1" aria-hidden="true">👋</p><h2 tabindex="-1">Dadah, sampai nanti!</h2><p>Sudah 10 menit. Simpan dulu layarnya, lalu lanjut bermain tanpa layar.</p><button class="utama" data-aksi="mundur">Selesai</button></div></section>'; $('#isi h2').focus(); if (tamu.bunyi) ucap('Dadah, sampai nanti!');
  }, mulaiKecil + 10 * 60e3 - Date.now());
}

/* ---------- Main ---------- */
let mulaiMain = 0, akhirMain = 0;   // untuk pengingat istirahat setelah 20 menit
const maju = (jawaban, lama) => { let t = 0, n = 0; for (const v of jawaban) { t += Math.abs(v); if (t > lama) break; if (v > 0) n++; } return n; };   // jumlah benar dalam `lama` milidetik
async function mainkan(o) {
  const r = ronde = { id:crypto.randomUUID(), benih:crypto.getRandomValues(new Int32Array(1))[0], jawaban:[], ...o }, { gim, usia, tingkat, lawan } = r, raja = tingkat === TINGKAT;
  if (Date.now() - akhirMain > 5 * 60e3) mulaiMain = Date.now();
  isi.className = 'main usia' + usia;
  isi.innerHTML = `<section><div class="atas"><button class="bulat" data-aksi="mundur" aria-label="Berhenti main">✕</button><b id="ke"></b><button class="bulat" data-aksi="ucap" aria-label="Bacakan soal" ${suaraId ? '' : 'style="visibility:hidden"'}>🔊</button></div>
    ${lawan ? `<div class="lintas" aria-hidden="true"><div><small>${aman(lawan.saya ? 'Rekamanmu' : lawan.nama)}</small><span id="dia">${HEWAN[lawan.avatar][0]}</span></div><div><small>Kamu</small><span id="saya">${HEWAN[aktif().avatar][0]}</span></div></div>`
      : `<div class="arena" aria-hidden="true"><span class="hero">${HEWAN[aktif().avatar][0]}</span><div class="monster ${raja ? 'raja' : ''}">${monster(benihMonster(r), raja)}</div><div class="pukul">${Array.from({ length:SOAL }, (_, i) => `<i>${[6, 8, 10].includes(i + 1) ? `<span class="bintang"><svg viewBox="0 0 40 40">${JALUR.bintang}</svg></span>` : ''}</i>`).join('')}</div></div>`}
    <div class="kartu soal"><h2 id="tanya" tabindex="-1"></h2><div id="lihat" class="lihat"></div></div><div id="pilihan" class="pilihan"></div><div id="lanjut" class="lanjut"></div></section>`;
  scrollTo(0, 0);
  for (const [i, q] of buat(gim, usia, tingkat, r.benih).entries()) { $('#ke').textContent = `Soal ${i + 1} dari ${SOAL}`; await tanyakan(r, q); if (ronde !== r) return; }
  selesai(r);
}
const pasang = (lihat, isinya, q) => {
  // Pola harus satu baris. Gambar lain dibagi rata, paling banyak lima per baris, supaya mudah dihitung dan diingat.
  const n = isinya.length, baris1 = q.tanya.includes('lanjut'), kol = q.lajur ?? (n < 5 || baris1 ? n : n < 7 ? 3 : n < 9 ? 4 : 5), angka = !q.rumus && isinya.some(x => typeof x === 'number');
  lihat.className = 'lihat' + (q.rumus ? ' rumus' : angka ? ' angka2' : baris1 ? ' baris1' : '') + (q.lajur ? ` kotak${q.lajur}` : ''); lihat.style.setProperty('--kol', kol);
  const lebar = angka ? isinya.join('').length * .6 + n * .3 + 1 : kol * (baris1 ? isinya[0].b ? 1.2 : 1.48 : isinya[0]?.b ? 1.42 : 1.72);   // perkiraan lebar satu baris dalam em
  lihat.style.setProperty('--uk', `clamp(20px, calc((var(--lebar) - 64px) / ${lebar}), ${isi.classList.contains('usia3') ? 66 : angka ? 44 : 54}px)`);
  lihat.innerHTML = isinya.map(x => q.lajur ? `<span>${gambar(x)}</span>` : gambar(x)).join(''); lihat.hidden = !n;
};
async function tanyakan(r, q) {
  const judul = $('#tanya'), lihat = $('#lihat'), pilihan = $('#pilihan'), lanjut = $('#lanjut'), kecil = r.usia === 3, tekan = teks => { lanjut.innerHTML = `<button class="utama" data-aksi="terus">${teks}</button>`; return new Promise(s => r.terus = s); };
  const bilang = (teks, suara = teks) => { judul.textContent = teks; r.ucapan = suara; if (kecil && tamu.bunyi) ucap(suara); };
  lanjut.innerHTML = pilihan.innerHTML = ''; judul.className = '';
  if (q.ingat) {
    bilang(r.gim === 'urut' ? 'Ingat urutannya!' : 'Ingat gambarnya!'); judul.focus({ preventScroll:true }); pasang(lihat, q.ingat, q);
    lihat.insertAdjacentHTML('afterend', `<div class="waktu"><i style="animation-duration:${q.lama}ms"></i></div>`);
    await Promise.race([jeda(q.lama), tekan('Sudah ingat')]); if (ronde !== r) return;
    $('.waktu').remove(); lanjut.innerHTML = '';
  }
  bilang(q.tanya, q.ucap); if (q.aturan) judul.className = 'aturan ' + q.aturan;
  pasang(lihat, q.lihat ?? [q.contoh ?? []].flat(), q);
  const empat = q.pilih.length === 4;
  pilihan.className = 'pilihan ' + (q.kolom ? 'petak' : r.gim === 'urut' ? 'urutan' : empat ? 'empat' : '') + (q.aturan ? ' kata4' : namaBenda.has(q.pilih[0]) && !q.kolom ? ' gbr' : ''); pilihan.style.setProperty('--kol', q.kolom ?? (r.gim === 'urut' ? 1 : empat ? 2 : q.pilih.length));
  pilihan.innerHTML = q.pilih.map((p, i) => `<button data-aksi="jawab" data-i="${i}" aria-label="${aman(nama(p))}"><span class="no" aria-hidden="true">${i + 1}</span>${gambar(p)}${q.titik ? `<span class="titik" aria-hidden="true">${'●'.repeat(p)}</span>` : ''}</button>`).join('');
  judul.focus({ preventScroll:true });
  const mulai = performance.now(), dahulu = nilai(r.jawaban)[1], detak = r.lawan && setInterval(() => ronde === r ? geser(r, dahulu + performance.now() - mulai) : clearInterval(detak), 200);
  // Ketukan beruntun anak kecil bisa terbawa ke soal berikutnya, jadi 300 ms pertama diabaikan.
  const i = await new Promise(s => r.jawab = i => performance.now() - mulai > 300 && s(i)), benar = i === q.benar, ms = Math.min(60000, Math.round(performance.now() - mulai)); r.jawab = null; clearInterval(detak);
  r.jawaban.push(benar ? ms : -ms);
  [...pilihan.children].forEach((b, k) => { b.setAttribute('aria-disabled', true); b.classList.add(k === q.benar ? 'benar' : k === i ? 'salah' : 'lain'); if (k === q.benar || k === i) b.insertAdjacentHTML('beforeend', `<span class="tanda" aria-hidden="true">${k === q.benar ? '✓' : '✗'}</span>`); });
  if (q.lihat?.includes('❓')) pasang(lihat, q.lihat.map(x => x === '❓' ? q.pilih[q.benar] : x), q);
  if (r.lawan) geser(r, nilai(r.jawaban)[1]);
  const kabar = benar ? 'Benar!' : `Belum tepat. Jawabannya ${nama(q.pilih[q.benar])}.`; $('#kabar').textContent = kabar; if (kecil && tamu.bunyi) ucap(kabar);
  if (benar) { sfx(620, .12); sfx(930, .2, 'triangle', 930, .1); if (!r.lawan) pukul(r); await jeda(900); }
  else { sfx(240, .25, 'sine', 170); if (q.ingat) { judul.textContent = 'Tadi begini:'; pasang(lihat, q.ingat, q); } const t = tekan('Lanjut'); lanjut.firstChild.focus({ preventScroll:true }); lanjut.scrollIntoView({ block:'nearest' }); await t; }
}
function pukul(r) {
  const n = nilai(r.jawaban)[0], arena = $('.arena'), m = $('.monster'); arena.querySelectorAll('.pukul > i')[n - 1].classList.add('on'); arena.querySelectorAll('.pukul > i .bintang svg').forEach((s, i) => s.classList.toggle('on', n >= 6 + i * 2));
  $('.lempar')?.remove(); arena.insertAdjacentHTML('beforeend', '<span class="lempar">🥥</span>'); m.classList.remove('kena'); void m.offsetWidth; m.classList.add('kena'); m.classList.toggle('menyerah', n >= 6);
}
const geser = (r, lama) => { $('#dia').style.left = maju(r.lawan.jawaban, lama) * 10 + '%'; $('#saya').style.left = nilai(r.jawaban)[0] * 10 + '%'; };

const detik = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' detik';
function selesai(r) {
  const { gim, usia, tingkat, lawan } = r, benar = nilai(r.jawaban)[0], sebelum = jumlah(), b = catat(aktif().kemajuan, r), hewan = Math.floor(jumlah() / PER_HEWAN), dapatHewan = hewan > Math.floor(sebelum / PER_HEWAN) && HEWAN[hewan];
  if (akun) { akun.antre.push({ id:r.id, gim, usia, tingkat, benih:r.benih, jawaban:r.jawaban, lawan:lawan?.id }); kirim(); }
  simpan(); ronde = null; akhirMain = Date.now(); const istirahat = akhirMain - mulaiMain > 20 * 60e3; if (istirahat) mulaiMain = akhirMain;
  let judul = ['Belum dapat bintang', 'Bagus!', 'Hebat!', 'Sempurna!'][b], hasil = '';
  if (lawan) {
    const m = menang(r.jawaban, lawan.jawaban), [bl, wl] = nilai(lawan.jawaban), siapa = lawan.saya ? 'Rekamanmu' : aman(lawan.nama); judul = m ? (lawan.saya ? 'Rekor baru!' : 'Kamu menang! 🏆') : 'Belum menang';
    hasil = `<p class="catat">Kamu: ${benar} benar, ${detik(nilai(r.jawaban)[1])}<br>${siapa}: ${bl} benar, ${detik(wl)}</p>`;
  }
  isi.className = 'main usia' + usia;
  isi.innerHTML = `<section><div class="kartu hasil"><h2 tabindex="-1">${judul}</h2>${gambarBintang(b)}<p>${GIM[gim]} tingkat ${tingkat}: <b>${benar} dari ${SOAL} benar</b>.${b ? '' : ' Enam jawaban benar membuka tingkat berikutnya.'}</p>${hasil}
    ${dapatHewan ? `<p class="catat">Teman baru: <b>${dapatHewan.join(' ')}</b>! Ketuk hewanmu di peta untuk menggantinya.</p>` : ''}${istirahat ? '<p class="catat">Sudah 20 menit bermain. Istirahat dulu, yuk: minum air, gerakkan badan, dan lihat yang jauh.</p>' : ''}
    <div class="baris">${lawan ? '<button class="utama" data-aksi="balapan">Balapan lagi</button>' : b && tingkat < TINGKAT ? `<button class="utama" data-aksi="ronde" data-g="${gim}" data-t="${tingkat + 1}">Tingkat ${tingkat + 1}</button>` : ''}
      ${lawan ? '' : `<button class="${b ? '' : 'utama'}" data-aksi="ronde" data-g="${gim}" data-t="${tingkat}">Ulangi</button>`}<button data-aksi="mundur">${lawan ? 'Peta' : 'Pilih tingkat'}</button></div></div></section>`;
  if (b) lagu(...[523, 659, 784, 1047].slice(0, b + 1)); if (usia === 3 && tamu.bunyi) ucap(b ? `${judul} Kamu dapat ${b} bintang.` : 'Ayo coba lagi.');
  scrollTo(0, 0); $('#isi h2').focus({ preventScroll:true });
}

/* ---------- Server ---------- */
async function panggil(rute, data = {}) {
  const token = akun?.token;
  try {
    const j = await fetch(API + rute, { method:'POST', headers:{ 'content-type':'application/json', ...(token && { authorization:'Bearer ' + token }) }, body:JSON.stringify(data), signal:AbortSignal.timeout?.(20000) });
    const balasan = await j.json().catch(() => ({}));
    if (j.status === 401 && token && akun?.token === token && rute !== 'hapus') { akun.token = ''; simpan(); }   // sesi habis: kemajuan dan antrean tetap di perangkat sampai masuk lagi
    return { pesan:'Server sedang bermasalah. Coba lagi nanti.', ...balasan, ok:j.ok, status:j.status };
  } catch { return { ok:false, status:0, pesan:'Tidak tersambung. Periksa internet, lalu coba lagi.' }; }
}
let mengirim = null;
const kirim = () => mengirim ??= (async a => {   // hasil dikirim berurutan; yang ditolak karena isinya salah dibuang, yang gagal karena jaringan dicoba lagi nanti
  const tunda = j => !j.status || j.status >= 500 || j.status === 401 || j.status === 429;
  while (akun === a && a?.token && (a.ubah || a.antre.length)) {
    const j = a.ubah ? await panggil('ubah', a.ubah) : await panggil('main', a.antre[0]);
    if (tunda(j) || akun !== a) return; if (a.ubah) delete a.ubah; else a.antre.shift(); simpan();
  }
})(akun).finally(() => mengirim = null);
async function segarkan() {
  const a = akun; if (!a?.token) return { status:401, pesan:'Masuk lagi untuk melihatnya.' };
  await kirim(); const j = await panggil('aku'); if (akun !== a || !j.ok) return j;
  Object.assign(a, { grup:j.grup, ...profil(a.ubah ? { ...j, ...a.ubah } : j) }); a.antre.forEach(r => catat(a.kemajuan, r)); simpan(); return j;   // server jadi acuan, ditambah hasil yang belum terkirim
}
const ubah = o => { Object.assign(aktif(), o); if (akun) { akun.ubah = { avatar:akun.avatar, usia:akun.usia }; kirim(); } simpan(); };
addEventListener('online', () => kirim());

async function papan() {
  isi.innerHTML = `<section><div class="atas"><button data-aksi="mundur">‹ Peta</button><h2 tabindex="-1">Papan minggu ini</h2><span></span></div><div class="kartu" id="daftar"><p>Memuat…</p></div></section>`;
  const di = $('#daftar'); if (!akun) { di.innerHTML = ajakan; return; }
  const j = await segarkan(); if (!di.isConnected) return;
  di.innerHTML = !j.ok ? `<p>${aman(j.pesan)}</p><p class="baris"><button class="utama" data-aksi="${akun?.token ? 'muat' : 'akun'}">${akun?.token ? 'Coba lagi' : 'Masuk lagi'}</button></p>` : `<h3>${aman(j.grup)}</h3>${j.papan.length ? `<ol class="papan">${j.papan.map(p => `<li class="${p.saya ? 'saya' : ''}"><span>${+p.urutan}</span><span class="av" aria-hidden="true">${HEWAN[p.avatar][0]}</span><span class="nm">${aman(p.nama)}${p.saya ? ' (kamu)' : ''}</span><span>⭐ ${+p.bintang}</span><span aria-label="${+p.piala} piala">🏆 ${+p.piala}</span></li>`).join('')}</ol>` : '<p>Belum ada bintang minggu ini. Jadilah yang pertama!</p>'}
    <p><small>Dihitung dari hasil terbaik di tiap tingkat. Mulai lagi setiap Senin.</small></p>`;
}

/* ---------- Panel ---------- */
const ajakan = '<p>Balapan dan papan peringkat dipakai bersama teman satu grup. Minta orang tua mendaftar dengan kode undangan.</p><p class="baris"><button class="utama" data-aksi="daftar">Daftar</button><button data-aksi="masuk">Masuk</button></p>';
let wajib = false;   // kode cadangan hanya tampil sekali, jadi panelnya dibuka lagi kalau tertutup sebelum dicatat
const bukaPanel = (judul, html) => { panel.innerHTML = `<h2 id="jp">${judul}</h2>${html}`; if (!panel.open) panel.showModal(); };
panel.addEventListener('close', () => { if (wajib) panel.showModal(); });
const batal = '<button type="button" class="polos" data-aksi="tutup">Batal</button>', galat = '<p class="galat" role="alert"></p>';
const isianNama = (nama = '') => `<label>Nama pengguna<input name="nama" required minlength="3" maxlength="16" pattern="[a-z0-9\\-]+" autocomplete="username" autocapitalize="none" spellcheck="false" title="Huruf kecil, angka, atau tanda hubung" value="${aman(nama)}"></label>`;
const isianSandi = (label, jenis) => `<label>${label}<input name="sandi" type="password" required minlength="8" maxlength="72" autocomplete="${jenis}-password"></label><label class="centang"><input type="checkbox" data-aksi="lihatSandi"><span>Tampilkan password</span></label>`;
const DATA = `<details><summary>Data apa yang disimpan?</summary><ul><li><b>Disimpan:</b> nama samaran, hewan, kelompok usia, bintang, waktu persetujuan ini, dan catatan main 35 hari terakhir.</li><li><b>Terlihat oleh teman satu grup:</b> nama samaran, hewan, dan hasil main.</li><li><b>Tidak diminta dan tidak disimpan game ini:</b> nama asli, email, tanggal lahir, dan lokasi.</li><li>Penyedia server (GitHub dan Neon) dapat mencatat alamat IP untuk keamanan mereka.</li><li>Menghapus akun langsung menghapus semua data di atas dari game.</li></ul></details>`;
const PANEL = {
  masuk:() => bukaPanel('Masuk', `<form data-form="masuk">${isianNama(akun?.nama)}${isianSandi('Password', 'current')}${galat}<button class="utama">Masuk</button><div class="baris"><button type="button" class="polos" data-aksi="daftar">Daftar baru</button><button type="button" class="polos" data-aksi="lupa">Lupa password</button>${batal}</div></form>`),
  daftar:() => bukaPanel('Daftar', `<form data-form="daftar"><p>Diisi oleh orang tua atau wali.</p><label>Kode undangan<input name="kode" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
    <div>${isianNama()}<div class="baris"><small>Pakai nama samaran, bukan nama asli anak.</small><button type="button" class="polos" data-aksi="acakNama">Pilihkan nama</button></div></div>
    <label>Usia anak<select name="usia">${USIA.map(u => `<option value="${u}" ${u === tamu.usia ? 'selected' : ''}>${RENTANG[u]} tahun</option>`).join('')}</select></label>${isianSandi('Password (minimal 8 karakter)', 'new')}${DATA}
    <label class="centang"><input type="checkbox" name="izin" required><span>Saya orang tua atau wali anak ini, dan saya menyetujui data di atas disimpan.</span></label>${galat}<button class="utama">Daftar</button><div class="baris"><button type="button" class="polos" data-aksi="masuk">Sudah punya akun</button>${batal}</div></form>`),
  lupa:() => bukaPanel('Ganti password', `<form data-form="pulihkan"><p>Pakai kode cadangan yang dicatat saat mendaftar.</p>${isianNama(akun?.nama)}<label>Kode cadangan<input name="cadangan" required maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>${isianSandi('Password baru (minimal 8 karakter)', 'new')}${galat}<button class="utama">Ganti password</button><div class="baris"><button type="button" class="polos" data-aksi="masuk">Kembali</button></div></form>`),
  akun:() => akun?.token ? bukaPanel(aman(akun.nama), `<div class="isi"><p>Bagian orang tua. Grup: <b>${aman(akun.grup ?? '')}</b></p>${akun.antre.length ? `<p>${akun.antre.length} hasil main belum terkirim karena tidak tersambung.</p>` : ''}${DATA}<button data-aksi="keluar">Keluar dari akun</button><button data-aksi="mintaHapus">Hapus akun</button><button class="polos" data-aksi="tutup">Tutup</button></div>`) : PANEL.masuk(),
  mintaHapus:() => bukaPanel('Hapus akun', `<form data-form="hapus"><p>Semua bintang, piala, dan catatan main <b>${aman(akun.nama)}</b> dihapus dari server. Ini tidak bisa dibatalkan.</p>${isianSandi('Password', 'current')}${galat}<button class="utama">Hapus akun selamanya</button><div class="baris">${batal}</div></form>`),
  avatar:() => bukaPanel('Pilih hewanmu', `<div class="isi"><div class="hewan">${HEWAN.map(([g, n], i) => { const kurang = i * PER_HEWAN - jumlah(); return `<button class="tab" data-aksi="pilihHewan" data-i="${i}" aria-pressed="${i === aktif().avatar}" ${kurang > 0 ? 'disabled' : ''}><span aria-hidden="true">${g}</span><small>${kurang > 0 ? `${i * PER_HEWAN} ⭐` : n}</small></button>`; }).join('')}</div><button class="polos" data-aksi="tutup">Tutup</button></div>`),
};
const kodeCadangan = kode => { wajib = true; bukaPanel('Catat kode cadangan ini', `<div class="isi"><p>Kode ini satu-satunya cara mengganti password yang lupa, dan hanya ditampilkan sekali.</p><p class="kode" id="kode">${aman(kode)}</p><button data-aksi="salin">Salin</button><button class="utama" data-aksi="dicatat">Sudah kucatat</button></div>`); };
const masukSebagai = async (nama, token) => { const lama = akun?.nama === nama ? akun : { antre:[] }; akun = { ...profil(lama), nama, token, antre:lama.antre }; simpan(); await segarkan(); };
const FORM = {
  async masuk(d) { const j = await panggil('masuk', { nama:d.nama, sandi:d.sandi }); if (j.ok) { await masukSebagai(d.nama, j.token); panel.close(); tampil(history.state); } return j; },
  async daftar(d) {
    const j = await panggil('daftar', { kode:d.kode, nama:d.nama, sandi:d.sandi, usia:+d.usia, avatar:tamu.avatar, izin:d.izin === 'on', kemajuan:tamu.kemajuan });
    if (j.ok) { tamu.kemajuan = {}; tamu.avatar = 0; await masukSebagai(d.nama, j.token); kodeCadangan(j.cadangan); tampil(history.state); } return j;   // kemajuan tamu pindah ke akun
  },
  async pulihkan(d) { const j = await panggil('pulihkan', { nama:d.nama, cadangan:d.cadangan, sandi:d.sandi }); if (j.ok) { await masukSebagai(d.nama, j.token); kodeCadangan(j.cadangan); tampil(history.state); } return j; },
  async hapus(d) { const j = await panggil('hapus', { sandi:d.sandi }); if (j.ok) { akun = null; simpan(); bukaPanel('Akun sudah dihapus', '<div class="isi"><p>Semua datanya sudah hilang dari server.</p><button class="utama" data-aksi="tutup">Tutup</button></div>'); tampil(history.state); } return j; },
};
panel.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, tombol = f.querySelector('button.utama'), pesan = f.querySelector('.galat'); if (tombol.disabled) return;
  tombol.disabled = true; pesan.textContent = ''; const j = await FORM[f.dataset.form](Object.fromEntries(new FormData(f))); tombol.disabled = false; if (!j.ok) pesan.textContent = j.pesan;
});
async function balapan() {
  if (!akun?.token) return bukaPanel('Balapan', `<div class="isi">${akun ? '<p>Masuk lagi untuk balapan.</p><button class="utama" data-aksi="masuk">Masuk lagi</button>' : ajakan}<button class="polos" data-aksi="tutup">Tutup</button></div>`);
  bukaPanel('Balapan', '<div class="isi"><p>Mencari lawan…</p></div>'); await kirim(); const j = await panggil('lawan', { usia:akun.usia }), l = j.lawan; if (!panel.open) return;
  if (!l) return bukaPanel('Balapan', `<div class="isi"><p>${j.ok ? 'Belum ada rekaman untuk usia ini. Dapatkan satu bintang di tingkat mana pun dulu.' : aman(j.pesan)}</p><button class="utama" data-aksi="tutup">Tutup</button></div>`);
  calonLawan = { gim:l.gim, usia:l.usia, tingkat:l.tingkat, benih:l.benih, lawan:l };
  bukaPanel('Balapan', `<div class="isi"><p style="text-align:center;font-size:56px;line-height:1.1" aria-hidden="true">${HEWAN[l.avatar][0]}</p><p>${l.saya ? 'Belum ada rekaman teman yang bisa dilawan, jadi lawan rekamanmu sendiri.' : `Lawanmu: <b>${aman(l.nama)}</b>`}<br>Permainan: <b>${GIM[l.gim]} tingkat ${l.tingkat}</b></p><p>Soal kalian sama persis. Yang benar lebih banyak menang. Kalau sama, yang lebih cepat menang.</p><button class="utama" data-aksi="mulaiBalapan">Mulai</button><div class="baris"><button class="polos" data-aksi="balapan">Lawan lain</button>${batal}</div></div>`);
}
let calonLawan;

/* ---------- Tombol dan papan ketik ---------- */
const AKSI = {
  ...PANEL, balapan, bunyi() { tamu.bunyi = !tamu.bunyi; simpan(); window.speechSynthesis?.cancel(); document.querySelectorAll('[data-aksi=bunyi]').forEach(b => b.outerHTML = tombolBunyi()); $('[data-aksi=bunyi]').focus(); lagu(660); },
  usia(d) { tamu.kecil = d.u === '1'; if (tamu.kecil) simpan(); else ubah({ usia:+d.u }); beranda(); $(`[data-u="${d.u}"]`).focus(); }, pulau:d => buka({ di:'pulau', i:+d.i }), mainan:d => buka({ di:'mainan', i:+d.i }), papan:() => buka({ di:'papan' }), muat:papan, mundur:() => history.back(),
  main(d) { history.pushState({ ...history.state, di:'main' }, ''); AKSI.ronde(d); }, ronde:d => mainkan({ gim:d.g, usia:aktif().usia, tingkat:+d.t }), jawab:d => ronde?.jawab?.(+d.i), terus:() => ronde?.terus?.(), ucap:() => ronde && ucap(ronde.ucapan),
  mulaiBalapan() { panel.close(); if (history.state?.di !== 'balap') history.pushState({ di:'balap' }, ''); mainkan(calonLawan); },
  tutup:() => panel.close(), pilihHewan(d) { ubah({ avatar:+d.i }); panel.close(); beranda(); }, acakNama() { const satu = s => { const a = s.split(' '); return a[Math.random() * a.length | 0]; }; panel.querySelector('[name=nama]').value = `${satu('tupai kancil lumba elang penyu panda koala rusa')}-${satu('ceria lincah pintar gesit riang jago')}-${10 + (Math.random() * 90 | 0)}`; },
  lihatSandi(_, b) { panel.querySelector('[name=sandi]').type = b.checked ? 'text' : 'password'; }, async salin(_, b) { try { await navigator.clipboard.writeText($('#kode').textContent); b.textContent = 'Tersalin'; } catch { b.textContent = 'Tidak bisa menyalin. Catat dengan tangan.'; } }, dicatat() { wajib = false; panel.close(); },
  keluar() { if (akun.antre.length && !confirm(`${akun.antre.length} hasil main belum terkirim dan akan hilang. Tetap keluar?`)) return; panggil('keluar'); akun = null; simpan(); panel.close(); tampil(history.state); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-aksi]'); if (b && !b.disabled) AKSI[b.dataset.aksi](b.dataset, b); });
document.addEventListener('keydown', e => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (sembarang) { if (e.key === 'Escape') history.back(); else if (!e.repeat && /^[\p{L}\p{N}]$/u.test(e.key)) sembarang(); return; }
  if (!ronde?.jawab) return;
  const b = [...$('#pilihan').children], i = b.indexOf(document.activeElement), kol = getComputedStyle($('#pilihan')).gridTemplateColumns.split(' ').length, ke = { ArrowRight:i + 1, ArrowLeft:i - 1, ArrowDown:i < 0 ? 0 : i + kol, ArrowUp:i - kol }[e.key];
  if (/^[1-9]$/.test(e.key) && b.length <= 9 && b[e.key - 1]) ronde.jawab(e.key - 1); else if (ke !== undefined) { b[ke]?.focus(); e.preventDefault(); }
});

if (!history.state) history.replaceState({ di:'beranda' }, '');
tampil(history.state); segarkan().then(j => { if (j.ok && $('.peta, .rak')) beranda(); });
