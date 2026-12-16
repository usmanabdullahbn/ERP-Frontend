import { useEffect, useState } from 'react';
import { Plus, AlertTriangle, Pencil } from 'lucide-react';
import api from '../api/client';
import PageLayout from '../components/PageLayout';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import FilterBar, { matchesSearch } from '../components/FilterBar';
import { useAuth } from '../context/AuthContext';
import { formatMoney, formatAltQty } from '../components/ui';

const empty = { sku: '', name: '', category: '', unit: 'pcs', altUnit: '', altUnitFactor: 0, type: 'STOCK', costPrice: 0, salePrice: 0, taxRate: 0, reorderLevel: 0, openingStock: 0, salesAccount: '', cogsAccount: '', inventoryAccount: '' };

export default function Products() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('inventory.manage');
  const [products, setProducts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [detail, setDetail] = useState(null);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');

  const load = () => api.get('/products').then((res) => setProducts(res.data)).catch(() => setLoadError('Could not load products.'));
  useEffect(() => {
    load();
    api.get('/accounts').then((res) => setAccounts(res.data || [])).catch(() => {});
  }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setError(''); setModalOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      ...p,
      altUnit: p.altUnit || '',
      altUnitFactor: p.altUnitFactor || 0,
      openingStock: Number(p.totalStock || 0),
      salesAccount: p.salesAccount || '',
      cogsAccount: p.cogsAccount || '',
      inventoryAccount: p.inventoryAccount || ''
    });
    setError('');
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/products/${editing._id}`, form);
      } else {
        await api.post('/products', form);
      }
      setModalOpen(false);
      setForm(empty);
      setEditing(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save product.');
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = async (p) => {
    setDetail(p);
    const { data } = await api.get(`/products/${p._id}/movements`);
    setMovements(data);
  };

  const money = formatMoney;

  const isLow = (p) => p.type === 'STOCK' && p.totalStock <= p.reorderLevel;
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))].sort();

  const filteredProducts = products.filter((p) =>
    (!typeFilter || p.type === typeFilter) &&
    (!categoryFilter || p.category === categoryFilter) &&
    (!stockFilter ||
      (stockFilter === 'LOW' && isLow(p)) ||
      (stockFilter === 'OUT' && p.type === 'STOCK' && Number(p.totalStock || 0) <= 0) ||
      (stockFilter === 'IN' && p.type === 'STOCK' && !isLow(p))) &&
    matchesSearch(search, p.sku, p.name, p.category, p.unit, p.salePrice)
  );
  const hasFilters = !!(search || typeFilter || categoryFilter || stockFilter);
  const clearFilters = () => { setSearch(''); setTypeFilter(''); setCategoryFilter(''); setStockFilter(''); };

  const columns = [
    { key: 'sku', label: 'SKU' },
    { key: 'name', label: 'Name' },
    { key: 'type', label: 'Type' },
    { key: 'unit', label: 'Unit' },
    { key: 'salePrice', label: 'Sale Price', align: 'right', mono: true, render: (r) => money(r.salePrice) },
    {
      key: 'totalStock', label: 'Stock', align: 'right', mono: true,
      render: (r) => (
        <>
          <span className={r.type === 'STOCK' && r.totalStock <= r.reorderLevel ? 'text-ledger-rose flex items-center justify-end gap-1' : ''}>
            {r.type === 'STOCK' && r.totalStock <= r.reorderLevel && <AlertTriangle size={12} />}
            {r.type === 'STOCK' ? r.totalStock : '—'}
          </span>
          {r.type === 'STOCK' && formatAltQty(r.totalStock, r) && (
            <span className="block text-xs text-slate-400">{formatAltQty(r.totalStock, r)}</span>
          )}
        </>
      )
    },
    { key: 'actions', label: '', align: 'right', render: (r) => (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); openEdit(r); }}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 p-2 text-slate-500 hover:text-ink-900 hover:border-slate-300"
          title="Edit product"
        >
          <Pencil size={16} />
        </button>
      ) } 
  ];

  return (
    <PageLayout
      title="Products"
      actions={canManage && (
        <button onClick={openCreate} className="flex items-center gap-1.5 btn-primary">
          <Plus size={15} /> New Product
        </button>
      )}
    >
      {loadError && <div className="mb-4 text-sm bg-ledger-roseLight text-ledger-rose px-3 py-2 rounded-lg">{loadError}</div>}
      <FilterBar search={search} onSearch={setSearch} placeholder="Search SKU, name, category…" showClear={hasFilters} onClear={clearFilters}>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-auto">
          <option value="">All types</option>
          <option value="STOCK">Stock item</option>
          <option value="NON_STOCK">Non-stock item</option>
          <option value="SERVICE">Service</option>
        </select>
        {categories.length > 0 && (
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input w-auto">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="input w-auto">
          <option value="">All stock levels</option>
          <option value="IN">In stock</option>
          <option value="LOW">Low / reorder</option>
          <option value="OUT">Out of stock</option>
        </select>
      </FilterBar>
      <DataTable columns={columns} data={filteredProducts} onRowClick={openDetail} emptyMessage={hasFilters ? 'No products match your filters.' : 'No records yet.'} />

      <Modal open={modalOpen} onClose={() => !submitting && setModalOpen(false)} title={editing ? 'Edit Product' : 'New Product'}>
        <form onSubmit={save} className="flex flex-col gap-3">
          {error && <div className="text-sm bg-ledger-roseLight text-ledger-rose px-3 py-2 rounded-lg">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">SKU</span>
              <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Name</span>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Category</span>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Unit</span>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="input" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Alt Unit (optional)</span>
              <input value={form.altUnit} onChange={(e) => setForm({ ...form, altUnit: e.target.value })} placeholder="e.g. length, box" className="input" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">1 {form.altUnit || 'alt unit'} = ? {form.unit || 'units'}</span>
              <input type="number" min="0" step="any" value={form.altUnitFactor} onChange={(e) => setForm({ ...form, altUnitFactor: Number(e.target.value) })} className="input font-figures" />
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Type</span>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input">
              <option value="STOCK">Stock item</option>
              <option value="NON_STOCK">Non-stock item</option>
              <option value="SERVICE">Service</option>
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Cost Price</span>
              <input type="number" min="0" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} className="input font-figures" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Sale Price</span>
              <input type="number" min="0" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })} className="input font-figures" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Tax %</span>
              <input type="number" min="0" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} className="input font-figures" />
            </label>
          </div>
          {form.type === 'STOCK' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Reorder Level</span>
                <input type="number" min="0" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} className="input font-figures" />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Opening Stock</span>
                <input type="number" min="0" value={form.openingStock} onChange={(e) => setForm({ ...form, openingStock: Number(e.target.value) })} className="input font-figures" />
              </label>
            </div>
          )}
          <div className="pt-2 border-t border-slate-200">
            <span className="block text-xs font-semibold text-slate-500 mb-2">Custom GL Accounts (Optional — blank = default uPVC 4000 / 5000 / 1200)</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Sales Account</span>
                <select value={form.salesAccount} onChange={(e) => setForm({ ...form, salesAccount: e.target.value })} className="input text-xs">
                  <option value="">Default (4000 Sales)</option>
                  {accounts.filter((a) => a.type === 'INCOME').map((a) => (
                    <option key={a._id} value={a._id}>{a.code} — {a.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">COGS Account</span>
                <select value={form.cogsAccount} onChange={(e) => setForm({ ...form, cogsAccount: e.target.value })} className="input text-xs">
                  <option value="">Default (5000 COGS)</option>
                  {accounts.filter((a) => a.type === 'EXPENSE').map((a) => (
                    <option key={a._id} value={a._id}>{a.code} — {a.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Inventory Account</span>
                <select value={form.inventoryAccount} onChange={(e) => setForm({ ...form, inventoryAccount: e.target.value })} className="input text-xs">
                  <option value="">Default (1200 Inventory)</option>
                  {accounts.filter((a) => a.type === 'ASSET').map((a) => (
                    <option key={a._id} value={a._id}>{a.code} — {a.name}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <button type="submit" disabled={submitting} className="mt-2 btn-teal disabled:opacity-60">{submitting ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Stock movements — ${detail?.name || ''}`} width="max-w-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-200">
                <th className="py-2 pr-3">Date</th><th className="pr-3">Warehouse</th><th className="pr-3">Direction</th>
                <th className="text-right pr-3">Qty</th><th className="pr-3">Source</th><th>Note</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m._id} className="border-b border-slate-100">
                  <td className="py-2 pr-3 whitespace-nowrap">{new Date(m.date).toLocaleDateString()}</td>
                  <td className="pr-3 whitespace-nowrap">{m.warehouse?.name}</td>
                  <td className={`pr-3 whitespace-nowrap ${m.direction === 'IN' ? 'text-ledger-teal' : 'text-ledger-rose'}`}>{m.direction}</td>
                  <td className="text-right font-figures pr-3 whitespace-nowrap">{m.quantity}</td>
                  <td className="pr-3 whitespace-nowrap">{m.sourceType}</td>
                  <td>{m.note}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr><td colSpan={6} className="text-center text-slate-400 py-6">No stock movements yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </PageLayout>
  );
}
