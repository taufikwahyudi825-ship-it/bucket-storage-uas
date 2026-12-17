const STORAGE_KEY = 'unpam_cloud_bucket_storage_v1';

// Data awal 5 bucket & folder wajib sesuai soal UAS
const defaultData = {
  buckets: {
    'bucket-akademik': {
      folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
      files: []
    },
    'bucket-dosen': {
      folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
      files: []
    },
    'bucket-materi': {
      folders: ['Cloud_Computing', 'Basis_Data', 'Pemrograman_Web'],
      files: []
    },
    'bucket-administrasi': {
      folders: ['Surat_Menyurat', 'Jadwal_Kuliah', 'Dokumen_Keuangan'],
      files: []
    },
    'bucket-arsip': {
      folders: ['Arsip_2024', 'Arsip_2025', 'Arsip_2026'],
      files: []
    }
  }
};

let state = loadState();
let currentBucket = Object.keys(state.buckets)[0] || null;
let currentFolder = '';

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return JSON.parse(JSON.stringify(defaultData));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function render() {
  renderSidebar();
  renderBreadcrumb();
  renderContent();
}

function renderSidebar() {
  const list = document.getElementById('bucketList');
  list.innerHTML = '';
  const bucketNames = Object.keys(state.buckets);
  let totalSize = 0;

  bucketNames.forEach(name => {
    const b = state.buckets[name];
    const fileCount = b.files.length;
    b.files.forEach(f => totalSize += f.size);

    const div = document.createElement('div');
    div.className = 'bucket-item' + (name === currentBucket ? ' active' : '');
    div.innerHTML = `<span>${name}</span><span class="bucket-count">${fileCount}</span>`;
    div.onclick = () => {
      currentBucket = name;
      currentFolder = '';
      document.getElementById('searchInput').value = '';
      render();
    };
    list.appendChild(div);
  });

  document.getElementById('storageSummary').textContent =
    `Total terpakai: ${formatBytes(totalSize)} di ${bucketNames.length} bucket`;
}

function renderBreadcrumb() {
  const bc = document.getElementById('breadcrumb');
  const dropLabel = document.getElementById('dropTargetLabel');
  if (!currentBucket) {
    bc.innerHTML = '<span>Tidak ada bucket</span>';
    dropLabel.textContent = '-';
    return;
  }

  let html = `<span onclick="goToRoot()">${currentBucket}</span>`;
  let targetPath = `${currentBucket}/`;
  if (currentFolder) {
    html += `<span class="sep">/</span><span>${currentFolder}</span>`;
    targetPath = `${currentBucket}/${currentFolder}/`;
  }
  bc.innerHTML = html;
  dropLabel.textContent = targetPath;
}

function goToRoot() {
  currentFolder = '';
  render();
}

function renderContent() {
  const box = document.getElementById('contentBox');
  if (!currentBucket || !state.buckets[currentBucket]) {
    box.innerHTML = '<div class="empty-state">Pilih atau buat bucket terlebih dahulu.</div>';
    return;
  }

  const bucket = state.buckets[currentBucket];
  const keyword = document.getElementById('searchInput').value.trim().toLowerCase();

  const foldersToShow = keyword
    ? (currentFolder ? [] : bucket.folders.filter(f => f.toLowerCase().includes(keyword)))
    : (currentFolder ? [] : bucket.folders);

  const filesToShow = keyword
    ? bucket.files.filter(f => f.name.toLowerCase().includes(keyword))
    : bucket.files.filter(f => f.folder === currentFolder);

  if (foldersToShow.length === 0 && filesToShow.length === 0) {
    const msg = keyword
      ? `Tidak ditemukan folder atau file dengan kata kunci "${keyword}".`
      : 'Folder ini kosong. Unggah file atau buat folder baru.';
    box.innerHTML = `<div class="empty-state">${msg}</div>`;
    return;
  }

  let rows = '';
  foldersToShow.forEach(folderName => {
    const countInFolder = bucket.files.filter(f => f.folder === folderName).length;
    rows += `
      <tr>
        <td>
          <div class="item-name" onclick="openFolder('${folderName}')">
            <span>📁</span> <span>${folderName}</span>
          </div>
        </td>
        <td><span class="badge">Folder</span></td>
        <td>${countInFolder} file</td>
        <td>-</td>
        <td><button class="delete-link" onclick="deleteFolder('${folderName}')">Hapus</button></td>
      </tr>
    `;
  });

  filesToShow.forEach(file => {
    const ext = file.name.split('.').pop().toUpperCase();
    const locationText = keyword
      ? `<div class="path-hint">Lokasi: ${currentBucket}/${file.folder ? file.folder + '/' : ''}</div>`
      : '';
    rows += `
      <tr>
        <td>
          <div class="item-name">
            <span>📄</span>
            <div>
              <div>${file.name}</div>
              ${locationText}
            </div>
          </div>
        </td>
        <td><span class="badge">${ext}</span></td>
        <td>${formatBytes(file.size)}</td>
        <td>${file.uploadedAt}</td>
        <td><button class="delete-link" onclick="deleteFile('${file.id}')">Hapus</button></td>
      </tr>
    `;
  });

  box.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Nama</th>
          <th>Tipe</th>
          <th>Ukuran / Isi</th>
          <th>Tanggal Unggah</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function createBucket() {
  const name = prompt('Masukkan nama bucket baru (contoh: bucket-akademik):');
  if (!name) return;
  const cleanName = name.trim().toLowerCase().replace(/\s+/g, '-');
  if (!cleanName) return;
  if (state.buckets[cleanName]) {
    alert('Bucket dengan nama tersebut sudah ada!');
    return;
  }
  state.buckets[cleanName] = { folders: [], files: [] };
  currentBucket = cleanName;
  currentFolder = '';
  saveState();
  render();
}

function deleteCurrentBucket() {
  if (!currentBucket) return;
  if (!confirm(`Yakin ingin menghapus "${currentBucket}" beserta seluruh isinya?`)) return;
  delete state.buckets[currentBucket];
  currentBucket = Object.keys(state.buckets)[0] || null;
  currentFolder = '';
  saveState();
  render();
}

function createFolder() {
  if (!currentBucket) return;
  if (currentFolder) {
    alert('Kembali ke root bucket untuk membuat folder baru.');
    return;
  }
  const name = prompt('Masukkan nama folder baru (contoh: Data_Mahasiswa):');
  if (!name) return;
  const clean = name.trim().replace(/\s+/g, '_');
  if (!clean) return;
  if (state.buckets[currentBucket].folders.includes(clean)) {
    alert('Folder sudah ada!');
    return;
  }
  state.buckets[currentBucket].folders.push(clean);
  saveState();
  render();
}

function openFolder(name) {
  currentFolder = name;
  document.getElementById('searchInput').value = '';
  render();
}

function deleteFolder(name) {
  if (!confirm(`Hapus folder "${name}" beserta semua file di dalamnya?`)) return;
  const b = state.buckets[currentBucket];
  b.folders = b.folders.filter(f => f !== name);
  b.files = b.files.filter(f => f.folder !== name);
  saveState();
  render();
}

function triggerUpload() {
  if (!currentBucket) return;
  document.getElementById('fileInput').click();
}

function handleFileSelect(event) {
  processFiles(event.target.files);
  event.target.value = '';
}

function processFiles(fileList) {
  if (!currentBucket) return;
  const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png'];
  const now = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  Array.from(fileList).forEach(file => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      alert(`Format file "${file.name}" tidak diizinkan. Gunakan PDF, DOCX, XLSX, atau JPG.`);
      return;
    }
    state.buckets[currentBucket].files.push({
      id: 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      name: file.name,
      size: file.size,
      folder: currentFolder,
      uploadedAt: now
    });
  });

  saveState();
  render();
}

function deleteFile(id) {
  const b = state.buckets[currentBucket];
  b.files = b.files.filter(f => f.id !== id);
  saveState();
  render();
}

// Drag & Drop Events
const dropzone = document.getElementById('dropzone');
['dragenter', 'dragover'].forEach(evt => {
  dropzone.addEventListener(evt, e => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach(evt => {
  dropzone.addEventListener(evt, e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
  });
});
dropzone.addEventListener('drop', e => {
  processFiles(e.dataTransfer.files);
});

render();
