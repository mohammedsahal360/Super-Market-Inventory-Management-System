// src/App.js
import './App.css';
import React, { useState } from 'react';
import { Home, Package, ShoppingCart, Users, User, FileText, BarChart3 } from "lucide-react";


// import everything as namespaces so we can support either named or default exports
import * as EditableCustomerNS from './EditableCustomer';
import * as InventoryNS from './Inventory';
import * as PoNS from './Po';
import NewSupplierDefault from './Supplier';
import * as AlertsNS from './Alerts';
import * as InvoiceNS from './Invoice';
import * as ProfitsNS from './Profits';
import StockProgressDefault from './Stockchart';

// Helper: pick a component from different possible export names or return a fallback
function pick(compNamespace, ...names) {
  for (const n of names) {
    if (compNamespace && compNamespace[n]) return compNamespace[n];
  }
  // also accept default export
  if (compNamespace && compNamespace.default) return compNamespace.default;
  return null;
}

function missingComponent(name) {
  return function Missing() {
    console.warn(`Component "${name}" is missing or not exported correctly.`);
    return (
      <div style={{ padding: 12, border: '1px dashed #d00', color: '#900' }}>
        Missing component: <strong>{name}</strong>
        <div style={{ fontSize: 12, color: '#666' }}>
          Check import/export (named vs default) and file path.
        </div>
      </div>
    );
  };
}

// Resolve components (try multiple likely export names)
const EditCustomerTable = pick(EditableCustomerNS, 'EditCustomerTable', 'EditCustomers', 'EditCustomer') || missingComponent('EditCustomerTable');
const NewCustomer = pick(EditableCustomerNS, 'NewCustomer') || missingComponent('NewCustomer');

const Inventorytable = pick(InventoryNS, 'Inventorytable', 'InventoryTable', 'Inventory') || missingComponent('Inventorytable');
const EditTable = pick(InventoryNS, 'EditTable') || missingComponent('EditTable');
const NewItem = pick(InventoryNS, 'NewItem') || missingComponent('NewItem');

const GeneratePO = pick(PoNS, 'GeneratePO') || missingComponent('GeneratePO');
const NewPO = pick(PoNS, 'NewPO') || missingComponent('NewPO');

const NewSupplier = NewSupplierDefault || missingComponent('NewSupplier');

const GenerateAlert = pick(AlertsNS, 'GenerateAlert') || missingComponent('GenerateAlert');

const GenerateInvoice = pick(InvoiceNS, 'GenerateInvoice') || missingComponent('GenerateInvoice');
const NewInvoice = pick(InvoiceNS, 'NewInvoice') || missingComponent('NewInvoice');

const ProfitTable = pick(ProfitsNS, 'ProfitTable') || missingComponent('ProfitTable');
const ProfitChart = pick(ProfitsNS, 'ProfitChart') || missingComponent('ProfitChart');

const StockProgress = StockProgressDefault || missingComponent('StockProgress');

export default function MainApp({ user, onLogout }) {
  const [activeSection, setActiveSection] = useState(() => {
    // 👇 load from localStorage on page load, fallback to dashboard
    return localStorage.getItem('activeSection') || 'dashboard';
  });

  const [draftPO, setDraftPO] = useState({ supplierId: '', items: [] });

  // 📝 save to localStorage whenever activeSection changes
  React.useEffect(() => {
    localStorage.setItem('activeSection', activeSection);
  }, [activeSection]);

  return (
    <div className="App" style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} user ={user} onLogout={onLogout} />
      <main className="main-content" style={{ flex: 1, padding: 16 }}>
        <Interface
          activeSection={activeSection}
          draftPO={draftPO}
          setDraftPO={setDraftPO}
          setActiveSection={setActiveSection}
          user={user}
        />
      </main>
    </div>
  );
}
// firebase enthina?
//google auth


function Sidebar({ activeSection, setActiveSection, user, onLogout }) {
  const btn = (key, label, Icon) => (
    <button
      key={key}
      type="button"
      className={activeSection === key ? 'nav-btn active' : 'nav-btn'}
      onClick={() => setActiveSection(key)}
    >
      <Icon className="nav-icon" />
      <span>{label}</span>
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <img
          src="/2.svg"
          alt="Supermarket Logo"
          className="logo-img"
        />
      </div>
      {btn('dashboard', 'Dashboard', Home)}
      {btn('inventory', 'Inventory', Package)}
      {btn('po', 'Purchase Orders', ShoppingCart)}
      {btn('suppliers', 'Suppliers', Users)}
      {btn('customers', 'Customers', User)}
      {btn('invoices', 'Invoices', FileText)}
      {btn('profits', 'Profits', BarChart3)}
      <div className='bottomside'>
          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
      </div>
    </aside>
  );
}


function Interface({ activeSection, draftPO, setDraftPO, setActiveSection, user }) {

  const [isContainerOpen, setContainerState] = useState(false);
  // const [isCustomerOpen, setCustomerState] = useState(false);
  const [isInvoiceOpen, setInvoiceState] = useState(false);
  // render per activeSection
  switch (activeSection) {
    case 'dashboard':
      return (
        <div className="interface">
          <Box addClass='welcomebox'><div className='welcomebox'><h2>Welcome {user.displayName}</h2>
          <img src={user.photoURL} alt='profilepic'></img>
          </div></Box>
          <Dashboard setDraftPO={setDraftPO} setActiveSection={setActiveSection} />

        </div>
      );

    case 'inventory':

      return (
        <div className="interface inven">
          <Box addClass="edititembox"><EditTable /></Box>
          <button className={`interfacebutton ${isContainerOpen? "hide":"show"}`} 
          onClick={() => {
            setContainerState(true);
            displayNotification("New item form opened!");
          }}
          > Add New Item -&gt;</button>
          <Box id="newitem" addClass={`newitembox ${isContainerOpen? "show":"hide"}`} style={{ gridColumn: '1 / -1' }}><NewItem /></Box>
          <div id="notification" className="notification"></div>

        </div>

      );

    case 'po':
      return (
        <div className="interface" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Box addClass="generatepobox"><GeneratePO /></Box>
          <Box addClass="newpobox"><NewPO draftPO={draftPO} setDraftPO={setDraftPO} /></Box>
        </div>
      );

    case 'suppliers':
      return (
        <div className="interface">
          <Box addClass="supplierbox"><NewSupplier /></Box>
        </div>
      );

    case 'customers':
      return (
        <div className="interface">
          <Box addClass="editcustomerbox"><EditCustomerTable /></Box>
          <Box addClass="newcustomerbox"><NewCustomer /></Box>
            <div id="notification" className="notification"></div>

        </div>
      );

    case 'invoices':
      return (
        <div className="interface">
          <Box addClass="generateinvoicebox"><GenerateInvoice /></Box>
          <button 
          onClick={() => {
            displayNotification("New Invoice form opened!");
            setInvoiceState(true);
            }}> New Invoice -&gt;</button>
          <Box addClass={`newinvoicebox ${isInvoiceOpen? 'show':'hide'}`}><NewInvoice /></Box>
          <div id="notification" className="notification"></div>

        </div>
      );

    case 'profits':
      return (
        <div className="interface" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Box addClass="profittablebox"><ProfitTable /></Box>
          <Box addClass="profitchartbox"><ProfitChart /></Box>
        </div>
      );

    default:
      return (
        <div className="interface">
          <Dashboard setDraftPO={setDraftPO} />
        </div>
      );
  }
}

function Box({ addClass = '', children }) {
  return (
    <section className={`box ${addClass}`}>
      {children}
    </section>
  );
}

function Dashboard({ setDraftPO, setActiveSection }) {
  return (
    <div className="dashboardcomponent">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Box addClass="profitgraphbox"><ProfitChart /></Box>
        <Box addClass="alertsbox"><GenerateAlert setDraftPO={setDraftPO} setActiveSection={setActiveSection} /></Box>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Box addClass="stockpercentagebox"><StockProgress /></Box>
        <Box addClass="inventorytblbox"><Inventorytable /></Box>
      </div>
    </div>
  );
}



function displayNotification(message) {
  const notification = document.getElementById("notification");
  if (!notification) return;

  notification.textContent = message;
  notification.classList.add("show");

  setTimeout(() => {
    notification.classList.remove("show");
  }, 3000);
}


