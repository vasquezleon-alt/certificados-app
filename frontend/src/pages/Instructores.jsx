import React, { useState, useEffect } from 'react';
import { UserCog, Upload, Download, Trash2, Pencil, X, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../api';

function Instructores() {
  const [instructores, setInstructores] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nombre_completo: '', numero_documento: '', especialidad: '', email: '' });

  // Bulk upload state
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [activeSection, setActiveSection] = useState('lista'); // 'lista' | 'bulk'

  const fetchInstructores = async () => {
    try {
      const res = await api.get('/instructores');
      setInstructores(res.data);
    } catch (e) {
      console.error('Error al cargar instructores', e);
    }
  };

  useEffect(() => { fetchInstructores(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ nombre_completo: '', numero_documento: '', especialidad: '', email: '' });
    setShowModal(true);
  };

  const openEdit = (inst) => {
    setEditing(inst);
    setForm({
      nombre_completo: inst.nombre_completo,
      numero_documento: inst.numero_documento || '',
      especialidad: inst.especialidad || '',
      email: inst.email || ''
    });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.nombre_completo.trim()) { alert('El nombre es requerido'); return; }
    try {
      if (editing) {
        await api.put(`/instructores/${editing.id}`, form);
      } else {
        await api.post('/instructores', form);
      }
      setShowModal(false);
      fetchInstructores();
    } catch (e) {
      alert('Error: ' + (e.response?.data?.error || e.message));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('¿Eliminar este instructor?')) return;
    try {
      await api.delete(`/instructores/${id}`);
      fetchInstructores();
    } catch (e) {
      alert('Error: ' + (e.response?.data?.error || e.message));
    }
  };

  const downloadTemplate = () => {
    const csv = "data:text/csv;charset=utf-8,nombre_completo,numero_documento,especialidad,email\nCarlos Vélez,12345678,Desarrollo Web,carlos@corp.edu\nLaura Medina,87654321,Marketing Digital,laura@corp.edu";
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', 'plantilla_instructores.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) { setFile(f); setUploadResult(null); }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setUploadResult(null); }
  };

  const handleUpload = async () => {
    if (!file) { alert('Selecciona un archivo primero.'); return; }
    setUploading(true);
    setUploadResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/instructores/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult({ success: true, ...res.data });
      setFile(null);
      fetchInstructores();
    } catch (e) {
      setUploadResult({ success: false, error: e.response?.data?.error || e.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>Instructores</h2>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Gestiona el equipo de instructores. {instructores.length > 0 && <strong>{instructores.length} registrados</strong>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: activeSection === 'bulk' ? 'var(--primary-color)' : undefined, color: activeSection === 'bulk' ? 'white' : undefined }}
            onClick={() => setActiveSection(activeSection === 'bulk' ? 'lista' : 'bulk')}
          >
            <Upload size={16} /> Carga Masiva
          </button>
          <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} onClick={openNew}>
            + Nuevo Instructor
          </button>
        </div>
      </div>

      {/* Bulk Upload Panel */}
      {activeSection === 'bulk' && (
        <div className="card fade-in" style={{ marginBottom: '1.5rem' }}>
          <div className="section-title" style={{ marginBottom: '0.5rem' }}>
            Carga Masiva de Instructores
            <button className="btn" style={{ fontSize: '0.8rem', padding: '0.3rem 0.7rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} onClick={downloadTemplate}>
              <Download size={14} /> Descargar Plantilla
            </button>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            Sube un archivo <strong>.xlsx</strong> o <strong>.csv</strong> con columnas: <code>nombre_completo</code>, <code>numero_documento</code>, <code>especialidad</code>, <code>email</code>.
          </p>

          <div
            className={`upload-zone ${file ? 'active' : ''}`}
            onDragOver={e => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => document.getElementById('instrFileInput').click()}
          >
            <input id="instrFileInput" type="file" accept=".xlsx,.csv" style={{ display: 'none' }} onChange={handleFileChange} />
            {file ? (
              <div>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📄</div>
                <div style={{ fontWeight: 600 }}>{file.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {(file.size / 1024).toFixed(1)} KB — Click para cambiar archivo
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📤</div>
                <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>Arrastra tu archivo aquí</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>o haz click para seleccionar (.xlsx, .csv)</div>
              </div>
            )}
          </div>

          {file && (
            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1rem', padding: '0.85rem', fontSize: '1rem' }}
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? '⏳ Procesando...' : `⬆ Subir ${file.name}`}
            </button>
          )}

          {uploadResult && (
            <div style={{
              marginTop: '1rem', padding: '1rem', borderRadius: '10px',
              background: uploadResult.success ? '#f0fdf4' : '#fef2f2',
              border: `1px solid ${uploadResult.success ? '#86efac' : '#fca5a5'}`,
              display: 'flex', alignItems: 'center', gap: '0.75rem'
            }}>
              {uploadResult.success
                ? <CheckCircle size={22} color="#16a34a" />
                : <AlertCircle size={22} color="#dc2626" />
              }
              <div>
                {uploadResult.success
                  ? <><strong style={{ color: '#16a34a' }}>¡Éxito!</strong> {uploadResult.insertados} instructores importados{uploadResult.ignorados > 0 && `, ${uploadResult.ignorados} ignorados`}.</>
                  : <><strong style={{ color: '#dc2626' }}>Error:</strong> {uploadResult.error}</>
                }
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre Completo</th>
                <th>N° Documento</th>
                <th>Especialidad</th>
                <th>Email</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {instructores.length > 0 ? instructores.map(inst => (
                <tr key={inst.id}>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{inst.id}</td>
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                        {inst.nombre_completo.charAt(0).toUpperCase()}
                      </div>
                      {inst.nombre_completo}
                    </div>
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{inst.numero_documento || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                  <td>{inst.especialidad
                    ? <span className="badge badge-success">{inst.especialidad}</span>
                    : <span style={{ color: '#94a3b8' }}>—</span>}
                  </td>
                  <td style={{ fontSize: '0.88rem' }}>{inst.email || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                  <td>
                    <button className="btn" style={{ padding: '0.3rem 0.6rem', marginRight: '0.4rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }} onClick={() => openEdit(inst)}>
                      <Pencil size={13} /> Editar
                    </button>
                    <button className="btn" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: '#fee2e2', color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }} onClick={() => remove(inst.id)}>
                      <Trash2 size={13} /> Eliminar
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    <UserCog size={40} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                    <div>No hay instructores registrados.</div>
                    <div style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>Agrega uno manualmente o usa la carga masiva.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '480px', margin: 0, padding: '2rem', position: 'relative' }}>
            <button
              onClick={() => setShowModal(false)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            >
              <X size={20} />
            </button>
            <h3 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserCog size={20} color="var(--primary-color)" />
              {editing ? 'Editar Instructor' : 'Nuevo Instructor'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                <label>Nombre Completo *</label>
                <input className="form-control" value={form.nombre_completo} onChange={e => setForm({ ...form, nombre_completo: e.target.value })} placeholder="Ej: Carlos Andrés Vélez" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Número de Documento</label>
                <input className="form-control" value={form.numero_documento} onChange={e => setForm({ ...form, numero_documento: e.target.value })} placeholder="Ej: 12345678" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Email</label>
                <input className="form-control" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="correo@corp.edu" />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                <label>Especialidad</label>
                <input className="form-control" value={form.especialidad} onChange={e => setForm({ ...form, especialidad: e.target.value })} placeholder="Ej: Liderazgo, Desarrollo Web..." />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.75rem' }}>
              <button className="btn btn-primary" style={{ flex: 1, padding: '0.75rem' }} onClick={save}>
                {editing ? 'Guardar cambios' : 'Crear Instructor'}
              </button>
              <button className="btn" style={{ flex: 1, padding: '0.75rem' }} onClick={() => setShowModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Instructores;
