import React, { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Download } from 'lucide-react';
import api from '../api';

const BulkUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/estudiantes/bulk', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(res.data);
      if (onUploadSuccess) onUploadSuccess();
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Error al cargar el archivo. Verifica que sea un Excel válido.');
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,nombre_completo,numero_documento\nJuan Perez,12345678\nMaria Lopez,87654321";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "plantilla_estudiantes.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="card">
      <div className="section-title">
        Carga Masiva de Estudiantes
        <button className="btn" onClick={downloadTemplate}>
          <Download size={16} /> Descargar Plantilla
        </button>
      </div>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
        Sube un archivo Excel (.xlsx o .csv) con la lista de estudiantes. Debe contener las columnas "nombre_completo" y opcionalmente "numero_documento".
      </p>

      <div className={`upload-zone ${file ? 'active' : ''}`} onClick={() => document.getElementById('fileUpload').click()}>
        <input 
          type="file" 
          id="fileUpload" 
          accept=".xlsx, .xls, .csv" 
          style={{ display: 'none' }} 
          onChange={handleFileChange}
        />
        {file ? (
          <div>
            <FileSpreadsheet size={48} style={{ color: 'var(--success-color)', marginBottom: '1rem', margin: '0 auto' }} />
            <h4 style={{ color: 'var(--success-color)' }}>{file.name}</h4>
            <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Haz clic para cambiar de archivo</p>
          </div>
        ) : (
          <div>
            <UploadCloud size={48} style={{ color: 'var(--accent-color)', marginBottom: '1rem', margin: '0 auto' }} />
            <h4>Haz clic para seleccionar o arrastra tu archivo aquí</h4>
            <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Soporta .xlsx, .csv</p>
          </div>
        )}
      </div>

      <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
        <button 
          className="btn btn-primary" 
          onClick={handleUpload} 
          disabled={!file || loading}
        >
          {loading ? 'Procesando...' : 'Subir Estudiantes'}
        </button>
      </div>

      {result && (
        <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', borderRadius: '8px' }}>
          <strong>Carga exitosa:</strong> Se insertaron {result.insertados} estudiantes correctamente. ({result.ignorados} ignorados).
        </div>
      )}
    </div>
  );
};

export default BulkUpload;
