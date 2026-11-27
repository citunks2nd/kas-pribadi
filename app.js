const SUPABASE_URL = "https://jewpuzvgyxjxfhewtytg.supabase.co";
const SUPABASE_KEY = "sb_publishable_T5MAZoiObEUt3ZpvLhgmPQ_Foc21tXK";

if (!window.supabase || typeof window.supabase.createClient !== "function") {
  console.error("Supabase SDK gagal dimuat. Periksa koneksi internet atau blokir script.");
}

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Elemen Auth
const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const userBar = document.getElementById("userBar");
const userEmailEl = document.getElementById("userEmail");
const authForm = document.getElementById("authForm");
const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const btnLogin = document.getElementById("btnLogin");
const btnSignup = document.getElementById("btnSignup");
const btnLogout = document.getElementById("btnLogout");
const authMessage = document.getElementById("authMessage");

// Elemen Aplikasi Kas
const form = document.getElementById("formTransaksi");
const btnSimpan = document.getElementById("btnSimpan");
const daftarEl = document.getElementById("daftarTransaksi");
const tanggalInput = document.getElementById("tanggal");
const jenisInput = document.getElementById("jenis");
const kategoriInput = document.getElementById("kategori");
const nominalInput = document.getElementById("nominal");
const keteranganInput = document.getElementById("keterangan");
const totalPemasukanEl = document.getElementById("totalPemasukan");
const totalPengeluaranEl = document.getElementById("totalPengeluaran");
const sisaSaldoEl = document.getElementById("sisaSaldo");

let currentUser = null;

if (tanggalInput) {
  tanggalInput.valueAsDate = new Date();
}

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(angka) || 0);
}

function setAuthMessage(teks, isError = false) {
  if (!authMessage) return;
  authMessage.textContent = teks;
  authMessage.style.color = isError ? "#dc2626" : "#15803d";
}

function setAuthBusy(busy) {
  if (btnLogin) btnLogin.disabled = busy;
  if (btnSignup) btnSignup.disabled = busy;
}

function tampilkanMode(user) {
  currentUser = user || null;

  if (currentUser) {
    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    userBar.classList.remove("hidden");
    userEmailEl.textContent = currentUser.email || "-";
    muatTransaksi();
  } else {
    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userBar.classList.add("hidden");
    userEmailEl.textContent = "-";
    daftarEl.innerHTML = '<tr><td colspan="6" class="kosong">Silakan login terlebih dahulu.</td></tr>';
    totalPemasukanEl.textContent = formatRupiah(0);
    totalPengeluaranEl.textContent = formatRupiah(0);
    sisaSaldoEl.textContent = formatRupiah(0);
  }
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    setAuthMessage("Email dan kata sandi wajib diisi.", true);
    return;
  }

  setAuthBusy(true);
  setAuthMessage("Sedang masuk...");

  const { data, error } = await db.auth.signInWithPassword({ email, password });

  setAuthBusy(false);

  if (error) {
    setAuthMessage("Gagal masuk: " + error.message, true);
    return;
  }

  setAuthMessage("");
  authForm.reset();
  tampilkanMode(data.user);
});

btnSignup.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || password.length < 6) {
    setAuthMessage("Isi email valid dan kata sandi minimal 6 karakter.", true);
    return;
  }

  setAuthBusy(true);
  setAuthMessage("Mendaftarkan akun...");

  const { data, error } = await db.auth.signUp({ email, password });

  setAuthBusy(false);

  if (error) {
    setAuthMessage("Gagal daftar: " + error.message, true);
    return;
  }

  if (data.session) {
    setAuthMessage("Akun berhasil dibuat dan langsung masuk.");
    authForm.reset();
    tampilkanMode(data.user);
  } else {
    setAuthMessage("Pendaftaran berhasil! Cek kotak masuk email untuk konfirmasi lalu klik Masuk.");
  }
});

btnLogout.addEventListener("click", async () => {
  await db.auth.signOut();
  tampilkanMode(null);
});

function hitungRingkasan(items) {
  let pemasukan = 0;
  let pengeluaran = 0;

  for (const item of items) {
    const nilai = Number(item.nominal) || 0;
    if (item.jenis === "Pemasukan") {
      pemasukan += nilai;
    } else if (item.jenis === "Pengeluaran") {
      pengeluaran += nilai;
    }
  }

  totalPemasukanEl.textContent = formatRupiah(pemasukan);
  totalPengeluaranEl.textContent = formatRupiah(pengeluaran);
  sisaSaldoEl.textContent = formatRupiah(pemasukan - pengeluaran);
}

async function muatTransaksi() {
  if (!currentUser) return;

  daftarEl.innerHTML = '<tr><td colspan="6" class="kosong">Memuat data...</td></tr>';

  const { data, error } = await db
    .from("transaksi")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("tanggal", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    console.error("Gagal memuat transaksi:", error);
    daftarEl.innerHTML = '<tr><td colspan="6" class="kosong">Gagal memuat data transaksi.</td></tr>';
    return;
  }

  hitungRingkasan(data || []);

  if (!data || data.length === 0) {
    daftarEl.innerHTML = '<tr><td colspan="6" class="kosong">Belum ada transaksi.</td></tr>';
    return;
  }

  daftarEl.innerHTML = data
    .map((item) => {
      const isMasuk = item.jenis === "Pemasukan";
      const badgeStyle = isMasuk
        ? "background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:999px;font-size:0.78rem;font-weight:600;"
        : "background:#fee2e2;color:#b91c1c;padding:3px 10px;border-radius:999px;font-size:0.78rem;font-weight:600;";
      const nominalStyle = isMasuk
        ? "color:#15803d;font-weight:600;"
        : "color:#b91c1c;font-weight:600;";

      return `
        <tr>
          <td>${item.tanggal || "-"}</td>
          <td>${item.kategori || "-"}</td>
          <td>${item.keterangan || "-"}</td>
          <td><span style="${badgeStyle}">${item.jenis || "-"}</span></td>
          <td style="${nominalStyle}">${formatRupiah(item.nominal)}</td>
          <td>
            <button type="button" class="btn-hapus" onclick="hapusTransaksi(${item.id})">Hapus</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  btnSimpan.disabled = true;
  btnSimpan.textContent = "Menyimpan...";

  const payload = {
    user_id: currentUser.id,
    tanggal: tanggalInput.value,
    jenis: jenisInput.value,
    kategori: kategoriInput.value.trim() || "-",
    nominal: Number(nominalInput.value),
    keterangan: keteranganInput.value.trim() || "-"
  };

  const { error } = await db.from("transaksi").insert([payload]);

  btnSimpan.disabled = false;
  btnSimpan.textContent = "Simpan Transaksi";

  if (error) {
    console.error("Gagal menyimpan transaksi:", error);
    alert("Gagal menyimpan transaksi.");
    return;
  }

  kategoriInput.value = "";
  nominalInput.value = "";
  keteranganInput.value = "";
  tanggalInput.valueAsDate = new Date();
  muatTransaksi();
});

window.hapusTransaksi = async function (id) {
  if (!currentUser) return;

  const { error } = await db
    .from("transaksi")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    console.error("Gagal menghapus transaksi:", error);
    alert("Gagal menghapus transaksi.");
    return;
  }

  muatTransaksi();
};

db.auth.getSession().then(({ data }) => {
  tampilkanMode(data && data.session ? data.session.user : null);
});

db.auth.onAuthStateChange((_event, session) => {
  tampilkanMode(session ? session.user : null);
});
