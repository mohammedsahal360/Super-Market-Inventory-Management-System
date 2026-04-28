import './App.css';
import {useEffect, useState} from 'react';
import {
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar
  } from "recharts";

function ProfitTable() {
    const [profits, setProfits] = useState([]);
    const [filter, setFilter] = useState("all");
    const [filtered, setFiltered] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/profit`)
        .then(res => res.json())
        .then(data => {
          setProfits(data);
          setFiltered(data);
        })
        .catch(err => console.error("Error fetching profits:", err));
    }, []);
  
    useEffect(() => {
      if (!profits.length) return;
  
      if (filter === "all") {
        setFiltered(profits);
      }
  
      if (filter === "item") {
        const grouped = {};
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          grouped[p.ItemID] = (grouped[p.ItemID] || 0) + profit;
        });
        setFiltered(
          Object.keys(grouped).map(id => ({
            ItemID: id,
            Profit: grouped[id],
            Type: "Item"
          }))
        );
      }
  
      if (filter === "day") {
        const grouped = {};
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          const d = new Date(p.Date).toLocaleDateString();
          grouped[d] = (grouped[d] || 0) + profit;
        });
        setFiltered(
          Object.keys(grouped).map(d => ({
            Date: d,
            Profit: grouped[d],
            Type: "Day"
          }))
        );
      }
  
      if (filter === "month") {
        const grouped = {};
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          const d = new Date(p.Date);
          const month = `${d.getMonth() + 1}-${d.getFullYear()}`;
          grouped[month] = (grouped[month] || 0) + profit;
        });
        setFiltered(
          Object.keys(grouped).map(m => ({
            Month: m,
            Profit: grouped[m],
            Type: "Month"
          }))
        );
      }
    }, [filter, profits]);
  
    const formatCurrency = num =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
      }).format(num);
  
    return (
      <div style={{ marginBottom: "30px" }}>
        <h3>Profit Table</h3>
        <label>Filter Table: </label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All (Raw)</option>
          <option value="item">Per Item</option>
          <option value="day">Per Day</option>
          <option value="month">Per Month</option>
        </select>
  
        <table border="1" cellPadding="5" style={{ marginTop: "10px", width: "100%" }}>
          <thead>
            <tr>
              {filter === "all" && (
                <>
                  <th>Profit ID</th>
                  <th>Item ID</th>
                  <th>Invoice No</th>
                  <th>Profit</th>
                  <th>Date</th>
                </>
              )}
              {filter === "item" && (
                <>
                  <th>Item ID</th>
                  <th>Total Profit</th>
                </>
              )}
              {filter === "day" && (
                <>
                  <th>Date</th>
                  <th>Total Profit</th>
                </>
              )}
              {filter === "month" && (
                <>
                  <th>Month</th>
                  <th>Total Profit</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {filter === "all" &&
              filtered.map(p => (
                <tr key={p.ProfitID}>
                  <td>{p.ProfitID}</td>
                  <td>{p.ItemID}</td>
                  <td>{p.InvoiceNo}</td>
                  <td>{formatCurrency(parseFloat(p.Profit) || 0)}</td>
                  <td>{new Date(p.Date).toLocaleDateString()}</td>
                </tr>
              ))}
  
            {filter === "item" &&
              filtered.map((p, idx) => (
                <tr key={idx}>
                  <td>{p.ItemID}</td>
                  <td>{formatCurrency(p.Profit)}</td>
                </tr>
              ))}
  
            {filter === "day" &&
              filtered.map((p, idx) => (
                <tr key={idx}>
                  <td>{p.Date}</td>
                  <td>{formatCurrency(p.Profit)}</td>
                </tr>
              ))}
  
            {filter === "month" &&
              filtered.map((p, idx) => (
                <tr key={idx}>
                  <td>{p.Month}</td>
                  <td>{formatCurrency(p.Profit)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );
  }
  
  function ProfitChart() {
    const [profits, setProfits] = useState([]);
    const [filter, setFilter] = useState("item");
    const [chartData, setChartData] = useState([]);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/profit`)
        .then(res => res.json())
        .then(data => setProfits(data))
        .catch(err => console.error("Error fetching profits:", err));
    }, []);
  
    useEffect(() => {
      if (!profits.length) return;
      let grouped = {};
  
      if (filter === "item") {
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          grouped[p.ItemID] = (grouped[p.ItemID] || 0) + profit;
        });
        setChartData(Object.keys(grouped).map(item => ({
          name: "Item " + item,
          Profit: grouped[item]
        })));
      }
  
      if (filter === "day") {
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          const day = new Date(p.Date).toLocaleDateString();
          grouped[day] = (grouped[day] || 0) + profit;
        });
        setChartData(Object.keys(grouped).map(d => ({
          name: d,
          Profit: grouped[d]
        })));
      }
  
      if (filter === "month") {
        profits.forEach(p => {
          const profit = parseFloat(p.Profit) || 0;
          const d = new Date(p.Date);
          const month = `${d.getMonth() + 1}-${d.getFullYear()}`;
          grouped[month] = (grouped[month] || 0) + profit;
        });
        setChartData(Object.keys(grouped).map(m => ({
          name: m,
          Profit: grouped[m]
        })));
      }
    }, [filter, profits]);
  
    return (
      <div>
        <h3>Profit Chart</h3>
        <label>Filter Chart: </label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="item">Per Item</option>
          <option value="day">Per Day</option>
          <option value="month">Per Month</option>
        </select>
  
        <BarChart width={700} height={300} data={chartData} style={{ marginTop: "20px" }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip formatter={val => `₹ ${val.toFixed(2)}`} />
          <Legend />
          <Bar dataKey="Profit" fill="#F75270" />
        </BarChart>
      </div>
    );
  }

  export {ProfitTable, ProfitChart};