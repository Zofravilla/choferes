import { useState, useEffect, useMemo } from 'react';
import { Search, Trash2, Filter, CheckSquare, Square, X, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateDisplay, formatDateTimeDisplay } from '../utils/dates';

const ALL_COLUMNS = [
  { id: 'DNI', label: 'DNI' },
  { id: 'NOMBRE', label: 'NOMBRE' },
  { id: 'PAT_TRACTOR', label: 'PAT TRACTOR' },
  { id: 'PAT_SEMI', label: 'PAT SEMI' },
  { id: 'TECNICA_CAMION', label: 'TÉCNICA CAMIÓN' },
  { id: 'TECNICA_BATEA', label: 'TÉCNICA BATEA' },
  { id: 'SEG_TRACTOR', label: 'SEG TRACTOR' },
  { id: 'SEG_BATEA', label: 'SEG BATEA' },
  { id: 'SEG_VIDA', label: 'SEG VIDA' },
  { id: 'ART', label: 'ART' },
  { id: 'FORM_931', label: 'FORM 931' },
  { id: 'LIC_COND', label: 'LIC COND' },
  { id: 'TELEFONO', label: 'TELÉFONO' },
  { id: 'CN_REP', label: 'CLÁUSULA NR' },
  { id: 'CARGA_SODA', label: 'CARGA SODA' },
  { id: 'VENC_RNPQ', label: 'VTO RNPQ' },
  { id: 'updated_at', label: 'MODIFICADO' }
];

export default function Database() {
  const [allChoferes, setAllChoferes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchingProgress, setFetchingProgress] = useState(0);
  const [error, setError] = useState(null);
  
  // Filtering states
  const [globalSearch, setGlobalSearch] = useState('');
  const [columnFilters, setColumnFilters] = useState(
    Object.fromEntries(ALL_COLUMNS.map(col => [col.id, '']))
  );
  
  const [selectedDnis, setSelectedDnis] = useState(new Set());
  const [deleting, setDeleting] = useState(false);

  const fetchAllData = async () => {
    setLoading(true);
    let loadedData = [];
    let from = 0;
    const step = 1000;
    let hasMore = true;

    try {
      while (hasMore) {
        const { data, error: dbError, count } = await supabase
          .from('choferes')
          .select('*', { count: 'exact' })
          .range(from, from + step - 1)
          .order('updated_at', { ascending: false });

        if (dbError) throw dbError;
        
        if (data && data.length > 0) {
          loadedData = [...loadedData, ...data];
          setFetchingProgress(loadedData.length);
          from += step;
          
          // Stop if we got less than the step size or reached the total count
          if (data.length < step || (count !== null && loadedData.length >= count)) {
            hasMore = false;
          }
        } else {
          hasMore = false;
        }
      }
      setAllChoferes(loadedData);
      setError(null);
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Error al cargar la base de datos completa. Verifica la conexión.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleColumnFilterChange = (id, value) => {
    setColumnFilters(prev => ({ ...prev, [id]: value }));
  };

  const clearFilters = () => {
    setGlobalSearch('');
    setColumnFilters(Object.fromEntries(ALL_COLUMNS.map(col => [col.id, ''])));
  };

  // Perform advanced filtering in memory
  const filteredChoferes = useMemo(() => {
    return allChoferes.filter(c => {
      // 1. Global search (DNI, Nombre, Patentes)
      const globalTerm = globalSearch.toLowerCase().trim();
      const matchesGlobal = !globalTerm || (
        String(c.DNI || '').toLowerCase().includes(globalTerm) ||
        String(c.NOMBRE || '').toLowerCase().includes(globalTerm) ||
        String(c.PAT_TRACTOR || '').toLowerCase().includes(globalTerm) ||
        String(c.PAT_SEMI || '').toLowerCase().includes(globalTerm)
      );

      if (!matchesGlobal) return false;

      // 2. Column-specific filters
      for (const [id, value] of Object.entries(columnFilters)) {
        if (value.trim()) {
          const cellValue = String(c[id] || '').toLowerCase();
          const filterValue = value.toLowerCase().trim();
          if (!cellValue.includes(filterValue)) return false;
        }
      }

      return true;
    });
  }, [allChoferes, globalSearch, columnFilters]);

  // Selection handlers
  const toggleSelect = (dni) => {
    setSelectedDnis(prev => {
      const next = new Set(prev);
      if (next.has(dni)) next.delete(dni);
      else next.add(dni);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedDnis.size === filteredChoferes.length && filteredChoferes.length > 0) {
      setSelectedDnis(new Set());
    } else {
      setSelectedDnis(new Set(filteredChoferes.map(c => c.DNI)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDnis.size === 0) return;
    const count = selectedDnis.size;
    if (!window.confirm(`¿Confirmas la eliminación permanente de ${count} registros?`)) return;

    setDeleting(true);
    try {
      const { error: delError } = await supabase
        .from('choferes')
        .delete()
        .in('DNI', Array.from(selectedDnis));

      if (delError) throw delError;
      
      setSelectedDnis(new Set());
      await fetchAllData();
      alert('Registros eliminados correctamente.');
    } catch (err) {
      alert(`Error al eliminar: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="database-container">
      {/* Action Bar */}
      <div className="action-bar" style={{ justifyContent: 'space-between' }}>
        <div className="search-input-wrapper" style={{ maxWidth: '400px' }}>
          <Search className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Buscador rápido..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
          />
        </div>
        
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline btn-sm" onClick={clearFilters}>
             <X size={16} /> Limpiar Filtros
          </button>
          <button className="btn btn-outline btn-sm" onClick={fetchAllData} disabled={loading}>
             Refrescar Datos ({allChoferes.length})
          </button>
        </div>
      </div>

      {/* Selection toolbar */}
      {selectedDnis.size > 0 && (
        <div className="selection-toolbar" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
          <span className="selection-count" style={{ color: 'var(--primary-red)' }}>
            <strong>{selectedDnis.size}</strong> choferes seleccionados para limpieza
          </span>
          <button className="btn btn-danger btn-sm" onClick={handleBulkDelete} disabled={deleting}>
            <Trash2 size={16} /> {deleting ? 'Borrando...' : 'ELIMINAR DEFINITIVAMENTE'}
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setSelectedDnis(new Set())}>
            Cancelar
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {/* Loading state with progress */}
      {loading && allChoferes.length === 0 && (
        <div className="panel-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p>Cargando Base de Datos (+7,000 registros)...</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '1rem' }}>{fetchingProgress}</p>
        </div>
      )}

      <div className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive" style={{ maxHeight: 'calc(100vh - 250px)', borderRadius: 0 }}>
          <table className="data-table maintenance-table">
            <thead>
              <tr className="header-labels">
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <button className="checkbox-btn" onClick={toggleSelectAll}>
                    {selectedDnis.size === filteredChoferes.length && filteredChoferes.length > 0
                      ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </th>
                {ALL_COLUMNS.map(col => (
                  <th key={col.id}>{col.label}</th>
                ))}
              </tr>
              {/* Row of Filter Inputs */}
              <tr className="header-filters">
                <th></th>
                {ALL_COLUMNS.map(col => (
                  <th key={`filter-${col.id}`} style={{ padding: '4px 8px' }}>
                    <input
                      type="text"
                      className="column-filter-input"
                      placeholder="Filtrar..."
                      value={columnFilters[col.id]}
                      onChange={(e) => handleColumnFilterChange(col.id, e.target.value)}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredChoferes.map((c) => (
                <tr key={c.DNI} className={selectedDnis.has(c.DNI) ? 'row-selected' : ''}>
                  <td style={{ textAlign: 'center' }}>
                    <button className="checkbox-btn" onClick={() => toggleSelect(c.DNI)}>
                      {selectedDnis.has(c.DNI)
                        ? <CheckSquare size={18} className="check-active" /> : <Square size={18} />}
                    </button>
                  </td>
                  <td><strong>{c.DNI}</strong></td>
                  <td>{c.NOMBRE}</td>
                  <td>{c.PAT_TRACTOR}</td>
                  <td>{c.PAT_SEMI}</td>
                  <td>{formatDateDisplay(c.TECNICA_CAMION)}</td>
                  <td>{formatDateDisplay(c.TECNICA_BATEA)}</td>
                  <td>{formatDateDisplay(c.SEG_TRACTOR)}</td>
                  <td>{formatDateDisplay(c.SEG_BATEA)}</td>
                  <td>{formatDateDisplay(c.SEG_VIDA)}</td>
                  <td>{formatDateDisplay(c.ART)}</td>
                  <td>{formatDateDisplay(c.FORM_931)}</td>
                  <td>{formatDateDisplay(c.LIC_COND)}</td>
                  <td>{c.TELEFONO}</td>
                  <td>{c.CN_REP}</td>
                  <td style={{ textAlign: 'center' }}>{c.CARGA_SODA ? 'Sí' : '-'}</td>
                  <td>{c.CARGA_SODA ? formatDateDisplay(c.VENC_RNPQ) : '-'}</td>
                  <td><span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>{formatDateTimeDisplay(c.updated_at)}</span></td>
                </tr>
              ))}
              {filteredChoferes.length === 0 && !loading && (
                <tr>
                  <td colSpan={ALL_COLUMNS.length + 1} style={{ textAlign: 'center', padding: '3rem' }}>
                    No se encontraron registros con los filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <div style={{ marginTop: '0.5rem', color: 'var(--text-light)', fontSize: '0.8rem' }}>
        Mostrando {filteredChoferes.length} de {allChoferes.length} registros totales.
      </div>
    </div>
  );
}
