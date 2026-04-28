import './App.css';
import {useEffect, useState} from 'react';
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

function StockProgress() {
    const [percent, setPercent] = useState(0);
  
    useEffect(() => {
      fetch(`${process.env.REACT_APP_FETCH_API}/totalstockdetails`)
        .then(res => res.json())
        .then(data => {
          const { totalCurrent, totalMax } = data;
          if (totalMax > 0) {
            const percentage = (totalCurrent / totalMax) * 100;
            setPercent(percentage);
          }
        })
        .catch(err => console.error("Error fetching stock details:", err));
    }, []);
  
    return (
      <div style={{ width: 200, margin: "20px auto" }}>
        <h3>Total Stock</h3>
        <CircularProgressbar
          value={percent}
          text={`${percent.toFixed(1)}%`}
          strokeWidth={15} 
          styles={buildStyles({
            textColor: "#000",
            pathColor: percent > 50 ? "green" : "red",
            trailColor: "#d6d6d6",
            strokeLinecap: "butt",
          })}
        />
      </div>
    );
  }

  export default StockProgress;