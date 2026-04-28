import './App.css';
import {useState} from 'react';

function createNewSupplier(name, address, phone, mailid) {
    fetch(`${process.env.REACT_APP_FETCH_API}/supplierin`, {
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
  
  function NewSupplier() {
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [mail, setMail] = useState("");
  
    return (
      <div className="newitemform">
        <h2>Add New Supplier</h2>
        <div className='formitem'>
        <label for='supplierName'>Name</label>
        <input
          id='supplierName'
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        </div>

          <div className='formitem'>
          <label for='supplierAddress'>Address</label>
        <textarea
          id='supplierAddress'
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
          </div>

          <div className='formitem'>
          <label for='supplierPhone'>Phone</label>
        <input
          id='supplierPhone'
          type="text"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
          </div>


          <div className='formitem'>
          <label for='supplierMail'>Mail</label>
        <input
          id='supplierMail'
          type="text"
          placeholder="Mail"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
        />
          </div>


  
        <button
          type="button"
          onClick={() => {
            console.log("Submitting supplier:", { name, address, phone, mail });
            createNewSupplier(name, address, phone, mail);
          }}
        >
          Create
        </button>
      </div>
    );
  }

  export default NewSupplier;