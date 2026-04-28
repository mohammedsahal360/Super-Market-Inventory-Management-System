import './App.css';
import React, { useState, useEffect, useRef } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';

export default function Scanner() {
  const [scanning, setScanning] = useState(false);
  const [scanner, setScanner] = useState(null);
  const [lastBarcode, setLastBarcode] = useState(null);
  const [status, setStatus] = useState('');

  const lastScanRef = useRef({ code: null, time: 0 });

  const startScanning = async () => {
    const codeReader = new BrowserMultiFormatReader();
    setScanner(codeReader);
    setScanning(true);

    const videoElement = document.getElementById('barcodeVideo');

    try {
      const devices = await BrowserMultiFormatReader.listVideoInputDevices();
      console.log('📸 Available cameras:', devices);

      if (devices.length === 0) {
        setStatus('❌ No camera found on device');
        return;
      }

      const backCamera = devices.find(d => d.label.toLowerCase().includes('back')) || devices[0];

      codeReader.decodeFromVideoDevice(backCamera.deviceId, videoElement, async (result, err) => {
        if (result) {
          const barcodeValue = result.text;

          // 🚨 Debounce repeated scans
          const now = Date.now();
          if (
            lastScanRef.current.code === barcodeValue &&
            now - lastScanRef.current.time < 3000 // 3 seconds
          ) {
            return; // Ignore repeated scan
          }

          lastScanRef.current = { code: barcodeValue, time: now };
          console.log('✅ Scanned:', barcodeValue);
          setLastBarcode(barcodeValue);

          try {
            const res = await fetch(`${process.env.REACT_APP_FETCH_API}/scanner`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ barcode: barcodeValue })
            });

            if (res.ok) {
              setStatus(`✅ Sent to server: ${barcodeValue}`);
            } else {
              setStatus(`❌ Failed to send`);
            }
          } catch (error) {
            console.error('Error sending barcode:', error);
            setStatus('❌ Network error');
          }
        }

        if (err) {
          // Don't spam console for NotFound-type errors
        }
      });

    } catch (err) {
      console.error('❌ Scanner error:', err);
      setStatus('❌ Unable to access camera — check permissions');
    }
  };

  const stopScanning = () => {
    if (scanner) {
      scanner.decodeFromVideoDevice(
        null,
        document.getElementById('barcodeVideo'),
        () => {}
      );
    }
    setScanning(false);
    setStatus('⏸️ Scanner stopped');
  };

  useEffect(() => {
    return () => {
      if (scanner) {
        scanner.decodeFromVideoDevice(
          null,
          document.getElementById('barcodeVideo'),
          () => {}
        );
      }
    };
  }, [scanner]);

  return (
    <div style={{ padding: '20px' }}>
      <h2>📱 Mobile Barcode Scanner</h2>
      {!scanning ? (
        <button onClick={startScanning}>📸 Start Scanning</button>
      ) : (
        <button onClick={stopScanning}>❌ Stop Scanning</button>
      )}

      {scanning && (
        <div style={{ marginTop: '10px' }}>
          <video
            id="barcodeVideo"
            style={{ width: '100%', maxWidth: '400px', border: '1px solid #ccc' }}
            autoPlay
            muted
            playsInline
          />
        </div>
      )}

      {lastBarcode && <p>🔹 Last Barcode: <b>{lastBarcode}</b></p>}
      {status && <p>{status}</p>}
    </div>
  );
}
