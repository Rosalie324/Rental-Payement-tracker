let calendar = null;
let selectedTenant = null;
let allTenants = [];
let currentFilter = 'all';

// Load tenants on page load
async function loadTenants() {
    const response = await fetch('/api/tenants');
    allTenants = await response.json();
    filterTenants();
    await loadStats();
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
    showPaymentHistory(id);
}

async function deleteTenant(event, tenantId) {
    event.stopPropagation();
    
    if (confirm('Voulez-vous vraiment supprimer ce locataire ?')) {
        const response = await fetch(`/api/tenants/${tenantId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadTenants();
            await loadStats();
            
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
        eventClick: function(info) {
            if (confirm(`Voulez-vous annuler ce paiement de ${info.event.title} du ${info.event.start.toLocaleDateString()} ?`)) {
                deletePayment(info.event.id, tenantId);
            }
        },
        datesSet: function(info) {
            const currentDate = info.view.currentStart;
            const month = currentDate.getMonth() + 1;
            const year = currentDate.getFullYear();
            updateStatsForMonth(month, year);
        },
        events: payments.map(p => ({
            id: p.id,
            title: `${p.amount.toLocaleString()} FCFA`,
            date: p.payment_date,
            color: '#4CAF50'
        }))
    });
    calendar.render();
    
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    updateStatsForMonth(currentMonth, currentYear);
}

async function updateStatsForMonth(month, year) {
    const tenantsRes = await fetch('/api/tenants');
    const tenants = await tenantsRes.json();
    
    let paidCount = 0;
    let totalPaidAmount = 0;
    
    for (const tenant of tenants) {
        const paymentsRes = await fetch(`/api/payments/${tenant.id}`);
        const payments = await paymentsRes.json();
        const monthPayment = payments.find(p => p.month === month && p.year === year);
        
        if (monthPayment) {
            paidCount++;
            totalPaidAmount += monthPayment.amount;
        }
    }
    
    const totalRevenue = tenants.reduce((sum, t) => sum + t.monthly_rent, 0);
    const unpaidCount = tenants.length - paidCount;
    const recoveryRate = tenants.length > 0 ? (paidCount / tenants.length * 100).toFixed(1) : 0;
    
    const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
                        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    
    const totalTenantsEl = document.getElementById('totalTenants');
    const totalRevenueEl = document.getElementById('totalMonthlyRevenue');
    const paidThisMonthEl = document.getElementById('paidThisMonth');
    const unpaidThisMonthEl = document.getElementById('unpaidThisMonth');
    const progressPercentEl = document.getElementById('progressPercent');
    const progressFillEl = document.getElementById('progressFill');
    
    if (totalTenantsEl) totalTenantsEl.textContent = tenants.length;
    if (totalRevenueEl) totalRevenueEl.textContent = totalRevenue.toLocaleString();
    if (paidThisMonthEl) paidThisMonthEl.innerHTML = `${paidCount}<span style="font-size: 12px; display: block;">${monthNames[month-1]} ${year}</span>`;
    if (unpaidThisMonthEl) unpaidThisMonthEl.textContent = unpaidCount;
    if (progressPercentEl) progressPercentEl.textContent = `${recoveryRate}%`;
    if (progressFillEl) progressFillEl.style.width = `${recoveryRate}%`;
    
    const progressLabel = document.querySelector('.progress-label span:first-child');
    if (progressLabel) {
        progressLabel.innerHTML = `Taux de recouvrement - ${monthNames[month-1]} ${year}`;
    }
    
    const notificationBanner = document.getElementById('notificationBanner');
    const unpaidCountSpan = document.getElementById('unpaidCount');
    
    if (notificationBanner && unpaidCountSpan) {
        if (unpaidCount > 0) {
            notificationBanner.classList.add('show');
            unpaidCountSpan.innerHTML = `${unpaidCount} pour ${monthNames[month-1]} ${year}`;
        } else {
            notificationBanner.classList.remove('show');
        }
    }
}

async function loadStats() {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    await updateStatsForMonth(currentMonth, currentYear);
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

async function deletePayment(paymentId, tenantId) {
    const response = await fetch(`/api/payments/${paymentId}`, {
        method: 'DELETE'
    });
    
    if (response.ok) {
        alert('✅ Paiement annulé avec succès !');
        loadPaymentsForCalendar(tenantId);
        await loadStats();
    } else {
        alert('❌ Erreur lors de l\'annulation du paiement');
    }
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
    await loadPaymentsForCalendar(selectedTenant.id);
    await updateStatsForMonth(month, year);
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
    await loadStats();
}

function closeModal() {
    document.getElementById('paymentModal').style.display = 'none';
    document.getElementById('payment-amount').value = '';
}

function closeTenantModal() {
    document.getElementById('tenantModal').style.display = 'none';
}

function closeNotification() {
    const banner = document.getElementById('notificationBanner');
    if (banner) banner.classList.remove('show');
}

async function filterUnpaid() {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const tenantsRes = await fetch('/api/tenants');
    const tenants = await tenantsRes.json();
    
    const unpaidTenants = [];
    for (const tenant of tenants) {
        const paymentsRes = await fetch(`/api/payments/${tenant.id}`);
        const payments = await paymentsRes.json();
        const hasPaid = payments.some(p => p.month === currentMonth && p.year === currentYear);
        if (!hasPaid) unpaidTenants.push(tenant);
    }
    
    if (unpaidTenants.length === 0) {
        alert('✅ Tous les locataires ont payé ce mois-ci !');
        loadTenants();
    } else {
        displayTenants(unpaidTenants);
        document.getElementById('propertyFilter').value = 'all';
        alert(`⚠️ ${unpaidTenants.length} locataire(s) n'ont pas encore payé :\n${unpaidTenants.map(t => `- ${t.name} (${t.property})`).join('\n')}`);
    }
}

async function showPaymentHistory(tenantId) {
    const response = await fetch(`/api/payments/${tenantId}`);
    const payments = await response.json();
    
    const historyList = document.getElementById('historyList');
    
    if (!historyList) return;
    
    if (payments.length === 0) {
        historyList.innerHTML = '<div class="no-payment">📭 Aucun paiement enregistré</div>';
    } else {
        payments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));
        historyList.innerHTML = payments.map(p => `
            <div class="history-item paid">
                <span class="date">📅 ${p.payment_date}</span>
                <span class="amount">💰 ${p.amount.toLocaleString()} FCFA</span>
            </div>
        `).join('');
    }
}

async function exportToCSV() {
    const tenantsRes = await fetch('/api/tenants');
    const tenants = await tenantsRes.json();
    
    const separator = ';';
    const headers = ['Nom', 'Propriété', 'Type', 'Loyer Mensuel (FCFA)', 'Téléphone', 'Email'];
    let csvContent = headers.join(separator) + '\n';
    
    for (const tenant of tenants) {
        const rent = tenant.monthly_rent.toString().replace(/,/g, ' ');
        const row = [
            `"${tenant.name}"`,
            `"${tenant.property}"`,
            `"${tenant.property_type}"`,
            rent,
            `"${tenant.phone || ''}"`,
            `"${tenant.email || ''}"`
        ];
        csvContent += row.join(separator) + '\n';
    }
    
    const totalRevenue = tenants.reduce((sum, t) => sum + t.monthly_rent, 0);
    csvContent += '\n';
    csvContent += `"RÉSUMÉ"${separator}\n`;
    csvContent += `"Total Locataires"${separator}"${tenants.length}"\n`;
    csvContent += `"Revenus Mensuels Totaux"${separator}"${totalRevenue.toLocaleString()} FCFA"\n`;
    csvContent += `"Date d\'export"${separator}"${new Date().toLocaleString()}"\n`;
    
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', `locataires_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    alert(`Export terminé ! ${tenants.length} locataires exportés.`);
}

async function showGlobalHistory() {
    const modal = document.getElementById('historyModal');
    if (!modal) return;
    
    modal.style.display = 'block';
    
    const tenantsRes = await fetch('/api/tenants');
    const tenants = await tenantsRes.json();
    
    let allPayments = [];
    for (const tenant of tenants) {
        const paymentsRes = await fetch(`/api/payments/${tenant.id}`);
        const payments = await paymentsRes.json();
        for (const payment of payments) {
            allPayments.push({
                tenantName: tenant.name,
                tenantProperty: tenant.property,
                amount: payment.amount,
                date: payment.payment_date
            });
        }
    }
    
    allPayments.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const container = document.getElementById('globalHistoryList');
    
    if (allPayments.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 20px;">📭 Aucun paiement enregistré</div>';
    } else {
        container.innerHTML = `
            <table class="payment-table">
                <thead>
                    <tr><th>Date</th><th>Locataire</th><th>Propriété</th><th>Montant</th></tr>
                </thead>
                <tbody>
                    ${allPayments.map(p => `<tr><td>${p.date}</td><td>${p.tenantName}</td><td>${p.tenantProperty}</td><td>${p.amount.toLocaleString()} FCFA</td></tr>`).join('')}
                </tbody>
                <tfoot>
                    <tr><td colspan="3">Total encaissé :</td><td>${allPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()} FCFA</td></tr>
                </tfoot>
            </table>
        `;
    }
}

function closeHistoryModal() {
    const modal = document.getElementById('historyModal');
    if (modal) modal.style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('historyModal');
    if (event.target === modal) {
        closeHistoryModal();
    }
}

async function cancelLastPayment() {
    if (!selectedTenant) {
        alert('Sélectionnez d\'abord un locataire');
        return;
    }
    
    const response = await fetch(`/api/payments/${selectedTenant.id}`);
    const payments = await response.json();
    
    if (payments.length === 0) {
        alert('Aucun paiement à annuler pour ce locataire');
        return;
    }
    
    const lastPayment = payments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date))[0];
    
    if (confirm(`Annuler le paiement de ${lastPayment.amount.toLocaleString()} FCFA du ${lastPayment.payment_date} ?`)) {
        const deleteRes = await fetch(`/api/payments/${lastPayment.id}`, {
            method: 'DELETE'
        });
        
        if (deleteRes.ok) {
            alert('✅ Dernier paiement annulé !');
            loadPaymentsForCalendar(selectedTenant.id);
            await loadStats();
        } else {
            alert('❌ Erreur lors de l\'annulation');
        }
    }
}

// Afficher la modale d'export
function showExportOptions() {
    document.getElementById('exportModal').style.display = 'block';
    
    // Mettre à jour l'année par défaut
    const currentYear = new Date().getFullYear();
    document.getElementById('exportYear').value = currentYear;
    document.getElementById('exportYearOnly').value = currentYear;
    
    // Gérer l'affichage des sélecteurs
    const radios = document.getElementsByName('exportType');
    radios.forEach(radio => {
        radio.onchange = function() {
            const monthSelector = document.getElementById('monthSelector');
            const yearSelector = document.getElementById('yearSelector');
            if (this.value === 'month') {
                monthSelector.style.display = 'block';
                yearSelector.style.display = 'none';
            } else {
                monthSelector.style.display = 'none';
                yearSelector.style.display = 'block';
            }
        };
    });
}

// Fermer la modale d'export
function closeExportModal() {
    document.getElementById('exportModal').style.display = 'none';
}

// Exporter l'historique des paiements
async function exportPaymentHistory() {
    const exportType = document.querySelector('input[name="exportType"]:checked').value;
    
    const tenantsRes = await fetch('/api/tenants');
    const tenants = await tenantsRes.json();
    
    let allPayments = [];
    for (const tenant of tenants) {
        const paymentsRes = await fetch(`/api/payments/${tenant.id}`);
        const payments = await paymentsRes.json();
        for (const payment of payments) {
            const paymentDate = new Date(payment.payment_date);
            allPayments.push({
                tenantName: tenant.name,
                tenantProperty: tenant.property,
                tenantType: tenant.property_type,
                monthlyRent: tenant.monthly_rent,
                amount: payment.amount,
                date: payment.payment_date,
                month: paymentDate.getMonth() + 1,
                year: paymentDate.getFullYear()
            });
        }
    }
    
    // Filtrer selon le choix
    let filteredPayments = [];
    let title = '';
    
    if (exportType === 'month') {
        const month = parseInt(document.getElementById('exportMonth').value);
        const year = parseInt(document.getElementById('exportYear').value);
        filteredPayments = allPayments.filter(p => p.month === month && p.year === year);
        const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
                            'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
        title = `Paiements - ${monthNames[month-1]} ${year}`;
    } else {
        const year = parseInt(document.getElementById('exportYearOnly').value);
        filteredPayments = allPayments.filter(p => p.year === year);
        title = `Paiements - Année ${year}`;
    }
    
    if (filteredPayments.length === 0) {
        alert('Aucun paiement trouvé pour cette période');
        closeExportModal();
        return;
    }
    
    // Créer le CSV
    const separator = ';';
    const headers = ['Date', 'Locataire', 'Propriété', 'Type', 'Montant (FCFA)', 'Loyer Mensuel (FCFA)'];
    let csvContent = headers.join(separator) + '\n';
    
    for (const payment of filteredPayments) {
        const row = [
            `"${payment.date}"`,
            `"${payment.tenantName}"`,
            `"${payment.tenantProperty}"`,
            `"${payment.tenantType}"`,
            payment.amount,
            payment.monthlyRent
        ];
        csvContent += row.join(separator) + '\n';
    }
    
    // Ajouter un résumé
    const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
    csvContent += '\n';
    csvContent += `"RÉSUMÉ"${separator}\n`;
    csvContent += `"Nombre de paiements"${separator}"${filteredPayments.length}"\n`;
    csvContent += `"Total encaissé"${separator}"${totalAmount.toLocaleString()} FCFA"\n`;
    csvContent += `"Date d\'export"${separator}"${new Date().toLocaleString()}"\n`;
    
    // Télécharger
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', `paiements_${title.replace(/ /g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    alert(`Export terminé ! ${filteredPayments.length} paiements exportés.`);
    closeExportModal();
}

// Démarrer l'application
loadTenants();