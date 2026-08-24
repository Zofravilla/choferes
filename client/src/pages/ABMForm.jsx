import { useState } from 'react';
import { Search, Save, Trash2, XCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDateStatus, formatDateTimeDisplay } from '../utils/dates';

const initialForm = {
  NOMBRE: null,
  PAT_TRACTOR: null,
  PAT_SEMI: null,
  TECNICA_CAMION: null,
  TECNICA_BATEA: null,
  SEG_TRACTOR: null,
  SEG_BATEA: null,
  SEG_VIDA: null,
  ART: null,
  FORM_931: null,
  LIC_COND: null,
  CN_REP: null, 
  TELEFONO: null,
  CARGA_SODA: false,
  VENC_RNPQ: null,
  updated_at: null
};

// Robust check for missing values
const isMissing = (val) => {
  if (val === null || val === undefined) return true;
  const str = val.toString().trim();
  return str === '' || str === 'null' || str === 'undefined' || str === '0000-00-00' || str === 'Invalid Date';
};

const dateFieldNames = {
  TECNICA_CAMION: 'Vto. Técnica Camión',
  TECNICA_BATEA: 'Vto. Técnica Batea',
  SEG_TRACTOR: 'Vto. Seguro Tractor',
  SEG_BATEA: 'Vto. Seguro Batea',
  SEG_VIDA: 'Vto. Seguro Vida',
  ART: 'Vto. ART',
  FORM_931: 'Vto. Form 931',
  LIC_COND: 'Vto. Licencia Conducir',
  CN_REP: 'Vto. Cláusula No Repetición'
};

const BASE_CRITICAL_FIELDS = ['TECNICA_CAMION', 'TECNICA_BATEA', 'SEG_TRACTOR', 'SEG_BATEA'];

export default function ABMForm() {
  const [searchDni, setSearchDni] = useState('');
  const [formData, setFormData] = useState({ ...initialForm });
  const [activeDni, setActiveDni] = useState(''); 
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [isExisting, setIsExisting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSearch = async () => {
    setStatusMsg({ type: '', text: '' });
    if (!searchDni.trim()) return;

    try {
      const { data, error } = await supabase
        .from('choferes')
        .select('*')
        .eq('DNI', searchDni)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setFormData(data);
        setActiveDni(searchDni);
        setIsExisting(true);
        setStatusMsg({ type: 'success', text: `Datos cargados para DNI: ${searchDni}` });
      } else {
        setFormData({ ...initialForm });
        setActiveDni(searchDni);
        setIsExisting(false);
        setStatusMsg({ type: 'warning', text: `DNI no encontrado. Puedes registrar un nuevo chofer con el DNI: ${searchDni}` });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Error en la búsqueda. Verifica la conexión.' });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setStatusMsg({ type: '', text: '' });
    
    try {
      let sanitizedDni = activeDni.trim();
      
      if (!sanitizedDni && searchDni.trim()) {
        // Automatically try to use searchDni if activeDni is missing
        sanitizedDni = searchDni.trim();
        setStatusMsg({ type: 'warning', text: 'Realizando búsqueda automática antes de guardar...' });
        
        const { data, error: searchError } = await supabase
          .from('choferes')
          .select('*')
          .eq('DNI', sanitizedDni)
          .single();
          
        if (searchError && searchError.code !== 'PGRST116') throw searchError;
        if (data) {
           if (!window.confirm(`El DNI ${sanitizedDni} ya existe. ¿Quieres actualizar sus datos?`)) {
             setIsSaving(false);
             return;
           }
           setFormData(data);
           setIsExisting(true);
        } else {
           setIsExisting(false);
        }
        setActiveDni(sanitizedDni);
      }

      if (!sanitizedDni) {
        const msg = 'Debes escribir un DNI y presionar BUSCAR o completar los datos.';
        setStatusMsg({ type: 'error', text: msg });
        alert(msg);
        setIsSaving(false);
        return;
      }

      const currentCriticalFields = formData.CARGA_SODA ? [...BASE_CRITICAL_FIELDS, 'VENC_RNPQ'] : BASE_CRITICAL_FIELDS;
      const hasIssues = currentCriticalFields.some(field => {
        const value = formData[field];
        return getDateStatus(value) === 'expired' || isMissing(value);
      });

      if (hasIssues) {
        if (!window.confirm("ATENCIÓN: El chofer tiene documentos VENCIDOS o FALTANTES. ¿Deseas guardar los cambios de todos modos?")) {
          setIsSaving(false);
          return;
        }
      }

      // Clean up payload...
      const payload = { 
        DNI: sanitizedDni, 
        ...formData,
        updated_at: new Date().toISOString()
      };

      // Ensure text fields are not null if needed
      ['NOMBRE', 'PAT_TRACTOR', 'PAT_SEMI', 'TELEFONO'].forEach(key => {
        if (payload[key] === null) payload[key] = '';
      });

      const { data, error } = await supabase
        .from('choferes')
        .upsert(payload, { onConflict: 'DNI' })
        .select();

      if (error) {
        throw new Error(error.message + (error.hint ? ` (${error.hint})` : ''));
      }

      setFormData(prev => ({ ...prev, updated_at: payload.updated_at }));
      setIsExisting(true);
      setShowSuccessModal(true); 
    } catch (err) {
      console.error('Save Error:', err);
      const msg = `Error al guardar: ${err.message}`;
      setStatusMsg({ type: 'error', text: msg });
      alert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeDni || !isExisting) return;
    if (window.confirm(`¿Seguro que deseas eliminar el DNI ${activeDni}?`)) {
      try {
        const { error } = await supabase.from('choferes').delete().eq('DNI', activeDni);
        if (error) throw error;
        handleClear();
        setStatusMsg({ type: 'success', text: 'Registro eliminado exitosamente.' });
      } catch (err) {
        setStatusMsg({ type: 'error', text: `Error al eliminar: ${err.message}` });
      }
    }
  };

  const handleClear = () => {
    setSearchDni('');
    setActiveDni('');
    setFormData({ ...initialForm });
    setIsExisting(false);
    setStatusMsg({ type: '', text: '' });
  };

  const toggleMonotributista = () => {
    setFormData(prev => {
      const current = prev.FORM_931 || '';
      const isMono = current.startsWith('MONO');
      if (isMono) {
        // Remove "MONO " prefix
        return { ...prev, FORM_931: current.replace('MONO ', '') || null };
      } else {
        // Add "MONO " prefix
        return { ...prev, FORM_931: `MONO ${current || ''}`.trim() };
      }
    });
  };

  const currentCriticalFields = formData.CARGA_SODA ? [...BASE_CRITICAL_FIELDS, 'VENC_RNPQ'] : BASE_CRITICAL_FIELDS;
  const criticalExpirations = [];
  currentCriticalFields.forEach(field => {
    const value = formData[field];
    const status = getDateStatus(value);
    // If expired OR missing
    if (status === 'expired' || isMissing(value)) {
      criticalExpirations.push(dateFieldNames[field]);
    }
  });

  const getStyleForDate = (fieldName) => {
    const currentCriticalFields = formData.CARGA_SODA ? [...BASE_CRITICAL_FIELDS, 'VENC_RNPQ'] : BASE_CRITICAL_FIELDS;
    if (!currentCriticalFields.includes(fieldName)) return {}; // No red style for non-critical fields
    
    const value = formData[fieldName];
    const status = getDateStatus(value);
    // Red if expired OR missing
    if (status === 'expired' || isMissing(value)) {
      return { borderColor: 'var(--primary-red)', backgroundColor: 'var(--status-red)' };
    }
    return {};
  };


  return (
    <div>
      {/* Success Modal */}
      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content success-modal">
            <CheckCircle size={64} className="success-icon" />
            <h2>¡Registro Guardado!</h2>
            <p>Los datos del chofer se han actualizado correctamente en el sistema.</p>
            <button className="btn btn-primary" onClick={() => setShowSuccessModal(false)}>
              LISTO / ACEPTAR
            </button>
          </div>
        </div>
      )}

      <div className="panel-card search-bg">
        <h2 className="section-title">Buscador de Chofer / DNI</h2>
        <div className="action-bar search-bar">
          <div className="search-input-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Ingresa el DNI a buscar..."
              value={searchDni}
              onChange={(e) => setSearchDni(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="btn btn-primary" onClick={handleSearch}>BUSCAR</button>
          <button className="btn btn-outline" onClick={handleClear}>
            <XCircle size={18} /> LIMPIAR
          </button>
        </div>
      </div>

      {statusMsg.text && <div className={`alert alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      {/* Access Status Banner */}
      {activeDni && (
        <div 
          className="panel-card banner-status" 
          style={{ 
            background: criticalExpirations.length > 0 ? 'var(--status-red)' : '#dcfce7',
            border: `2px solid ${criticalExpirations.length > 0 ? 'var(--primary-red)' : '#22c55e'}`,
            color: criticalExpirations.length > 0 ? 'var(--primary-red)' : '#166534'
          }}
        >
          <div className="banner-label">Estado de Acceso</div>
          <div className="banner-text">
            {criticalExpirations.length > 0 ? 'INHABILITADO' : 'HABILITADO'}
          </div>
          {criticalExpirations.length > 0 && <div className="banner-warning">¡ATENCIÓN! Documentación Vencida</div>}
          
          <div style={{ marginTop: '0.5rem', opacity: 0.8, fontSize: '0.85rem', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '0.5rem' }}>
            Última actualización: <strong>{formatDateTimeDisplay(formData.updated_at)}</strong>
          </div>
        </div>
      )}

      {criticalExpirations.length > 0 && (
        <div className="alert alert-error expired-list">
          <h3><AlertTriangle size={20} /> Vencimientos Detectados</h3>
          <ul>
            {criticalExpirations.map((label, idx) => (
              <li key={`red-${idx}`}><strong>Vencido:</strong> {label}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="panel-card">
        <div className="form-header">
          <h2 className="form-title">
            {activeDni ? `Formulario Chofer DNI: ${activeDni}` : 'Formulario Vacío'}
          </h2>
          <div className="header-actions">
             <button 
               className="btn btn-primary" 
               onClick={handleSave} 
               disabled={isSaving}
             >
               <Save size={18} /> {isSaving ? 'GUARDANDO...' : (isExisting ? 'ACTUALIZAR DATOS' : 'GUARDAR / REGISTRAR')}
             </button>
             {isExisting && (
               <button className="btn btn-danger" onClick={handleDelete} disabled={isSaving || !activeDni}>
                 <Trash2 size={18} /> ELIMINAR
               </button>
             )}
          </div>
        </div>

        <div className="form-grid info-grid">
          <div className="form-group">
             <label>Nombre y Apellido</label>
             <input type="text" className="form-control" value={formData.NOMBRE || ''} onChange={e => setFormData({...formData, NOMBRE: e.target.value})} />
          </div>
          <div className="form-group">
             <label>Teléfono</label>
             <input type="text" className="form-control" value={formData.TELEFONO || ''} onChange={e => setFormData({...formData, TELEFONO: e.target.value})} />
          </div>
          <div className="form-group">
             <label>Patente Tractor</label>
             <input type="text" className="form-control" value={formData.PAT_TRACTOR || ''} onChange={e => setFormData({...formData, PAT_TRACTOR: e.target.value})} />
          </div>
          <div className="form-group">
             <label>Patente Semi / Batea</label>
             <input type="text" className="form-control" value={formData.PAT_SEMI || ''} onChange={e => setFormData({...formData, PAT_SEMI: e.target.value})} />
          </div>
        </div>

        <h3 className="sub-section-title">Vencimientos</h3>
        
        {(() => {
          const isRnpqMissing = isMissing(formData.VENC_RNPQ);
          const isRnpqExpired = getDateStatus(formData.VENC_RNPQ) === 'expired';
          const isRnpqValid = formData.CARGA_SODA && !isRnpqMissing && !isRnpqExpired;
          
          let boxBg = 'var(--bg-card)';
          let boxBorder = '1px solid var(--border-color)';
          let titleColor = 'inherit';
          let dashColor = '#86efac';
          
          if (formData.CARGA_SODA) {
             if (isRnpqValid) {
               boxBg = '#f0fdf4';
               boxBorder = '2px solid #22c55e';
               titleColor = '#166534';
               dashColor = '#86efac';
             } else {
               boxBg = '#fef2f2';
               boxBorder = '2px solid #ef4444';
               titleColor = '#991b1b';
               dashColor = '#fca5a5';
             }
          }

          return (
            <div style={{ marginBottom: '1.5rem', padding: '1.5rem', background: boxBg, borderRadius: '8px', border: boxBorder, transition: 'all 0.3s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <input 
                  type="checkbox" 
                  id="carga_soda" 
                  checked={formData.CARGA_SODA || false}
                  onChange={e => setFormData({...formData, CARGA_SODA: e.target.checked})}
                  style={{ width: '24px', height: '24px', cursor: 'pointer' }}
                />
                <label htmlFor="carga_soda" style={{ fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', margin: 0, color: titleColor }}>
                  Camión carga/descarga producto SODA
                </label>
                <a 
                  href="https://dominio-rnpq.minseg.gob.ar/index.php" 
                  target="_blank" 
                  rel="noreferrer"
                  className="btn btn-outline"
                  style={{ marginLeft: 'auto', fontSize: '0.85rem', padding: '0.4rem 1rem' }}
                >
                  Abrir Web MinSeg (RNPQ)
                </a>
              </div>
              
              {formData.CARGA_SODA && (
                <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: `1px dashed ${dashColor}`, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: 'bold', fontSize: '1rem', color: titleColor, marginBottom: '0.5rem' }}>
                      Vencimiento RNPQ (SODA) <span className="req-star">*</span>
                    </label>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: isRnpqValid ? '#15803d' : '#b91c1c' }}>
                      {isRnpqValid ? '✔ Vencimiento cargado y al día.' : '⚠ Este dato es obligatorio y crítico para permitir el acceso.'}
                    </p>
                  </div>
                  <div style={{ width: '250px' }}>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={formData.VENC_RNPQ || ''} 
                      onChange={e => setFormData({...formData, VENC_RNPQ: e.target.value || null})}
                      style={{ ...getStyleForDate('VENC_RNPQ'), fontSize: '1.1rem', padding: '0.75rem', fontWeight: 'bold' }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        <div className="form-grid dates-grid">
          {Object.entries(dateFieldNames).map(([fieldKey, label]) => {
            const currentCriticalFields = formData.CARGA_SODA ? [...BASE_CRITICAL_FIELDS, 'VENC_RNPQ'] : BASE_CRITICAL_FIELDS;
            return (
              <div className="form-group" key={fieldKey}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label>
                    {label} 
                    {currentCriticalFields.includes(fieldKey) && (getDateStatus(formData[fieldKey]) === 'expired' || isMissing(formData[fieldKey])) && <span className="req-star">*</span>}
                  </label>
                  {fieldKey === 'FORM_931' && (
                    <button 
                      type="button" 
                      className={`btn-mono ${String(formData[fieldKey] || '').startsWith('MONO') ? 'active' : ''}`}
                      onClick={toggleMonotributista}
                    >
                      MONOTRIBUTO
                    </button>
                  )}
                </div>
                {fieldKey === 'FORM_931' && String(formData[fieldKey] || '').startsWith('MONO') ? (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <div className="form-control mono-field" style={{ flex: '0 0 auto', padding: '0 10px', fontSize: '0.75rem' }}>MONO</div>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={String(formData[fieldKey] || '').replace('MONO ', '')} 
                      onChange={e => setFormData({...formData, [fieldKey]: `MONO ${e.target.value}`})}
                      style={{ flex: 1 }}
                    />
                  </div>
                ) : (
                  <input 
                    type="date" 
                    className="form-control" 
                    value={formData[fieldKey] || ''} 
                    onChange={e => setFormData({...formData, [fieldKey]: e.target.value || null})}
                    style={getStyleForDate(fieldKey)}
                  />
                )}
             </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
