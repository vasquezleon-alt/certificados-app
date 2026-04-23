import React from 'react';
import { Award, Users, BookOpen, CheckCircle } from 'lucide-react';

const StatsCards = ({ stats }) => {
  return (
    <div className="stats-grid">
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#4f46e5' }}>
          <Award size={24} />
        </div>
        <div className="stat-info">
          <h4>{stats?.certificados || 0}</h4>
          <p>Certificados Emitidos</p>
          <div className="stat-trend">+18% desde el mes pasado</div>
        </div>
      </div>
      
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
          <Users size={24} />
        </div>
        <div className="stat-info">
          <h4>{stats?.estudiantes || 0}</h4>
          <p>Estudiantes Totales</p>
          <div className="stat-trend">+15% desde el mes pasado</div>
        </div>
      </div>
      
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: '#f3e8ff', color: '#9333ea' }}>
          <BookOpen size={24} />
        </div>
        <div className="stat-info">
          <h4>{stats?.programas || 0}</h4>
          <p>Programas Activos</p>
          <div className="stat-trend" style={{ color: 'var(--success-color)' }}>+8% desde el mes pasado</div>
        </div>
      </div>
      
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: '#ffedd5', color: '#ea580c' }}>
          <CheckCircle size={24} />
        </div>
        <div className="stat-info">
          <h4>{stats?.certificados || 0}</h4>
          <p>Verificaciones Realizadas</p>
          <div className="stat-trend">+22% desde el mes pasado</div>
        </div>
      </div>
    </div>
  );
};

export default StatsCards;
