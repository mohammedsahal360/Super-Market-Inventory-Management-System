import './App.css';
import {useEffect, useState, useRef} from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';

import io from "socket.io-client";


function generateInvoicePDF(invoiceNo) {
  fetch(`${process.env.REACT_APP_FETCH_API}/generateInvoicepdf/${invoiceNo}`)
    .then(res => res.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice_${invoiceNo}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    })
    .catch(err => console.error("Error generating invoice PDF: " + err));
}


function GenerateInvoice() {
    const [invoices, setInvoices] = useState([]);       // All invoices
    const [invoiceItems, setInvoiceItems] = useState([]); // Items of selected invoice
    const [selectedInvoice, setSelectedInvoice] = useState(null);
  
    // Fetch all invoices
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/invoice`)
        .then(res => res.json())
        .then(data => setInvoices(data))
        .catch(err => console.log("Error fetching invoices: " + err));
    }, []);
  
    // Fetch items for a specific invoice
    const GetInvoiceItems = async (invoiceNo) => {
      if (invoiceNo === selectedInvoice) {
        setSelectedInvoice(null);
        setInvoiceItems([]);
        return;
      }
  
      setInvoiceItems([]);
      setSelectedInvoice(invoiceNo);
  
      try {
        const res = await fetch(`${process.env.REACT_APP_FETCH_API}/invoice/${invoiceNo}`);
        const data = await res.json();
        setInvoiceItems(data);
      } catch (err) {
        console.log("Error fetching invoice items: " + err);
      }
    };
  
    return (
      <div style={{ padding: "20px" }}>
        <h2>Invoices</h2>
        <table border={1} cellPadding={5} style={{ width: "100%", marginBottom: "20px" }}>
          <thead>
            <tr>
              <th>Invoice No</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Taxable Amount</th>
              <th>After Tax Amount</th>
              <th>Items</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={`inv_${inv.InvoiceNo}`}>
                <td>{inv.InvoiceNo}</td>
                <td>{inv.CustomerName} (ID: {inv.CustomerID})</td>
                <td>{new Date(inv.Date).toLocaleDateString()}</td>
                <td>{inv.TaxableAmount}</td>
                <td>{inv.AfterTaxAmount}</td>
                <td>{inv.AllItems}</td>
                <td>
                  <button onClick={() => GetInvoiceItems(inv.InvoiceNo)}>
                    {selectedInvoice === inv.InvoiceNo ? "Hide Items" : "View Items"}
                  </button>
                  <button onClick={() => {generateInvoicePDF(inv.InvoiceNo)}}>
                    Create PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
  
        {selectedInvoice && invoiceItems.length > 0 && (
          <div style={{ marginTop: "20px" }}>
            <h3>Items for Invoice #{selectedInvoice}</h3>
            <table border={1} cellPadding={5} style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>Purchase ID</th>
                  <th>Item ID</th>
                  <th>Item Name</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {invoiceItems.map(item => (
                  <tr key={`invItem_${item.PurchaseID}`}>
                    <td>{item.PurchaseID}</td>
                    <td>{item.ItemID}</td>
                    <td>{item.ItemName}</td>
                    <td>{item.Quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }
  
function NewInvoice() {
    const [customers, setCustomers] = useState([]);
    const [items, setItems] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [invoiceItems, setInvoiceItems] = useState([]);
  
    const [manualBarcode, setManualBarcode] = useState("");
  
    const seenBarcodes = useRef(new Set());
    const audioRef = useRef(null);
  
    // ✅ Play beep when barcode scanned
    const playBeep = () => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(err => console.warn("Beep play error:", err));
      }
    };
  
    const handleBarcodeResult = async (barcode) => {
      if (!barcode) return;
    
      try {
        const res = await fetch(`${process.env.REACT_APP_FETCH_API}/item/barcode/${barcode}`);
        if (!res.ok) {
          alert(`❌ Item not found for barcode: ${barcode}`);
          return;
        }
    
        const item = await res.json();
    
        setInvoiceItems(prev => {
          const existing = prev.find(i => i.ItemID === item.ItemID);
          if (existing) {
            // ✅ If item already exists, just increment quantity
            return prev.map(i =>
              i.ItemID === item.ItemID ? { ...i, Quantity: i.Quantity + 1 } : i
            );
          }
          // 🆕 If it's a new item, add it
          return [...prev, { ItemID: item.ItemID, Quantity: 1, Name: item.Name, Price: item.Price }];
        });
    
        playBeep();
      } catch (err) {
        console.error('Error handling barcode:', err);
      }
    };

    useEffect(() => {
      const socket = io(process.env.REACT_APP_SOCKET_URL, {
        transports: ['websocket', 'polling'],
        timeout: 3000
      });
    
      let fallback = null;
    
      socket.on('connect', () => {
        console.log('🟢 LAN socket connected');
      });
    
      socket.on('connect_error', () => {
        console.log('⚠️ LAN socket not reachable, switching to fallback polling...');
        fallback = setInterval(async () => {
          const res = await fetch(`${process.env.REACT_APP_FETCH_API}/scanner/latest`);
          const data = await res.json();
          if (data.barcode) handleBarcodeResult(data.barcode);
        }, 1500);
      });
    
      socket.on('barcode', (barcode) => handleBarcodeResult(barcode));
    
      return () => {
        socket.disconnect();
        if (fallback) clearInterval(fallback);
      };
    }, []);
    
    

  
    // 📦 Fetch customers
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/customers`)
        .then(res => res.json())
        .then(setCustomers)
        .catch(err => console.error("Error fetching customers:", err));
    }, []);
  
    // 📦 Fetch items
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/items`)
        .then(res => res.json())
        .then(setItems)
        .catch(err => console.error("Error fetching items:", err));
    }, []);
  
    // ✍️ Manual barcode entry handler
    const handleManualSubmit = () => {
      if (!manualBarcode.trim()) return;
      handleBarcodeResult(manualBarcode.trim());
      setManualBarcode("");
    };
  
    const createInvoice = () => {
      if (!selectedCustomer || invoiceItems.length === 0) {
        alert("Select customer and add items");
        return;
      }
  
      fetch(`${process.env.REACT_APP_FETCH_API}/Invoicein`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          CustomerID: selectedCustomer,
          Items: invoiceItems
        })
      })
        .then(res => res.json())
        .then(data => {
          alert(`✅ Invoice ${data.InvoiceNo} created successfully!`);
          window.location.reload();
        })
        .catch(err => console.error("Invoice creation failed:", err));
    };
  
    return (
      <div className="newinvoiceform">
        <h2>Create New Invoice</h2>
  
        {/* 🔊 Hidden audio for beep */}
        <audio ref={audioRef} src="/beep.mp3" preload="auto"></audio>
  
        {/* 👤 Customer Select */}
        <label>Customer:</label>
        <select
          value={selectedCustomer}
          onChange={e => setSelectedCustomer(e.target.value)}
        >
          <option value="">--Select Customer--</option>
          {customers.map(c => (
            <option key={c.CustomerID} value={c.CustomerID}>
              {c.Name}
            </option>
          ))}
        </select>
  
        {/* ✍️ Manual barcode entry */}
        <div style={{ margin: '10px 0' }}>
          <input
            type="text"
            placeholder="Enter barcode manually"
            value={manualBarcode}
            onChange={e => setManualBarcode(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleManualSubmit()}
            style={{ padding: '5px', width: '200px' }}
          />
          <button onClick={handleManualSubmit}>➕ Add</button>
        </div>
  
        {/* 🛍️ Item selector (optional) */}
        <label>Item:</label>
        <select id="invItemSelect">
          {items.map(i => (
            <option key={i.ItemID} value={i.ItemID}>
              {i.ItemName} (₹{i.Price})
            </option>
          ))}
        </select>
        <input id="invQty" type="number" placeholder="Quantity" min="1" />
        <button
          onClick={() => {
            const itemId = parseInt(document.getElementById('invItemSelect').value);
            const qty = parseInt(document.getElementById('invQty').value) || 1;
            const item = items.find(i => i.ItemID === itemId);
            if (!item) return;
            setInvoiceItems(prev => [
              ...prev,
              { ItemID: item.ItemID, Quantity: qty, Name: item.ItemName, Price: item.Price }
            ]);
          }}
        >
          ➕ Add Item
        </button>
  
        {/* 🧾 Items List */}
        <h3>Invoice Items</h3>
        {invoiceItems.length === 0 ? (
          <p>No items added yet</p>
        ) : (
          <ul>
            {invoiceItems.map((i, idx) => (
              <li key={idx}>
                {i.Name} — Qty: {i.Quantity} — ₹{i.Price} each
              </li>
            ))}
          </ul>
        )}
  
        <button onClick={createInvoice}>✅ Create Invoice</button>
      </div>
    );
  }


  export {NewInvoice, GenerateInvoice};