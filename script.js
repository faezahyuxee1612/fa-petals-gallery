// MULA TETAPAN (harga di bawah hanyalah CONTOH)
const TETAPAN = {
  produk: [
    { id: 1, nama: "Money Bouquet", harga: 45, ikon: "💵", gambar: "", info: "Harga hiasan sahaja, tidak termasuk nilai wang." },
    { id: 2, nama: "Flower Box", harga: 65, ikon: "🎁", gambar: "", info: "Kotak bunga untuk hadiah." },
    { id: 3, nama: "Artificial Flowers", harga: 35, ikon: "🌷", gambar: "", info: "Bunga tiruan yang tidak layu." },
    { id: 4, nama: "Custom Bouquet", harga: 60, ikon: "💐", gambar: "", info: "Harga permulaan." }
  ],
  // caj "" bermaksud belum ditetapkan
  negeri: ["Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis", "Pulau Pinang", "Selangor", "Terengganu", "Kuala Lumpur", "Putrajaya"]
    .map(nama => ({ nama, caj: "", buka: true }))
};
// TAMAT TETAPAN

const WA = "60176450729";
const $ = s => document.querySelector(s);
const rm = n => "RM " + Number(n).toFixed(2);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const baca = (k, asal) => { try { return JSON.parse(localStorage.getItem(k)) || asal; } catch { return asal; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const hantarWA = teks => { location.href = `https://wa.me/${WA}?text=${encodeURIComponent(teks)}`; };

let troli = baca("fa_troli", {}); // { idProduk: kuantiti }
const borang = $("#checkout");

/* ---------- Katalog dan troli ---------- */
$("#senarai").innerHTML = TETAPAN.produk.map(p => `
  <div class="kad">
    ${p.gambar ? `<img class="gambar" src="${esc(p.gambar)}" alt="${esc(p.nama)}">` : `<div class="gambar">${esc(p.ikon)}</div>`}
    <h3>${esc(p.nama)}</h3>
    <p><small>${esc(p.info)}</small></p>
    <p><b>${rm(p.harga)}</b></p>
    <button class="btn" data-tambah="${p.id}">+ Troli</button>
    <button class="btn wa" data-wa="${p.id}">WhatsApp</button>
  </div>`).join("");

const senaraiTroli = () => TETAPAN.produk.filter(p => troli[p.id]).map(p => ({ ...p, qty: troli[p.id] }));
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
      <span>${esc(p.nama)}<br><small>${rm(p.harga * p.qty)}</small></span>
      <span>
        <button class="btn kecil" data-kurang="${p.id}">−</button>
        ${p.qty}
        <button class="btn kecil" data-tambah="${p.id}">+</button>
        <button class="btn kecil wa" data-buang="${p.id}">Buang</button>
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
  if (d.tambah) troli[d.tambah] = (troli[d.tambah] || 0) + 1;
  if (d.kurang) troli[d.kurang] = Math.max(1, troli[d.kurang] - 1);
  if (d.buang) delete troli[d.buang];
  if (d.wa) {
    const p = TETAPAN.produk.find(x => x.id == d.wa);
    hantarWA(`Hai FA Petals Gallery! Saya ingin order:\nProduk: ${p.nama}\nHarga: ${rm(p.harga)}\nKuantiti: 1`);
  }
  if (d.tambah || d.kurang || d.buang) lukisTroli();
});

/* ---------- Custom bouquet ---------- */
$("#custom").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  hantarWA(`Hai FA Petals Gallery! Saya ingin tempah custom bouquet.\nBajet: RM ${f.bajet.value || "-"}\nWarna: ${f.warna.value || "-"}\nJenis bunga: ${f.jenis.value || "-"}\nNota: ${f.nota.value || "-"}`);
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
  else if (hantar && !v.negeri) ralat = "Pilih negeri.";
  else if (kawasan().tutup) ralat = "Kawasan ini tidak tersedia. Pilih self-pickup.";
  $("#ralat").textContent = ralat;
  if (ralat) return;

  const { caj } = kawasan();
  hantarWA([
    "Hai FA Petals Gallery! Ini pesanan saya:",
    ...senaraiTroli().map(p => `- ${p.nama} x ${p.qty} = ${rm(p.harga * p.qty)}`),
    `Nama: ${v.nama} (${v.telefon})`,
    `Cara: ${hantar ? "Delivery" : "Self-pickup"}`,
    `Tarikh: ${v.tarikh}`,
    hantar ? `Penerima: ${v.penerima} (${v.telPenerima})\nAlamat: ${v.alamat}, ${v.poskod} ${v.negeri}` : "",
    hantar ? `Delivery fee: ${caj === null ? "mohon disahkan" : rm(caj)}` : "",
    `${caj === null ? "Jumlah (belum termasuk delivery)" : "Jumlah"}: ${rm(jumlahProduk() + (caj || 0))}`
  ].filter(Boolean).join("\n"));
});

/* ---------- Admin ---------- */
// Admin ini menyediakan DRAF. Website berubah selepas draf ditampal ke GitHub.
const asal = JSON.stringify(TETAPAN);
let draf = baca("fa_draf", null);
if (!draf || draf.asal !== asal) draf = { asal, data: JSON.parse(asal) };

function lukisAdmin() {
  const d = draf.data;
  const medan = (jenis, i, kunci, label, nilai) =>
    `<label>${label}<input data-jenis="${jenis}" data-i="${i}" data-kunci="${kunci}" value="${esc(nilai)}"></label>`;
  $("#admin").innerHTML = `
    <h2>Admin Dashboard</h2>
    <p class="nota">Perubahan di sini hanyalah draf. Tekan "Salin tetapan", kemudian tampal dalam script.js di GitHub.</p>
    <a href="#kedai" class="btn wa">Kembali ke kedai</a>
    <h3>Produk (${d.produk.length})</h3>
    ${d.produk.map((p, i) => `<div class="kad">
      ${medan("produk", i, "nama", "Nama", p.nama)}
      ${medan("produk", i, "harga", "Harga (RM)", p.harga)}
      ${medan("produk", i, "info", "Penerangan", p.info)}
      ${medan("produk", i, "gambar", "Nama fail gambar (cth: box.jpg)", p.gambar)}
      <button class="btn kecil wa" data-padam="${i}">Padam</button>
    </div>`).join("")}
    <button class="btn" id="tambahProduk">+ Tambah produk</button>
    <h3>Delivery fee ikut negeri</h3>
    ${d.negeri.map((n, i) => `<div class="kad">
      ${medan("negeri", i, "caj", n.nama + " (RM)", n.caj)}
      <label><select data-jenis="negeri" data-i="${i}" data-kunci="buka">
        <option value="1" ${n.buka ? "selected" : ""}>Tersedia</option>
        <option value="" ${n.buka ? "" : "selected"}>Tidak tersedia</option>
      </select></label>
    </div>`).join("")}
    <button class="btn" id="salin">Salin tetapan</button>
    <textarea id="hasil" rows="8" readonly hidden></textarea>`;
}

$("#admin").addEventListener("change", e => {
  const { jenis, i, kunci } = e.target.dataset;
  if (!jenis) return;
  let nilai = e.target.value.trim();
  if (kunci === "buka") nilai = nilai === "1";
  if (kunci === "harga" || (kunci === "caj" && nilai !== "")) {
    nilai = Number(nilai.replace(",", "."));
    if (!(nilai >= 0)) { alert("Masukkan nombor sahaja."); return lukisAdmin(); }
  }
  draf.data[jenis][i][kunci] = nilai;
  simpan("fa_draf", draf);
});

$("#admin").addEventListener("click", e => {
  const senarai = draf.data.produk;
  if (e.target.id === "tambahProduk") {
    senarai.push({ id: Date.now(), nama: "Produk baharu", harga: 0, ikon: "🌸", gambar: "", info: "" });
  } else if (e.target.dataset.padam) {
    if (!confirm("Padam produk ini?")) return;
    senarai.splice(Number(e.target.dataset.padam), 1);
  } else if (e.target.id === "salin") {
    const kotak = $("#hasil");
    kotak.hidden = false;
    kotak.value = `// MULA TETAPAN (harga di bawah hanyalah CONTOH)\nconst TETAPAN = ${JSON.stringify(draf.data, null, 2)};\n// TAMAT TETAPAN`;
    kotak.select();
    navigator.clipboard?.writeText(kotak.value).then(() => alert("Sudah disalin."), () => {});
    return;
  } else return;
  simpan("fa_draf", draf);
  lukisAdmin();
});

function halaman() {
  const admin = location.hash === "#admin";
  $("#admin").hidden = !admin;
  $("#kedai").hidden = admin;
  if (admin) { lukisAdmin(); scrollTo(0, 0); }
}
addEventListener("hashchange", halaman);

lukisTroli();
halaman();
