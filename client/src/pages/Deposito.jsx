import { useState } from 'react';
import { Search, Save, AlertTriangle, CheckCircle, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDateStatus } from '../utils/dates';
import logo from '../assets/logo.svg';

export default function Deposito() {
  const [searchPatente, setSearchPatente] = useState('');
  const [activeChofer, setActiveChofer] = useState(null);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [vencRnpq, setVencRnpq] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleSearch = async () => {
    setStatusMsg({ type: '', text: '' });
    setActiveChofer(null);
    setVencRnpq(null);

    if (!searchPatente.trim()) return;

    try {
      const searchTerm = searchPatente.trim().toUpperCase();
      const { data, error } = await supabase
        .from('choferes')
        .select('*')
        .or(`PAT_TRACTOR.ilike.%${searchTerm}%,PAT_SEMI.ilike.%${searchTerm}%`)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (error) throw error;

      if (data && data.length > 0) {
        setActiveChofer(data[0]);
        setVencRnpq(data[0].VENC_RNPQ || null);
        setStatusMsg({ type: 'success', text: `Camión encontrado.` });
      } else {
        setStatusMsg({ type: 'warning', text: `No se encontró ningún registro para la patente: ${searchTerm}` });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Error en la búsqueda. Verifica la conexión.' });
    }
  };

  const handleSave = async () => {
    if (!activeChofer) return;
    setIsSaving(true);
    setStatusMsg({ type: '', text: '' });
    
    try {
      const { error } = await supabase
        .from('choferes')
        .update({ 
          VENC_RNPQ: vencRnpq,
          updated_at: new Date().toISOString()
        })
        .eq('DNI', activeChofer.DNI);

      if (error) throw error;

      setShowSuccessModal(true);
      setActiveChofer(prev => ({ ...prev, VENC_RNPQ: vencRnpq }));
    } catch (err) {
      console.error('Save Error:', err);
      const msg = `Error al guardar: ${err.message}`;
      setStatusMsg({ type: 'error', text: msg });
      alert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const isMissing = (val) => {
    if (val === null || val === undefined) return true;
    const str = val.toString().trim();
    return str === '' || str === 'null' || str === 'undefined' || str === '0000-00-00' || str === 'Invalid Date';
  };

  const isRnpqMissing = isMissing(vencRnpq);
  const isRnpqExpired = getDateStatus(vencRnpq) === 'expired';
  const isRnpqValid = activeChofer?.CARGA_SODA && !isRnpqMissing && !isRnpqExpired;

  let boxBg = 'var(--bg-card)';
  let boxBorder = '1px solid var(--border-color)';
  let titleColor = 'inherit';
  let dashColor = '#86efac';

  if (activeChofer && activeChofer.CARGA_SODA) {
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

  const getStyleForDate = () => {
    if (isRnpqMissing || isRnpqExpired) {
      return { borderColor: 'var(--primary-red)', backgroundColor: 'var(--status-red)' };
    }
    return {};
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header exclusivo para Depósito */}
      <header className="header" style={{ justifyContent: 'center' }}>
        <div className="header-brand">
          <img src={logo} alt="Zofravilla Logo" className="header-logo" />
          <h1 className="header-title">CONTROL DEPÓSITO - SODA</h1>
        </div>
      </header>

      <main style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
        
        {/* Success Modal */}
        {showSuccessModal && (
          <div className="modal-overlay">
            <div className="modal-content success-modal">
              <CheckCircle size={64} className="success-icon" />
              <h2>¡Verificación Actualizada!</h2>
              <p>El vencimiento RNPQ se ha guardado correctamente.</p>
              <button className="btn btn-primary" onClick={() => setShowSuccessModal(false)}>
                LISTO / ACEPTAR
              </button>
            </div>
          </div>
        )}

        <div className="panel-card search-bg" style={{ marginBottom: '2rem' }}>
          <h2 className="section-title"><Truck size={20} style={{ marginRight: '8px' }}/> Buscar Camión (Tractor o Semi)</h2>
          <div className="action-bar search-bar">
            <div className="search-input-wrapper">
              <Search className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Ingresa la patente..."
                value={searchPatente}
                onChange={(e) => setSearchPatente(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <button className="btn btn-primary" onClick={handleSearch}>BUSCAR</button>
          </div>
        </div>

        {statusMsg.text && <div className={`alert alert-${statusMsg.type}`} style={{ marginBottom: '2rem' }}>{statusMsg.text}</div>}

        {activeChofer && (
          <div className="panel-card" style={{ marginBottom: '2rem' }}>
            <h2 className="form-title" style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              Datos del Ingreso
            </h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
              <div>
                <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Chofer</p>
                <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{activeChofer.NOMBRE || 'N/A'} (DNI: {activeChofer.DNI})</p>
              </div>
              <div>
                <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Patentes Registradas</p>
                <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>Tractor: {activeChofer.PAT_TRACTOR || '-'} | Semi: {activeChofer.PAT_SEMI || '-'}</p>
              </div>
            </div>

            <h3 className="sub-section-title">Verificación de Producto</h3>
            
            {!activeChofer.CARGA_SODA ? (
              <div style={{ padding: '1.5rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                <p style={{ color: '#4b5563', fontSize: '1.1rem', margin: 0 }}>
                  Este camión <strong>NO</strong> fue marcado por portería como transporte de SODA.
                </p>
              </div>
            ) : (
              <div style={{ padding: '1.5rem', background: boxBg, borderRadius: '8px', border: boxBorder, transition: 'all 0.3s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <AlertTriangle size={24} color={titleColor} />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', margin: 0, color: titleColor }}>
                    Camión marcado para SODA
                  </h3>
                  <a 
                    href="https://dominio-rnpq.minseg.gob.ar/index.php" 
                    target="_blank" 
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ marginLeft: 'auto', fontSize: '0.9rem', padding: '0.5rem 1.25rem', backgroundColor: '#fff' }}
                  >
                    Abrir Web MinSeg (RNPQ)
                  </a>
                </div>
                
                <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: `1px dashed ${dashColor}`, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: 'bold', fontSize: '1.1rem', color: titleColor, marginBottom: '0.5rem' }}>
                      Vencimiento RNPQ (SODA)
                    </label>
                    <p style={{ margin: 0, fontSize: '0.95rem', color: isRnpqValid ? '#15803d' : '#b91c1c' }}>
                      {isRnpqValid ? '✔ Vencimiento cargado y al día.' : '⚠ Faltante o vencido. Verifique y actualice.'}
                    </p>
                  </div>
                  <div style={{ width: '250px' }}>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={vencRnpq || ''} 
                      onChange={e => setVencRnpq(e.target.value || null)}
                      style={{ ...getStyleForDate(), fontSize: '1.1rem', padding: '0.75rem', fontWeight: 'bold' }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button 
                    className="btn btn-primary" 
                    onClick={handleSave}
                    disabled={isSaving}
                    style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}
                  >
                    <Save size={20} style={{ marginRight: '8px' }}/>
                    {isSaving ? 'GUARDANDO...' : 'ACTUALIZAR VERIFICACIÓN'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
