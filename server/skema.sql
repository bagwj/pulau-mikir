-- Skema Pulau Mikir. Aman dijalankan ulang.
-- Grup baru:        insert into grup (nama) values ('Keluarga') returning kode;
-- Kode bocor:       update grup set kode = default where nama = 'Keluarga' returning kode;
-- Lihat semua kode: select nama, kode from grup;

create table if not exists grup (
  id   integer generated always as identity primary key,
  nama text not null check (length(nama) between 1 and 40),
  kode text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
);

-- Tidak ada nama asli, email, tanggal lahir, lokasi, atau alamat IP di tabel mana pun.
create table if not exists pemain (
  id        integer generated always as identity primary key,
  grup_id   integer not null references grup on delete cascade,
  nama      text not null unique check (nama ~ '^[a-z0-9-]{3,16}$'),
  avatar    smallint not null check (avatar between 0 and 7),
  usia      smallint not null check (usia in (3, 6, 10)),
  sandi     text not null,                       -- garam dan hasil scrypt
  cadangan  text not null,                       -- sha256 dari kode cadangan
  izin_pada timestamptz not null default now()   -- waktu orang tua menyetujui
);
create index if not exists pemain_grup on pemain (grup_id);

create table if not exists sesi (
  token     text primary key,                    -- sha256 dari token masuk
  pemain_id integer not null references pemain on delete cascade,
  habis     timestamptz not null default now() + interval '180 days'
);
create index if not exists sesi_pemain on sesi (pemain_id);

create table if not exists kemajuan (
  pemain_id integer not null references pemain on delete cascade,
  gim       text not null,
  usia      smallint not null,
  tingkat   smallint not null,
  bintang   smallint not null check (bintang between 1 and 3),
  primary key (pemain_id, gim, usia, tingkat)
);

-- Satu baris per ronde, dihapus setelah 35 hari. Dipakai untuk balapan dan papan mingguan.
create table if not exists main (
  id        uuid primary key,
  pemain_id integer not null references pemain on delete cascade,
  gim       text not null,
  usia      smallint not null,
  tingkat   smallint not null,
  benih     integer not null,
  jawaban   integer[] not null,                  -- waktu berpikir tiap soal (ms), negatif kalau salah
  bintang   smallint not null,
  lawan     uuid,
  menang    boolean not null default false,
  pada      timestamptz not null default now()
);
create index if not exists main_pemain on main (pemain_id, pada);
create index if not exists main_pada on main (pada);

-- Percobaan password dan kode yang salah, dihapus setelah sehari.
create table if not exists gagal (
  id    bigint generated always as identity primary key,
  kunci text not null,
  pada  timestamptz not null default now()
);
create index if not exists gagal_kunci on gagal (kunci, pada);
