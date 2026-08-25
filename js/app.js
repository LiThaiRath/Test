// ================= INITIALIZATION & DATA SEED =================
const MAX_IMAGE_SIZE_MB = 10; // อนุญาตรับไฟล์ต้นฉบับได้สูงสุด 10MB ก่อนย่อ

document.addEventListener('DOMContentLoaded', () => {
    initDemoData();
    checkAuthSession();
});

// สร้างข้อมูลจำลองเริ่มต้น หากยังไม่มีข้อมูลใน localStorage
function initDemoData() {
    if (!localStorage.getItem('it_users')) {
        const defaultUsers = [
            { username: 'user', password: '1234', name: 'สมชาย ใจดี', role: 'user' },
            { username: 'admin', password: '1234', name: 'ช่างไอที ประจำการ', role: 'admin' }
        ];
        localStorage.setItem('it_users', JSON.stringify(defaultUsers));
    }

    if (!localStorage.getItem('it_tickets')) {
        const defaultTickets = [
            {
                id: 'TK-1001',
                reporter: 'สมชาย ใจดี',
                title: 'เครื่องคอมพิวเตอร์เปิดไม่ติด',
                location: 'ชั้น 2 แผนกการตลาด (PC-MKT-01)',
                urgency: 'ด่วน',
                description: 'กดปุ่ม Power แล้วไม่มีไฟเข้า พัดลมไม่หมุน',
                image: '',
                status: 'รอดำเนินการ',
                solution: '',
                createdAt: new Date().toLocaleString('th-TH')
            }
        ];
        localStorage.setItem('it_tickets', JSON.stringify(defaultTickets));
    }
}

// ================= AUTHENTICATION LOGIC =================
function switchAuthTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginTabBtn = document.getElementById('loginTabBtn');
    const registerTabBtn = document.getElementById('registerTabBtn');

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        loginTabBtn.classList.add('active');
        registerTabBtn.classList.remove('active');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        loginTabBtn.classList.remove('active');
        registerTabBtn.classList.add('active');
    }
}

function handleLogin(event) {
    event.preventDefault();
    const userIn = document.getElementById('loginUsername').value.trim();
    const passIn = document.getElementById('loginPassword').value.trim();

    const users = JSON.parse(localStorage.getItem('it_users') || '[]');
    const foundUser = users.find(u => u.username === userIn && u.password === passIn);

    if (foundUser) {
        localStorage.setItem('it_session', JSON.stringify(foundUser));
        checkAuthSession();
    } else {
        alert('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
}

function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('regFullName').value.trim();
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const role = document.getElementById('regRole').value;

    const users = JSON.parse(localStorage.getItem('it_users') || '[]');

    if (users.some(u => u.username === username)) {
        alert('Username นี้มีผู้ใช้งานในระบบแล้ว');
        return;
    }

    const newUser = { username, password, name, role };
    users.push(newUser);
    localStorage.setItem('it_users', JSON.stringify(users));

    alert('สมัครสมาชิกเรียบร้อยแล้ว! กรุณาเข้าสู่ระบบ');
    switchAuthTab('login');
}

function logout() {
    localStorage.removeItem('it_session');
    checkAuthSession();
}

function checkAuthSession() {
    const session = JSON.parse(localStorage.getItem('it_session'));

    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');
    const adminSection = document.getElementById('adminSection');
    const userProfileArea = document.getElementById('userProfileArea');
    const navUserInfo = document.getElementById('navUserInfo');

    if (!session) {
        authSection.classList.remove('hidden');
        userSection.classList.add('hidden');
        adminSection.classList.add('hidden');
        userProfileArea.style.display = 'none';
        return;
    }

    authSection.classList.add('hidden');
    userProfileArea.style.display = 'flex';
    navUserInfo.innerHTML = `👤 ${session.name} (${session.role === 'admin' ? 'ช่าง IT' : 'ผู้แจ้งซ่อม'})`;

    if (session.role === 'user') {
        userSection.classList.remove('hidden');
        adminSection.classList.add('hidden');
        document.getElementById('ticketReporter').value = session.name;
        renderUserTickets();
    } else if (session.role === 'admin') {
        userSection.classList.add('hidden');
        adminSection.classList.remove('hidden');
        renderAdminTickets('ทั้งหมด');
    }
}

// ================= IMAGE UPLOAD, COMPRESSION & PREVIEW =================
let currentUploadedBase64 = '';

function clearImageError() {
    const errorArea = document.getElementById('imageErrorMessage');
    if (errorArea) {
        errorArea.innerHTML = '';
        errorArea.classList.add('hidden');
    }
}

function clearImageInput() {
    const input = document.getElementById('ticketImage');
    if (input) input.value = '';
    currentUploadedBase64 = '';
    document.getElementById('imagePreviewContainer').classList.add('hidden');
    clearImageError();
}

function previewImage(event) {
    clearImageError();
    const file = event.target.files[0];
    const errorArea = document.getElementById('imageErrorMessage');

    if (!file) return;

    // 1. ตรวจสอบชนิดไฟล์
    if (!file.type.match('image.*')) {
        errorArea.innerHTML = '⚠️ กรุณาเลือกไฟล์ที่เป็นรูปภาพเท่านั้น';
        errorArea.classList.remove('hidden');
        clearImageInput();
        return;
    }

    // 2. ตรวจสอบขนาดไฟล์ต้นฉบับ
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        errorArea.innerHTML = `⚠️ ไฟล์รูปภาพมีขนาดใหญ่เกินไป (สูงสุด ${MAX_IMAGE_SIZE_MB}MB)`;
        errorArea.classList.remove('hidden');
        clearImageInput();
        return;
    }

    // 3. บีบอัดและแปลงรูปภาพ
    compressAndPreviewImage(file);
}

function compressAndPreviewImage(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            let ctx = canvas.getContext('2d');

            // ย่อขนาดให้พอดี (สูงสุด 1280px) เพื่อประหยัด localStorage และป้องกัน Error บนมือถือ
            const MAX_WIDTH = 1280;
            const MAX_HEIGHT = 1280;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;

            ctx.drawImage(img, 0, 0, width, height);

            // บีบอัดคุณภาพรูปภาพเป็น JPEG (คุณภาพ 0.75)
            currentUploadedBase64 = canvas.toDataURL('image/jpeg', 0.75);

            // แสดง Preview
            const preview = document.getElementById('imagePreview');
            preview.src = currentUploadedBase64;
            document.getElementById('imagePreviewContainer').classList.remove('hidden');
            clearImageError();
        };
        img.onerror = function() {
            const errorArea = document.getElementById('imageErrorMessage');
            errorArea.innerHTML = '⚠️ ไม่สามารถอ่านไฟล์รูปภาพนี้ได้ กรุณาลองรูปอื่น';
            errorArea.classList.remove('hidden');
            clearImageInput();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// ================= TICKET CREATION & DISPLAY (USER) =================
function handleCreateTicket(event) {
    event.preventDefault();
    const session = JSON.parse(localStorage.getItem('it_session'));
    const title = document.getElementById('ticketTitle').value.trim();
    const location = document.getElementById('ticketLocation').value.trim();
    const urgency = document.getElementById('ticketUrgency').value;
    const description = document.getElementById('ticketDescription').value.trim();

    const newTicket = {
        id: 'TK-' + Math.floor(1000 + Math.random() * 9000),
        reporter: session.name,
        title,
        location,
        urgency,
        description,
        image: currentUploadedBase64,
        status: 'รอดำเนินการ',
        solution: '',
        createdAt: new Date().toLocaleString('th-TH')
    };

    try {
        const tickets = JSON.parse(localStorage.getItem('it_tickets') || '[]');
        tickets.unshift(newTicket);
        localStorage.setItem('it_tickets', JSON.stringify(tickets));

        // Reset Form
        document.getElementById('ticketForm').reset();
        document.getElementById('ticketReporter').value = session.name;
        clearImageInput();

        alert('🎉 ส่งรายการแจ้งซ่อมสำเร็จ!');
        renderUserTickets();
    } catch (e) {
        alert('⚠️ ไม่สามารถบันทึกข้อมูลได้ เนื่องจากความจำเบราว์เซอร์เต็ม กรุณาลบรายการเก่าหรือแนบรูปภาพที่มีขนาดเล็กลง');
    }
}

function renderUserTickets() {
    const session = JSON.parse(localStorage.getItem('it_session'));
    const tickets = JSON.parse(localStorage.getItem('it_tickets') || '[]');
    const myTickets = tickets.filter(t => t.reporter === session.name);
    const container = document.getElementById('userTicketList');

    if (myTickets.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align:center; padding:1rem;">ไม่มีรายการแจ้งซ่อมในระบบ</p>';
        return;
    }

    container.innerHTML = myTickets.map(t => `
        <div class="ticket-card">
            <div class="ticket-header">
                <span class="ticket-title">${t.title}</span>
                <span class="badge ${t.status === 'เสร็จแล้ว' ? 'badge-completed' : 'badge-pending'}">${t.status}</span>
            </div>
            <div class="ticket-body">
                <div><strong>รหัสใบงาน:</strong> ${t.id}</div>
                <div><strong>สถานที่/อุปกรณ์:</strong> ${t.location}</div>
                <div><strong>ความด่วน:</strong> <span class="badge badge-urgency-${t.urgency}">${t.urgency}</span></div>
                <div><strong>รายละเอียด:</strong> ${t.description || '-'}</div>
                <div><small style="color:var(--text-muted)">แจ้งเมื่อ: ${t.createdAt}</small></div>
                ${t.image ? `<img src="${t.image}" class="ticket-img" alt="ภาพหลักฐาน">` : ''}
                ${t.solution ? `<div class="ticket-solution"><strong>วิธีแก้ไขจากช่าง:</strong> ${t.solution}</div>` : ''}
            </div>
        </div>
    `).join('');
}

// ================= TICKET MANAGEMENT (ADMIN) =================
let currentFilter = 'ทั้งหมด';

function filterAdminTickets(status, btnElement) {
    currentFilter = status;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');
    renderAdminTickets(status);
}

function renderAdminTickets(filterStatus = 'ทั้งหมด') {
    const tickets = JSON.parse(localStorage.getItem('it_tickets') || '[]');
    const container = document.getElementById('adminTicketList');

    let filtered = tickets;
    if (filterStatus !== 'ทั้งหมด') {
        filtered = tickets.filter(t => t.status === filterStatus);
    }

    if (filtered.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align:center; padding:1rem;">ไม่มีรายการแจ้งซ่อมในกลุ่มนี้</p>';
        return;
    }

    container.innerHTML = filtered.map(t => `
        <div class="ticket-card">
            <div class="ticket-header">
                <span class="ticket-title">[${t.id}] ${t.title}</span>
                <span class="badge ${t.status === 'เสร็จแล้ว' ? 'badge-completed' : 'badge-pending'}">${t.status}</span>
            </div>
            <div class="ticket-body">
                <div><strong>ผู้แจ้ง:</strong> ${t.reporter}</div>
                <div><strong>สถานที่/อุปกรณ์:</strong> ${t.location}</div>
                <div><strong>ระดับความด่วน:</strong> <span class="badge badge-urgency-${t.urgency}">${t.urgency}</span></div>
                <div><strong>รายละเอียด:</strong> ${t.description || '-'}</div>
                <div><small style="color:var(--text-muted)">แจ้งเมื่อ: ${t.createdAt}</small></div>
                ${t.image ? `<img src="${t.image}" class="ticket-img" alt="ภาพประกอบ">` : ''}
                ${t.solution ? `<div class="ticket-solution"><strong>การแก้ไข:</strong> ${t.solution}</div>` : ''}
            </div>
            ${t.status === 'รอดำเนินการ' ? `
                <button onclick="openResolveModal('${t.id}', '${t.title}')" class="btn-success btn-sm full-width" style="margin-top:0.5rem;">
                    🛠️ บันทึกการแก้ไข / ปิดงาน
                </button>
            ` : ''}
        </div>
    `).join('');
}

// ================= MODAL RESOLVE TICKET =================
function openResolveModal(id, title) {
    document.getElementById('modalTicketId').value = id;
    document.getElementById('modalTicketTitle').innerText = `รหัสงาน: ${id} - ${title}`;
    document.getElementById('modalSolution').value = '';
    document.getElementById('resolveModal').classList.remove('hidden');
}

function closeResolveModal() {
    document.getElementById('resolveModal').classList.add('hidden');
}

function confirmResolveTicket(event) {
    event.preventDefault();
    const id = document.getElementById('modalTicketId').value;
    const solution = document.getElementById('modalSolution').value.trim();

    let tickets = JSON.parse(localStorage.getItem('it_tickets') || '[]');
    tickets = tickets.map(t => {
        if (t.id === id) {
            return { ...t, status: 'เสร็จแล้ว', solution: solution };
        }
        return t;
    });

    try {
        localStorage.setItem('it_tickets', JSON.stringify(tickets));
        closeResolveModal();
        alert('🎉 ปิดงานแจ้งซ่อมเรียบร้อยแล้ว!');
        renderAdminTickets(currentFilter);
    } catch (e) {
        alert('⚠️ ไม่สามารถบันทึกการปิดงานได้ พื้นที่จัดเก็บเต็ม');
    }
}