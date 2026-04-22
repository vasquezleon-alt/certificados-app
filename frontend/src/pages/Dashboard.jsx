import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import api from '../api';

function Dashboard() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');

  // Listas
  const [estudiantes, setEstudiantes] = useState([]);
  const [diplomados, setDiplomados] = useState([]);
  
  // Selecciones
  const [selectedEstudiante, setSelectedEstudiante] = useState('');
  const [selectedDiplomado, setSelectedDiplomado] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [currentCode, setCurrentCode] = useState('XXXX-XXXX');

  // Nuevos registros
  const [nuevoAlumno, setNuevoAlumno] = useState('');
  const [nuevoCurso, setNuevoCurso] = useState('');
  
  const certificadoRef = useRef(null);

  const fetchData = async () => {
    try {
      const estRes = await api.get('/estudiantes');
      const dipRes = await api.get('/diplomados');
      setEstudiantes(estRes.data);
      setDiplomados(dipRes.data);
    } catch (error) {
      if(error.response && error.response.status === 403) {
          handleLogout(); // El token expiró o desapareció
      }
      console.error('Error cargando iniciales', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      navigate('/login');
  }

  const handleCrearAlumno = async () => {
      if(!nuevoAlumno) return;
      try {
          await api.post('/estudiantes', { nombre_completo: nuevoAlumno });
          setNuevoAlumno('');
          fetchData(); // Recargar lista
          alert('Alumno creado exitosamente');
      } catch (e) {
          alert('Error al crear alumno');
      }
  }

  const handleCrearCurso = async () => {
      if(!nuevoCurso) return;
      try {
          await api.post('/diplomados', { nombre_diplomado: nuevoCurso });
          setNuevoCurso('');
          fetchData(); // Recargar lista
          alert('Diplomado creado exitosamente');
      } catch (e) {
          alert('Error al crear curso');
      }
  }

  const handleGenerateAndDownload = async () => {
    if (!selectedEstudiante || !selectedDiplomado) {
      alert("Por favor selecciona estudiante y diplomado.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/certificados', {
        estudiante_id: selectedEstudiante,
        diplomado_id: selectedDiplomado,
        fecha_emision: fecha
      });
      
      const newCode = res.data.codigo_verificacion;
      setCurrentCode(newCode);

      setTimeout(async () => {
        if (!certificadoRef.current) return;
        
        const canvas = await html2canvas(certificadoRef.current, {
          scale: 2,
          useCORS: true
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'px',
          format: [800, 600]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, 800, 600);
        pdf.save(`Certificado_${newCode}.pdf`);
        setLoading(false);
      }, 500);

    } catch (error) {
      console.error('Error generando certificado', error);
      alert('Error: Probablemente debas iniciar sesión otra vez.');
      setLoading(false);
    }
  };

  const getStudentName = () => {
    return estudiantes.find(e => e.id.toString() === selectedEstudiante)?.nombre_completo || 'Nombre del Alumno';
  };

  const getCourseName = () => {
    return diplomados.find(d => d.id.toString() === selectedDiplomado)?.nombre_diplomado || 'Nombre del Diplomado';
  };

  return (
    <div className="app-container">
      <header className="header" style={{ position: 'relative' }}>
        <button onClick={handleLogout} className="btn" style={{ position: 'absolute', right: 0, top: 0, background: 'rgba(255,255,255,0.1)', color: 'white' }}>Cerrar Sesión</button>
        <h1>Panel de Administración</h1>
        <p>Bienvenido/a, {username} | Generador de Diplomas</p>
      </header>

      <div className="dashboard-grid fade-in" style={{ marginBottom: '2rem' }}>
          {/* Panel Alta Rápida */}
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', flexDirection: 'column' }}>
              <h3 style={{ color: 'var(--accent-color)' }}>Crear Nuevo Alumno</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input type="text" className="form-control" placeholder="Ej: Maria Lopez" value={nuevoAlumno} onChange={e => setNuevoAlumno(e.target.value)} />
                  <button className="btn btn-success" onClick={handleCrearAlumno}>+</button>
              </div>
          </div>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', flexDirection: 'column' }}>
              <h3 style={{ color: 'var(--accent-color)' }}>Crear Nuevo Diplomado</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input type="text" className="form-control" placeholder="Ej: Diplomado en Liderazgo" value={nuevoCurso} onChange={e => setNuevoCurso(e.target.value)} />
                  <button className="btn btn-success" onClick={handleCrearCurso}>+</button>
              </div>
          </div>
      </div>

      <div className="dashboard-grid">
        {/* Formulario */}
        <div className="glass-panel controls-panel fade-in">
          <h2>Generar Certificado</h2>
          <br/>
          
          <div className="form-group">
            <label>Seleccionar Alumno</label>
            <select 
              className="form-control" 
              value={selectedEstudiante} 
              onChange={e => setSelectedEstudiante(e.target.value)}
            >
              <option value="">-- Elige un alumno --</option>
              {estudiantes.map(e => (
                <option key={e.id} value={e.id}>{e.nombre_completo}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Seleccionar Diplomado</label>
            <select 
              className="form-control" 
              value={selectedDiplomado} 
              onChange={e => setSelectedDiplomado(e.target.value)}
            >
              <option value="">-- Elige un curso --</option>
              {diplomados.map(d => (
                <option key={d.id} value={d.id}>{d.nombre_diplomado}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Fecha de Emisión</label>
            <input 
              type="date" 
              className="form-control" 
              value={fecha} 
              onChange={e => setFecha(e.target.value)}
            />
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem' }}
            onClick={handleGenerateAndDownload}
            disabled={loading}
          >
            {loading ? 'Generando archivo...' : 'Generar PDF y Guardar'}
          </button>
        </div>

        {/* Preview del Certificado */}
        <div className="preview-panel fade-in">
          <div className="preview-container">
            <div className="certificate-wrapper" ref={certificadoRef}>
              <div className="certificate-border">
                
                <h1 className="cert-header">Certificado de Finalización</h1>
                
                <div className="cert-body">Concedido a</div>
                <div className="cert-name">{getStudentName()}</div>
                
                <div className="cert-body">Por haber completado satisfactoriamente el programa de</div>
                <div className="cert-course">{getCourseName()}</div>

                <div className="cert-footer">
                  <div>
                    <div className="signature-line"></div>
                    <div style={{marginTop: '0.5rem'}}>Director del Programa</div>
                  </div>
                  <div>
                    <div className="signature-line"></div>
                    <div style={{marginTop: '0.5rem'}}>Fecha: {fecha}</div>
                  </div>
                </div>

              </div>
              <div className="cert-code">Código: {currentCode}</div>
              <div className="seal">
                SELLO<br/>OFICIAL
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
