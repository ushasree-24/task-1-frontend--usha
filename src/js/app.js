/**
 * DecodeLabs B2B Logistics & Automated Inventory System
 * Frontend Controller (Vanilla JavaScript)
 * Fully Interactive CRUD Edition
 */

// Global Application State
const STATE = {
  isMockMode: true, // Defaults to mock, updates to false if API succeeds
  token: null,
  activeRole: 'Tenant_Admin',
  activeTab: 'dashboard',
  tenant: {
    id: 'mock-tenant-id',
    name: 'DecodeLabs Logistics Inc.',
    address: '42 Innovation Way, Tech District',
    phone: '+1 (555) 019-2831',
    industry: 'Logistics & Distribution'
  },
  // In-Memory Database for Mock Fallback Mode
  mockDb: {
    warehouses: [],
    suppliers: [],
    inventory: [],
    purchaseOrders: []
  }
};

// API Endpoint configuration
const API_BASE = 'http://localhost:3000/api/v1';

// Form state trackers
let activeFormType = '';
let activeFormAction = 'add'; // 'add' or 'edit'
let activeFormId = null;

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
  setupMockDatabase();
  
  // Session check
  const isMockMode = localStorage.getItem('b2b_mock_mode') === 'true';
  const token = localStorage.getItem('b2b_token');

  if (isMockMode) {
    STATE.isMockMode = true;
    STATE.token = null;
    STATE.activeRole = localStorage.getItem('b2b_role') || 'Tenant_Admin';
    STATE.tenant = {
      id: 'mock-tenant-id',
      name: localStorage.getItem('b2b_company') || 'DecodeLabs Sandbox LLC',
      address: '42 Innovation Way, Tech District',
      phone: '+1 (555) 019-2831',
      industry: 'Logistics & Distribution'
    };
    
    document.getElementById('tenant-name-display').innerText = STATE.tenant.name;
    document.getElementById('user-name-display').innerText = localStorage.getItem('b2b_username') || 'Sandbox User';
    document.getElementById('user-role-display').innerText = STATE.activeRole;
    document.getElementById('simulated-role-selector').value = STATE.activeRole;
  } else {
    if (!token) {
      window.location.href = '/login.html';
      return;
    }
    
    try {
      const user = JSON.parse(localStorage.getItem('b2b_user'));
      const tenant = JSON.parse(localStorage.getItem('b2b_tenant'));
      
      if (!user || !tenant) {
        throw new Error('Incomplete session storage');
      }

      STATE.isMockMode = false;
      STATE.token = token;
      STATE.activeRole = user.role;
      STATE.tenant = tenant;
      
      document.getElementById('tenant-name-display').innerText = tenant.name;
      document.getElementById('user-name-display').innerText = user.name;
      document.getElementById('user-role-display').innerText = user.role;
      document.getElementById('simulated-role-selector').value = user.role;
    } catch (e) {
      // Corrupted local storage
      localStorage.clear();
      window.location.href = '/login.html';
      return;
    }
  }

  initEventListeners();
  checkBackendConnection();
  switchTab('dashboard');
});

// Seed Initial Mock Database Data
function setupMockDatabase() {
  STATE.mockDb.warehouses = [
    { _id: 'wh-1', name: 'Warehouse Alpha', maxCapacity: 100, location: { city: 'Boston', state: 'MA', address: '100 Terminal St', zipCode: '02129' } },
    { _id: 'wh-2', name: 'Warehouse Beta', maxCapacity: 250, location: { city: 'San Jose', state: 'CA', address: '850 Junction Ave', zipCode: '95131' } }
  ];

  STATE.mockDb.suppliers = [
    { _id: 'sup-1', name: 'Global Supply Corp', contactInfo: { email: 'orders@globalsupply.com', phone: '1-800-555-0144', address: '12 Logistics Pkwy, Chicago, IL' }, metadata: { leadTimeDays: 5, rating: 4.8 } },
    { _id: 'sup-2', name: 'Apex Components', contactInfo: { email: 'sales@apexcomp.com', phone: '1-888-555-9988', address: '45 Silicon Rd, Austin, TX' }, metadata: { leadTimeDays: 7, rating: 4.5 } }
  ];

  STATE.mockDb.inventory = [
    {
      _id: 'inv-1',
      sku: 'SKU-ALPHA-01',
      description: 'High-Strength Steel Connector Brackets',
      currentStock: 80,
      lowStockThreshold: 20,
      unitPrice: 14.50,
      warehouseId: 'wh-1',
      supplierId: 'sup-1'
    },
    {
      _id: 'inv-2',
      sku: 'SKU-BETA-02',
      description: 'Precision Copper Heat Pipe Assemblies',
      currentStock: 12,
      lowStockThreshold: 30,
      unitPrice: 42.00,
      warehouseId: 'wh-2',
      supplierId: 'sup-2'
    }
  ];

  STATE.mockDb.purchaseOrders = [
    {
      _id: 'po-1',
      orderNumber: 'PO-0001',
      supplierId: 'sup-1',
      items: [
        { inventoryItemId: 'inv-1', quantity: 50, unitPrice: 14.50 }
      ],
      totalCost: 725.00,
      status: 'Fulfilled',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    }
  ];
}

// Check if Node/Express server is accessible
async function checkBackendConnection() {
  logToTerminal('Probing connection to Express API...', 'system');
  
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'probe@check.com', password: 'probe' })
    });
    
    // Server is online and responding
    if (STATE.isMockMode) {
      updateBackendStatus(true, 'Simulation Fallback Mode');
      logToTerminal('REST server is online, but running in Offline Mock Sandbox.', 'info');
    } else {
      updateBackendStatus(true, 'Live REST API Mode');
      logToTerminal('RESTful API Connected. Security session is active.', 'success');
      loadAllData();
    }
  } catch (error) {
    updateBackendStatus(false, 'Connection Offline');
    logToTerminal('[WARNING] Express server unreachable. Running in in-memory Mock Sandbox.', 'warn');
    
    if (!STATE.isMockMode) {
      STATE.isMockMode = true;
      loadAllData();
    }
  }
}

// Populate live backend with warehouses and suppliers
async function seedLiveDatabase() {
  logToTerminal('Initializing default live collections (Warehouses & Suppliers)...', 'system');
  try {
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${STATE.token}`
    };

    // 1. Create Warehouses
    for (const wh of STATE.mockDb.warehouses) {
      await fetch(`${API_BASE}/warehouses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: wh.name,
          maxCapacity: wh.maxCapacity,
          location: wh.location
        })
      });
    }

    // 2. Create Suppliers
    for (const sup of STATE.mockDb.suppliers) {
      await fetch(`${API_BASE}/suppliers`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: sup.name,
          contactInfo: sup.contactInfo,
          metadata: sup.metadata
        })
      });
    }

    logToTerminal('Live database seeded with initial structures.', 'success');
  } catch (err) {
    logToTerminal(`Seeding failed: ${err.message}`, 'err');
  }
}

function updateBackendStatus(online, message) {
  const text = document.getElementById('backend-status-text');
  const dot = document.querySelector('.status-indicator-dot');
  text.innerText = message;
  dot.className = online ? 'status-indicator-dot online' : 'status-indicator-dot offline';
}

function logToTerminal(text, type = 'info') {
  const term = document.getElementById('terminal-log-output');
  if (!term) return;

  const line = document.createElement('div');
  line.className = `terminal-line ${type}-line`;
  
  const timestamp = new Date().toISOString().replace('T', ' ').substr(0, 19);
  line.innerText = `[${timestamp}] [${type.toUpperCase()}] ${text}`;
  
  term.appendChild(line);
  term.scrollTop = term.scrollHeight;
}

function initEventListeners() {
  // Mobile nav drawer toggles
  const menuToggle = document.getElementById('menu-toggle');
  const closeSidebar = document.getElementById('close-sidebar');
  const sidebar = document.getElementById('sidebar-drawer');

  menuToggle.addEventListener('click', () => {
    sidebar.classList.add('open');
    logToTerminal('Mobile navigation drawer opened.', 'system');
  });

  closeSidebar.addEventListener('click', () => {
    sidebar.classList.remove('open');
  });

  // Tab switching
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.getAttribute('data-tab');
      switchTab(tab);
      sidebar.classList.remove('open');
    });
  });

  // Role context changes
  const roleSelector = document.getElementById('simulated-role-selector');
  roleSelector.addEventListener('change', (e) => {
    STATE.activeRole = e.target.value;
    document.getElementById('user-role-display').innerText = STATE.activeRole;
    logToTerminal(`Security context swapped to role: ${STATE.activeRole}`, 'warn');
  });

  // Modal Cancel / Close triggers
  document.getElementById('close-modal-btn').addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
  
  // Dynamic form submit
  document.getElementById('dynamic-dashboard-form').addEventListener('submit', handleFormSubmit);

  // Quick action buttons
  document.getElementById('btn-seed-data').addEventListener('click', handleQuickSeed);
  document.getElementById('btn-add-warehouse').addEventListener('click', () => showForm('warehouse', 'add'));
  document.querySelector('.btn-trigger-add-wh').addEventListener('click', () => showForm('warehouse', 'add'));
  document.getElementById('btn-add-item').addEventListener('click', () => showForm('item', 'add'));
  document.querySelector('.btn-trigger-add-item').addEventListener('click', () => showForm('item', 'add'));
  
  // Suppliers click trigger
  document.querySelector('.btn-trigger-add-supplier').addEventListener('click', () => showForm('supplier', 'add'));
  
  // Orders manual PO trigger
  document.querySelector('.btn-trigger-add-order').addEventListener('click', () => showForm('order', 'add'));

  document.getElementById('btn-trigger-cron').addEventListener('click', triggerProcurementCronScan);
  document.getElementById('btn-reset-db').addEventListener('click', wipeDatabaseRecords);
  document.getElementById('clear-terminal').addEventListener('click', () => {
    document.getElementById('terminal-log-output').innerHTML = '';
    logToTerminal('Console logs cleared.', 'system');
  });

  document.getElementById('close-banner-btn').addEventListener('click', () => {
    document.getElementById('notification-banner').classList.add('hidden');
  });

  // Logout button handler
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('b2b_token');
      localStorage.removeItem('b2b_user');
      localStorage.removeItem('b2b_tenant');
      localStorage.removeItem('b2b_mock_mode');
      localStorage.removeItem('b2b_role');
      localStorage.removeItem('b2b_username');
      localStorage.removeItem('b2b_company');
      logToTerminal('Sign Out requested. Clearing local session...', 'warn');
      setTimeout(() => {
        window.location.href = '/login.html';
      }, 500);
    });
  }
}

function switchTab(tabId) {
  STATE.activeTab = tabId;
  
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.getAttribute('data-tab') === tabId);
  });

  document.querySelectorAll('.tab-section').forEach(section => {
    section.classList.toggle('active', section.id === `${tabId}-tab`);
  });

  logToTerminal(`Switched active view to tab: "${tabId}"`, 'system');
  loadAllData();
}

function loadAllData() {
  if (STATE.activeTab === 'dashboard') {
    renderDashboard();
  } else if (STATE.activeTab === 'warehouses') {
    renderWarehousesTab();
  } else if (STATE.activeTab === 'inventory') {
    renderInventoryTab();
  } else if (STATE.activeTab === 'suppliers') {
    renderSuppliersTab();
  } else if (STATE.activeTab === 'orders') {
    renderOrdersTab();
  }
}

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(STATE.token && { 'Authorization': `Bearer ${STATE.token}` })
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...options.headers
    }
  });

  if (response.status === 401 && !STATE.isMockMode) {
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_tenant');
    localStorage.removeItem('b2b_mock_mode');
    window.location.href = '/login.html';
    return;
  }

  if (response.status === 204) {
    return { success: true };
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || 'API request failed');
  }

  return result;
}

function showBannerAlert(message, type = 'warning') {
  const banner = document.getElementById('notification-banner');
  banner.className = `alert-banner ${type}`;
  banner.querySelector('.alert-text').innerText = message;
  banner.classList.remove('hidden');
}

// ----------------------------------------------------
// Tab 1: DASHBOARD TELEMETRY & PIPELINES
// ----------------------------------------------------
async function renderDashboard() {
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/analytics/dashboard');
      updateDashboardUI(res.data);
      return;
    } catch (error) {
      logToTerminal(`Failed to fetch analytics from live API: ${error.message}. Falling back to sandbox...`, 'err');
    }
  }

  // Fallback calculations
  const mockValuation = STATE.mockDb.inventory.reduce((sum, item) => sum + item.currentStock * item.unitPrice, 0);
  const mockTotalStock = STATE.mockDb.inventory.reduce((sum, item) => sum + item.currentStock, 0);
  
  const lowStockList = STATE.mockDb.inventory.filter(item => item.currentStock < item.lowStockThreshold).map(item => {
    const wh = STATE.mockDb.warehouses.find(w => w._id === item.warehouseId);
    const sup = STATE.mockDb.suppliers.find(s => s._id === item.supplierId);
    return {
      sku: item.sku,
      description: item.description,
      currentStock: item.currentStock,
      lowStockThreshold: item.lowStockThreshold,
      unitPrice: item.unitPrice,
      warehouseName: wh ? wh.name : 'Unknown',
      supplierName: sup ? sup.name : 'Unknown'
    };
  });

  const warehouseMetrics = STATE.mockDb.warehouses.map(wh => {
    const whItems = STATE.mockDb.inventory.filter(item => item.warehouseId === wh._id);
    const totalStock = whItems.reduce((sum, i) => sum + i.currentStock, 0);
    const usageIndex = wh.maxCapacity > 0 ? Math.round((totalStock / wh.maxCapacity) * 10000) / 100 : 0;
    
    let status = 'Normal';
    if (usageIndex >= 90) status = 'Critical';
    else if (usageIndex >= 75) status = 'Warning';

    return {
      name: wh.name,
      maxCapacity: wh.maxCapacity,
      totalStock,
      capacityUsageIndex: usageIndex,
      status
    };
  });

  const poSummary = {
    Draft: { count: STATE.mockDb.purchaseOrders.filter(o => o.status === 'Draft').length },
    Sent: { count: STATE.mockDb.purchaseOrders.filter(o => o.status === 'Sent').length },
    Fulfilled: { count: STATE.mockDb.purchaseOrders.filter(o => o.status === 'Fulfilled').length }
  };

  updateDashboardUI({
    financialSummary: {
      totalValuation: Math.round(mockValuation * 100) / 100,
      totalStockCount: mockTotalStock,
      uniqueSkuCount: STATE.mockDb.inventory.length
    },
    warehouseMetrics,
    lowStockItems: lowStockList,
    purchaseOrdersSummary: poSummary
  });
}

function updateDashboardUI(data) {
  document.querySelector('#metric-valuation h3').innerText = `$${Number(data.financialSummary.totalValuation).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
  document.querySelector('#metric-stock h3').innerText = data.financialSummary.totalStockCount;
  document.querySelector('#metric-warnings h3').innerText = data.lowStockItems.length;
  document.querySelector('#metric-warehouses h3').innerText = data.warehouseMetrics.length;

  document.getElementById('low-stock-count-badge').innerText = data.lowStockItems.length;

  const whContainer = document.getElementById('warehouse-usage-container');
  if (data.warehouseMetrics.length === 0) {
    whContainer.innerHTML = `<p class="empty-state">No warehouses defined. Add a warehouse below to begin tracking.</p>`;
  } else {
    whContainer.innerHTML = data.warehouseMetrics.map(wh => {
      let fillClass = wh.status === 'Critical' ? 'fill-critical' : (wh.status === 'Warning' ? 'fill-warning' : 'fill-normal');
      let statusClass = wh.status === 'Critical' ? 'status-tag-critical' : (wh.status === 'Warning' ? 'status-tag-warning' : 'status-tag-normal');

      return `
        <div class="warehouse-progress-item">
          <div class="progress-header">
            <strong>${wh.name}</strong>
            <span class="wh-status-tag ${statusClass}">${wh.status}</span>
            <span class="wh-capacity">${wh.totalStock} / ${wh.maxCapacity} units (${wh.capacityUsageIndex}%)</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill ${fillClass}" style="width: ${Math.min(wh.capacityUsageIndex, 100)}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const tableBody = document.getElementById('low-stock-table-body');
  if (data.lowStockItems.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="empty-table-state">No items are currently below thresholds.</td></tr>`;
  } else {
    tableBody.innerHTML = data.lowStockItems.map(item => `
      <tr>
        <td><span class="sku-badge">${item.sku}</span></td>
        <td>${item.description}</td>
        <td>${item.warehouseName}</td>
        <td class="text-danger font-bold">${item.currentStock} units</td>
        <td>${item.lowStockThreshold} units</td>
        <td>${item.supplierName}</td>
      </tr>
    `).join('');
  }
}

// ----------------------------------------------------
// Tab 2: WAREHOUSES MANAGEMENT (CRUD)
// ----------------------------------------------------
async function renderWarehousesTab() {
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/warehouses');
      displayWarehouses(res.data);
      return;
    } catch (error) {
      logToTerminal(`Failed to load warehouses: ${error.message}`, 'err');
    }
  }

  const list = STATE.mockDb.warehouses.map(w => {
    const whItems = STATE.mockDb.inventory.filter(item => item.warehouseId === w._id);
    const totalStock = whItems.reduce((sum, i) => sum + i.currentStock, 0);
    return { ...w, currentCapacityUsed: totalStock };
  });
  displayWarehouses(list);
}

function displayWarehouses(list) {
  const listBody = document.getElementById('warehouses-list-body');
  if (list.length === 0) {
    listBody.innerHTML = `<tr><td colspan="7" class="empty-table-state">No warehouses found.</td></tr>`;
    return;
  }

  listBody.innerHTML = list.map(wh => {
    const index = wh.maxCapacity > 0 ? Math.round((wh.currentCapacityUsed / wh.maxCapacity) * 10000) / 100 : 0;
    const indexColor = index >= 90 ? 'text-danger' : (index >= 75 ? 'text-warning' : 'text-success');

    return `
      <tr>
        <td><strong>${wh.name}</strong></td>
        <td>${wh.location.city}, ${wh.location.state}</td>
        <td>${wh.location.zipCode}</td>
        <td>${wh.currentCapacityUsed} slots occupied</td>
        <td>${wh.maxCapacity} slots limit</td>
        <td class="${indexColor} font-bold">${index}%</td>
        <td>
          <div class="btn-group">
            <button class="btn btn-secondary-outline btn-sm" onclick="showEditForm('warehouse', '${wh._id}')">Edit</button>
            <button class="btn btn-danger-outline btn-sm" onclick="deleteWarehouse('${wh._id}')">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ----------------------------------------------------
// Tab 3: INVENTORY MASTER LEDGER (CRUD)
// ----------------------------------------------------
async function renderInventoryTab() {
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/inventory');
      displayInventory(res.data);
      return;
    } catch (error) {
      logToTerminal(`Failed to load inventory: ${error.message}`, 'err');
    }
  }

  const enrichedInventory = STATE.mockDb.inventory.map(item => {
    const wh = STATE.mockDb.warehouses.find(w => w._id === item.warehouseId);
    const sup = STATE.mockDb.suppliers.find(s => s._id === item.supplierId);
    return {
      ...item,
      warehouseId: wh || { name: 'Unknown' },
      supplierId: sup || { name: 'Unknown' }
    };
  });
  displayInventory(enrichedInventory);
}

function displayInventory(list) {
  const listBody = document.getElementById('inventory-list-body');
  if (list.length === 0) {
    listBody.innerHTML = `<tr><td colspan="9" class="empty-table-state">No inventory items logged.</td></tr>`;
    return;
  }

  listBody.innerHTML = list.map(item => {
    const isLow = item.currentStock < item.lowStockThreshold;
    const statusText = isLow ? '<span class="wh-status-tag status-tag-critical">Low Stock</span>' : '<span class="wh-status-tag status-tag-normal">Adequate</span>';
    
    return `
      <tr>
        <td><span class="sku-badge">${item.sku}</span></td>
        <td>${item.description}</td>
        <td>${item.warehouseId ? item.warehouseId.name : 'N/A'}</td>
        <td class="${isLow ? 'font-bold text-danger' : ''}">${item.currentStock} units</td>
        <td>${item.lowStockThreshold} units</td>
        <td>$${Number(item.unitPrice).toFixed(2)}</td>
        <td>${item.supplierId ? item.supplierId.name : 'N/A'}</td>
        <td>${statusText}</td>
        <td>
          <div class="btn-group">
            <button class="btn btn-secondary-outline btn-sm" onclick="showEditForm('item', '${item._id}')">Edit</button>
            <button class="btn btn-danger-outline btn-sm" onclick="deleteInventoryItem('${item._id}')">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ----------------------------------------------------
// Tab 4: SUPPLIERS VENDORS LEDGER (CRUD)
// ----------------------------------------------------
async function renderSuppliersTab() {
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/suppliers');
      displaySuppliers(res.data);
      return;
    } catch (error) {
      logToTerminal(`Failed to load suppliers: ${error.message}`, 'err');
    }
  }

  displaySuppliers(STATE.mockDb.suppliers);
}

function displaySuppliers(list) {
  const listBody = document.getElementById('suppliers-list-body');
  if (list.length === 0) {
    listBody.innerHTML = `<tr><td colspan="7" class="empty-table-state">No suppliers registered. Register a supplier.</td></tr>`;
    return;
  }

  listBody.innerHTML = list.map(sup => `
    <tr>
      <td><strong>${sup.name}</strong></td>
      <td>${sup.contactInfo.email}</td>
      <td>${sup.contactInfo.phone}</td>
      <td>${sup.contactInfo.address}</td>
      <td>⭐ ${sup.metadata ? (sup.metadata.rating || '5') : '5'}</td>
      <td>${sup.metadata ? (sup.metadata.leadTimeDays || '7') : '7'} Days</td>
      <td>
        <div class="btn-group">
          <button class="btn btn-secondary-outline btn-sm" onclick="showEditForm('supplier', '${sup._id}')">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteSupplier('${sup._id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ----------------------------------------------------
// Tab 5: PURCHASE ORDERS REGISTRY
// ----------------------------------------------------
async function renderOrdersTab() {
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/purchase-orders');
      displayOrders(res.data);
      return;
    } catch (error) {
      logToTerminal(`Failed to load purchase orders: ${error.message}`, 'err');
    }
  }

  const enrichedOrders = STATE.mockDb.purchaseOrders.map(order => {
    const sup = STATE.mockDb.suppliers.find(s => s._id === order.supplierId);
    return {
      ...order,
      supplierId: sup || { name: 'Unknown' }
    };
  });
  displayOrders(enrichedOrders);
}

function displayOrders(list) {
  const listBody = document.getElementById('orders-list-body');
  if (list.length === 0) {
    listBody.innerHTML = `<tr><td colspan="7" class="empty-table-state">No purchase orders found.</td></tr>`;
    return;
  }

  listBody.innerHTML = list.map(order => {
    const actionBtn = order.status !== 'Fulfilled' 
      ? `<button class="btn btn-accent btn-sm" onclick="fulfillOrder('${order._id}')">Fulfill & Restock</button>`
      : '<span class="text-success font-bold">Closed</span>';

    const itemsCount = order.items ? order.items.reduce((sum, i) => sum + i.quantity, 0) : 0;
    const itemsMapSize = order.items ? order.items.length : 0;

    return `
      <tr>
        <td><strong>${order.orderNumber}</strong></td>
        <td>${order.supplierId ? order.supplierId.name : 'Unknown'}</td>
        <td>${itemsMapSize} SKUs (${itemsCount} units)</td>
        <td>$${Number(order.totalCost).toFixed(2)}</td>
        <td><span class="status-badge ${order.status.toLowerCase()}">${order.status}</span></td>
        <td>${new Date(order.createdAt).toLocaleString()}</td>
        <td>${actionBtn}</td>
      </tr>
    `;
  }).join('');
}

// Fulfill Purchase Order handler
async function fulfillOrder(poId) {
  if (STATE.activeRole === 'Staff') {
    showBannerAlert('Security Violation: Only Tenant Admins or Warehouse Managers can fulfill Purchase Orders.', 'danger');
    logToTerminal('[AUTH ERROR] Fulfill denied: insufficient permissions for role "Staff"', 'err');
    return;
  }

  logToTerminal(`Fulfilling purchase order "${poId}"...`, 'system');

  if (!STATE.isMockMode) {
    try {
      await apiRequest(`/purchase-orders/${poId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Fulfilled' })
      });
      logToTerminal(`Purchase order fulfilled successfully. Restocked inventory.`, 'success');
      loadAllData();
      return;
    } catch (error) {
      logToTerminal(`Fulfillment failed: ${error.message}`, 'err');
      showBannerAlert(error.message, 'danger');
    }
  }

  // Mock implementation
  const order = STATE.mockDb.purchaseOrders.find(o => o._id === poId);
  if (!order) {
    logToTerminal(`Order ${poId} not found in memory database.`, 'err');
    return;
  }

  if (order.status === 'Fulfilled') return;
  order.status = 'Fulfilled';
  
  order.items.forEach(poItem => {
    const item = STATE.mockDb.inventory.find(i => i._id === poItem.inventoryItemId);
    if (item) {
      item.currentStock += poItem.quantity;
      logToTerminal(`Restocked item: ${item.sku} +${poItem.quantity} units.`, 'success');
    }
  });

  logToTerminal(`Order ${order.orderNumber} status updated to "Fulfilled".`, 'success');
  loadAllData();
}

// ----------------------------------------------------
// CRUD DELETE HANDLERS
// ----------------------------------------------------
async function deleteWarehouse(id) {
  if (STATE.activeRole !== 'Tenant_Admin') {
    showBannerAlert('Security Warning: Only Tenant Admin can delete warehouses.', 'danger');
    return;
  }
  if (!confirm('Are you sure you want to delete this warehouse?')) return;

  logToTerminal(`Deleting warehouse "${id}"...`, 'cmd');

  if (!STATE.isMockMode) {
    try {
      await apiRequest(`/warehouses/${id}`, { method: 'DELETE' });
      logToTerminal('Warehouse deleted successfully.', 'success');
      loadAllData();
      return;
    } catch (err) {
      logToTerminal(`Deletion failed: ${err.message}`, 'err');
      showBannerAlert(err.message, 'danger');
      return;
    }
  }

  // Check if warehouse has stock items in memory
  const hasItems = STATE.mockDb.inventory.some(i => i.warehouseId === id);
  if (hasItems) {
    const err = 'Cannot delete a warehouse that contains inventory items.';
    logToTerminal(`[DELETE ERROR] ${err}`, 'err');
    showBannerAlert(err, 'danger');
    return;
  }

  STATE.mockDb.warehouses = STATE.mockDb.warehouses.filter(w => w._id !== id);
  logToTerminal('Warehouse removed from sandbox.', 'success');
  loadAllData();
}

async function deleteInventoryItem(id) {
  if (STATE.activeRole === 'Staff') {
    showBannerAlert('Security Alert: Staff roles cannot delete inventory items.', 'danger');
    return;
  }
  if (!confirm('Are you sure you want to delete this SKU code?')) return;

  logToTerminal(`Deleting inventory item "${id}"...`, 'cmd');

  if (!STATE.isMockMode) {
    try {
      await apiRequest(`/inventory/${id}`, { method: 'DELETE' });
      logToTerminal('Inventory item deleted successfully.', 'success');
      loadAllData();
      return;
    } catch (err) {
      logToTerminal(`Deletion failed: ${err.message}`, 'err');
      showBannerAlert(err.message, 'danger');
      return;
    }
  }

  STATE.mockDb.inventory = STATE.mockDb.inventory.filter(i => i._id !== id);
  logToTerminal('Inventory item removed from sandbox.', 'success');
  loadAllData();
}

async function deleteSupplier(id) {
  if (STATE.activeRole !== 'Tenant_Admin') {
    showBannerAlert('Security Warning: Only Tenant Admins can delete supplier records.', 'danger');
    return;
  }
  if (!confirm('Are you sure you want to delete this supplier?')) return;

  logToTerminal(`Deleting supplier "${id}"...`, 'cmd');

  if (!STATE.isMockMode) {
    try {
      await apiRequest(`/suppliers/${id}`, { method: 'DELETE' });
      logToTerminal('Supplier deleted successfully.', 'success');
      loadAllData();
      return;
    } catch (err) {
      logToTerminal(`Deletion failed: ${err.message}`, 'err');
      showBannerAlert(err.message, 'danger');
      return;
    }
  }

  STATE.mockDb.suppliers = STATE.mockDb.suppliers.filter(s => s._id !== id);
  logToTerminal('Supplier removed from sandbox.', 'success');
  loadAllData();
}

// ----------------------------------------------------
// DYNAMIC FORMS & MODALS (ADD/EDIT BINDINGS)
// ----------------------------------------------------
function showModal(title) {
  document.getElementById('modal-title').innerText = title;
  document.getElementById('form-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('form-modal').classList.add('hidden');
  document.getElementById('dynamic-dashboard-form').reset();
  activeFormType = '';
  activeFormId = null;
  activeFormAction = 'add';
}

async function showForm(type, action, dataId = null) {
  if (STATE.activeRole === 'Staff') {
    showBannerAlert('Security Violation: Staff cannot execute CRUD edits.', 'danger');
    return;
  }

  activeFormType = type;
  activeFormAction = action;
  activeFormId = dataId;

  // Retrieve existing data if in Edit mode
  let editData = null;
  if (action === 'edit' && dataId) {
    if (!STATE.isMockMode) {
      try {
        const res = await apiRequest(`/${type === 'item' ? 'inventory' : type + 's'}/${dataId}`);
        editData = res.data;
      } catch (err) {
        logToTerminal(`Failed to pull item data for edit: ${err.message}`, 'err');
      }
    } else {
      const dbGroup = type === 'item' ? STATE.mockDb.inventory : (type === 'warehouse' ? STATE.mockDb.warehouses : STATE.mockDb.suppliers);
      editData = dbGroup.find(x => x._id === dataId);
    }
  }

  const container = document.getElementById('modal-form-content');
  
  if (type === 'warehouse') {
    showModal(action === 'edit' ? 'Edit Warehouse Settings' : 'Register New Warehouse');
    const loc = editData ? editData.location : { address: '', city: '', state: '', zipCode: '' };
    container.innerHTML = `
      <div class="form-group">
        <label for="wh-name">Warehouse Name</label>
        <input type="text" id="wh-name" required value="${editData ? editData.name : ''}" placeholder="e.g. Warehouse Gamma">
      </div>
      <div class="form-group">
        <label for="wh-capacity">Maximum Storage Capacity</label>
        <input type="number" id="wh-capacity" required min="1" value="${editData ? editData.maxCapacity : ''}" placeholder="e.g. 500">
      </div>
      <div class="form-group">
        <label for="wh-address">Address</label>
        <input type="text" id="wh-address" required value="${loc.address}" placeholder="e.g. 23 Logistics Ave">
      </div>
      <div class="form-group">
        <label for="wh-city">City</label>
        <input type="text" id="wh-city" required value="${loc.city}" placeholder="e.g. New York">
      </div>
      <div class="form-group">
        <label for="wh-state">State</label>
        <input type="text" id="wh-state" required value="${loc.state}" placeholder="e.g. NY">
      </div>
      <div class="form-group">
        <label for="wh-zip">Zip Code</label>
        <input type="text" id="wh-zip" required value="${loc.zipCode}" placeholder="e.g. 10001">
      </div>
    `;
  } else if (type === 'item') {
    showModal(action === 'edit' ? 'Edit Inventory Item' : 'Register Stock SKU Code');
    
    let warehouses = STATE.isMockMode ? STATE.mockDb.warehouses : (await apiRequest('/warehouses')).data;
    let suppliers = STATE.isMockMode ? STATE.mockDb.suppliers : (await apiRequest('/suppliers')).data;

    const whOptions = warehouses.map(w => `<option value="${w._id}" ${editData && String(editData.warehouseId._id || editData.warehouseId) === w._id ? 'selected' : ''}>${w.name} (Cap: ${w.maxCapacity})</option>`).join('');
    const supOptions = suppliers.map(s => `<option value="${s._id}" ${editData && String(editData.supplierId._id || editData.supplierId) === s._id ? 'selected' : ''}>${s.name}</option>`).join('');

    container.innerHTML = `
      <div class="form-group">
        <label for="item-sku">SKU Code (Alphanumeric & Hyphens only)</label>
        <input type="text" id="item-sku" required ${action === 'edit' ? 'disabled' : ''} value="${editData ? editData.sku : ''}" placeholder="e.g. SKU-CHIP-99">
      </div>
      <div class="form-group">
        <label for="item-desc">Item Description</label>
        <input type="text" id="item-desc" required value="${editData ? editData.description : ''}" placeholder="e.g. Embedded Processor Chipsets">
      </div>
      <div class="form-group">
        <label for="item-stock">Initial Stock Quantity</label>
        <input type="number" id="item-stock" required min="0" value="${editData ? editData.currentStock : '0'}">
      </div>
      <div class="form-group">
        <label for="item-threshold">Low Stock Threshold</label>
        <input type="number" id="item-threshold" required min="0" value="${editData ? editData.lowStockThreshold : '10'}">
      </div>
      <div class="form-group">
        <label for="item-price">Unit Price/Valuation ($)</label>
        <input type="number" id="item-price" required min="0" step="0.01" value="${editData ? editData.unitPrice : ''}" placeholder="e.g. 150.00">
      </div>
      <div class="form-group">
        <label for="item-warehouse">Warehouse Allocation</label>
        <select id="item-warehouse" required>${whOptions}</select>
      </div>
      <div class="form-group">
        <label for="item-supplier">Primary Vendor</label>
        <select id="item-supplier" required>${supOptions}</select>
      </div>
    `;
  } else if (type === 'supplier') {
    showModal(action === 'edit' ? 'Edit Supplier details' : 'Register Supplier');
    const contact = editData ? editData.contactInfo : { email: '', phone: '', address: '' };
    const meta = editData ? editData.metadata : { leadTimeDays: 7, rating: 5 };
    container.innerHTML = `
      <div class="form-group">
        <label for="sup-name">Supplier Name</label>
        <input type="text" id="sup-name" required value="${editData ? editData.name : ''}" placeholder="e.g. Vertex Parts Inc">
      </div>
      <div class="form-group">
        <label for="sup-email">Email Address</label>
        <input type="email" id="sup-email" required value="${contact.email}" placeholder="e.g. supply@vertex.com">
      </div>
      <div class="form-group">
        <label for="sup-phone">Phone Number</label>
        <input type="text" id="sup-phone" required value="${contact.phone}" placeholder="e.g. +1-800-555-1212">
      </div>
      <div class="form-group">
        <label for="sup-address">Vendor Address</label>
        <input type="text" id="sup-address" required value="${contact.address}" placeholder="e.g. 500 Industry way, Dallas, TX">
      </div>
      <div class="form-group">
        <label for="sup-rating">Lead Rating (1 - 5 stars)</label>
        <input type="number" id="sup-rating" required min="1" max="5" value="${meta ? (meta.rating || '5') : '5'}">
      </div>
      <div class="form-group">
        <label for="sup-lead">Estimated Lead Time (Days)</label>
        <input type="number" id="sup-lead" required min="1" value="${meta ? (meta.leadTimeDays || '7') : '7'}">
      </div>
    `;
  } else if (type === 'order') {
    showModal('Generate Manual Purchase Order');
    
    let suppliers = STATE.isMockMode ? STATE.mockDb.suppliers : (await apiRequest('/suppliers')).data;
    let inventory = STATE.isMockMode ? STATE.mockDb.inventory : (await apiRequest('/inventory')).data;

    if (suppliers.length === 0 || inventory.length === 0) {
      alert('You must configure active suppliers and items before initiating manual Purchase Orders.');
      closeModal();
      return;
    }

    const supOptions = suppliers.map(s => `<option value="${s._id}">${s.name}</option>`).join('');
    const itemOptions = inventory.map(i => `<option value="${i._id}" data-price="${i.unitPrice}">${i.sku} (${i.description}) - $${i.unitPrice}</option>`).join('');

    container.innerHTML = `
      <div class="form-group">
        <label for="po-supplier">Target Supplier Vendor</label>
        <select id="po-supplier" required>${supOptions}</select>
      </div>
      <hr style="border: 0; border-bottom: 1px solid var(--panel-border); margin: 1.25rem 0;">
      <div class="form-group">
        <label for="po-item">Select Stock Item</label>
        <select id="po-item" required>${itemOptions}</select>
      </div>
      <div class="form-group">
        <label for="po-qty">Order Quantity</label>
        <input type="number" id="po-qty" required min="1" value="10">
      </div>
    `;
  }
}

// Form submit routing handler (handles POST/PUT logic per CRUD state)
async function handleFormSubmit(e) {
  e.preventDefault();
  
  const headers = { 'Content-Type': 'application/json' };
  
  if (activeFormType === 'warehouse') {
    const name = document.getElementById('wh-name').value;
    const maxCapacity = parseInt(document.getElementById('wh-capacity').value);
    const address = document.getElementById('wh-address').value;
    const city = document.getElementById('wh-city').value;
    const state = document.getElementById('wh-state').value;
    const zipCode = document.getElementById('wh-zip').value;

    logToTerminal(`${activeFormAction === 'edit' ? 'Updating' : 'Creating'} warehouse "${name}"...`, 'cmd');

    if (!STATE.isMockMode) {
      try {
        const body = JSON.stringify({
          name,
          maxCapacity,
          location: { address, city, state, zipCode }
        });
        const url = activeFormAction === 'edit' ? `/warehouses/${activeFormId}` : '/warehouses';
        const method = activeFormAction === 'edit' ? 'PUT' : 'POST';

        await apiRequest(url, { method, body });
        logToTerminal(`Warehouse saved on server.`, 'success');
        closeModal();
        loadAllData();
        return;
      } catch (error) {
        logToTerminal(`Operation failed: ${error.message}`, 'err');
        showBannerAlert(error.message, 'danger');
        return;
      }
    }

    // Fallback Mock updates
    if (activeFormAction === 'edit') {
      const wh = STATE.mockDb.warehouses.find(w => w._id === activeFormId);
      if (wh) {
        wh.name = name;
        wh.maxCapacity = maxCapacity;
        wh.location = { address, city, state, zipCode };
        logToTerminal(`Warehouse updated in memory.`, 'success');
      }
    } else {
      STATE.mockDb.warehouses.push({
        _id: `wh-${Date.now()}`,
        name,
        maxCapacity,
        location: { address, city, state, zipCode }
      });
      logToTerminal(`Warehouse registered in memory.`, 'success');
    }
    closeModal();
    loadAllData();

  } else if (activeFormType === 'item') {
    const sku = activeFormAction === 'edit' ? '' : document.getElementById('item-sku').value.trim();
    const description = document.getElementById('item-desc').value;
    const currentStock = parseInt(document.getElementById('item-stock').value);
    const lowStockThreshold = parseInt(document.getElementById('item-threshold').value);
    const unitPrice = parseFloat(document.getElementById('item-price').value);
    const warehouseId = document.getElementById('item-warehouse').value;
    const supplierId = document.getElementById('item-supplier').value;

    if (activeFormAction === 'add' && !/^[a-zA-Z0-9-]+$/.test(sku)) {
      alert('SKU must be alphanumeric with optional hyphens only.');
      return;
    }

    logToTerminal(`${activeFormAction === 'edit' ? 'Updating' : 'Creating'} SKU catalog entry...`, 'cmd');

    if (!STATE.isMockMode) {
      try {
        const body = JSON.stringify({
          ...(activeFormAction === 'add' && { sku }),
          description,
          currentStock,
          lowStockThreshold,
          unitPrice,
          warehouseId,
          supplierId
        });
        const url = activeFormAction === 'edit' ? `/inventory/${activeFormId}` : '/inventory';
        const method = activeFormAction === 'edit' ? 'PUT' : 'POST';

        await apiRequest(url, { method, body });
        logToTerminal(`SKU saved on server.`, 'success');
        closeModal();
        loadAllData();
        return;
      } catch (error) {
        logToTerminal(`Stock catalog failed: ${error.message}`, 'err');
        showBannerAlert(error.message, 'danger');
        return;
      }
    }

    // Fallback Mock checks
    const warehouse = STATE.mockDb.warehouses.find(w => w._id === warehouseId);
    if (!warehouse) return;

    // Capacity checking sum
    const whItems = STATE.mockDb.inventory.filter(i => i.warehouseId === warehouseId && i._id !== activeFormId);
    const occupiedCapacity = whItems.reduce((sum, item) => sum + item.currentStock, 0);

    if (occupiedCapacity + currentStock > warehouse.maxCapacity) {
      const err = `Warehouse capacity exceeded! Total stock in "${warehouse.name}" would reach ${occupiedCapacity + currentStock} vs limit of ${warehouse.maxCapacity}.`;
      logToTerminal(`[CAPACITY EXCEEDED] ${err}`, 'err');
      showBannerAlert(err, 'danger');
      return;
    }

    if (activeFormAction === 'edit') {
      const item = STATE.mockDb.inventory.find(i => i._id === activeFormId);
      if (item) {
        item.description = description;
        item.currentStock = currentStock;
        item.lowStockThreshold = lowStockThreshold;
        item.unitPrice = unitPrice;
        item.warehouseId = warehouseId;
        item.supplierId = supplierId;
        logToTerminal(`SKU details updated.`, 'success');
      }
    } else {
      if (STATE.mockDb.inventory.some(i => i.sku.toLowerCase() === sku.toLowerCase())) {
        showBannerAlert(`Duplicate SKU "${sku}" already logged in the system.`, 'danger');
        return;
      }
      STATE.mockDb.inventory.push({
        _id: `inv-${Date.now()}`,
        sku,
        description,
        currentStock,
        lowStockThreshold,
        unitPrice,
        warehouseId,
        supplierId
      });
      logToTerminal(`SKU cataloged in memory.`, 'success');
    }
    closeModal();
    loadAllData();

  } else if (activeFormType === 'supplier') {
    const name = document.getElementById('sup-name').value;
    const email = document.getElementById('sup-email').value;
    const phone = document.getElementById('sup-phone').value;
    const address = document.getElementById('sup-address').value;
    const rating = parseInt(document.getElementById('sup-rating').value);
    const leadTimeDays = parseInt(document.getElementById('sup-lead').value);

    logToTerminal(`${activeFormAction === 'edit' ? 'Updating' : 'Creating'} supplier record...`, 'cmd');

    if (!STATE.isMockMode) {
      try {
        const body = JSON.stringify({
          name,
          contactInfo: { email, phone, address },
          metadata: { rating, leadTimeDays }
        });
        const url = activeFormAction === 'edit' ? `/suppliers/${activeFormId}` : '/suppliers';
        const method = activeFormAction === 'edit' ? 'PUT' : 'POST';

        await apiRequest(url, { method, body });
        logToTerminal(`Supplier record saved on server.`, 'success');
        closeModal();
        loadAllData();
        return;
      } catch (error) {
        logToTerminal(`Supplier record failed: ${error.message}`, 'err');
        showBannerAlert(error.message, 'danger');
        return;
      }
    }

    // Fallback Mock supplier logic
    if (activeFormAction === 'edit') {
      const sup = STATE.mockDb.suppliers.find(s => s._id === activeFormId);
      if (sup) {
        sup.name = name;
        sup.contactInfo = { email, phone, address };
        sup.metadata = { rating, leadTimeDays };
        logToTerminal(`Supplier details updated.`, 'success');
      }
    } else {
      STATE.mockDb.suppliers.push({
        _id: `sup-${Date.now()}`,
        name,
        contactInfo: { email, phone, address },
        metadata: { rating, leadTimeDays }
      });
      logToTerminal(`Supplier registered in memory.`, 'success');
    }
    closeModal();
    loadAllData();

  } else if (activeFormType === 'order') {
    const supplierId = document.getElementById('po-supplier').value;
    const itemId = document.getElementById('po-item').value;
    const quantity = parseInt(document.getElementById('po-qty').value);

    logToTerminal(`Generating manual Purchase Order draft...`, 'cmd');

    // Find price
    let selectedItem;
    if (!STATE.isMockMode) {
      try {
        const items = (await apiRequest('/inventory')).data;
        selectedItem = items.find(i => i._id === itemId);
      } catch (err) {
        console.log(err);
      }
    } else {
      selectedItem = STATE.mockDb.inventory.find(i => i._id === itemId);
    }

    const price = selectedItem ? selectedItem.unitPrice : 0;

    if (!STATE.isMockMode) {
      try {
        const body = JSON.stringify({
          supplierId,
          items: [{ inventoryItemId: itemId, quantity, unitPrice: price }]
        });
        await apiRequest('/purchase-orders', { method: 'POST', body });
        logToTerminal(`Manual Purchase Order created as Draft.`, 'success');
        closeModal();
        loadAllData();
        return;
      } catch (error) {
        logToTerminal(`Manual PO failed: ${error.message}`, 'err');
        showBannerAlert(error.message, 'danger');
        return;
      }
    }

    // Mock
    const totalCost = quantity * price;
    const orderNumber = `PO-${String(STATE.mockDb.purchaseOrders.length + 1).padStart(4, '0')}`;
    
    STATE.mockDb.purchaseOrders.push({
      _id: `po-${Date.now()}`,
      orderNumber,
      supplierId,
      items: [{ inventoryItemId: itemId, quantity, unitPrice: price }],
      totalCost,
      status: 'Draft',
      createdAt: new Date().toISOString()
    });

    logToTerminal(`Manual Draft PO ${orderNumber} created.`, 'success');
    closeModal();
    loadAllData();
  }
}

// ----------------------------------------------------
// CRON SCAN & DB FLUSH ACTIONS
// ----------------------------------------------------
async function triggerProcurementCronScan() {
  logToTerminal('Triggering automated cron scanner execution pipeline...', 'cmd');
  
  if (!STATE.isMockMode) {
    try {
      const res = await apiRequest('/analytics/trigger-cron-simulation', { method: 'POST' });
      logToTerminal(`Cron scanner executed. Low stock processed: ${res.data.processedCount}. PO Created: ${res.data.ordersCreated}.`, 'success');
      
      if (res.data.ordersCreated > 0) {
        showBannerAlert(`Cron Automation: Dispatched ${res.data.ordersCreated} purchase order drafts to suppliers.`, 'success');
      } else {
        showBannerAlert('Cron Automation: No low-stock items found. No drafts created.', 'success');
      }
      loadAllData();
      return;
    } catch (error) {
      logToTerminal(`Cron simulation failed: ${error.message}`, 'err');
    }
  }

  // Fallback JS simulation
  const lowStock = STATE.mockDb.inventory.filter(item => item.currentStock < item.lowStockThreshold);
  
  if (lowStock.length === 0) {
    logToTerminal('[Mock Cron Engine] Stock levels adequate. No procurement POs needed.', 'success');
    showBannerAlert('Mock Cron: No low stock alerts triggered.', 'success');
    return;
  }

  const groups = {};
  lowStock.forEach(item => {
    if (!groups[item.supplierId]) groups[item.supplierId] = [];
    groups[item.supplierId].push(item);
  });

  let createdCount = 0;

  Object.keys(groups).forEach(supplierId => {
    const items = groups[supplierId];
    const sup = STATE.mockDb.suppliers.find(s => s._id === supplierId);
    
    const poItems = items.map(item => {
      const qty = Math.max(item.lowStockThreshold * 2 - item.currentStock, 10);
      return {
        inventoryItemId: item._id,
        quantity: qty,
        unitPrice: item.unitPrice
      };
    });

    const totalCost = poItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    const poNumber = `PO-${String(STATE.mockDb.purchaseOrders.length + 1).padStart(4, '0')}`;

    STATE.mockDb.purchaseOrders.push({
      _id: `po-${Date.now()}-${Math.random()}`,
      orderNumber: poNumber,
      supplierId,
      items: poItems,
      totalCost,
      status: 'Draft',
      createdAt: new Date().toISOString()
    });
    createdCount++;

    logToTerminal(`[Mock Cron Engine] Auto-created Draft order ${poNumber} for supplier "${sup ? sup.name : 'Unknown'}"`, 'success');
    logToTerminal(`[Mock Email Alert] Outgoing SMTP Alert to: ${sup ? sup.contactInfo.email : 'supplier@email.com'}. Alert details: ${poItems.length} items grouped.`, 'info');
  });

  showBannerAlert(`Mock Cron: Generated ${createdCount} draft Purchase Orders.`, 'success');
  loadAllData();
}

async function handleQuickSeed() {
  if (STATE.activeRole === 'Staff') {
    showBannerAlert('Security Warning: Staff role cannot execute data seeding.', 'danger');
    return;
  }

  logToTerminal('Injecting high-density seed inventory list...', 'cmd');
  
  if (!STATE.isMockMode) {
    try {
      const whRes = await apiRequest('/warehouses');
      const supRes = await apiRequest('/suppliers');

      if (whRes.data.length === 0 || supRes.data.length === 0) {
        throw new Error('Please run npm run seed first to setup suppliers.');
      }

      const whId = whRes.data[0]._id;
      const supId = supRes.data[0]._id;

      await apiRequest('/inventory', {
        method: 'POST',
        body: JSON.stringify({
          sku: 'SKU-SEED-101',
          description: 'Industrial Hydraulic Hoses (Seed)',
          currentStock: 45,
          lowStockThreshold: 15,
          unitPrice: 89.99,
          warehouseId: whId,
          supplierId: supId
        })
      });

      await apiRequest('/inventory', {
        method: 'POST',
        body: JSON.stringify({
          sku: 'SKU-SEED-102',
          description: 'Electric Servomotors 24V (Seed)',
          currentStock: 3,
          lowStockThreshold: 10,
          unitPrice: 249.50,
          warehouseId: whId,
          supplierId: supId
        })
      });

      logToTerminal('Live database populated with seed SKUs.', 'success');
      loadAllData();
      return;
    } catch (err) {
      logToTerminal(`Live seed failed: ${err.message}`, 'err');
      showBannerAlert(err.message, 'danger');
      return;
    }
  }

  // Mock seed
  STATE.mockDb.inventory.push({
    _id: `inv-seed-1`,
    sku: 'SKU-SEED-101',
    description: 'Industrial Hydraulic Hoses (Seed)',
    currentStock: 45,
    lowStockThreshold: 15,
    unitPrice: 89.99,
    warehouseId: 'wh-1',
    supplierId: 'sup-1'
  });

  STATE.mockDb.inventory.push({
    _id: `inv-seed-2`,
    sku: 'SKU-SEED-102',
    description: 'Electric Servomotors 24V (Seed)',
    currentStock: 3,
    lowStockThreshold: 10,
    unitPrice: 249.50,
    warehouseId: 'wh-2',
    supplierId: 'sup-2'
  });

  logToTerminal('Sandbox database seeded.', 'success');
  loadAllData();
}

async function wipeDatabaseRecords() {
  if (STATE.activeRole !== 'Tenant_Admin') {
    showBannerAlert('Wipe database restricted to Tenant Admin.', 'danger');
    return;
  }
  if (!confirm('Irreversible! Wiping all items...')) return;

  logToTerminal('Wiping catalog lists...', 'cmd');

  if (!STATE.isMockMode) {
    try {
      const items = await apiRequest('/inventory');
      for (const item of items.data) {
        await apiRequest(`/inventory/${item._id}`, { method: 'DELETE' });
      }
      logToTerminal('Live Inventory records wiped.', 'success');
      loadAllData();
      return;
    } catch (err) {
      logToTerminal(`Live DB purge failed: ${err.message}`, 'err');
    }
  }

  STATE.mockDb.inventory = [];
  STATE.mockDb.purchaseOrders = [];
  logToTerminal('Sandbox database items cleared.', 'success');
  loadAllData();
}

// Attach CRUD methods to global window namespace for raw HTML onclick triggers
window.showEditForm = (type, id) => showForm(type, 'edit', id);
window.deleteWarehouse = deleteWarehouse;
window.deleteInventoryItem = deleteInventoryItem;
window.deleteSupplier = deleteSupplier;
window.fulfillOrder = fulfillOrder;
