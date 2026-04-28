import './App.css';
import {useEffect, useState} from 'react';

function GenerateAlert({ setDraftPO, setActiveSection }) {
    const [alerts, setAlert] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/alerts`)
        .then(res => res.json())
        .then(data => setAlert(data))
        .catch(err => console.log("error in alerts" + err));
    }, []);
  
    const handleGeneratePO = (alr) => {
      const shortage = alr.MaxStock - alr.CurrentStock;
      setDraftPO({
        supplierId: alr.SupplierID,
        items: [{ ItemID: alr.ItemID, Quantity: shortage, Name: alr.Name }]
      });
      setActiveSection('po');
    };
  
    return (
      <div className="AlertTable">
        <table>
          <thead>
            <tr>
              <th>Item ID</th>
              <th>Item Name</th>
              <th>Current Stock</th>
              <th>Generate Purchase Order</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map(alr => (
              <tr key={alr.ItemID}>
                <td>{alr.ItemID}</td>
                <td>{alr.Name}</td>
                <td>{alr.CurrentStock}</td>
                <td>
                  <button onClick={() => handleGeneratePO(alr)}>
                    Generate PO
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  
  export default GenerateAlert;