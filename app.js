/**
 * AEGIS VAULT - THE QUANTUM CORE ENGINE
 * Features: REAL Persistent Storage (IndexedDB), Dynamic Math, Extreme Animations.
 */

// ==========================================
// 1. REAL STORAGE ENGINE (INDEXEDDB MAGIC)
// ==========================================
const dbName = "AegisVaultDB";
let db;
let currentStorageBytes = 0; 
const maxStorageBytes = 64.0 * 1024 * 1024 * 1024; // 64 GB

// Initialize Database
const request = indexedDB.open(dbName, 1);

request.onupgradeneeded = (e) => {
    db = e.target.result;
    if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", { keyPath: "id" });
    }
};

request.onsuccess = (e) => {
    db = e.target.result;
    loadFilesFromDB(); // Load existing files on boot
};

request.onerror = (e) => {
    console.error("IndexedDB Error:", e);
};

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024; const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function updateStorageUI() {
    let percentage = (currentStorageBytes / maxStorageBytes) * 100;
    if(percentage > 100) percentage = 100;

    const bar = document.getElementById('storage-bar');
    const text = document.getElementById('storage-text');
    
    if(!bar || !text) return;

    bar.style.width = `${percentage}%`;
    text.innerText = `${formatBytes(currentStorageBytes)} / 64 GB`;
    
    if(percentage >= 95) {
        bar.classList.remove('theme-bg-glow', 'continuous-gradient');
        bar.classList.add('bg-danger', 'pulse-danger');
        text.classList.remove('theme-text'); text.classList.add('text-danger');
    } else {
        bar.classList.add('theme-bg-glow', 'continuous-gradient');
        bar.classList.remove('bg-danger', 'pulse-danger');
        text.classList.add('theme-text'); text.classList.remove('text-danger');
    }
}

// Load files from DB and render them
function loadFilesFromDB() {
    const transaction = db.transaction(["files"], "readonly");
    const store = transaction.objectStore("files");
    const request = store.getAll();

    request.onsuccess = () => {
        const files = request.result;
        currentStorageBytes = 0; // Reset and calculate
        
        // Clear current grids
        document.getElementById('file-grid').innerHTML = '';
        document.getElementById('gallery-grid').innerHTML = '';

        files.forEach(file => {
            currentStorageBytes += file.size;
            renderFileToUI(file.id, file.name, file.size, file.isImage, file.dataUrl);
        });

        // Add dummy core file if db is empty for visual purposes
        if(files.length === 0) {
            currentStorageBytes = 5.2 * 1024 * 1024 * 1024; // 5.2GB dummy core size
            document.getElementById('file-grid').innerHTML = `
                <div class="file-card glass-dark glow-border-anim float-anim-slow">
                    <div class="f-icon theme-text"><i class="fa-solid fa-shield-halved"></i></div>
                    <div class="f-info"><h4>System_Core.enc</h4><p class="font-code text-muted">5.2 GB • Secured</p></div>
                </div>
            `;
        }
        
        updateStorageUI();
    };
}

// ==========================================
// 2. REAL FILE UPLOAD (SAVE TO INDEXEDDB)
// ==========================================
let isUploading = false;

document.getElementById('real-file-input').addEventListener('change', function(e) {
    if(this.files.length > 0) startRealUploadSimulation(this.files[0]);
});

function startRealUploadSimulation(file) {
    if (currentStorageBytes + file.size >= maxStorageBytes) { openPremiumModal(); return; }
    isUploading = true;

    const zone = document.getElementById('upload-zone');
    const content = document.getElementById('upload-content');
    const progressUI = document.getElementById('upload-progress-ui');
    const filenameUI = document.getElementById('upload-filename');
    const liveBar = document.getElementById('live-upload-bar');
    const previewRing = document.getElementById('upload-img-preview');
    const defaultIcon = document.getElementById('upload-default-icon');
    
    zone.classList.add('is-uploading');
    content.classList.add('hidden');
    progressUI.classList.remove('hidden');
    
    const originalName = file.name;
    const realSize = file.size; 
    let isImage = file.type.startsWith('image/');
    let fileDataUrl = null;

    filenameUI.innerText = `Encrypting: ${originalName}`;

    // Read image for preview and saving
    const reader = new FileReader();
    reader.onload = function(e) {
        fileDataUrl = e.target.result;
        if(isImage) {
            previewRing.style.backgroundImage = `url('${fileDataUrl}')`;
            defaultIcon.classList.add('hidden');
        }
    }
    // Read as DataURL so we can store it in IndexedDB and display it
    reader.readAsDataURL(file); 
    
    // Simulate Upload Progress Animation
    let p = 0; liveBar.style.width = '0%';
    const uploadInterval = setInterval(() => {
        p += Math.floor(Math.random() * 8 + 4); 
        if(p >= 100) { p = 100; clearInterval(uploadInterval); finalizeUpload(); }
        liveBar.style.width = `${p}%`;
    }, 100);

    function finalizeUpload() {
        setTimeout(() => {
            const fileId = 'file_' + Date.now();
            
            // Save to IndexedDB
            const transaction = db.transaction(["files"], "readwrite");
            const store = transaction.objectStore("files");
            store.add({
                id: fileId,
                name: originalName,
                size: realSize,
                isImage: isImage,
                dataUrl: fileDataUrl // Store the base64 string
            });

            transaction.oncomplete = () => {
                currentStorageBytes += realSize;
                updateStorageUI();
                renderFileToUI(fileId, originalName, realSize, isImage, fileDataUrl);

                // Reset UI
                zone.classList.remove('is-uploading');
                content.classList.remove('hidden');
                progressUI.classList.add('hidden');
                previewRing.style.backgroundImage = "none";
                defaultIcon.classList.remove('hidden');
                document.getElementById('real-file-input').value = ""; 
                isUploading = false;
            };
        }, 500); 
    }
}

// Function to render a file to the Dashboard and Gallery
function renderFileToUI(fileId, name, sizeInBytes, isImage, dataUrl) {
    const grid = document.getElementById('file-grid');
    
    // Remove dummy if exists
    if(grid.innerHTML.includes('System_Core.enc')) grid.innerHTML = '';

    if(isImage && dataUrl) {
        // IMAGE UPLOAD -> GOES ONLY TO GALLERY
        const gallery = document.getElementById('gallery-grid');
        const gCard = document.createElement('div');
        gCard.className = 'photo-card float-anim';
        gCard.id = `gal-${fileId}`;
        gCard.style.backgroundImage = `url('${dataUrl}')`;
        gCard.onclick = (e) => {
            if(!e.target.closest('.gallery-del-btn')) openImageViewer(dataUrl);
        };
        gCard.innerHTML = `
            <div class="photo-overlay">
                <span class="font-code">${name}</span>
                <button class="gallery-del-btn" onclick="deleteFile('${fileId}', ${sizeInBytes}, event)"><i class="fa-solid fa-trash"></i></button>
            </div>`;
        gallery.insertBefore(gCard, gallery.firstChild);
    } else {
        // OTHER FILES -> GOES ONLY TO DASHBOARD
        let icon = 'fa-file-shield';
        if(name.endsWith('.mp4') || name.endsWith('.mkv')) icon = 'fa-film';
        else if(name.endsWith('.pdf')) icon = 'fa-file-pdf';
        else if(name.endsWith('.zip') || name.endsWith('.rar')) icon = 'fa-file-zipper';

        const newCard = document.createElement('div');
        newCard.className = 'file-card glass-dark glow-border-anim float-anim';
        newCard.id = `dash-${fileId}`;
        newCard.style.animation = 'slideUpExtreme 0.5s ease-out forwards';
        
        newCard.innerHTML = `
            <div class="f-icon theme-text"><i class="fa-solid ${icon}"></i></div>
            <div class="f-info"><h4>${name}</h4><p class="font-code text-muted">${formatBytes(sizeInBytes)}</p></div>
            <button class="delete-btn" onclick="deleteFile('${fileId}', ${sizeInBytes}, event)"><i class="fa-solid fa-trash"></i></button>
        `;
        grid.insertBefore(newCard, grid.firstChild);
    }
}

// ==========================================
// 3. REAL DELETE ENGINE
// ==========================================
window.deleteFile = function(fileId, sizeInBytes, event) {
    if(event) event.stopPropagation();

    // Remove from IndexedDB
    const transaction = db.transaction(["files"], "readwrite");
    const store = transaction.objectStore("files");
    store.delete(fileId);

    transaction.oncomplete = () => {
        const dashCard = document.getElementById(`dash-${fileId}`);
        const galCard = document.getElementById(`gal-${fileId}`);

        if(dashCard) { dashCard.classList.add('delete-blast'); setTimeout(() => dashCard.remove(), 600); }
        if(galCard) { galCard.classList.add('delete-blast'); setTimeout(() => galCard.remove(), 600); }

        currentStorageBytes -= sizeInBytes;
        if(currentStorageBytes < 0) currentStorageBytes = 0;
        
        setTimeout(() => { updateStorageUI(); }, 300);
    };
}

// ==========================================
// 4. ANIMATIONS & THEME ENGINE
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    const pZone = document.getElementById('particles-zone');
    for(let i=0; i<40; i++) {
        let p = document.createElement('div');
        p.className = 'p-particle';
        p.style.width = `${Math.random() * 15 + 5}px`;
        p.style.height = p.style.width;
        p.style.left = `${Math.random() * 100}vw`;
        p.style.animationDuration = `${Math.random() * 8 + 4}s`;
        p.style.animationDelay = `${Math.random() * 5}s`;
        pZone.appendChild(p);
    }
});

window.openThemeModal = function() { document.getElementById('theme-modal').classList.remove('hidden'); }
window.closeThemeModal = function() { document.getElementById('theme-modal').classList.add('hidden'); }

window.setTheme = function(themeClass) {
    const body = document.getElementById('body-theme');
    body.classList.remove('theme-deep-dark', 'theme-cyber-dark', 'theme-emerald-dark', 'theme-crimson-dark');
    body.classList.add(themeClass);
    closeThemeModal();
}

// ==========================================
// 5. BIOMETRICS & HUD ROUTING
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    const scanBtn = document.getElementById('scan-btn');
    const scanProgress = document.getElementById('scan-progress');
    const scanText = document.getElementById('scan-text');
    const laser = document.getElementById('laser');
    const authScreen = document.getElementById('auth-screen');
    const mainApp = document.getElementById('main-app');

    const circumference = 2 * Math.PI * 74;
    if(scanProgress) { scanProgress.style.strokeDasharray = `${circumference} ${circumference}`; scanProgress.style.strokeDashoffset = circumference; }

    let scanInterval; let progress = 0;
    const updateRate = 20; const increment = (100 / (1200 / updateRate));

    function startScan() {
        scanBtn.classList.add('scanning'); laser.classList.remove('hidden');
        scanText.innerText = "DECRYPTING NEURAL LINK..."; scanText.classList.remove('blink-text');
        scanInterval = setInterval(() => {
            progress += increment;
            if (progress >= 100) { progress = 100; clearInterval(scanInterval); completeScan(); }
            if(scanProgress) scanProgress.style.strokeDashoffset = circumference - (progress / 100) * circumference;
        }, updateRate);
    }

    function stopScan() {
        if (progress < 100) {
            clearInterval(scanInterval); progress = 0; 
            if(scanProgress) scanProgress.style.strokeDashoffset = circumference;
            scanBtn.classList.remove('scanning'); laser.classList.add('hidden');
            scanText.innerText = "HOLD TO DECRYPT"; scanText.classList.add('blink-text');
        }
    }

    function completeScan() {
        scanText.innerText = "ACCESS GRANTED"; scanText.classList.add('success');
        setTimeout(() => {
            authScreen.style.opacity = '0'; authScreen.style.transform = 'scale(1.5)';
            setTimeout(() => {
                authScreen.style.display = 'none';
                mainApp.classList.remove('hidden'); 
                void mainApp.offsetWidth; mainApp.style.opacity = '1';
            }, 600);
        }, 500);
    }

    if(scanBtn) {
        scanBtn.addEventListener('mousedown', startScan); scanBtn.addEventListener('mouseup', stopScan); scanBtn.addEventListener('mouseleave', stopScan);
        scanBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startScan(); }); scanBtn.addEventListener('touchend', stopScan);
    }
});

window.switchView = function(viewId, element) {
    document.querySelectorAll('.view').forEach(v => { v.classList.remove('active-view'); v.style.animation = 'none'; void v.offsetWidth; v.style.animation = null; });
    document.querySelectorAll('.dock-item').forEach(li => li.classList.remove('active'));
    document.getElementById(`${viewId}-view`).classList.add('active-view');
    if(element) element.classList.add('active');
}

// ==========================================
// 6. LIGHTBOX & SECURITY
// ==========================================
window.openImageViewer = function(imageSrc) {
    const viewer = document.getElementById('image-viewer-modal');
    document.getElementById('full-screen-img').src = imageSrc;
    viewer.classList.remove('hidden');
}

window.closeImageViewer = function(e) {
    if(!e || e.target.id === 'image-viewer-modal' || e.target.closest('.close-viewer-btn')) {
        document.getElementById('image-viewer-modal').classList.add('hidden');
        setTimeout(() => { document.getElementById('full-screen-img').src = ""; }, 300);
    }
}

window.activatePanicLock = function() {
    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('panic-screen').classList.remove('hidden');
}

window.openSecrets = function() {
    document.getElementById('pin-modal').classList.remove('hidden');
    const input = document.getElementById('secret-pin'); input.value = '';
    document.getElementById('pin-error').classList.add('hidden');
    setTimeout(() => input.focus(), 100);
}

window.closeSecrets = function() { document.getElementById('pin-modal').classList.add('hidden'); }

window.verifyPin = function() {
    if(document.getElementById('secret-pin').value === '1234') {
        closeSecrets();
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active-view'));
        document.getElementById('secrets-view').classList.add('active-view');
        document.querySelectorAll('.dock-item').forEach(li => li.classList.remove('active'));
        document.querySelectorAll('.dock-item')[3].classList.add('active'); 
    } else {
        document.getElementById('pin-error').classList.remove('hidden');
        document.getElementById('secret-pin').value = '';
        const box = document.getElementById('pin-box');
        box.classList.remove('error-shake'); void box.offsetWidth; box.classList.add('error-shake');
    }
}

window.openPremiumModal = function() { document.getElementById('premium-modal').classList.remove('hidden'); }
window.closePremiumModal = function() { document.getElementById('premium-modal').classList.add('hidden'); }