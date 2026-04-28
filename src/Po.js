import './App.css';
import {useEffect, useState} from 'react';

//Function to generate PDF of PO

function generatePDF(id) {
    fetch(`${process.env.REACT_APP_FETCH_API}/generatePOpdf/${id}`)
      .then(res => res.blob())
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `PO_${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(err => console.error("Error generating PDF: " + err));
  }
  
  //Function to Create PO

  function createPO(supplierId, items) {
    fetch(`${process.env.REACT_APP_FETCH_API}/POin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        SupplierID: supplierId,
        Items: items   // [{ ItemID: 1, Quantity: 5 }]
      })
    })
      .then(res => res.json())
      .then(data => {
        console.log(data.message);
        alert(`PO ${data.PO_ID} created successfully!`);
        window.location.reload();
      })
      .catch(err => console.error("PO creation failed: " + err));
  }

  //New PO Component

  function NewPO({ draftPO, setDraftPO }) {
    const [suppliers, setSuppliers] = useState([]);
    const [items, setItems] = useState([]);
    const [selectedSupplier, setSelectedSupplier] = useState("");
    const [poItems, setPoItems] = useState([]);
    const [selectedItem, setSelectedItem] = useState("");
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/supplier`)
        .then(res => res.json())
        .then(data => setSuppliers(data))
        .catch(err => console.error("Error fetching suppliers:", err));
    }, []);
  
    useEffect(() => {
      if (!selectedSupplier) return;
      fetch(`${process.env.REACT_APP_FETCH_API}/items/supplier/${selectedSupplier}`)
        .then(res => res.json())
        .then(data => {
          setItems(data);
          if (draftPO?.items?.length > 0) {
            setSelectedItem(draftPO.items[0].ItemID);
          } else {
            setSelectedItem("");
          }
        })
        .catch(err => console.error("Error fetching supplier items:", err));
    }, [selectedSupplier, draftPO?.items]);
  
    useEffect(() => {
      if (draftPO?.supplierId) {
        setSelectedSupplier(draftPO.supplierId);
        setPoItems(draftPO.items || []);
        if (draftPO.items?.length > 0) {
          setSelectedItem(draftPO.items[0].ItemID);
        }
      }
    }, [draftPO]);
  
    const addItemToPO = () => {
      const itemId = parseInt(selectedItem);
      const qty = parseInt(document.getElementById("poQty").value);
  
      if (!itemId || !qty) {
        alert("Select item and enter quantity");
        return;
      }
  
      const item = items.find(i => i.ItemID === itemId);
      if (!item) return;
  
      if (poItems.some(i => i.ItemID === item.ItemID)) {
        alert("This item is already added!");
        return;
      }
  
      const newItem = { ItemID: item.ItemID, Quantity: qty, Name: item.Name };
      const updated = [...poItems, newItem];
  
      setPoItems(updated);
      setDraftPO({ supplierId: selectedSupplier, items: updated });
    };
  
    // 🧹 Remove item from PO
    const removeItemFromPO = (itemId) => {
      const updated = poItems.filter(i => i.ItemID !== itemId);
      setPoItems(updated);
      setDraftPO({ supplierId: selectedSupplier, items: updated });
    };
  
    return (
      <div className="newpoform">
        <h2>Create New PO</h2>
  
        <label>Supplier:</label>
        <select
          value={selectedSupplier}
          onChange={e => {
            const newSupplier = e.target.value;
            setSelectedSupplier(newSupplier);
            setPoItems([]);
            setDraftPO({ supplierId: newSupplier, items: [] });
          }}
        >
          <option value="">--Select Supplier--</option>
          {suppliers.map(s => (
            <option key={s.SupplierID} value={s.SupplierID}>
              {s.Name}
            </option>
          ))}
        </select>
  
        {selectedSupplier && (
          <>
            <label>Item:</label>
            <select
              id="poItemSelect"
              value={selectedItem}
              onChange={e => setSelectedItem(e.target.value)}
            >
              <option value="">--Select Item--</option>
              {items.map(i => (
                <option key={i.ItemID} value={i.ItemID}>
                  {i.Name} (Supplier Price: {i.Supplier_Price})
                </option>
              ))}
            </select>
  
            <input id="poQty" type="number" placeholder="Quantity" min="1" />
  
            <button type="button" onClick={addItemToPO}>➕ Add Item</button>
  
            <h3>PO Items</h3>
            {poItems.length === 0 ? (
              <p>No items added yet</p>
            ) : (
              <ul>
                {poItems.map((p, idx) => (
                  <li key={idx}>
                    {p.Name} - Qty: {p.Quantity}{" "}
                    <button
                      type="button"
                      onClick={() => removeItemFromPO(p.ItemID)}
                      style={{ marginLeft: "10px", color: "red", cursor: "pointer" }}
                    >
                      ❌ Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
  
            <button type="button" onClick={() => {
              createPO(selectedSupplier, poItems);
              displayNotification('PO Created');

              }}>
              ✅ Create PO
            </button>
          </>
        )}
      </div>
    );
  }
  
//Component to get existiong PO and Items
  
  function GeneratePO() {
    const [Pos, setPo] = useState([]);  
    const [poItems, setPoItems] = useState([]); 
    const [selectedPO, setSelectedPO] = useState(null);
    const [itemStatus, setItemStatus] = useState({}); 
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/PO`)
        .then(res => res.json())
        .then(data => setPo(data))
        .catch(err => console.log("Error fetching POs: " + err));
    }, []);
  
    const GetPOItems = async (poId) => {
      setSelectedPO(poId);
      setPoItems([]);
      setItemStatus({});
  
      if (poId === selectedPO) {
        setSelectedPO(null);
        return;
      }
  
      try {
        const res = await fetch(`${process.env.REACT_APP_FETCH_API}/PO/${poId}`);
        const data = await res.json();
        setPoItems(data);
  
        const initialStatus = {};
        data.forEach(item => {
          initialStatus[item.ItemID] = item.Confirmed ? "confirmed" : "none";
        });
        setItemStatus(initialStatus);
      } catch (err) {
        console.log("Error fetching PO items: " + err);
      }
    };
  
    const handleYes = (id) => {
      setItemStatus({ ...itemStatus, [id]: "confirming" });
    };
  
    const handleNo = async (id) => {
      setItemStatus({ ...itemStatus, [id]: "none" });
    };

    const handleConfirm = async (id) => {
      await fetch(`${process.env.REACT_APP_FETCH_API}/POItem/${id}/confirm`, { method: "POST" });
      setItemStatus({ ...itemStatus, [id]: "confirmed" });
    };

    const handleCancel = (id) => {
      setItemStatus({ ...itemStatus, [id]: "none" });
    };

    
  
    return (
      <div style={{ padding: "20px" }}>
        <h2>Purchase Orders</h2>
        <table border={1} cellPadding={5} style={{ width: "100%", marginBottom: "20px" }}>
          <thead>
            <tr>
              <th>PO_ID</th>
              <th>SupplierID</th>
              <th>Date</th>
              <th>TotalAmount</th>
              <th>ItemName</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {Pos.map(po => (
              <tr key={`po_${po.PO_ID}`}>
                <td>{po.PO_ID}</td>
                <td>{po.SupplierID}</td>
                <td>{new Date(po.Date).toLocaleDateString()}</td>
                <td>{po.TotalAmount}</td>
                <td>{po.AllItems}</td>
                <td className='actiontd'>
                  <button onClick={() => GetPOItems(po.PO_ID)}>
                    {selectedPO === po.PO_ID ? "Hide Items" : "View Items"}
                  </button>
                  <button onClick={() =>{ 
                    generatePDF(po.PO_ID);
                    displayNotification('Generating PO');

                    }}>
                    create PO
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
  
        {selectedPO && poItems.length > 0 && (
          <div style={{ marginTop: "20px" }}>
            <h3>Items for PO #{selectedPO}</h3>
            <table border={1} cellPadding={5} style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>ItemID</th>
                  <th>ItemName</th>
                  <th>Quantity</th>
                  <th>TotalAmount</th>
                  <th>Confirmation</th>
                </tr>
              </thead>
              <tbody>
                {poItems.map(item => (
                  <tr key={`poItem_${item.ItemID}`}>
                    <td>{item.ItemID}</td>
                    <td>{item.ItemName}</td>
                    <td>{item.Quantity}</td>
                    <td>{item.TotalAmount}</td>
                    <td>
                      {itemStatus[item.ItemID] === "none" && (
                        <>
                          <button onClick={() => {
                            handleYes(item.ItemID);
                          }
                            }>Yes</button>
                          <button onClick={() => {
                            handleNo(item.ItemID)
                            
                            }}>No</button>
                        </>
                      )}
                      {itemStatus[item.ItemID] === "confirming" && (
                        <>
                          <button onClick={() => {
                            handleConfirm(item.ItemID);
                            displayNotification('Confirmed');
                            }}>Confirm</button>
                          <button onClick={() => {
                            handleCancel(item.ItemID);
                            displayNotification('cancelled');
                            }}>Cancel</button>
                        </>
                      )}
                      {itemStatus[item.ItemID] === "confirmed" && (
                        <span>✅ Confirmed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }
  function showNotification(message) {
  // Save message to show after reload
  localStorage.setItem("pendingNotification", message);
}

// Run after reload
window.addEventListener("load", () => {
  const message = localStorage.getItem("pendingNotification");
  if (message) {
    // wait a bit for React to render the <div id="notification">
    setTimeout(() => {
      displayNotification(message);
      localStorage.removeItem("pendingNotification");
    }, 300);
  }
});

function displayNotification(message) {
  const notification = document.getElementById("notification");
  if (!notification) return;

  notification.textContent = message;
  notification.classList.add("show");

  setTimeout(() => {
    notification.classList.remove("show");
  }, 3000);
}

  export {GeneratePO, NewPO};