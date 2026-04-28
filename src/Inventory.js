import './App.css';
import {useEffect, useState} from 'react';

//function to save changes in editable table

function saveChange(id, current, max, price, supprice, barcode){
  fetch(`${process.env.REACT_APP_FETCH_API}/items/update/${id}`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
        CurrentStock: current,
        MaxStock: max,
        Price: price,
        Supplier_Price: supprice,
        Barcode: barcode
    })
  })
  .then(res => res.json())
  .then(data => {
    console.log(data.message);
    showNotification("Item updated successfully!"); // ✅ set before reload

    setTimeout(() => {
      window.location.reload();
    }, 200);
  })
  .catch(err => console.error("Update failed: " + err));   
}


//function to add a new row to items table

function createNewItem(name, price, supplier, current, max, supprice, barcode){
  fetch(`${process.env.REACT_APP_FETCH_API}/itemsin`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
        Name: name,
        CurrentStock: current,
        MaxStock: max,
        Price: price,
        Supplier: supplier,
        Supplier_Price: supprice,
        Barcode: barcode
    })
  })
  .then(res => res.json())
  .then(data => {
    console.log(data.message);
    showNotification("New Item Created"); // ✅ set before reload

    window.location.reload();
  })
  .catch(err => console.error("Update failed: " + err));
}


//Static Items table component

function Inventorytable(){
    const [items, setItem] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/items`)
  .then(async (res) => {
    const text = await res.text();
    console.log("RAW RESPONSE =>", text);
    return JSON.parse(text);
  })
  .then(data => {
    console.log("Parsed JSON =>", data);
    setItem(data);
  })
  .catch(err => console.error("Error parsing or fetching items:", err));

    },[]);
  
    return(
    <div className="table">
        <table>
          <th>ID</th>
          <th>Name</th>
          <th>Stock</th>
          <th>Supplier</th>
          {
            items.map(item => (
              <tr key={item.ItemID}>
                <td>{item.ItemID}</td>
                <td>{item.ItemName}</td>
                <td>{item.CurrentStock}</td>
                <td>{item.SupplierName}</td>
              </tr>
            ))
          }
        </table>
      </div>);
  
  }

//New Item Creation Component

function NewItem(){
    const[suppliers, setSupplier] = useState([]);
  
    useEffect(() =>{
      fetch(`${process.env.REACT_APP_FETCH_API}/supplier`)
        .then(res => res.json())
        .then(data => setSupplier(data))
        .catch(err => console.log("error fetching suppliers" + err))
    }, []
    );
  
    return(
      <div className='gosling'>
        <h2>Add New Item</h2>
        <div className='newitemform'>
            <div className='formitem'>
              <label htmlFor="newBarcode">Barcode: </label>
              <input id='newBarcode' placeholder='Scan or type barcode'></input>
            </div>
            <div className='formitem'>
              <label for="newName">Name: </label>
              <input id='newName' placeholder='name'></input>
            </div>
            <div className='formitem'>
              <label for="newCurrent">Current Stock: </label>
              <input id='newCurrent' placeholder='current stock'></input>
            </div>
            <div className='formitem'>
              <label for="newMax">Maximum Stock: </label>
              <input id='newMax' placeholder='maximum stock'></input>
            </div>
            <div className='formitem'>
              <label for="newPrice">Price: </label>
              <input id='newPrice' placeholder='price'></input>
            </div>
            <div className='formitem'>
              <label for="newSup">Supplier: </label>
              <input id='newSup' placeholder='supplier price i.e rate/unit after tax'></input>
            </div>
    
            <select id='newSupl'>
              {suppliers.map(supplier => (
                <option key={supplier.SupplierID} value={supplier.SupplierID}>{supplier.Name}</option>
              ))}
            </select>
            <button onClick={() => {
              showNotification('new item created');
              createNewItem(
                document.getElementById('newName').value,
                document.getElementById('newPrice').value,
                document.getElementById('newSupl').value,
                document.getElementById('newCurrent').value,
                document.getElementById('newMax').value,
                document.getElementById('newSup').value,
                document.getElementById('newBarcode').value
              );
              // showNotification('new item created');
            }}>create</button>
        </div>
      </div>
    )
  }

//Editable Items table component

  function EditTable(){
    const [items, setItem] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/items`)
        .then(res => res.json())
        .then(data => setItem(data))
        .catch(err => console.log("error fetching items" + err))
    },[]);
  
    return(
      <div className='EditTable'>
        <table>
          <th>Item ID</th>
          <th>Item Name</th>
          <th>Barcode</th>
          <th>Supplier ID</th>
          <th>Supplier Name</th>
          <th>Current Stock</th>
          <th>Max Stock</th>
          <th>Supplier Price</th>
          <th>Retail Price</th>
          <th>Action</th>
          {
            items.map(item => (
              <tr key={item.ItemID}>
                <td id={`id${item.ItemID}`}>{item.ItemID}</td>
                <td>{item.ItemName}</td>
                <td>
                  <input 
                    id={`Barcode${item.ItemID}`} 
                    type="text" 
                    defaultValue={item.Barcode || ''} 
                  />
                </td>
                <td>{item.SupplierID}</td>
                <td>{item.SupplierName}</td>
                <td><input id = {`CurrentStock${item.ItemID}`} type="text" defaultValue = {item.CurrentStock} /></td>
                <td><input id = {`MaxStock${item.ItemID}`} type="text" defaultValue = {item.MaxStock} /></td>
                <td><input id = {`Supplier_Price${item.ItemID}`} type="text" defaultValue = {item.Supplier_Price} /></td>
                <td><input id = {`Price${item.ItemID}`} type="text" defaultValue = {item.Price} /></td>
                <td><button onClick={() => {
                  showNotification('item modified');

                  saveChange(
                    item.ItemID,
                    document.getElementById(`CurrentStock${item.ItemID}`).value,
                    document.getElementById(`MaxStock${item.ItemID}`).value,
                    document.getElementById(`Price${item.ItemID}`).value,
                    document.getElementById(`Supplier_Price${item.ItemID}`).value,
                    document.getElementById(`Barcode${item.ItemID}`).value
                  );                  
                }}>Save</button></td>
              </tr>
            ))
          }
        </table>
        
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


export {EditTable, NewItem, Inventorytable};