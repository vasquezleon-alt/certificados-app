import React, { useState } from 'react';
import { Upload, Download, CheckCircle, AlertCircle, FileSpreadsheet, Info, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api';

function BulkCertificados({ diplomados = [], onSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedDipId, setSelectedDipId] = useState('');
  const [showCols, setShowCols] = useState(false);

  const downloadTemplate = () => {
    const rows = [
      'nombre_completo,numero_documento,nombre_diplomado,horas,fecha_fin,nombre_instructor,cargo_instructor,nombre_jefe,cargo_jefe',
      'María Fernanda López,1234567890,Liderazgo y Gestión Educativa,120,2024-05-15,Mg. Laura Sofía Medina,Coordinadora General,Dr. Carlos Andrés Vélez,Director Académico',
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', 'plantilla_certificados.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) { setFile(f); setResult(null); }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (selectedDipId) formData.append('diplomado_id', selectedDipId);

      const res = await api.post('/certificados/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult({ success: true, ...res.data });
      setFile(null);
      if (onSuccess) onSuccess();
    } catch (e) {
      setResult({ success: false, error: e.response?.data?.error || e.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card fade-in">
      <div className="section-title" style={{ marginBottom: '1rem' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileSpreadsheet size={20} color="var(--primary-color)" />
          Generación Masiva
        </span>
        <button className="btn" style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }} onClick={downloadTemplate}>
          <Download size={14} /> Plantilla
        </button>
      </div>

      {/* Selector de Diplomado Opcional */}
      <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: '#475569' }}>
          ¿Asignar a un diplomado existente? (Opcional)
        </label>
        <select 
          className="form-control" 
          value={selectedDipId} 
          onChange={e => setSelectedDipId(e.target.value)}
          style={{ background: 'white' }}
        >
          <option value="">-- Tomar diplomado desde el Excel --</option>
          {diplomados.map(d => (
            <option key={d.id} value={d.id}>{d.nombre_diplomado}</option>
          ))}
        </select>
        <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
          {selectedDipId 
            ? '✅ Se ignorará la columna "nombre_diplomado" del Excel y se usará este curso.' 
            : 'ℹ️ El sistema leerá el nombre del curso de cada fila del archivo.'}
        </p>
      </div>

      {/* Toggle Columnas */}
      <div style={{ marginBottom: '1rem' }}>
        <button 
          onClick={() => setShowCols(!showCols)}
          style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}
        >
          {showCols ? <ChevronUp size={16} /> : <ChevronDown size={16} />} 
          Ver columnas requeridas
        </button>
        
        {showCols && (
          <div className="fade-in" style={{ marginTop: '0.75rem', background: 'var(--bg-color)', padding: '1rem', borderRadius: '10px', fontSize: '0.8rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div><strong>nombre_completo*</strong></div>
              <div><strong>numero_documento</strong></div>
              {!selectedDipId && <div><strong>nombre_diplomado*</strong></div>}
              <div><strong>fecha_fin</strong></div>
              <div><strong>horas</strong></div>
            </div>
            <div style={{ marginTop: '0.5rem', color: '#64748b', fontSize: '0.75rem' }}>* Los campos marcados son obligatorios si no seleccionas un curso arriba.</div>
          </div>
        )}
      </div>

      {/* Drop Zone */}
      <div
        className={`upload-zone ${file ? 'active' : ''}`}
        onClick={() => document.getElementById('certBulkInput').click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
        style={{ padding: '2rem 1rem' }}
      >
        <input id="certBulkInput" type="file" accept=".xlsx,.csv" style={{ display: 'none' }} onChange={handleFileChange} />
        {file ? (
          <div>
            <div style={{ fontSize: '2rem' }}>📄</div>
            <div style={{ fontWeight: 700, margin: '0.5rem 0' }}>{file.name}</div>
            <div className="btn" style={{ fontSize: '0.8rem' }}>Cambiar archivo</div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>☁️</div>
            <div style={{ fontWeight: 600 }}>Selecciona tu Excel o CSV</div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Arrastra y suelta aquí</div>
          </div>
        )}
      </div>

      {file && (
        <button
          className="btn btn-primary"
          style={{ width: '100%', marginTop: '1rem', padding: '1rem' }}
          onClick={handleUpload}
          disabled={uploading}
        >
          {uploading ? '⏳ Procesando...' : `Subir y Generar Certificados`}
        </button>
      )}

      {result && (
        <div style={{
          marginTop: '1rem', padding: '1rem', borderRadius: '12px',
          background: result.success ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${result.success ? '#86efac' : '#fca5a5'}`,
        }}>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {result.success ? <CheckCircle size={20} color="#16a34a" /> : <AlertCircle size={20} color="#dc2626" />}
            <div style={{ fontSize: '0.9rem' }}>
              {result.success ? (
                <><strong>¡Éxito!</strong> {result.generados} certificados creados. Revisa el Historial.</>
              ) : (
                <><strong>Error:</strong> {result.error}</>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BulkCertificados;
