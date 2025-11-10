// script.js
const API_BASE = '/api';
let currentUser = null;
let lostItems = [];
let foundItems = [];

// DOM Elements
const loginModal = document.getElementById('loginModal');
const authForm = document.getElementById('authForm');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const getStartedBtn = document.getElementById('getStartedBtn');
const postForm = document.getElementById('postForm');
const dashboard = document.getElementById('dashboard');
const userNameEl = document.getElementById('userName');
const lostList = document.getElementById('lostList');
const foundList = document.getElementById('foundList');
const lostSearch = document.getElementById('lostSearch');
const foundSearch = document.getElementById('foundSearch');
const itemModal = document.getElementById('itemModal');
const contactBtn = document.getElementById('contactBtn');
const registerBtn = document.getElementById('registerBtn');

// Event Listeners
loginBtn.addEventListener('click', () => loginModal.style.display = 'block');
getStartedBtn.addEventListener('click', () => loginModal.style.display = 'block');
logoutBtn.addEventListener('click', logout);
document.querySelectorAll('.close').forEach(close => close.addEventListener('click', () => {
    loginModal.style.display = 'none';
    itemModal.style.display = 'none';
}));
window.addEventListener('click', (e) => {
    if (e.target === loginModal) loginModal.style.display = 'none';
    if (e.target === itemModal) itemModal.style.display = 'none';
});

authForm.addEventListener('submit', handleAuth);
registerBtn.addEventListener('click', () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    register(email, password);
});
postForm.addEventListener('submit', handlePost);
lostSearch.addEventListener('input', filterItems);
foundSearch.addEventListener('input', filterItems);
contactBtn.addEventListener('click', sendMessage);

// Functions
async function handleAuth(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
        currentUser = data.user;
        updateUI();
        loadItems();
        loginModal.style.display = 'none';
    } else {
        document.getElementById('authMessage').textContent = data.error;
    }
}

async function register(email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
        alert('Registered! Please login.');
    } else {
        document.getElementById('authMessage').textContent = data.error;
    }
}

function updateUI() {
    if (currentUser) {
        loginBtn.classList.add('hidden');
        logoutBtn.classList.remove('hidden');
        dashboard.classList.remove('hidden');
        userNameEl.textContent = currentUser.email.split('@')[0];
    } else {
        loginBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
        dashboard.classList.add('hidden');
    }
}

async function logout() {
    currentUser = null;
    updateUI();
    lostItems = []; foundItems = [];
    renderItems();
}

async function loadItems() {
    const [lostRes, foundRes] = await Promise.all([
        fetch(`${API_BASE}/items?type=lost`),
        fetch(`${API_BASE}/items?type=found`)
    ]);
    lostItems = await lostRes.json();
    foundItems = await foundRes.json();
    renderItems();
}

function renderItems() {
    renderList(lostItems, lostList, 'lost');
    renderList(foundItems, foundList, 'found');
}

function renderList(items, container, type) {
    container.innerHTML = items.map(item => `
        <li class="item-card" onclick="openItemModal(${item._id}, '${type}')">
            <img src="${item.image || '/placeholder.jpg'}" alt="${item.title}" class="item-image">
            <div class="item-content">
                <h3 class="item-title">${item.title}</h3>
                <p class="item-desc">${item.description.substring(0, 100)}...</p>
                <p class="item-date">${new Date(item.date).toLocaleDateString()}</p>
            </div>
        </li>
    `).join('');
}

function filterItems(e) {
    const query = e.target.value.toLowerCase();
    const list = e.target.id === 'lostSearch' ? lostItems : foundItems;
    const filtered = list.filter(item => 
        item.title.toLowerCase().includes(query) || 
        item.description.toLowerCase().includes(query)
    );
    const container = e.target.id === 'lostSearch' ? lostList : foundList;
    renderFiltered(filtered, container);
}

function renderFiltered(items, container) {
    container.innerHTML = items.map(item => `
        <li class="item-card" onclick="openItemModal(${item._id}, '${e.target.id === 'lostSearch' ? 'lost' : 'found'}')">
            <!-- same as renderList -->
        </li>
    `).join(''); // Simplified; expand as needed
}

async function handlePost(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('type', document.getElementById('itemType').value);
    formData.append('title', document.getElementById('title').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('date', document.getElementById('date').value);
    formData.append('image', document.getElementById('image').files[0]);
    formData.append('userId', currentUser.id);

    const res = await fetch(`${API_BASE}/items`, {
        method: 'POST',
        body: formData
    });
    if (res.ok) {
        alert('Item posted!');
        postForm.reset();
        loadItems();
    } else {
        alert('Error posting item.');
    }
}

async function openItemModal(id, type) {
    const items = type === 'lost' ? lostItems : foundItems;
    const item = items.find(i => i._id === id);
    if (!item) return;

    document.getElementById('modalImage').src = item.image || '/placeholder.jpg';
    document.getElementById('modalTitle').textContent = item.title;
    document.getElementById('modalDescription').textContent = item.description;
    document.getElementById('modalDate').textContent = `Date: ${new Date(item.date).toLocaleDateString()}`;
    document.getElementById('modalEmail').textContent = item.userEmail;
    itemModal.style.display = 'block';
    contactBtn.onclick = () => sendMessage(item.userEmail);
}

async function sendMessage(email) {
    const subject = `Regarding ${document.getElementById('modalTitle').textContent}`;
    const body = `Hi, I am interested in your ${document.getElementById('modalTitle').textContent}. Please contact me at ${currentUser.email}.`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Init
updateUI();
if (currentUser) loadItems();