import React from 'react';
import { LayoutDashboard, Award, Users, FileSpreadsheet, BookOpen, UserCog, History, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Sidebar = ({ activeTab, setActiveTab }) => {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  const rawRol = localStorage.getItem('rol');
  const rol = (username && username.toLowerCase() === 'admin') ? 'admin' : (rawRol || 'user');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('rol');
    navigate('/login');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">CE</div>
        <div>
          <div className="sidebar-title">Corporación Educativa</div>
          <div className="sidebar-subtitle">Plataforma de Certificados</div>
        </div>
      </div>
      
      <div className="sidebar-nav">
        <div className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <LayoutDashboard size={20} />
          <span className="nav-label">Dashboard</span>
        </div>
        <div className={`nav-item ${activeTab === 'generar' ? 'active' : ''}`} onClick={() => setActiveTab('generar')}>
          <Award size={20} />
          <span className="nav-label">Generar Certificado</span>
        </div>
        <div className={`nav-item ${activeTab === 'historial' ? 'active' : ''}`} onClick={() => setActiveTab('historial')}>
          <History size={20} />
          <span className="nav-label">Historial</span>
        </div>
        {rol === 'admin' && (
          <div className={`nav-item ${activeTab === 'cargamasiva' ? 'active' : ''}`} onClick={() => setActiveTab('cargamasiva')}>
            <FileSpreadsheet size={20} />
            <span className="nav-label">Carga Masiva</span>
          </div>
        )}
        <div className={`nav-item ${activeTab === 'estudiantes' ? 'active' : ''}`} onClick={() => setActiveTab('estudiantes')}>
          <Users size={20} />
          <span className="nav-label">Estudiantes</span>
        </div>
        <div className={`nav-item ${activeTab === 'diplomados' ? 'active' : ''}`} onClick={() => setActiveTab('diplomados')}>
          <BookOpen size={20} />
          <span className="nav-label">Diplomados</span>
        </div>
        {rol === 'admin' && (
          <div className={`nav-item ${activeTab === 'instructores' ? 'active' : ''}`} onClick={() => setActiveTab('instructores')}>
            <UserCog size={20} />
            <span className="nav-label">Instructores</span>
          </div>
        )}
      </div>
      
      <div style={{ marginTop: 'auto', paddingBottom: '1rem' }}>
        <div className="nav-item" onClick={handleLogout}>
          <LogOut size={20} />
          <span className="nav-label">Cerrar Sesión</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
