import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Award, Users, BookOpen, CheckCircle } from 'lucide-react';
import api from '../api';

import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import StatsCards from '../components/StatsCards';
import BulkUpload from '../components/BulkUpload';
import BulkCertificados from '../components/BulkCertificados';
import Instructores from './Instructores';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#94a3b8'];

function Dashboard() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  const rawRol = localStorage.getItem('rol');
  // Si el usuario es 'admin', forzamos el rol admin sin importar lo que diga el storage
  const rol = (username && username.toLowerCase() === 'admin') ? 'admin' : (rawRol || 'user');
  
  // Tab State
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data State
  const [stats, setStats] = useState(null);
  const [recentCertificates, setRecentCertificates] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [diplomados, setDiplomados] = useState([]);
  
  // Form State - Generar
  const [selectedEstudiante, setSelectedEstudiante] = useState('');
  const [selectedDiplomado, setSelectedDiplomado] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentCode, setCurrentCode] = useState('XXXX-XXXX');

  // CRUD Estudiantes
  const [showEstModal, setShowEstModal] = useState(false);
  const [editingEst, setEditingEst] = useState(null);
  const [formEst, setFormEst] = useState({ nombre_completo: '', numero_documento: '' });

  // CRUD Diplomados
  const [showDipModal, setShowDipModal] = useState(false);
  const [editingDip, setEditingDip] = useState(null);
  const [formDip, setFormDip] = useState({ 
    nombre_diplomado: '', horas: 120, descripcion: '', 
    nombre_instructor: '', cargo_instructor: '', firma_instructor: '',
    nombre_jefe: '', cargo_jefe: '', firma_jefe: '' 
  });
  const [allCertificates, setAllCertificates] = useState([]);
  
  const certificadoRef = useRef(null);

  const fetchDashboardData = async () => {
    try {
      console.log('FETCHING STATS...');
      const statsRes = await api.get('/stats');
      setStats(statsRes.data);
      console.log('STATS OK');
      
      console.log('FETCHING RECIENTES...');
      const recentRes = await api.get('/consultar-recientes');
      setRecentCertificates(recentRes.data);
      console.log('RECIENTES OK');

      console.log('FETCHING HISTORIAL...');
      const allCertsRes = await api.get('/consultar-historial');
      setAllCertificates(allCertsRes.data);
      console.log('HISTORIAL OK');
    } catch (error) {
      if(error.response && error.response.status === 403) {
          handleLogout();
      }
      console.error('ERROR EN FETCH:', error);
      alert('Error cargando datos: ' + (error.response?.data?.error || error.message));
    }
  };

  const fetchLists = async () => {
    try {
      const estRes = await api.get('/estudiantes');
      const dipRes = await api.get('/diplomados');
      setEstudiantes(estRes.data);
      setDiplomados(dipRes.data);
    } catch (error) {
      console.error('Error fetching lists', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchLists();
  }, []);

  useEffect(() => {
    console.log('ESTADO CERTIFICADOS:', allCertificates);
  }, [allCertificates]);

  const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      navigate('/login');
  };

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
        fecha_emision: fecha,
        fecha_inicio: fechaInicio || null,
        fecha_fin: fechaFin || null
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
          format: [1000, 700]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, 1000, 700);
        pdf.save(`Certificado_${newCode}.pdf`);
        setLoading(false);
        fetchDashboardData(); // Refresh stats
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

  const getStudentDocument = () => {
    return estudiantes.find(e => e.id.toString() === selectedEstudiante)?.numero_documento || '1234567890';
  };

  const getCourseName = () => {
    return diplomados.find(d => d.id.toString() === selectedDiplomado)?.nombre_diplomado || 'Nombre del Diplomado';
  };

  const getCourseHours = () => {
    return diplomados.find(d => d.id.toString() === selectedDiplomado)?.horas || 120;
  };

  const handleUploadSuccess = () => {
    fetchDashboardData();
    fetchLists();
  };

  // ---- CRUD Handlers Estudiantes ----
  const openNewEst = () => {
    setEditingEst(null);
    setFormEst({ nombre_completo: '', numero_documento: '' });
    setShowEstModal(true);
  };
  const openEditEst = (est) => {
    setEditingEst(est);
    setFormEst({ nombre_completo: est.nombre_completo, numero_documento: est.numero_documento || '' });
    setShowEstModal(true);
  };
  const saveEst = async () => {
    if (!formEst.nombre_completo.trim()) { alert('El nombre es requerido'); return; }
    try {
      if (editingEst) {
        await api.put(`/estudiantes/${editingEst.id}`, formEst);
      } else {
        await api.post('/estudiantes', formEst);
      }
      setShowEstModal(false);
      fetchLists();
      fetchDashboardData();
    } catch (e) { alert('Error al guardar: ' + (e.response?.data?.error || e.message)); }
  };
  const deleteEst = async (id) => {
    if (!window.confirm('¿Eliminar este estudiante? Esto también eliminará sus certificados.')) return;
    try {
      await api.delete(`/estudiantes/${id}`);
      fetchLists();
      fetchDashboardData();
    } catch (e) { alert('Error al eliminar: ' + (e.response?.data?.error || e.message)); }
  };

  // ---- CRUD Handlers Diplomados ----
  const openNewDip = () => {
    setEditingDip(null);
    setFormDip({ nombre_diplomado: '', horas: 120, descripcion: '' });
    setShowDipModal(true);
  };
  const handleFileSignature = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormDip(prev => ({ ...prev, [field]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const openEditDip = (dip) => {
    setEditingDip(dip);
    setFormDip({
      nombre_diplomado: dip.nombre_diplomado,
      horas: dip.horas || 120,
      descripcion: dip.descripcion || '',
      nombre_instructor: dip.nombre_instructor || '',
      cargo_instructor: dip.cargo_instructor || '',
      firma_instructor: dip.firma_instructor || '',
      nombre_jefe: dip.nombre_jefe || '',
      cargo_jefe: dip.cargo_jefe || '',
      firma_jefe: dip.firma_jefe || ''
    });
    setShowDipModal(true);
  };
  const saveDip = async () => {
    if (!formDip.nombre_diplomado.trim()) { alert('El nombre es requerido'); return; }
    try {
      if (editingDip) {
        await api.put(`/diplomados/${editingDip.id}`, formDip);
      } else {
        await api.post('/diplomados', formDip);
      }
      setShowDipModal(false);
      fetchLists();
      fetchDashboardData();
    } catch (e) { alert('Error al guardar: ' + (e.response?.data?.error || e.message)); }
  };
  const deleteDip = async (id) => {
    if (!window.confirm('¿Eliminar este diplomado?')) return;
    try {
      await api.delete(`/diplomados/${id}`);
      fetchLists();
      fetchDashboardData();
    } catch (e) { alert('Error al eliminar: ' + (e.response?.data?.error || e.message)); }
  };

  // Mock data for charts if DB is empty
  const lineChartData = [
    { name: 'Ene', emitidos: 65 },
    { name: 'Feb', emitidos: 130 },
    { name: 'Mar', emitidos: 100 },
    { name: 'Abr', emitidos: 240 },
    { name: 'May', emitidos: 140 },
    { name: 'Jun', emitidos: (stats?.certificados || 0) + 150 },
  ];

  const pieChartData = diplomados.length > 0 ? diplomados.slice(0, 4).map((d, i) => ({
    name: d.nombre_diplomado,
    value: Math.floor(Math.random() * 100) + 20
  })) : [
    { name: 'Programa A', value: 400 },
    { name: 'Programa B', value: 300 },
  ];

  const renderDashboardTab = () => (
    <>
      <h2 className="page-title">¡Bienvenido, {username}! 👋</h2>
      <p className="page-subtitle">Aquí tienes un resumen de la actividad de tu plataforma.</p>
      
      <StatsCards stats={stats} />

      <div className="content-grid">
        <div className="card">
          <div className="section-title">Certificados emitidos</div>
          <div style={{ height: '300px', width: '100%' }}>
            <ResponsiveContainer>
              <LineChart data={lineChartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <RechartsTooltip />
                <Line type="monotone" dataKey="emitidos" stroke="var(--primary-color)" strokeWidth={3} dot={{r: 4, fill: "var(--primary-color)"}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="section-title">Programas más populares</div>
          <div style={{ height: '300px', width: '100%', position: 'relative' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieChartData}
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats?.certificados || 0}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bottom-grid">
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="section-title">Certificados Recientes</div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID Certificado</th>
                  <th>Estudiante</th>
                  <th>Programa</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {recentCertificates.length > 0 ? recentCertificates.map(cert => (
                  <tr key={cert.id}>
                    <td><span style={{fontFamily: 'monospace'}}>{cert.codigo_verificacion}</span></td>
                    <td style={{fontWeight: 500}}>{cert.nombre_completo}</td>
                    <td>{cert.nombre_diplomado}</td>
                    <td>{new Date(cert.fecha_emision).toLocaleDateString()}</td>
                    <td><span className="badge badge-success">Entregado</span></td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>No hay certificados recientes.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );

  const renderGenerarTab = () => {
    const estudianteSeleccionado = estudiantes.find(e => e.id.toString() === selectedEstudiante);
    const diplomadoSeleccionado = diplomados.find(d => d.id.toString() === selectedDiplomado);

    return (
    <>
      <h2 className="page-title">Generar Certificado</h2>
      <p className="page-subtitle">Completa los datos y descarga el diploma en formato PDF.</p>
      
      <div className="dashboard-grid">
        <div className="card controls-panel fade-in">
          
          {/* Sección Estudiante */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              1. Seleccionar Alumno
            </div>
            <div className="form-group" style={{ marginBottom: '0.5rem' }}>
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
            {/* Info card del alumno seleccionado */}
            {estudianteSeleccionado && (
              <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.75rem 1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '1rem', flexShrink: 0 }}>
                  {estudianteSeleccionado.nombre_completo.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{estudianteSeleccionado.nombre_completo}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.2rem' }}>
                    🪪 {estudianteSeleccionado.numero_documento
                      ? <span style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}>{estudianteSeleccionado.numero_documento}</span>
                      : <span style={{ color: '#f59e0b', fontStyle: 'italic' }}>Sin documento — <button style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', padding: 0, fontSize: '0.8rem' }} onClick={() => openEditEst(estudianteSeleccionado)}>Agregar</button></span>
                    }
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Separador */}
          <div style={{ borderTop: '1px solid var(--border-color)', marginBottom: '1.5rem' }}></div>

          {/* Sección Diplomado */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              2. Seleccionar Diplomado
            </div>
            <div className="form-group" style={{ marginBottom: '0.5rem' }}>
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
            {/* Info card del diplomado */}
            {diplomadoSeleccionado && (
              <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.75rem 1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#d4af37', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '1rem', flexShrink: 0 }}>
                  📚
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{diplomadoSeleccionado.nombre_diplomado}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    ⏱ <strong>{diplomadoSeleccionado.horas || 120}</strong> horas académicas
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Separador */}
          <div style={{ borderTop: '1px solid var(--border-color)', marginBottom: '1.5rem' }}></div>

          {/* Fechas */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                3. Fechas del Certificado
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: '0.75rem', marginBottom: '0.3rem' }}>Emisión (Hoy)</label>
              <input type="date" className="form-control" value={fecha} onChange={e => setFecha(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', gridColumn: '1 / -1', marginTop: '0.5rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.75rem', marginBottom: '0.3rem' }}>Fecha de Finalización (Se muestra en certificado)</label>
                <input type="date" className="form-control" value={fechaFin} onChange={e => setFechaFin(e.target.value)} />
              </div>
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '0.5rem', padding: '0.9rem', fontSize: '1rem', borderRadius: '10px' }}
            onClick={handleGenerateAndDownload}
            disabled={loading || !selectedEstudiante || !selectedDiplomado}
          >
            {loading ? '⏳ Generando PDF...' : '⬇ Generar PDF y Guardar'}
          </button>
          {(!selectedEstudiante || !selectedDiplomado) && (
            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              Selecciona alumno y diplomado para continuar.
            </p>
          )}
        </div>

        <div className="card preview-panel fade-in" style={{ overflow: 'hidden', backgroundColor: '#e2e8f0', display: 'flex', justifyContent: 'center', padding: '0 0 20px 0' }}>
          <div className="preview-container" style={{ transform: 'scale(0.65)', transformOrigin: 'top center', marginBottom: '-200px' }}>
              <div className="certificate-wrapper" ref={certificadoRef}>
                <div className="cert-border-outer"></div>
                <div className="cert-border-inner"></div>
                
                <div className="cert-ribbon">
                  <div className="ribbon-icon-top"><Award size={44} /></div>
                  <div className="ribbon-text-1">DIPLOMADO</div>
                  <div className="ribbon-stars">★★★</div>
                </div>

                <div className="cert-content">
                  <div className="cert-top-logo">
                    <BookOpen size={48} color="#d4af37" style={{ marginBottom: '10px' }} />
                    <div className="cert-org-name">
                      <h2>CORPORACIÓN EDUCATIVA</h2>
                      <p>Formamos líderes para transformar el mundo</p>
                    </div>
                  </div>

                  <h1 className="cert-title-main">CERTIFICADO</h1>
                  <div className="cert-title-sub">DE FINALIZACIÓN</div>

                  <p className="cert-text-sm">Se otorga el presente certificado a:</p>
                  <h2 className="cert-name-cursive">{getStudentName()}</h2>
                  <p className="cert-text-sm" style={{ color: '#64748b', fontSize: '14px' }}>
                    Documento de Identidad: {getStudentDocument()}
                  </p>
                  
                  <div className="cert-divider"></div>

                  <p className="cert-text-sm">Por haber culminado satisfactoriamente el</p>
                  <div className="cert-course-label">DIPLOMADO EN</div>
                  <div className="cert-course-name">{getCourseName()}</div>

                  <div className="cert-course-details">
                    Otorgado el {new Date(fechaFin || fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}<br/>
                    con una intensidad horaria de <strong>{getCourseHours()} horas</strong> académicas.
                  </div>

                  <div className="cert-footer-area">
                    <div className="signature-box">
                      <div className="signature-img">
                        {diplomadoSeleccionado?.firma_jefe ? (
                          <img src={diplomadoSeleccionado.firma_jefe} alt="Firma Jefe" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                        ) : (
                          diplomadoSeleccionado?.nombre_jefe ? diplomadoSeleccionado.nombre_jefe.split(' ').slice(-1)[0] : 'Firma'
                        )}
                      </div>
                      <div className="signature-line-new"></div>
                      <div className="signature-name">{diplomadoSeleccionado?.nombre_jefe || 'Director Académico'}</div>
                      <div className="signature-title">{diplomadoSeleccionado?.cargo_jefe || 'DIRECTOR ACADÉMICO'}</div>
                    </div>

                    <div className="gold-seal">
                      <div style={{ fontSize: '9px', fontWeight: 800 }}>EXCELENCIA</div>
                      <div style={{ fontSize: '9px', fontWeight: 800 }}>ACADÉMICA</div>
                      <div style={{ fontSize: '14px', marginTop: '2px' }}>★★★</div>
                    </div>

                    <div className="signature-box">
                      <div className="signature-img">
                        {diplomadoSeleccionado?.firma_instructor ? (
                          <img src={diplomadoSeleccionado.firma_instructor} alt="Firma Instructor" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                        ) : (
                          diplomadoSeleccionado?.nombre_instructor ? diplomadoSeleccionado.nombre_instructor.split(' ').slice(-1)[0] : 'Firma'
                        )}
                      </div>
                      <div className="signature-line-new"></div>
                      <div className="signature-name">{diplomadoSeleccionado?.nombre_instructor || 'Instructor'}</div>
                      <div className="signature-title">{diplomadoSeleccionado?.cargo_instructor || 'INSTRUCTOR'}</div>
                    </div>
                  </div>
                </div>

                <div className="qr-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '9px', color: '#1e3a8a', fontWeight: 'bold' }}>
                    <CheckCircle size={14}/> CERTIFICADO VERIFICABLE
                  </div>
                  <div className="cert-id-badge">ID: {currentCode}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderCargaMasivaTab = () => (
    <>
      <h2 className="page-title">Carga Masiva</h2>
      <p className="page-subtitle">Importa datos o genera certificados en bloque desde archivos Excel.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            Importar Estudiantes
          </div>
          <BulkUpload onUploadSuccess={handleUploadSuccess} />
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            Generar Certificados en Masa
          </div>
          <BulkCertificados diplomados={diplomados} onSuccess={handleUploadSuccess} />
        </div>
      </div>
    </>
  );

  const renderEstudiantesTab = () => (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>Estudiantes</h2>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Gestiona los estudiantes registrados.</p>
        </div>
        {rol === 'admin' && <button className="btn btn-primary" onClick={openNewEst}>+ Nuevo Estudiante</button>}
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre Completo</th>
                <th>N° Documento</th>
                <th>Registro</th>
                {rol === 'admin' && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {estudiantes.length > 0 ? estudiantes.map(est => (
                <tr key={est.id}>
                  <td>{est.id}</td>
                  <td style={{ fontWeight: 500 }}>{est.nombre_completo}</td>
                  <td>{est.numero_documento || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                  <td>{new Date(est.creado_en).toLocaleDateString()}</td>
                  {rol === 'admin' && (
                    <td>
                      <button className="btn" style={{ padding: '0.3rem 0.7rem', marginRight: '0.5rem', fontSize: '0.8rem' }} onClick={() => openEditEst(est)}>✏️ Editar</button>
                      <button className="btn" style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', background: '#fee2e2', color: '#dc2626' }} onClick={() => deleteEst(est.id)}>🗑 Eliminar</button>
                    </td>
                  )}
                </tr>
              )) : (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>No hay estudiantes aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Estudiante */}
      {showEstModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '420px', margin: 0, padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 700 }}>{editingEst ? 'Editar Estudiante' : 'Nuevo Estudiante'}</h3>
            <div className="form-group">
              <label>Nombre Completo *</label>
              <input className="form-control" value={formEst.nombre_completo} onChange={e => setFormEst({ ...formEst, nombre_completo: e.target.value })} placeholder="Ej: María López" />
            </div>
            <div className="form-group">
              <label>Número de Documento</label>
              <input className="form-control" value={formEst.numero_documento} onChange={e => setFormEst({ ...formEst, numero_documento: e.target.value })} placeholder="Ej: 1234567890" />
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveEst}>Guardar</button>
              <button className="btn" style={{ flex: 1 }} onClick={() => setShowEstModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const renderDiplomadosTab = () => (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>Diplomados</h2>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Gestiona los programas académicos.</p>
        </div>
        {rol === 'admin' && <button className="btn btn-primary" onClick={openNewDip}>+ Nuevo Diplomado</button>}
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nombre del Diplomado</th>
                <th>Horas</th>
                <th>Instructor</th>
                <th>Jefe Corporación</th>
                {rol === 'admin' && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {diplomados.length > 0 ? diplomados.map(dip => (
                <tr key={dip.id}>
                  <td style={{ fontWeight: 500 }}>{dip.nombre_diplomado}</td>
                  <td>{dip.horas || 120} hrs</td>
                  <td>{dip.nombre_instructor || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                  <td>{dip.nombre_jefe || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                  {rol === 'admin' && (
                    <td>
                      <button className="btn" style={{ padding: '0.3rem 0.7rem', marginRight: '0.5rem', fontSize: '0.8rem' }} onClick={() => openEditDip(dip)}>✏️ Editar</button>
                      <button className="btn" style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', background: '#fee2e2', color: '#dc2626' }} onClick={() => deleteDip(dip.id)}>🗑 Eliminar</button>
                    </td>
                  )}
                </tr>
              )) : (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>No hay diplomados aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Diplomado */}
      {showDipModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '540px', margin: 0, padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 700 }}>{editingDip ? 'Editar Diplomado' : 'Nuevo Diplomado'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                <label>Nombre del Diplomado *</label>
                <input className="form-control" value={formDip.nombre_diplomado} onChange={e => setFormDip({ ...formDip, nombre_diplomado: e.target.value })} placeholder="Ej: Liderazgo y Gestión Educativa" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Horas Académicas</label>
                <input className="form-control" type="number" min="1" value={formDip.horas} onChange={e => setFormDip({ ...formDip, horas: e.target.value })} placeholder="120" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Descripción (opcional)</label>
                <input className="form-control" value={formDip.descripcion} onChange={e => setFormDip({ ...formDip, descripcion: e.target.value })} placeholder="Breve descripción" />
              </div>

              <div style={{ gridColumn: '1 / -1', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                  Firmas del Certificado
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nombre del Instructor</label>
                <input className="form-control" value={formDip.nombre_instructor || ''} onChange={e => setFormDip({ ...formDip, nombre_instructor: e.target.value })} placeholder="Ej: Mg. Laura Sofía Medina" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Cargo del Instructor</label>
                <input className="form-control" value={formDip.cargo_instructor || ''} onChange={e => setFormDip({ ...formDip, cargo_instructor: e.target.value })} placeholder="Ej: Coordinadora General" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nombre del Jefe / Director</label>
                <input className="form-control" value={formDip.nombre_jefe || ''} onChange={e => setFormDip({ ...formDip, nombre_jefe: e.target.value })} placeholder="Ej: Dr. Carlos Andrés Vélez" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Cargo del Jefe</label>
                <input className="form-control" value={formDip.cargo_jefe || ''} onChange={e => setFormDip({ ...formDip, cargo_jefe: e.target.value })} placeholder="Ej: Director Académico" />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Firma Instructor (PNG)</label>
                <input type="file" accept="image/*" onChange={(e) => handleFileSignature(e, 'firma_instructor')} />
                {formDip.firma_instructor && <img src={formDip.firma_instructor} style={{ height: '40px', marginTop: '5px', display: 'block' }} />}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Firma Jefe (PNG)</label>
                <input type="file" accept="image/*" onChange={(e) => handleFileSignature(e, 'firma_jefe')} />
                {formDip.firma_jefe && <img src={formDip.firma_jefe} style={{ height: '40px', marginTop: '5px', display: 'block' }} />}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveDip}>Guardar</button>
              <button className="btn" style={{ flex: 1 }} onClick={() => setShowDipModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const renderHistorialTab = () => (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>Historial de Certificados</h2>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Todos los certificados emitidos por la corporación.</p>
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Estudiante</th>
                <th>Diplomado</th>
                <th>Fecha Emisión</th>
                <th>Fecha Otorgación</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {allCertificates.length > 0 ? allCertificates.map(cert => (
                <tr key={cert.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{cert.codigo_verificacion}</td>
                  <td>{cert.nombre_completo}</td>
                  <td>{cert.nombre_diplomado}</td>
                  <td>{new Date(cert.creado_en).toLocaleDateString()}</td>
                  <td>{new Date(cert.fecha_fin || cert.fecha_emision).toLocaleDateString()}</td>
                  <td><span className="badge badge-success">Válido</span></td>
                </tr>
              )) : (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>No hay certificados emitidos aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  return (
    <div className="dashboard-layout">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="main-content">
        <Header username={username} setActiveTab={setActiveTab} activeTab={activeTab} />
        <div className="page-content">
          {activeTab === 'dashboard' && renderDashboardTab()}
          {activeTab === 'generar' && renderGenerarTab()}
          {activeTab === 'historial' && renderHistorialTab()}
          {activeTab === 'cargamasiva' && renderCargaMasivaTab()}
          {activeTab === 'estudiantes' && renderEstudiantesTab()}
          {activeTab === 'diplomados' && renderDiplomadosTab()}
          {activeTab === 'instructores' && <Instructores />}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
