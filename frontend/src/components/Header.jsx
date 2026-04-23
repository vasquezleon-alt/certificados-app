import React from 'react';
import { Plus } from 'lucide-react';

const Header = ({ username, setActiveTab, activeTab }) => {
  const rawRol = localStorage.getItem('rol');
  const rol = (username && username.toLowerCase() === 'admin') ? 'admin' : (rawRol || 'user');

  return (
    <div className="top-header">
      <div>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
        </span>
      </div>
      
      <div className="user-profile">
        {activeTab !== 'generar' && (
          <button 
            className="btn btn-primary" 
            onClick={() => setActiveTab('generar')}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <Plus size={16} /> Generar Certificado
          </button>
        )}
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem', marginLeft: '0.5rem' }}>
          <div className="avatar">
            {username ? username.charAt(0).toUpperCase() : 'A'}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', lineHeight: 1.2 }}>{username || 'Usuario'}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
              {rol === 'admin' ? 'Administrador' : 'Operador de Sistema'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;
