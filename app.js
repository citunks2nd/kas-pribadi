const SUPABASE_URL = "https://jewpuzvgyxjxfhewtytg.supabase.co";
const SUPABASE_KEY = "sb_publishable_T5MAZoiObEUt3ZpvLhgmPQ_Foc21tXK";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const form = document.getElementById("formTransaksi");
const btnSimpan = document.getElementById("btnSimpan");
const daftarEl = document.getElementById("daftarTransaksi");
const tanggalInput = document.getElementById("tanggal");

// Default tanggal hari ini
tanggalInput.valueAsDate = new Date();

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(angka) || 0);
}

async function muatTransaksi() {
  daftarEl.innerHTML = `<tr><td colspan="6" class="kosong">Memuat data...</td></tr>`;

  const { data, error } = await db
    .from("transaksi")
    .select("*")
    .order("tanggal", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    console.error(error);
    daftarEl.innerHTML = `<tr><td colspan="6" class="kosong">Gagal memuat data. Cek URL/Key/Policy Supabase.</td></tr>`;
    return;
  }

  renderData(data || []);
}

function renderData(items) {
  let masuk = 0;
  let keluar = 0;

  if (items.length === 0) {
    daftarEl.innerHTML = `<tr><td colspan="6" class="kosong">Belum ada transaksi</td></tr>`;
  } else {
    daftarEl.innerHTML = "";
    items.forEach((item) => {
      const nominal = Number(item.nominal) || 0;
      if (item.tipe === "masuk") masuk += nominal;
      else keluar += nominal;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.tanggal || "-"}</td>
        <td>${item.kategori || "-"}</td>
        <td>${item.keterangan || "-"}</td>
        <td class="${item.tipe === "masuk" ? "teks-masuk" : "teks-keluar"}">
          ${item.tipe === "masuk" ? "Pemasukan" : "Pengeluaran"}
        </td>
        <td>${formatRupiah(nominal)}</td>
        <td>
          <button class="btn-hapus" onclick="hapusTransaksi(${item.id})">Hapus</button>
        </td>
      `;
      daftarEl.appendChild(tr);
    });
  }

  document.getElementById("totalMasuk").textContent = formatRupiah(masuk);
  document.getElementById("totalKeluar").textContent = formatRupiah(keluar);
  document.getElementById("totalSaldo").textContent = formatRupiah(masuk - keluar);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    tanggal: tanggalInput.value,
    tipe: document.getElementById("tipe").value,
    kategori: document.getElementById("kategori").value.trim(),
    nominal: Number(document.getElementById("nominal").value),
    keterangan: document.getElementById("keterangan").value.trim()
  };

  if (!payload.tanggal || !payload.kategori || payload.nominal <= 0) return;

  btnSimpan.disabled = true;
  btnSimpan.textContent = "Menyimpan...";

  const { error } = await db.from("transaksi").insert([payload]);

  btnSimpan.disabled = false;
  btnSimpan.textContent = "Simpan Transaksi";

  if (error) {
    console.error(error);
    alert("Gagal menyimpan transaksi. Cek console/policy database.");
    return;
  }

  document.getElementById("nominal").value = "";
  document.getElementById("keterangan").value = "";
  await muatTransaksi();
});

window.hapusTransaksi = async (id) => {
  const { error } = await db.from("transaksi").delete().eq("id", id);
  if (error) {
    console.error(error);
    alert("Gagal menghapus data.");
    return;
  }
  await muatTransaksi();
};

muatTransaksi();