let mysql = require('mysql2/promise');
const PDFDocument = require("pdfkit");
const fetch = (...args) => import("node-fetch").then(({default: fetch}) => fetch(...args));
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io'); 

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.use((req, res, next) => {
  console.log('🔥 Request:', req.method, req.url);
  next();
});

const server = http.createServer(app);   // 👈 Create HTTP server from Express

const io = new Server(server, {          // 👈 Attach socket.io to that server
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});


// 📡 Socket events
io.on('connection', (socket) => {
  console.log('🟢 Client connected:', socket.id);
  socket.on('disconnect', () => console.log('🔴 Client disconnected:', socket.id));
});


app.post('/scanner', (req, res) => {
  const { barcode } = req.body;
  console.log('📥 Received barcode:', barcode);
  io.emit('barcode', barcode); // ⚡ Broadcast to frontend
  res.json({ success: true });
});

// ✅ Start server with Socket.IO
server.listen(5001, () => {
  console.log('🚀 Server running with Socket.IO on port 5001');
});



//------------------------DB CONNECTION---------------------------

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'Sahal@2005',
    database: 'inventorymanagement'
})

//-----------------------API DEFINITIONS--------------------------

//GET ALL ITEMS

app.get('/items', async (req, res) => {
    const [rows] = await db.query(`
    SELECT i.ItemID, i.Name AS ItemName, i.CurrentStock, i.MaxStock, i.SupplierID, i.Supplier_Price, i.Price, i.Barcode, s.Name AS SupplierName
    FROM Item i
    INNER JOIN Supplier s ON i.SupplierID = s.SupplierID;
        `);
    res.json(rows);
})

// Get items by supplier
app.get('/items/supplier/:SupplierID', async (req, res) => {
    const { SupplierID } = req.params;
  
    try {
      const [rows] = await db.query(
        "SELECT * FROM Item WHERE SupplierID = ?",
        [SupplierID]
      );
      res.json(rows);
    } catch (err) {
      console.error("Error fetching items by supplier:", err);
      res.status(500).json({ error: "Failed to fetch items" });
    }
  });
  

//INSERT NEW ITEM

app.post('/itemsin', async (req,res) => {
    const { Name, Price, Supplier, CurrentStock, MaxStock, Supplier_Price } = req.body;
    await db.query(
      "INSERT INTO Item (Name, Price, SupplierID, CurrentStock, MaxStock, Supplier_Price) VALUES (?,?,?,?,?,?)",
      [Name, Price, Supplier, CurrentStock, MaxStock, Supplier_Price]
    );
    
    res.json({message: "Item added"});
})

//UPDATE AN EXISTING ITEM

app.patch('/items/update/:itemid', async (req, res) => {
  const id = req.params.itemid;
  const { Price, CurrentStock, MaxStock, Supplier_Price, Barcode } = req.body;

  try {
    await db.query(
      "UPDATE Item SET Price=?, CurrentStock=?, MaxStock=?, Supplier_Price=?, Barcode=? WHERE ItemID=?",
      [Price, CurrentStock, MaxStock, Supplier_Price, Barcode, id]
    );
    res.json({ message: "Item updated successfully" });
  } catch (err) {
    console.error("Error updating item:", err);
    res.status(500).json({ error: "Failed to update item" });
  }
});


//get total stock percentage

app.get('/totalstockdetails', async (req, res) => {
    try {
      const [rows] = await db.query(`
        SELECT SUM(CurrentStock) AS totalCurrent, SUM(MaxStock) AS totalMax 
        FROM Item;
      `);
      res.json(rows[0]); // return { totalCurrent, totalMax }
    } catch (err) {
      console.error("Error fetching stock details:", err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });
  

//get supplier details

app.get('/supplier', async (req, res) => {
    const [rows] = await db.query(`
    SELECT * FROM Supplier;
        `);
    res.json(rows);
})

//INSERT NEW SUPPLIER

app.post('/supplierin', async (req,res) => {
    const { Name, Address, Phone, MailID } = req.body;
    console.log("REQ BODY:", req.body);
    await db.query(
      "INSERT INTO Supplier (Name, Address, Phone, MailID) VALUES (?,?,?,?)",
      [Name, Address, Phone, MailID]
    );
    res.json({message: "Item added"});
})

//get alert notifications

app.get('/alerts', async (req, res) => {
    const [rows] = await db.query(
        "Select * from item i where i.ItemID in (Select ItemID from Notifications n where n.isClear = 0)");
    res.json(rows);
})

//to change clearstatus

app.patch('/alerts/:id', async (req, res) => {

})

//GET ALL PO

app.get('/PO', async (req, res) => {
    const [rows] = await db.query(`
      SELECT 
        p.PO_ID,
        p.SupplierID,
        p.Date,
        p.TotalAmount,
        GROUP_CONCAT(i.Name SEPARATOR ', ') AS AllItems
      FROM PO p
      JOIN POItem pi ON p.PO_ID = pi.PO_ID
      JOIN Item i ON pi.ItemID = i.ItemID
      GROUP BY p.PO_ID, p.SupplierID, p.Date, p.TotalAmount
      ORDER BY p.PO_ID;
    `);
    res.json(rows);
})

//CREATE NEW PO

app.post('/POin', async (req,res) => {
    const { SupplierID, Items } = req.body;

    const [poResult] = await db.query(
        "INSERT INTO PO (SupplierID, TotalAmount) VALUES (?, ?)",
        [SupplierID, 0]
    );
    const poid = poResult.insertId; 

    let totalAmount = 0;

    for (const item of Items) {

        const [rows] = await db.query("SELECT Supplier_Price FROM Item WHERE ItemID = ?", [item.ItemID]);
        const supplierPrice = rows[0].Supplier_Price;

        const itemTotal = supplierPrice * item.Quantity;
        totalAmount += itemTotal;

        await db.query(
            "INSERT INTO POItem (PO_ID, ItemID, Quantity, TotalAmount) VALUES (?,?,?,?)",
            [poid, item.ItemID, item.Quantity, itemTotal]
        );
    }

    // Update PO total
    await db.query(
        "UPDATE PO SET TotalAmount=? WHERE PO_ID=?",
        [totalAmount, poid]
    );

    res.json({message: "PO added", PO_ID: poid});
});


//get POitems from PO

app.get('/PO/:Po_id', async (req, res) => {
  const id = req.params.Po_id;
  const [items] = await db.query(`
    SELECT 
      i.ItemID,
      i.Name AS ItemName,
      pi.Quantity,
      pi.TotalAmount,
      pi.Confirmed
    FROM POItem pi
    JOIN Item i ON pi.ItemID = i.ItemID
    WHERE pi.PO_ID = ?;
  `, [id]);
  res.json(items);
});

app.post('/POItem/:id/confirm', async (req, res) => {
    const { id } = req.params;
  
    try {

      const [rows] = await db.query(
        "SELECT Quantity FROM POItem WHERE ItemID = ?",
        [id]
      );
  
      if (!rows.length) {
        return res.status(404).json({ error: "PO Item not found" });
      }
  
      const qty = rows[0].Quantity;
  
      await db.query("UPDATE POItem SET Confirmed = 1 WHERE ItemID = ?", [id]);
  
      await db.query(
        "UPDATE Item SET CurrentStock = CurrentStock + ? WHERE ItemID = ?",
        [qty, id]
      );
  
      await db.query(
        "UPDATE Notifications SET isClear = 1 WHERE ItemID = ? AND isClear = 0",
        [id]
      );
  
      res.json({ 
        success: true, 
        message: `Item ${id} confirmed, stock updated by ${qty}, notifications cleared` 
      });
    } catch (err) {
      console.error("Error confirming PO Item:", err);
      res.status(500).json({ error: "Failed to confirm PO Item" });
    }
  });
  
  

// Cancel a PO item (No)
app.post('/POItem/:id/cancel', async (req, res) => {
  const { id } = req.params;
  await db.query("UPDATE POItem SET Confirmed = 0 WHERE ItemID = ?", [id]);
  res.json({ success: true });
});


//insert to itemReceived table

app.get('/itemReceived', async (req, res) => {
    const [rows] = await db.query(`
      SELECT *
      FROM itemReceived;
    `);
    res.json(rows);
})

//To get all customers

app.get('/customers', async (req, res) => {
    const [rows] = await db.query(`
    SELECT * FROM Customer;
        `);
    res.json(rows);
})

//To update customers

app.patch('/customers/:custid', async (req, res) => {
    const id = req.params.custid;
    const { Name, Address, Phone, MailID } = req.body;
    await db.query(
      "UPDATE Customer SET Name=?, Address=?, Phone=?, MailID=? WHERE CustomerID=?",
      [Name, Address, Phone, MailID, id]
    );
    res.json({message: "Item updated"});
})

//To create new customer

app.post('/customersin', async (req,res) => {
    const { Name, Address, Phone, MailID } = req.body;
    await db.query(
      "INSERT INTO  Customer (Name, Address, Phone, MailID) VALUES (?,?,?,?)",
      [Name, Address, Phone, MailID]
    );
    res.json({message: "Customer added"});
})

// Get items of a single invoice (place this ABOVE the /invoice route!)
app.get('/invoice/:InvoiceNo', async (req, res) => {
    try {
      const id = req.params.InvoiceNo;
      const [items] = await db.query(`
        SELECT 
          ii.PurchaseID,
          ii.ItemID,
          itm.Name AS ItemName,
          ii.Quantity
        FROM InvoiceItems ii
        JOIN Item itm ON ii.ItemID = itm.ItemID
        WHERE ii.InvoiceNo = ?;
      `, [id]);
  
      res.json(items);
    } catch (err) {
      console.error("Error fetching invoice items:", err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  //get profit

  app.get('/profit', async (req, res) => {
    const [rows] = await db.query(`
        SELECT * FROM Profit;
            `);
        res.json(rows);
  })
  
  
  // List all invoices
  app.get('/invoice', async (req, res) => {
    try {
      const [rows] = await db.query(`
        SELECT 
          i.InvoiceNo,
          i.CustomerID,
          c.Name AS CustomerName,
          i.Date,
          i.TaxableAmount,
          i.AfterTaxAmount,
          GROUP_CONCAT(itm.Name SEPARATOR ', ') AS AllItems
        FROM CustomerInvoice i
        JOIN Customer c ON i.CustomerID = c.CustomerID
        JOIN InvoiceItems ii ON i.InvoiceNo = ii.InvoiceNo
        JOIN Item itm ON ii.ItemID = itm.ItemID
        GROUP BY i.InvoiceNo, i.CustomerID, c.Name, i.Date, i.TaxableAmount, i.AfterTaxAmount
        ORDER BY i.InvoiceNo;
      `);
  
      res.json(rows);
    } catch (err) {
      console.error("Error fetching invoices:", err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

// create invoice
app.post('/Invoicein', async (req, res) => {
    const { CustomerID, Items } = req.body;
    // Items = [ { ItemID, Quantity } ]
  
    const connection = await db.getConnection();
    await connection.beginTransaction();
  
    try {
      let taxableAmount = 0;
      let afterTaxAmount = 0;
  
      // Calculate totals (you can adjust tax logic if needed)
      for (const item of Items) {
        const [rows] = await connection.query(
          "SELECT Price, Supplier_Price FROM Item WHERE ItemID = ?",
          [item.ItemID]
        );
        if (!rows.length) throw new Error(`ItemID ${item.ItemID} not found`);
  
        const Price = rows[0].Price;
        taxableAmount += Price * item.Quantity;
        // For example assume 18% GST
        afterTaxAmount += (Price * item.Quantity) * 1.18;
      }
  
      // Insert into CustomerInvoice
      const [invoiceResult] = await connection.query(
        "INSERT INTO CustomerInvoice (CustomerID, TaxableAmount, AfterTaxAmount) VALUES (?,?,?)",
        [CustomerID, taxableAmount, afterTaxAmount]
      );
      const invoiceNo = invoiceResult.insertId;
  
      // Insert invoice items, update stock, and insert profit
      for (const item of Items) {
        const [rows] = await connection.query(
          "SELECT Price, Supplier_Price, CurrentStock FROM Item WHERE ItemID = ?",
          [item.ItemID]
        );
        const { Price, Supplier_Price, CurrentStock } = rows[0];
  
        // Insert into InvoiceItems
        await connection.query(
          "INSERT INTO InvoiceItems (InvoiceNo, ItemID, Quantity) VALUES (?,?,?)",
          [invoiceNo, item.ItemID, item.Quantity]
        );
  
        // Update stock
        const newStock = CurrentStock - item.Quantity;
        if (newStock < 0) throw new Error(`Not enough stock for ItemID ${item.ItemID}`);
  
        await connection.query(
          "UPDATE Item SET CurrentStock = ? WHERE ItemID = ?",
          [newStock, item.ItemID]
        );
  
        // Calculate profit = (Selling price - Supplier price) * Qty
        const profit = (Price - Supplier_Price) * item.Quantity;
  
        // Insert into Profit table
        await connection.query(
          "INSERT INTO Profit (ItemID, InvoiceNo, Profit) VALUES (?,?,?)",
          [item.ItemID, invoiceNo, profit]
        );
      }
  
      await connection.commit();
      res.json({ message: "Invoice created successfully", InvoiceNo: invoiceNo });
  
    } catch (err) {
      await connection.rollback();
      console.error("Error creating invoice:", err);
      res.status(500).json({ error: "Failed to create invoice" });
    } finally {
      connection.release();
    }
  });
  

app.get('/generatePOpdf/:PO_id', async (req, res) => {
  const id = req.params.PO_id;


  // const [podetails] = await db.query("SELECT * FROM PO WHERE PO_ID = ?", [id]);

  const [items] = await db.query(`
    SELECT i.ItemID, i.Name, i.Price, i.SupplierID, i.Supplier_Price, 
           p.Quantity
    FROM Item i
    JOIN POItem p ON i.ItemID = p.ItemID
    WHERE p.PO_ID = ?
  `, [id]);

  const [suppliers] = await db.query(`
    SELECT Name, Address 
    FROM Supplier 
    WHERE SupplierID = (SELECT SupplierID FROM PO WHERE PO_ID = ?)
  `, [id]);

  const supplier = suppliers[0].Name;
  const supplieraddress = suppliers[0].Address;

  // ---------------- RESPONSE HEADERS ----------------
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=PO_${id}.pdf`);

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);

  // ---------------- TITLE ----------------
  doc.fontSize(18).text("PURCHASE ORDER", { align: 'center' });
  doc.moveDown();

  // Supplier info & PO ID
  const yl = doc.y;
  doc.fontSize(13).text(`TO:
${supplier},
${supplieraddress}`, 50, yl);
  doc.fontSize(13).text(`PO-${id}`, 450, yl, { align: 'right' });

  
  
  

  // ---------------- TABLE ----------------
  const tableTop = yl + 60;
  const rowHeight = 25;
  const tableLeft = 50;
  // const tableRight = 550; // spans almost full page width
  const colWidths = [40, 180, 80, 100, 100]; 
  // S.No, Item, Qty, Price, Total

  // Draw header row
  let x = tableLeft;
  const headers = ["S.No", "Item", "Qty", "Price", "Total"];
  doc.font("Helvetica-Bold").fontSize(12);

  headers.forEach((header, i) => {
    doc.rect(x, tableTop, colWidths[i], rowHeight).stroke();
    doc.text(header, x + 5, tableTop + 7);
    x += colWidths[i];
  });

  // Draw rows
  doc.font("Helvetica").fontSize(12);
  let y = tableTop + rowHeight;

  items.forEach((item, index) => {
    const price = Number(item.Supplier_Price);
    const total = item.Quantity * price;

    x = tableLeft;
    const row = [
      index + 1,         // serial number
      item.Name,
      item.Quantity.toString(),
      price.toFixed(2),
      total.toFixed(2)
    ];

    row.forEach((text, i) => {
      doc.rect(x, y, colWidths[i], rowHeight).stroke();
      doc.text(text.toString(), x + 5, y + 7);
      x += colWidths[i];
    });

    y += rowHeight;
  });

  // Grand total row
  const grandTotal = items.reduce((sum, i) => sum + i.Quantity * Number(i.Supplier_Price), 0);

  x = tableLeft;
  const totalRow = ["", "Grand Total", "", "", grandTotal.toFixed(2)];

  doc.font("Helvetica-Bold");
  totalRow.forEach((text, i) => {
    doc.rect(x, y, colWidths[i], rowHeight).stroke();
    doc.text(text, x + 5, y + 7);
    x += colWidths[i];
  });

  // ---------------- END ----------------
  doc.end();
});



const SENDGRID_API_KEY = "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"; // 🔑 your API key
const FROM_EMAIL = "mohammedsahal2020cps@gmail.com"; // verified sender
const TO_EMAIL = "u2303158@rajagiri.edu.in"; // where alerts go

async function sendEmail(subject, message) {
  try {
    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${SENDGRID_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        personalizations: [
          { to: [{ email: TO_EMAIL }] }
        ],
        from: { email: FROM_EMAIL ,name: "Super Market Software"},
        subject,
        content: [{ type: "text/plain", value: message }]
      })
    });

    if (!response.ok) {
      console.error("SendGrid error:", await response.text());
    } else {
      console.log("✅ Email sent via SendGrid");
    }
  } catch (err) {
    console.error("Error sending email:", err);
  }
}

module.exports = sendEmail;


// -------------------- TEST MAIL ROUTE --------------------

async function processNotifications() {
    try {
      const [rows] = await db.query("SELECT * FROM Notifications WHERE isClear = 0 AND Sent = 0");
      
      for (const n of rows) {
        const msg = `⚠️ Low stock alert!\n\nItemID: ${n.ItemID}\nDate: ${n.DateTime}`;
        
        await sendEmail("Supermarket - Low Stock Alert", msg);
  
        await db.query("UPDATE Notifications SET Sent = 1 WHERE NotificationID = ?", [n.NotificationID]);
  
        console.log(`📩 Alert sent for ItemID ${n.ItemID}`);
      }
    } catch (err) {
      console.error("Error processing notifications:", err);
    }
  }

  setInterval(processNotifications, 30000);

  app.get('/generateInvoicepdf/:InvoiceNo', async (req, res) => {
    const invoiceNo = req.params.InvoiceNo;
  
    try {
      // 🧾 Fetch invoice header
      const [invoiceRows] = await db.query(`
        SELECT ci.InvoiceNo, ci.CustomerID, ci.Date, ci.TaxableAmount, ci.AfterTaxAmount,
               c.Name AS CustomerName, c.Address, c.Phone
        FROM CustomerInvoice ci
        JOIN Customer c ON ci.CustomerID = c.CustomerID
        WHERE ci.InvoiceNo = ?
      `, [invoiceNo]);
  
      if (!invoiceRows.length) {
        return res.status(404).json({ error: "Invoice not found" });
      }
  
      const invoice = invoiceRows[0];
  
      // 🛍️ Fetch invoice items
      const [items] = await db.query(`
        SELECT i.Name AS ItemName, itm.Price, ii.Quantity
        FROM InvoiceItems ii
        JOIN Item itm ON ii.ItemID = itm.ItemID
        JOIN Item i ON itm.ItemID = i.ItemID
        WHERE ii.InvoiceNo = ?
      `, [invoiceNo]);
  
      // ---------------- RESPONSE HEADERS ----------------
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename=Invoice_${invoiceNo}.pdf`);
  
      const doc = new PDFDocument({ margin: 50 });
      doc.pipe(res);
  
      // ---------------- TITLE ----------------
      doc.fontSize(18).text("INVOICE", { align: 'center' });
      doc.moveDown();
  
      const yl = doc.y;
      doc.fontSize(13).text(
        `Customer:
  ${invoice.CustomerName}
  ${invoice.Address}
  Ph: ${invoice.Phone}`,
        50,
        yl
      );
  
      doc.fontSize(13).text(
        `Invoice #${invoice.InvoiceNo}
  Date: ${new Date(invoice.Date).toLocaleDateString()}`,
        400,
        yl
      );
  
      // ---------------- TABLE ----------------
      const tableTop = yl + 80;
      const rowHeight = 25;
      const tableLeft = 50;
      const colWidths = [40, 200, 100, 100, 100]; 
      // Sl, Item, Qty, Rate, Total
  
      // Header Row
      let x = tableLeft;
      const headers = ["Sl", "Item", "Qty", "Rate", "Total"];
      doc.font("Helvetica-Bold").fontSize(12);
      headers.forEach((h, i) => {
        doc.rect(x, tableTop, colWidths[i], rowHeight).stroke();
        doc.text(h, x + 5, tableTop + 7);
        x += colWidths[i];
      });
  
      // Rows
      doc.font("Helvetica").fontSize(12);
      let y = tableTop + rowHeight;
      let grandTotal = 0;
  
      items.forEach((item, index) => {
        const rate = Number(item.Price);
        const total = rate * item.Quantity;
        grandTotal += total;
  
        x = tableLeft;
        const row = [index + 1, item.ItemName, item.Quantity, rate.toFixed(2), total.toFixed(2)];
        row.forEach((text, i) => {
          doc.rect(x, y, colWidths[i], rowHeight).stroke();
          doc.text(text.toString(), x + 5, y + 7);
          x += colWidths[i];
        });
  
        y += rowHeight;
      });
  
      // Grand Total row
      x = tableLeft;
      doc.font("Helvetica-Bold");
      const totalRow = ["", "Grand Total", "", "", grandTotal.toFixed(2)];
      totalRow.forEach((text, i) => {
        doc.rect(x, y, colWidths[i], rowHeight).stroke();
        doc.text(text, x + 5, y + 7);
        x += colWidths[i];
      });
  
      y += rowHeight + 20;
      const taxable = Number(invoice.TaxableAmount);
      const afterTax = Number(invoice.AfterTaxAmount);
      
      doc.fontSize(12).text(`Taxable Amount: ₹${taxable.toFixed(2)}`, 400, y);
      y += 20;
      doc.text(`After Tax Amount: ₹${afterTax.toFixed(2)}`, 400, y);
      
  
      // Footer
      doc.moveDown(3).fontSize(10).text("Thank you for shopping with us!", { align: 'center' });
  
      doc.end();
    } catch (err) {
      console.error("❌ Error generating invoice PDF:", err);
      res.status(500).json({ error: "Failed to generate invoice PDF" });
    }
  });

  app.get('/item/barcode/:code', async (req, res) => {
    const { code } = req.params;
    try {
      const [rows] = await db.query("SELECT * FROM Item WHERE Barcode = ?", [code]);
      if (rows.length === 0) {
        return res.status(404).json({ error: "Item not found" });
      }
      res.json(rows[0]);
    } catch (err) {
      console.error("Error fetching item by barcode:", err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  }); 
   