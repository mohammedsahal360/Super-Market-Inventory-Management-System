import './App.css';
import {useEffect, useState} from 'react';

function createNewCustomer(name, address, phone, mailid) {
    fetch(`${process.env.REACT_APP_FETCH_API}/customersin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        Name: name,
        Address: address,
        Phone: phone,
        MailID: mailid,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        console.log(data.message);
        window.location.reload();
      })
      .catch((err) => console.error("Insert failed: " + err));
  }

//funcion to save changes in customer

function saveCustomerChange(id, name, address, phone, mailID){
    fetch(`${process.env.REACT_APP_FETCH_API}/customers/${id}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
          Name: name,
          Address: address,
          Phone: phone,
          MailID: mailID
      })
    })
    .then(res => res.json())
    .then(data => {console.log(data.message);
      window.location.reload();
    })
    .catch(err => console.error("Update failed: " + err));   
  }

  //CUSTOMER TABLE COMPONENT

  function EditCustomerTable(){
    const [items, setItem] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/Customers`)
        .then(res => res.json())
        .then(data => setItem(data))
        .catch(err => console.log("error fetching items" + err))
    },[]);
  
    return(
      <div className='EditTable'>
        <table>
          <th>Customer ID</th>
          <th>Name</th>
          <th>Address</th>
          <th>Phone</th>
          <th>Mail ID</th>
          {
            items.map(item => (
              <tr key={item.CustomerID}>
                <td id={`id${item.CustomerID}`}>{item.CustomerID}</td>
                <td><input id = {`customerName${item.CustomerID}`} type="text" defaultValue = {item.Name} /></td>
                <td><input id = {`customerAddress${item.CustomerID}`} type="text" defaultValue = {item.Address} /></td>
                <td><input id = {`customerPhone${item.CustomerID}`} type="text" defaultValue = {item.Phone} /></td>
                <td><input id = {`customermailID${item.CustomerID}`} type="text" defaultValue = {item.MailID} /></td>
                <td><button onClick={() => {
                  saveCustomerChange(
                    item.CustomerID,
                    document.getElementById(`customerName${item.CustomerID}`).value,
                    document.getElementById(`customerAddress${item.CustomerID}`).value,
                    document.getElementById(`customerPhone${item.CustomerID}`).value,
                    document.getElementById(`customermailID${item.CustomerID}`).value
                  );
                  showNotification('Edited Customer');
                }}>Save</button></td>
              </tr>
            ))
          }
        </table>
        
      </div>
    );
  }

  
  function NewCustomer() {
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [mail, setMail] = useState("");
  
    return (
      <div className="newitemform">
        <h2>create customer</h2>

        <div className='formitem'>
        <label for='customerName'>Name</label>
        <input
          id='customerName'
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        </div>


          <div className='formitem'>
          <label for='customerAddress'>Address</label>
        <textarea
          id='customerAddress'
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
          </div>

          <div className='formitem'>
          <label for='customerPhone'>Phone</label>
        <input
          id='customerPhone'
          type="text"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
          </div>

          <div className='formitem'>
          <label for='customerMail'>Mail</label>
        <input
          id='customerMail'
          type="text"
          placeholder="Mail"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
        />
          </div>
  
        <button
          type="button"
          onClick={() => {
            console.log("Submitting customer:", { name, address, phone, mail });
            createNewCustomer(name, address, phone, mail);
            showNotification('New Customer Added');

          }}
        >
          Create
        </button>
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
  
  export {EditCustomerTable, NewCustomer};