// Mainan usia 1–2 tahun. Tidak ada benar, salah, skor, atau batas waktu: setiap sentuhan dibalas, dan sentuhan yang meleset dihitung untuk benda terdekat.
// Tidak ada yang disimpan atau dikirim dari sini. Pengatur waktu berhenti sendiri begitu wadahnya lepas dari halaman.

const acak = (a, b) => a + Math.random() * (b - a), satu = a => a[Math.random() * a.length | 0], lain = (a, sudah) => satu(a.filter(x => !sudah.includes(x)));
const besar = s => s[0].toUpperCase() + s.slice(1), namai = (b, nama) => b.setAttribute('aria-label', nama);
const el = (tag, kelas, isi = '') => Object.assign(document.createElement(tag), { className:kelas, innerHTML:isi });
export const WARNA = [['merah', '#e5383b'], ['oranye', '#f58a1f'], ['kuning', '#ffc43d'], ['hijau', '#3fa34d'], ['biru', '#2f80ed'], ['ungu', '#8e5bd0'], ['merah muda', '#f06fae']];

/* ---------- Bunyi. f = nada dari awal sampai akhir (Hz), d = lama (detik), t = mulai, w = gelombang, s = saringan pembentuk vokal (Hz), g = getaran per detik, v = keras, p = dipetik ---------- */
const kali = (n, sela, b) => Array.from({ length:n }, (_, i) => ({ ...b, t:(b.t ?? 0) + i * sela })), kurva = a => Float32Array.from(a.length > 1 ? a : [a[0], a[0]]);
let derau;
export function bunyikan(ac, { f, d, t = 0, w = 'sine', s, g, v = .15, p }) {
  const mulai = ac.currentTime + t, akhir = mulai + d, volume = ac.createGain(), k = volume.gain; let o;
  if (!ac.pengaman) (ac.pengaman = ac.createDynamicsCompressor()).connect(ac.destination);   // sepuluh jari sekaligus tidak boleh jadi keras
  if (w === 'derau') {
    if (!derau) { derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); derau.getChannelData(0).forEach((_, i, x) => x[i] = acak(-1, 1)); }
    o = ac.createBufferSource(); o.buffer = derau; o.loop = true;
  } else { o = ac.createOscillator(); o.type = w; o.frequency.setValueCurveAtTime(kurva(f), mulai, d); }
  k.setValueAtTime(0, mulai); k.linearRampToValueAtTime(v, mulai + Math.min(.02, d / 4));
  if (p) k.exponentialRampToValueAtTime(.001, akhir); else { k.setValueAtTime(v, mulai + d * .6); k.linearRampToValueAtTime(0, akhir); }
  let ujung = o; if (s) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueCurveAtTime(kurva(s), mulai, d); ujung = o.connect(b); }
  if (g) { const l = ac.createOscillator(), n = ac.createGain(); l.frequency.value = g; n.gain.value = v * .7; l.connect(n).connect(k); l.start(mulai); l.stop(akhir); }
  ujung.connect(volume).connect(ac.pengaman); o.start(mulai); o.stop(akhir);
}
const G = 'sawtooth';
export const EFEK = {
  letus:[{ w:'derau', d:.07, v:.35, s:[1800] }, { f:[520, 90], d:.12, v:.35 }], tik:[{ f:[700, 900], d:.07, v:.1 }], pegas:[{ f:[180, 620, 380, 560, 480], d:.42, w:'triangle', v:.28 }], turun:[{ f:[620, 240], d:.25, v:.12 }],
  decit:[{ f:[900, 1350], d:.09, v:.07 }, { w:'derau', d:.09, v:.12, s:[3200] }], kunyah:kali(3, .19, { w:'derau', d:.09, v:.5, s:[1100, 600] }), gedebuk:[{ f:[190, 60], d:.16, v:.5, t:.2 }, { w:'derau', d:.05, v:.25, s:[500], t:.2 }],
  roboh:[.05, .2, .42, .55, .8].flatMap(t => [{ f:[230, 70], d:.16, v:.4, t }, { w:'derau', d:.06, v:.3, s:[700], t }]), sapu:kali(3, .16, { w:'derau', d:.14, v:.25, s:[1200, 4200] }), hore:[523, 659, 784, 1047].map((n, i) => ({ f:[n], d:.4, t:i * .11, w:'triangle', v:.2, p:1 })),
};
// [gambar, nama, tiruan bunyi untuk dibacakan, bunyi]. Yang tanpa bunyi tidak ikut di mainan Suara hewan.
export const HEWAN = [
  ['🐱', 'kucing', 'Meong!', [{ w:G, f:[420, 640, 700, 600, 420], s:[700, 1500, 1300, 900, 500], d:.75, v:.5 }]],
  ['🐶', 'anjing', 'Guk guk!', kali(2, .28, { w:G, f:[260, 420, 180], s:[500, 1000, 600], d:.17, v:.7 })],
  ['🐮', 'sapi', 'Mooo!', [{ w:G, f:[120, 150, 150, 140, 110], s:[260, 520, 560, 500, 300], d:1.2, v:.8 }]],
  ['🐸', 'katak', 'Krok krok!', kali(2, .38, { w:'square', f:[95, 135], s:[500, 900], d:.3, v:.5, g:28 })],
  ['🐵', 'monyet', 'Uuk aak!', kali(2, .4, { w:'triangle', f:[380, 520], d:.13, v:.3 }).concat(kali(2, .4, { w:'triangle', f:[720, 940, 800], d:.17, v:.3, t:.18 }))],
  ['🦁', 'singa', 'Auuum!', [{ w:G, f:[90, 135, 120, 70], s:[300, 720, 600, 300], d:1.1, v:.7, g:21 }]],
  ['🐭', 'tikus', 'Cit cit!', kali(3, .13, { f:[2700, 3300, 2800], d:.08, v:.12 })],
  ['🐔', 'ayam', 'Kukuruyuk!', [[520, 560, .13, 0], [640, 680, .13, .17], [760, 980, .2, .34], [990, 620, .55, .56]].map(([a, b, d, t]) => ({ w:G, f:[a, (a + b) / 2 + 40, b], s:[1300, 1700, 1200], d, t, v:.4 }))],
  ['🐐', 'kambing', 'Mbeeek!', [{ w:G, f:[330, 400, 390, 350], s:[700, 1500, 1500, 1100], d:.95, v:.4, g:9 }]],
  ['🦆', 'bebek', 'Kwek kwek!', kali(3, .22, { w:G, f:[330, 250], s:[1200, 900], d:.15, v:.6 })],
  ['🐤', 'burung', 'Cuit cuit!', kali(4, .16, { f:[2100, 3000, 2400], d:.1, v:.13 })],
  ['🐝', 'lebah', 'Nguuung!', [{ w:G, f:[190, 235, 200, 245, 210], s:[900, 1400, 1000], d:1, v:.35 }]],
  ['🐰', 'kelinci'], ['🐼', 'panda'], ['🐻', 'beruang'], ['🐨', 'koala']];
const BERWAJAH = HEWAN.filter(h => !'🐐🦆🐤🐝'.includes(h[0]));   // gambarnya wajah, jadi bisa dimandikan dan disuapi
const MAKANAN = [['🍎', 'apel'], ['🍌', 'pisang'], ['🍇', 'anggur'], ['🍉', 'semangka'], ['🍓', 'stroberi'], ['🥕', 'wortel'], ['🌽', 'jagung'], ['🍐', 'pir'], ['🍊', 'jeruk'], ['🍍', 'nanas'], ['🥦', 'brokoli'], ['🍞', 'roti']];

export const jarak = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) + Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y) / 1000;   // hampir 0 di dalam kotak; kalau dua kotak bertumpuk, yang pusatnya lebih dekat menang

const BALON = '<svg viewBox="0 0 60 112" aria-hidden="true"><path d="M30 74Q23 85 31 95T29 111" fill="none" stroke="#0d2f38" stroke-opacity=".5" stroke-width="1.700"/><path d="M30 67 23 77H37Z" fill="var(--c)"/><path d="M30 2C47 2 57 16 57 33 57 52 42 69 30 69S3 52 3 33C3 16 13 2 30 2Z" fill="var(--c)"/><path d="M13 32Q14 17 25 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></svg>';
const NADA = [262, 294, 330, 392, 440, 523, 587, 659];   // tangga nada lima: ditekan bersamaan pun tetap enak
const ANGKA = ['', 'Satu!', 'Dua!', 'Tiga!', 'Empat!', 'Lima! Tinggi sekali!'];

// ajak = ajakan yang dibacakan saat dibuka. main(w, alat) mengisi wadah w dan mengembalikan satu gerakan acak, dipakai tombol huruf di papan ketik.
export const MAINAN = [
  { id:'suara', nama:'Suara hewan', ikon:'🐮', warna:'#bfe8a6', ajak:'Ketuk hewannya!', main(w, { sentuh, bilang, bunyi, ulang, nanti }) {
    const isi = b => { b.hewan = lain(HEWAN.filter(h => h[3]), [...w.children].map(x => x.hewan)); b.n = 0; b.innerHTML = `<span>${b.hewan[0]}</span>`; namai(b, b.hewan[1]); };
    for (let i = 0; i < 6; i++) isi(w.appendChild(el('button', '')));
    return sentuh(b => {
      const [, nama, tiru, nada] = b.hewan, lama = Math.max(...nada.map(x => (x.t ?? 0) + x.d)) * 1000; ulang(b, 'lompat'); bunyi(nada); bilang(`${besar(nama)}. ${tiru}`, lama);
      if (++b.n === 3) nanti(lama + 1800, () => { ulang(b, 'ganti'); nanti(300, () => isi(b)); });   // hewan yang sudah tiga kali diketuk pulang, hewan lain datang
    });
  } },
  { id:'balon', nama:'Balon', ikon:'🎈', warna:'#a9ddf7', ajak:'Pecahkan balonnya!', main(w, { sentuh, bilang, bunyi, percik, tengah }) {
    const jalur = Math.max(3, Math.min(6, Math.round(innerWidth / Math.min(innerWidth, innerHeight) * 3)));
    const baru = (i, awal) => {
      const [nama, c] = satu(WARNA), b = el('button', 'bl', BALON), lama = acak(9, 14); b.i = i; b.nama = nama; b.c = c; namai(b, 'balon ' + nama);
      b.style.cssText = `--c:${c};--x:${(i % jalur + acak(.35, .65)) / jalur * 100}%;--y:${acak(16, 66)}%;--lama:${lama}s;--mulai:${-lama * (awal ? (i < jalur ? acak(.2, .45) : acak(.55, .8)) : .06)}s`; return b;
    };
    for (let i = 0; i < Math.min(9, jalur * 2); i++) w.append(baru(i, true));
    return sentuh(b => { const [x, y] = tengah(b), ganti = baru(b.i), fokus = b === document.activeElement; percik(x, y, [b.c, b.c, '#fff'], 12); percik(x, y, [satu(['🐥', '🦋', '⭐', '🌸', '🐠', '❤️'])], 1); b.replaceWith(ganti); if (fokus) ganti.focus({ preventScroll:true }); bunyi(EFEK.letus); bilang(besar(b.nama) + '!'); }, .2);
  } },
  { id:'cilukba', nama:'Cilukba', ikon:'🙈', warna:'#ffd9a8', ajak:'Siapa yang sembunyi?', main(w, { sentuh, bilang, bunyi, ulang, nanti }) {
    for (const i of [0, 4, 3, 5]) { const b = w.appendChild(el('button', 'peti', '<span class="isi"></span><span class="depan"></span><span class="tutup"></span>')); b.style.setProperty('--c', WARNA[i][1]); namai(b, 'kotak ' + WARNA[i][0]); }
    const tertutup = () => [...w.children].filter(b => !b.classList.contains('buka'));
    (function ajak() { nanti(3200, () => { const b = satu(tertutup()); if (b) ulang(b, 'goyang'); ajak(); }); })();
    return sentuh(b => {
      if (b.classList.contains('buka')) { ulang(b, 'lonjak'); bunyi(EFEK.tik); return; }
      b.hewan = lain(HEWAN, [...w.children].map(x => x.hewan)); b.firstChild.textContent = b.hewan[0]; b.classList.remove('goyang', 'lonjak'); b.classList.add('buka'); bunyi(EFEK.pegas); bilang(`Ba! ${besar(b.hewan[1])}!`);
      nanti(3000, () => { b.classList.remove('buka'); bunyi(EFEK.turun); });
    });
  } },
  { id:'musik', nama:'Musik', ikon:'🎵', warna:'#d9c6fa', ajak:'Ayo main musik!', main(w, { bunyi, percik, ulang, tengah, terdekat, papanKetik }) {
    const penari = w.appendChild(el('span', 'penari', satu(['🐵', '🐼', '🐻', '🐸', '🐰']))), gambang = w.appendChild(el('div', 'gambang')), jari = new Map();
    NADA.forEach((_, i) => { const b = gambang.appendChild(el('button', 'bilah')); b.i = i; b.style.cssText = `--i:${i};--c:${WARNA[i % 7][1]}`; namai(b, `nada ${i + 1}`); });
    const main = b => { const f = NADA[b.i]; bunyi([{ f:[f], d:1, v:.32, p:1 }, { f:[f * 4], d:.18, v:.08, p:1 }]); ulang(b, 'getar'); ulang(penari, 'joget'); percik(...tengah(b), ['🎵', '⭐', '🎶'], 1); };
    w.addEventListener('pointerdown', e => { const b = terdekat(e); jari.set(e.pointerId, b); main(b); });
    w.addEventListener('pointermove', e => { if (!jari.has(e.pointerId)) return; const b = terdekat(e, .02); if (b && b !== jari.get(e.pointerId)) { jari.set(e.pointerId, b); main(b); } });
    for (const x of ['pointerup', 'pointercancel']) w.addEventListener(x, e => jari.delete(e.pointerId));
    return papanKetik(main);
  } },
  { id:'mandi', nama:'Mandi', ikon:'🛁', warna:'#c9eefb', ajak:'Gosok sampai bersih!', main(w, { bilang, bunyi, percik, ulang, nanti, tengah }) {
    w.innerHTML = '<div class="bak"><span></span><canvas width="560" height="560"></canvas></div>';
    const [badan, c] = w.firstChild.children, k = c.getContext('2d'), S = 560, N = 14, R = 80, jari = new Map(), kotor = new Set(), pusat = i => [(i % N + .5) * S / N, ((i / N | 0) + .5) * S / N]; let hewan, semula, terakhir = 0;
    const siap = () => {
      hewan = lain(BERWAJAH, [hewan]); badan.textContent = hewan[0]; ulang(badan, 'datang'); const warna = satu([['#7b4f2c', '#8c5c36', '#94673f'], ['#ffffff', '#e4f6ff', '#d3eefb']]);   // lumpur atau busa
      for (let i = 0; i < N * N; i++) if (Math.hypot(...pusat(i).map(v => v - S / 2)) < S * .45) kotor.add(i); semula = kotor.size; k.globalCompositeOperation = 'source-over';
      for (const i of kotor) { const [x, y] = pusat(i); k.fillStyle = satu(warna); k.beginPath(); k.arc(x + acak(-10, 10), y + acak(-10, 10), acak(28, 42), 0, 7); k.fill(); }
    };
    const gosok = (x, y) => {   // x dan y dalam ukuran kanvas
      k.globalCompositeOperation = 'destination-out'; k.beginPath(); k.arc(x, y, R, 0, 7); k.fill(); for (const i of kotor) { const [a, b] = pusat(i); if (Math.hypot(a - x, b - y) < R) kotor.delete(i); }
      if (performance.now() - terakhir > 110) { terakhir = performance.now(); bunyi(EFEK.decit); const r = c.getBoundingClientRect(); percik(r.left + x / S * r.width, r.top + y / S * r.height, ['#fff', '#aee4fa'], 2); }
      if (kotor.size && kotor.size < semula * .12) { kotor.clear(); k.clearRect(0, 0, S, S); ulang(badan, 'lompat'); bunyi(EFEK.hore); bilang(`Bersih! ${besar(hewan[1])} senang.`); percik(...tengah(badan), ['✨', '💧', '✨'], 10); nanti(2600, siap); }
    };
    const titik = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S, (e.clientY - r.top) / r.height * S]; };
    w.addEventListener('pointerdown', e => { const t = titik(e); jari.set(e.pointerId, t); gosok(...t); });
    w.addEventListener('pointermove', e => { const a = jari.get(e.pointerId); if (!a) return; const b = titik(e), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (R / 2)); for (let i = 1; i <= n; i++) gosok(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); jari.set(e.pointerId, b); });
    for (const x of ['pointerup', 'pointercancel']) w.addEventListener(x, e => jari.delete(e.pointerId));
    siap(); return () => kotor.size && gosok(...pusat(satu([...kotor])));
  } },
  { id:'nyam', nama:'Nyam nyam', ikon:'🍌', warna:'#ffe99a', ajak:'Lapar! Suapi, yuk!', main(w, { bilang, bunyi, percik, ulang, nanti, tengah, terdekat, papanKetik }) {
    w.innerHTML = '<span class="mulut"></span><div class="meja"></div>'; const [mulut, meja] = w.children, jari = new Map(); let hewan, n = 0;
    const datang = () => { hewan = lain(BERWAJAH, [hewan]); mulut.textContent = hewan[0]; ulang(mulut, 'datang'); };
    const hidang = () => { const m = lain(MAKANAN, [...meja.children].map(b => b.makanan)), b = el('button', 'datang', `<span>${m[0]}</span>`); b.makanan = m; namai(b, m[1]); return b; };
    const geser = (b, x, y, skala) => b.firstChild.style.transform = `translate(${x}px,${y}px) scale(${skala})`;
    const suap = b => {   // dilepas di mana pun, makanannya tetap sampai ke mulut
      if (b.habis) return; b.habis = true; const [x, y] = tengah(b), [a, c] = tengah(mulut), tinggi = mulut.offsetHeight; b.classList.add('terbang'); geser(b, a - x, c + tinggi * .17 - y, .25);
      nanti(260, () => { const ganti = hidang(), fokus = b === document.activeElement; b.replaceWith(ganti); if (fokus) ganti.focus({ preventScroll:true }); ulang(mulut, 'kunyah'); bunyi(EFEK.kunyah); percik(a, c + tinggi * .2, ['#ffb703', '#fb8500', '#8ac926'], 5);
        if (++n % 5) bilang(`Nyam nyam! ${besar(b.makanan[1])}.`); else { bilang('Kenyang! Terima kasih.'); nanti(500, () => { bunyi(EFEK.hore); percik(a, c, ['❤️'], 7); }); nanti(2400, datang); } });
    };
    w.addEventListener('pointerdown', e => {
      const r = mulut.getBoundingClientRect(); if (jarak(r, e.clientX, e.clientY) < 1) { ulang(mulut, 'lompat'); bunyi(EFEK.tik); bilang(satu(['Aaa!', 'Lapar!'])); return; }
      const b = terdekat(e); if (b.habis) return; jari.set(e.pointerId, [b, e.clientX, e.clientY]); b.classList.add('pegang'); bunyi(EFEK.tik); geser(b, 0, 0, 1.25);
    });
    w.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j || j[0].habis) return; geser(j[0], e.clientX - j[1], e.clientY - j[2], 1.25); if (jarak(mulut.getBoundingClientRect(), e.clientX, e.clientY) < 1) suap(j[0]); });
    for (const x of ['pointerup', 'pointercancel']) w.addEventListener(x, e => { const j = jari.get(e.pointerId); jari.delete(e.pointerId); if (j) suap(j[0]); });
    datang(); for (let i = 0; i < 3; i++) meja.append(hidang()); return papanKetik(suap);
  } },
  { id:'menara', nama:'Menara', ikon:'🧱', warna:'#ffc2b8', ajak:'Susun baloknya!', main(w, { sentuh, bilang, bunyi, nanti }) {
    w.append(el('button', 'lantai')); namai(w.firstChild, 'susun balok'); const balok = []; let sibuk = false, putaran = 0;
    return sentuh(() => {
      if (sibuk) return; sibuk = true;
      if (balok.length === 5) {
        for (const b of balok) b.style.setProperty('--jx', acak(-46, 46) + 'vw'), b.style.setProperty('--jr', acak(-320, 320) + 'deg'), b.classList.add('jatuh');
        bunyi(EFEK.roboh); bilang('Jatuh! Susun lagi!'); nanti(1300, () => { balok.splice(0).forEach(b => b.remove()); putaran++; sibuk = false; }); return;
      }
      const n = balok.length, b = el('i', 'balok', String(n + 1)); b.style.cssText = `--n:${n};--c:${WARNA[(n + putaran) % 7][1]};--x:${acak(-.14, .14)};--r:${acak(-3, 3)}deg`; balok.push(w.appendChild(b));
      bunyi(EFEK.gedebuk); bilang(ANGKA[n + 1]); nanti(420, () => sibuk = false);
    });
  } },
  { id:'coret', nama:'Coret-coret', ikon:'🎨', warna:'#ffc9e3', ajak:'Ayo corat-coret!', main(w, { bunyi, percik, ulang, nanti, tenang }) {
    w.innerHTML = '<canvas width="0"></canvas><button class="sapu" aria-label="hapus gambar"><span>🧹</span></button>'; const [c, sapu] = w.children, k = c.getContext('2d'), jari = new Map(); let warna = acak(0, 360), jauh = 0;
    new ResizeObserver(() => { const s = Math.min(2, devicePixelRatio), l = Math.round(c.clientWidth * s); if (l === c.width) return; c.width = l; c.height = Math.round(c.clientHeight * s); k.scale(s, s); k.lineCap = 'round'; }).observe(c);
    const gores = ([a, b], [x, y]) => {
      const j = Math.hypot(x - a, y - b); warna += j * .4; k.strokeStyle = `hsl(${warna},92%,64%)`; k.lineWidth = Math.min(innerWidth, innerHeight) * .075; k.beginPath(); k.moveTo(a, b); k.lineTo(x + .1, y); k.stroke();
      if ((jauh += j) > 80) { jauh = 0; bunyi([{ f:[NADA[7 - Math.min(7, Math.max(0, y / innerHeight * 8 | 0))]], d:.35, v:.14, p:1, w:'triangle' }]); }
    };
    const hapus = () => { bunyi(EFEK.sapu); ulang(w, 'disapu'); nanti(tenang ? 0 : 420, () => k.clearRect(0, 0, c.width, c.height)); };
    w.addEventListener('pointerdown', e => { if (sapu.contains(e.target)) return hapus(); const t = [e.clientX, e.clientY]; jari.set(e.pointerId, t); warna += 47; jauh = 99; gores(t, t); percik(...t, ['⭐', '✨'], 3); });
    w.addEventListener('pointermove', e => { const a = jari.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY]; gores(a, b); jari.set(e.pointerId, b); });
    for (const x of ['pointerup', 'pointercancel']) w.addEventListener(x, e => jari.delete(e.pointerId));
    sapu.addEventListener('click', e => e.detail || hapus());
    return () => { const t = [acak(.1, .9) * innerWidth, acak(.2, .9) * innerHeight]; warna += 47; jauh = 99; gores(t, [t[0] + acak(-120, 120), t[1] + acak(-120, 120)]); };
  } },
];

export function mulai(m, w, { ac, bilang }) {
  const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches, tombol = () => [...w.querySelectorAll('button')], nanti = (ms, f) => setTimeout(() => w.isConnected && f(), ms);
  const terdekat = (e, batas = 9) => { let hasil = null, d = batas * Math.min(innerWidth, innerHeight); for (const b of tombol()) { const j = jarak(b.getBoundingClientRect(), e.clientX, e.clientY); if (j < d) { d = j; hasil = b; } } return hasil; };   // batas = bagian dari sisi layar yang pendek
  const bunyi = n => { try { const k = ac(); if (k) for (const x of n) bunyikan(k, x); } catch {} };   // perangkat tanpa Web Audio tetap bisa main
  const percik = (x, y, isi, n) => {
    if (tenang) return;
    for (let i = 0; i < n; i++) { const p = satu(isi), s = el('i', 'percik', p[0] === '#' ? '' : p), arah = (i + Math.random()) / n * 6.283, j = n > 1 ? acak(10, 24) : 0; s.style.cssText = `left:${x}px;top:${y}px;--dx:${j * Math.cos(arah)}vmin;--dy:${n > 1 ? j * Math.sin(arah) : -24}vmin;${p[0] === '#' ? `background:${p}` : 'width:auto;height:auto'}`; s.onanimationend = () => s.remove(); w.append(s); }
  };
  const papanKetik = f => { w.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !e.detail) f(b); }); return () => f(satu(tombol())); };   // detail 0 = dari papan ketik atau pembaca layar
  const alat = { tenang, nanti, bunyi, bilang, percik, terdekat, papanKetik, tengah:b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, ulang:(b, kelas) => { b.classList.remove(kelas); void b.offsetWidth; b.classList.add(kelas); },
    sentuh(f, batas) { w.addEventListener('pointerdown', e => { const b = terdekat(e, batas); if (b) f(b); else { bunyi(EFEK.tik); percik(e.clientX, e.clientY, ['#fff'], 5); } }); return papanKetik(f); } };
  w.addEventListener('contextmenu', e => e.preventDefault());
  return m.main(w, alat);
}
