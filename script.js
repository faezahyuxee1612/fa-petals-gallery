// Data produk dan delivery berada dalam data.js
const WA = "60176450729";
const $ = s => document.querySelector(s);
const rm = n => "RM " + Number(n).toFixed(2);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const baca = (k, asal) => { try { return JSON.parse(localStorage.getItem(k)) || asal; } catch { return asal; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const hantarWA = teks => { location.href = `https://wa.me/${WA}?text=${encodeURIComponent(teks)}`; };

let troli = baca("fa_troli", {}); // { kod: kuantiti }
const borang = $("#checkout");
const cariItem = kod => TETAPAN.produk.find(p => p.kod === kod);
const kategoriList = data => [...new Set(data.map(p => p.kat))];
let katAktif = kategoriList(TETAPAN.produk)[0];

/* ---------- Katalog ---------- */
function gambar(p) {
  if (p.gambar) return `<img class="gambar" src="${esc(p.gambar)}" alt="${esc(p.nama)}" loading="lazy">`;
  if (p.img < 0) return '<div class="gambar">🌸</div>';
  const { lajur, baris } = TETAPAN.atlas;
  const x = (p.img % lajur) / (lajur - 1) * 100;
  const y = Math.floor(p.img / lajur) / (baris - 1) * 100;
  return `<div class="gambar" role="img" aria-label="${esc(p.nama)}" style="background-image:url(gambar.jpg);background-size:${lajur * 100}% ${baris * 100}%;background-position:${x}% ${y}%"></div>`;
}

function lukisKatalog() {
  const q = $("#cari").value.trim().toLowerCase();
  const list = TETAPAN.produk.filter(p => q ? `${p.kod} ${p.nama}`.toLowerCase().includes(q) : p.kat === katAktif);
  $("#kategori").innerHTML = kategoriList(TETAPAN.produk).map(k =>
    `<button class="btn ${!q && k === katAktif ? "" : "pudar"}" data-kat="${esc(k)}">${esc(k)}</button>`).join("");
  $("#senarai").innerHTML = list.length ? list.map(p => `
    <div class="kad">
      ${gambar(p)}
      <h3>${esc(p.nama)}</h3>
      <p><small>Kod: ${esc(p.kod)}<br>${esc(p.info)}${p.pos ? "" : "<br><b>Tidak boleh dipos. Self-pickup sahaja.</b>"}</small></p>
      <p><b>${rm(p.harga)}</b></p>
      <button class="btn" data-tambah="${esc(p.kod)}">+ Troli</button>
      <button class="btn wa" data-wa="${esc(p.kod)}">WhatsApp</button>
    </div>`).join("") : "<p>Tiada item dijumpai.</p>";
}
$("#cari").addEventListener("input", lukisKatalog);

/* ---------- Troli ---------- */
const senaraiTroli = () => TETAPAN.produk.filter(p => troli[p.kod]).map(p => ({ ...p, qty: troli[p.kod] }));
const jumlahProduk = () => senaraiTroli().reduce((s, p) => s + p.harga * p.qty, 0);
function kawasan() {
  if (borang.cara.value === "pickup") return { caj: 0 };
  const n = TETAPAN.negeri.find(x => x.nama === borang.negeri.value);
  if (!n) return { caj: null };
  return { caj: n.caj === "" ? null : Number(n.caj), tutup: !n.buka };
}

function teksCaj() {
  const k = kawasan();
  if (k.tutup) return "Kawasan ini tidak tersedia";
  return k.caj === null ? "Delivery fee akan disahkan oleh pihak FA Petals Gallery" : rm(k.caj);
}

function lukisTroli() {
  const isi = senaraiTroli();
  $("#bil").textContent = isi.reduce((s, p) => s + p.qty, 0);
  $("#isiTroli").innerHTML = isi.length ? isi.map(p => `
    <div class="baris">
      <span>${esc(p.kod)} · ${esc(p.nama)}<br><small>${rm(p.harga * p.qty)}</small></span>
      <span>
        <button class="btn kecil" data-kurang="${esc(p.kod)}">−</button>
        ${p.qty}
        <button class="btn kecil" data-tambah="${esc(p.kod)}">+</button>
        <button class="btn kecil wa" data-buang="${esc(p.kod)}">Buang</button>
      </span>
    </div>`).join("") : "Troli masih kosong.";

  const { caj } = kawasan();
  $("#ringkasan").innerHTML = `
    <p>Produk: <b>${rm(jumlahProduk())}</b></p>
    <p>Delivery fee: <b>${teksCaj()}</b></p>
    <p>${caj === null ? "Jumlah (belum termasuk delivery)" : "Jumlah keseluruhan"}: <b>${rm(jumlahProduk() + (caj || 0))}</b></p>`;
  simpan("fa_troli", troli);
}

document.addEventListener("click", e => {
  const d = e.target.dataset;
  if (d.kat) { katAktif = d.kat; $("#cari").value = ""; lukisKatalog(); }
  if (d.tambah) troli[d.tambah] = (troli[d.tambah] || 0) + 1;
  if (d.kurang) troli[d.kurang] = Math.max(1, troli[d.kurang] - 1);
  if (d.buang) delete troli[d.buang];
  if (d.wa) {
    const p = cariItem(d.wa);
    hantarWA(`Hai FA Petals Gallery! Saya ingin order:\nKod: ${p.kod}\nProduk: ${p.nama}\nHarga: ${rm(p.harga)}\nKuantiti: 1`);
  }
  if (d.tambah || d.kurang || d.buang) lukisTroli();
});

/* ---------- Custom bouquet ---------- */
$("#warna").innerHTML = Array.from({ length: 25 }, (_, i) => String(i + 1).padStart(2, "0"))
  .map(n => `<label><input type="checkbox" name="warna" value="${n}">${n}</label>`).join("");
$("#custom").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  const warna = new FormData(f).getAll("warna").join(", ");
  hantarWA(`Hai FA Petals Gallery! Saya ingin tempah custom bouquet.\nBajet: RM ${f.bajet.value || "-"}\nWarna (nombor carta): ${warna || "-"}\nJenis bunga: ${f.jenis.value || "-"}\nNota: ${f.nota.value || "-"}`);
});

/* ---------- Checkout ---------- */
borang.negeri.innerHTML = '<option value="">Pilih negeri</option>' + TETAPAN.negeri.map(n => `<option>${esc(n.nama)}</option>`).join("");
const hariIni = new Date();
borang.tarikh.min = new Date(hariIni - hariIni.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

borang.addEventListener("input", () => {
  $("#alamatBox").hidden = borang.cara.value === "pickup";
  lukisTroli();
});

borang.addEventListener("submit", e => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(borang));
  const hantar = v.cara === "delivery";
  const telOk = t => /^01\d{8,9}$/.test(t.replace(/[\s-]/g, ""));
  let ralat = "";
  if (!senaraiTroli().length) ralat = "Troli masih kosong.";
  else if (!v.nama.trim() || !telOk(v.telefon)) ralat = "Isi nama dan nombor telefon yang sah.";
  else if (!v.tarikh || v.tarikh < borang.tarikh.min) ralat = "Pilih tarikh yang sah.";
  else if (hantar && (!v.penerima.trim() || !telOk(v.telPenerima) || !v.alamat.trim())) ralat = "Lengkapkan maklumat penerima.";
  else if (hantar && !/^\d{5}$/.test(v.poskod)) ralat = "Poskod mesti 5 digit.";
  else if (hantar && /^(87|88|89|90|91|93|94|95|96|97|98)/.test(v.poskod)) ralat = "Maaf, Sabah, Sarawak dan Labuan tidak diliputi.";
  else if (hantar && senaraiTroli().some(p => !p.pos)) ralat = "Ada item yang tidak boleh dipos (contoh: saiz XL). Pilih self-pickup.";
  else if (hantar && !v.negeri) ralat = "Pilih negeri.";
  else if (kawasan().tutup) ralat = "Kawasan ini tidak tersedia. Pilih self-pickup.";
  $("#ralat").textContent = ralat;
  if (ralat) return;

  const { caj } = kawasan();
  hantarWA([
    "Hai FA Petals Gallery! Ini pesanan saya:",
    ...senaraiTroli().map(p => `- [${p.kod}] ${p.nama} x ${p.qty} = ${rm(p.harga * p.qty)}`),
    `Nama: ${v.nama} (${v.telefon})`,
    `Cara: ${hantar ? "Delivery" : "Self-pickup"}`,
    `Tarikh: ${v.tarikh}`,
    hantar ? `Penerima: ${v.penerima} (${v.telPenerima})\nAlamat: ${v.alamat}, ${v.poskod} ${v.negeri}` : "",
    hantar ? `Delivery fee: ${caj === null ? "mohon disahkan" : rm(caj)}` : "",
    `${caj === null ? "Jumlah (belum termasuk delivery)" : "Jumlah"}: ${rm(jumlahProduk() + (caj || 0))}`
  ].filter(Boolean).join("\n"));
});

/* ---------- Admin ---------- */
// Admin menyediakan DRAF. Muat turun data.js, kemudian upload ke GitHub.
const asal = JSON.stringify(TETAPAN);
let draf = baca("fa_draf", null);
if (!draf || draf.asal !== asal) draf = { asal, data: JSON.parse(asal) };
let carian = "";

const medan = (jenis, i, kunci, label, nilai) =>
  `<label>${label}<input data-jenis="${jenis}" data-i="${i}" data-kunci="${kunci}" value="${esc(nilai)}"></label>`;

function lukisItemAdmin() {
  const q = carian.toLowerCase();
  const hasil = draf.data.produk.map((p, i) => ({ p, i }))
    .filter(({ p }) => q && `${p.kod} ${p.nama} ${p.kat}`.toLowerCase().includes(q)).slice(0, 40);
  $("#senaraiAdmin").innerHTML = !q ? "<p>Taip kod atau nama untuk edit item.</p>" : hasil.map(({ p, i }) => `
    <details class="kad"><summary>${esc(p.kod)} · ${esc(p.nama)} · ${rm(p.harga)}</summary>
      ${medan("produk", i, "kod", "Kod item", p.kod)}
      ${medan("produk", i, "nama", "Nama", p.nama)}
      ${medan("produk", i, "kat", "Kategori", p.kat)}
      ${medan("produk", i, "harga", "Harga (RM)", p.harga)}
      ${medan("produk", i, "info", "Penerangan", p.info)}
      ${medan("produk", i, "gambar", "Nama fail gambar baharu (cth: s35.jpg)", p.gambar)}
      <label><input type="checkbox" data-jenis="produk" data-i="${i}" data-kunci="pos" ${p.pos ? "checked" : ""}>Boleh delivery / pos</label>
      <button class="btn kecil wa" data-padam="${i}">Padam item</button>
    </details>`).join("") || "<p>Tiada item dijumpai.</p>";
}

function lukisAdmin() {
  const d = draf.data;
  $("#admin").innerHTML = `
    <h2>Admin Dashboard</h2>
    <p class="nota">Perubahan di sini hanyalah draf. Selepas siap, muat turun data.js dan upload ke GitHub.</p>
    <a href="#kedai" class="btn wa">Kembali ke kedai</a>
    <h3>Tambah item baharu</h3>
    <form id="baharu" class="kad">
      <label>Kod item<input name="kod" required placeholder="cth: S35"></label>
      <label>Nama<input name="nama" required></label>
      <label>Kategori<input name="kat" list="senaraiKat" required></label>
      <datalist id="senaraiKat">${kategoriList(d.produk).map(k => `<option value="${esc(k)}">`).join("")}</datalist>
      <label>Harga (RM)<input name="harga" inputmode="decimal" required></label>
      <label>Penerangan<input name="info"></label>
      <label>Nama fail gambar (cth: s35.jpg)<input name="gambar" autocapitalize="none"></label>
      <label><input type="checkbox" name="pos" checked>Boleh delivery / pos</label>
      <button class="btn">+ Tambah item</button>
    </form>
    <h3>Edit atau padam (${d.produk.length} item)</h3>
    <input id="cariAdmin" type="search" placeholder="Cari kod, nama atau kategori" value="${esc(carian)}">
    <div id="senaraiAdmin"></div>
    <h3>Delivery fee ikut negeri</h3>
    ${d.negeri.map((n, i) => `<div class="kad">
      ${medan("negeri", i, "caj", n.nama + " (RM)", n.caj)}
      <label><input type="checkbox" data-jenis="negeri" data-i="${i}" data-kunci="buka" ${n.buka ? "checked" : ""}>Penghantaran tersedia</label>
    </div>`).join("")}
    <button class="btn" id="muatTurun">Muat turun data.js</button>
    <button class="btn wa" id="salin">Salin data.js</button>`;
  lukisItemAdmin();
}

const nombor = t => Number(String(t).trim().replace(",", "."));
const kodDiguna = (kod, kecuali) => draf.data.produk.some((p, i) => i !== kecuali && p.kod.toLowerCase() === kod.toLowerCase());
const failData = () => `// Data kedai\nconst TETAPAN = ${JSON.stringify(draf.data, null, 1)};\n`;

$("#admin").addEventListener("input", e => {
  if (e.target.id === "cariAdmin") { carian = e.target.value.trim(); lukisItemAdmin(); }
});

$("#admin").addEventListener("submit", e => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(e.target));
  const kod = v.kod.trim(), harga = nombor(v.harga);
  if (!kod || !v.nama.trim() || !v.kat.trim()) return alert("Isi kod, nama dan kategori.");
  if (kodDiguna(kod)) return alert("Kod ini sudah digunakan.");
  if (!v.harga.trim() || !(harga >= 0)) return alert("Harga mesti nombor.");
  draf.data.produk.push({ kod, nama: v.nama.trim(), kat: v.kat.trim(), harga, info: v.info.trim(), img: -1, gambar: v.gambar.trim(), pos: !!v.pos });
  simpan("fa_draf", draf);
  carian = kod;
  lukisAdmin();
  alert("Item ditambah ke draf.");
});

$("#admin").addEventListener("change", e => {
  const { jenis, i, kunci } = e.target.dataset;
  if (!jenis) return;
  let nilai = e.target.type === "checkbox" ? e.target.checked : e.target.value.trim();
  if (kunci === "harga" || (kunci === "caj" && nilai !== "")) {
    if (nilai === "" || !(nombor(nilai) >= 0)) { alert("Masukkan nombor sahaja."); return lukisAdmin(); }
    nilai = nombor(nilai);
  }
  if (kunci === "kod" && (!nilai || kodDiguna(nilai, Number(i)))) { alert("Kod kosong atau sudah digunakan."); return lukisAdmin(); }
  draf.data[jenis][i][kunci] = nilai;
  simpan("fa_draf", draf);
});

$("#admin").addEventListener("click", e => {
  if (e.target.dataset.padam) {
    if (!confirm("Padam item ini?")) return;
    draf.data.produk.splice(Number(e.target.dataset.padam), 1);
    simpan("fa_draf", draf);
    lukisAdmin();
  } else if (e.target.id === "muatTurun") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([failData()], { type: "text/javascript" }));
    a.download = "data.js";
    a.click();
  } else if (e.target.id === "salin") {
    navigator.clipboard?.writeText(failData()).then(() => alert("Sudah disalin."), () => alert("Tidak dapat salin. Guna butang muat turun."));
  }
});

function halaman() {
  const admin = location.hash === "#admin";
  $("#admin").hidden = !admin;
  $("#kedai").hidden = admin;
  if (admin) { lukisAdmin(); scrollTo(0, 0); }
}
addEventListener("hashchange", halaman);

lukisKatalog();
lukisTroli();
halaman();
