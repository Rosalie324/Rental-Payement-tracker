let calendar = null;
let selectedTenant = null;
let allTenants = [];
let currentFilter = 'all';

// Load tenants on page load
async function loadTenants() {
    const response = await fetch('/api/tenants');
    allTenants = await response.json();
    filterTenants();
}

function filterTenants() {
    currentFilter = document.getElementById('propertyFilter').value;
    let filtered = allTenants;
    
    if (currentFilter !== 'all') {
        filtered = allTenants.filter(t => t.property_type === currentFilter);
    }
    
    displayTenants(filtered);
    updateFilterCounts();
}

function updateFilterCounts() {
    const counts = {
        appartement: allTenants.filter(t => t.property_type === 'appartement').length,
        studio: allTenants.filter(t => t.property_type === 'studio').length,
        bedroom: allTenants.filter(t => t.property_type === 'bedroom').length,
        shop: allTenants.filter(t => t.property_type === 'shop').length,
        kiosque: allTenants.filter(t => t.property_type === 'kiosque').length
    };
    
    const select = document.getElementById('propertyFilter');
    if (select.options[1]) select.options[1].text = `🏢 Appartements (${counts.appartement}/4)`;
    if (select.options[2]) select.options[2].text = `🏠 Studios (${counts.studio}/6)`;
    if (select.options[3]) select.options[3].text = `🛏️ Chambres (${counts.bedroom}/7)`;
    if (select.options[4]) select.options[4].text = `🏪 Shops (${counts.shop}/5)`;
    if (select.options[5]) select.options[5].text = `📰 Kiosque (${counts.kiosque}/1)`;
}

function displayTenants(tenants) {
    const container = document.getElementById('tenants-list');
    container.innerHTML = tenants.map(tenant => {
        const typeIcon = {
            'appartement': '🏢',
            'studio': '🏠',
            'bedroom': '🛏️',
            'shop': '🏪',
            'kiosque': '📰'
        }[tenant.property_type] || '🏠';
        
        return `
        <div class="tenant-card" onclick="selectTenant(${tenant.id}, '${tenant.name}', this)">
            <div class="tenant-info">
                <strong>${typeIcon} ${tenant.name}</strong><br>
                ${tenant.property} (${tenant.property_type})<br>
                Rent: ${tenant.monthly_rent.toLocaleString()} FCFA/month
            </div>
            <button class="delete-tenant-btn" onclick="deleteTenant(event, ${tenant.id})">❌</button>
        </div>
    `}).join('');
}

function selectTenant(id, name, element) {
    selectedTenant = { id, name };
    document.querySelectorAll('.tenant-card').forEach(card => {
        card.classList.remove('selected');
    });
    element.classList.add('selected');
    loadPaymentsForCalendar(id);
}

async function deleteTenant(event, tenantId) {
    event.stopPropagation();
    
    if (confirm('Voulez-vous vraiment supprimer ce locataire ?')) {
        const response = await fetch(`/api/tenants/${tenantId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadTenants();
            
            if (selectedTenant && selectedTenant.id === tenantId) {
                selectedTenant = null;
                if (calendar) calendar.destroy();
                document.getElementById('calendar').innerHTML = '';
            }
        } else {
            alert('Erreur lors de la suppression');
        }
    }
}

async function loadPaymentsForCalendar(tenantId) {
    const response = await fetch(`/api/payments/${tenantId}`);
    const payments = await response.json();
    
    if (calendar) calendar.destroy();
    
    const calendarEl = document.getElementById('calendar');
    calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'dayGridMonth',
        headerToolbar: { left: 'prev,next', center: 'title', right: 'dayGridMonth' },
        dateClick: function(info) {
            showPaymentModal(info.date);
        },
        events: payments.map(p => ({
            title: `${p.amount.toLocaleString()} FCFA`,
            date: p.payment_date,
            color: '#4CAF50'
        }))
    });
    calendar.render();
}

function showPaymentModal(date) {
    if (!selectedTenant) {
        alert('Sélectionnez un locataire d\'abord');
        return;
    }
    
    document.getElementById('modal-details').innerHTML = `
        <p><strong>Locataire:</strong> ${selectedTenant.name}</p>
        <p><strong>Date:</strong> ${date}</p>
    `;
    document.getElementById('paymentModal').style.display = 'block';
    window.selectedPaymentDate = date;
}

async function savePayment() {
    const amount = document.getElementById('payment-amount').value;
    const date = new Date(window.selectedPaymentDate);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    
    await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            tenant_id: selectedTenant.id,
            amount: parseFloat(amount),
            month: month,
            year: year,
            payment_date: window.selectedPaymentDate
        })
    });
    
    closeModal();
    loadPaymentsForCalendar(selectedTenant.id);
    alert('Paiement enregistré !');
}

function showAddTenantForm() {
    document.getElementById('tenantModal').style.display = 'block';
}

async function addTenant() {
    const propertyType = document.getElementById('tenant-type').value;
    const tenant = {
        name: document.getElementById('tenant-name').value,
        property: document.getElementById('tenant-property').value,
        property_type: propertyType,
        monthly_rent: parseFloat(document.getElementById('tenant-rent').value),
        phone: document.getElementById('tenant-phone').value,
        email: document.getElementById('tenant-email').value
    };
    
    await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tenant)
    });
    
    closeTenantModal();
    loadTenants();
}

function closeModal() {
    document.getElementById('paymentModal').style.display = 'none';
    document.getElementById('payment-amount').value = '';
}

function closeTenantModal() {
    document.getElementById('tenantModal').style.display = 'none';
}

// Démarrer l'application
loadTenants();