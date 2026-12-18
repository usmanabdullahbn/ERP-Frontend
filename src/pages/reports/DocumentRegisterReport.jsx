import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import api from '../../api/client';
import PageLayout from '../../components/PageLayout';
import Badge from '../../components/Badge';
import ReportExportButtons from '../../components/ReportExportButtons';
import MultiSelect from '../../components/MultiSelect';
import FilterBar, { matchesSearch, filterNote } from '../../components/FilterBar';
import JvLink from '../../components/JvLink';
import { downloadReportPdf, downloadReportExcel } from '../../components/reportExport';
import { formatMoney, formatDate, firstOfMonthLocalISODate, lastOfMonthLocalISODate } from '../../components/ui';

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted (Unpaid)' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'VOID', label: 'Void / Cancelled' }
];

const ACTIVE_STATUSES = new Set(['POSTED', 'PARTIALLY_PAID', 'PAID']);

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

export default function DocumentRegisterReport({
  title,
  subtitleText,
  endpoint,
  partyEndpoint,
  partyQueryKey,
  partyLabel,
  partyPluralLabel,
  numberKey,
  numberLabel,
  detailBasePath,
  priceKey,
  priceLabel,
  paidLabel
}) {
  const [data, setData] = useState(null);
  const [parties, setParties] = useState([]);
  const [partyIds, setPartyIds] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [from, setFrom] = useState(firstOfMonthLocalISODate());
  const [to, setTo] = useState(lastOfMonthLocalISODate());
  const [quickTab, setQuickTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [includeItemsInExport, setIncludeItemsInExport] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(partyEndpoint).then((res) => setParties(res.data || [])).catch(() => {});
  }, [partyEndpoint]);

  const run = () => {
    setLoading(true);
    setError('');
    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;
    if (partyIds.length) params[partyQueryKey] = partyIds.join(',');
    if (selectedStatuses.length) params.status = selectedStatuses.join(',');

    api.get(endpoint, { params })
      .then((res) => {
        setData(res.data);
        setExpanded({});
      })
      .catch(() => setError(`Could not load ${title.toLowerCase()}.`))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    run();
    // Auto-load current month on first visit so the register is ready immediately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const money = formatMoney;

  const searchFilteredRows = useMemo(() => {
    const rows = data?.rows || [];
    return rows.filter((r) => {
      const itemText = (r.items || []).map((it) => `${it.sku} ${it.productName}`).join(' ');
      return matchesSearch(
        search,
        r[numberKey],
        r.docRef,
        r.partyName,
        r.partyCode,
        r.jvNumber,
        r.status,
        r.notes,
        r.createdByName,
        itemText
      );
    });
  }, [data?.rows, search, numberKey]);

  const tabCounts = useMemo(() => {
    const c = { ALL: searchFilteredRows.length, ACTIVE: 0, DRAFT: 0, PAID: 0, PARTIALLY_PAID: 0, POSTED: 0, VOID: 0 };
    for (const r of searchFilteredRows) {
      if (ACTIVE_STATUSES.has(r.status)) c.ACTIVE += 1;
      if (r.status === 'VOID') c.VOID += 1;
      else if (r.status === 'PAID') c.PAID += 1;
      else if (r.status === 'PARTIALLY_PAID') c.PARTIALLY_PAID += 1;
      else if (r.status === 'POSTED') c.POSTED += 1;
      else c.DRAFT += 1;
    }
    return c;
  }, [searchFilteredRows]);

  const visibleRows = useMemo(() => {
    return searchFilteredRows.filter((r) => {
      if (quickTab === 'ALL') return true;
      if (quickTab === 'ACTIVE') return ACTIVE_STATUSES.has(r.status);
      if (quickTab === 'DRAFT') return !ACTIVE_STATUSES.has(r.status) && r.status !== 'VOID';
      return r.status === quickTab;
    });
  }, [searchFilteredRows, quickTab]);

  const stats = useMemo(() => {
    const s = {
      totalCount: visibleRows.length,
      activeCount: 0,
      draftCount: 0,
      voidCount: 0,
      activeQty: 0,
      activeGross: 0,
      activeDiscount: 0,
      activeNet: 0,
      activeTax: 0,
      activeGrandTotal: 0,
      activePaid: 0,
      activeBalanceDue: 0,
      draftQty: 0,
      draftGrandTotal: 0,
      voidQty: 0,
      voidGrandTotal: 0
    };

    for (const r of visibleRows) {
      if (ACTIVE_STATUSES.has(r.status)) {
        s.activeCount += 1;
        s.activeQty = round2(s.activeQty + Number(r.quantity || 0));
        s.activeGross = round2(s.activeGross + Number(r.grossAmount || 0));
        s.activeDiscount = round2(s.activeDiscount + Number(r.discount || 0));
        s.activeNet = round2(s.activeNet + Number(r.netAmount || 0));
        s.activeTax = round2(s.activeTax + Number(r.tax || 0));
        s.activeGrandTotal = round2(s.activeGrandTotal + Number(r.grandTotal || 0));
        s.activePaid = round2(s.activePaid + Number(r.amountPaid || 0));
        s.activeBalanceDue = round2(s.activeBalanceDue + Number(r.balanceDue || 0));
      } else if (r.status === 'VOID') {
        s.voidCount += 1;
        s.voidQty = round2(s.voidQty + Number(r.quantity || 0));
        s.voidGrandTotal = round2(s.voidGrandTotal + Number(r.grandTotal || 0));
      } else {
        s.draftCount += 1;
        s.draftQty = round2(s.draftQty + Number(r.quantity || 0));
        s.draftGrandTotal = round2(s.draftGrandTotal + Number(r.grandTotal || 0));
      }
    }
    return s;
  }, [visibleRows]);

  const allExpanded = visibleRows.length > 0 && visibleRows.every((r) => expanded[r._id]);
  const toggleRow = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleAllRows = () => {
    if (allExpanded) {
      setExpanded({});
    } else {
      const next = {};
      visibleRows.forEach((r) => { next[r._id] = true; });
      setExpanded(next);
    }
  };

  const partyNames = parties.filter((p) => partyIds.includes(p._id)).map((p) => p.name).join(', ');
  const statusLabels = STATUS_OPTIONS.filter((s) => selectedStatuses.includes(s.value)).map((s) => s.label).join(', ');
  const exportSubtitle =
    `Period: ${from ? formatDate(from) : 'inception'} to ${to ? formatDate(to) : 'today'}` +
    `${partyNames ? ` — ${partyLabel}: ${partyNames}` : ''}` +
    `${statusLabels ? ` — Status: ${statusLabels}` : ''}` +
    `${filterNote(search, ['Tab', quickTab !== 'ALL' ? quickTab : ''])}`;

  const buildExportPayload = () => {
    if (!includeItemsInExport) {
      const columns = [
        { key: 'date', label: 'Date', date: true },
        { key: numberKey, label: numberLabel },
        { key: 'docRef', label: 'Doc #' },
        { key: 'partyDisplay', label: partyLabel },
        { key: 'statusLabel', label: 'Status' },
        { key: 'jvNumber', label: 'JV #' },
        { key: 'quantity', label: 'Qty', align: 'right' },
        { key: 'grossAmount', label: 'Gross', align: 'right', money: true },
        { key: 'discount', label: 'Discount', align: 'right', money: true },
        { key: 'tax', label: 'Tax', align: 'right', money: true },
        { key: 'grandTotal', label: 'Grand Total', align: 'right', money: true },
        { key: 'amountPaid', label: paidLabel, align: 'right', money: true },
        { key: 'balanceDue', label: 'Balance Due', align: 'right', money: true },
        { key: 'createdByName', label: 'Created By' }
      ];

      const rows = visibleRows.map((r) => ({
        ...r,
        docRef: r.docRef || '-',
        partyDisplay: r.partyCode ? `${r.partyName} (${r.partyCode})` : r.partyName,
        statusLabel: r.status.replace(/_/g, ' '),
        jvNumber: r.jvNumber || '-',
        createdByName: r.createdByName || '-'
      }));

      if (stats.draftCount > 0) {
        rows.push({
          _bold: true,
          date: '',
          [numberKey]: `Draft Subtotal (${stats.draftCount})`,
          docRef: '',
          partyDisplay: 'Not posted to ledger',
          statusLabel: 'DRAFT',
          jvNumber: '-',
          quantity: stats.draftQty,
          grossAmount: '',
          discount: '',
          tax: '',
          grandTotal: stats.draftGrandTotal,
          amountPaid: 0,
          balanceDue: 0,
          createdByName: ''
        });
      }

      if (stats.voidCount > 0) {
        rows.push({
          _bold: true,
          date: '',
          [numberKey]: `Void Subtotal (${stats.voidCount})`,
          docRef: '',
          partyDisplay: 'Reversed / Cancelled',
          statusLabel: 'VOID',
          jvNumber: '-',
          quantity: stats.voidQty,
          grossAmount: '',
          discount: '',
          tax: '',
          grandTotal: stats.voidGrandTotal,
          amountPaid: 0,
          balanceDue: 0,
          createdByName: ''
        });
      }

      const totals = [
        `Active Total (${stats.activeCount})`,
        '',
        '',
        `All Docs: ${stats.totalCount}`,
        '',
        '',
        stats.activeQty,
        money(stats.activeGross),
        money(stats.activeDiscount),
        money(stats.activeTax),
        money(stats.activeGrandTotal),
        money(stats.activePaid),
        money(stats.activeBalanceDue),
        ''
      ];

      return { title, subtitle: exportSubtitle, columns, rows, totals };
    }

    // Detailed export with indented line items under each document
    const columns = [
      { key: 'date', label: 'Date', date: true },
      { key: 'docOrSku', label: `${numberLabel} / SKU` },
      { key: 'partyOrItem', label: `${partyLabel} / Item` },
      { key: 'statusOrWh', label: 'Status / Warehouse' },
      { key: 'jvNumber', label: 'JV #' },
      { key: 'qtyDisplay', label: 'Qty', align: 'right' },
      { key: 'rate', label: priceLabel, align: 'right', money: true },
      { key: 'discount', label: 'Discount', align: 'right', money: true },
      { key: 'tax', label: 'Tax', align: 'right', money: true },
      { key: 'grandTotal', label: 'Amount', align: 'right', money: true },
      { key: 'amountPaid', label: paidLabel, align: 'right', money: true },
      { key: 'balanceDue', label: 'Balance Due', align: 'right', money: true }
    ];

    const rows = [];
    for (const r of visibleRows) {
      rows.push({
        _bold: true,
        date: r.date,
        docOrSku: r[numberKey],
        partyOrItem: r.partyCode ? `${r.partyName} (${r.partyCode})` : r.partyName,
        statusOrWh: r.status.replace(/_/g, ' '),
        jvNumber: r.jvNumber || '-',
        qtyDisplay: r.quantity,
        rate: '',
        discount: r.discount,
        tax: r.tax,
        grandTotal: r.grandTotal,
        amountPaid: r.amountPaid,
        balanceDue: r.balanceDue
      });

      for (const it of r.items || []) {
        rows.push({
          _bold: false,
          date: '',
          docOrSku: `   ${it.sku || '-'}`,
          partyOrItem: `   ${it.productName}`,
          statusOrWh: it.warehouseName || '-',
          jvNumber: '',
          qtyDisplay: `${it.quantity} ${it.unit || ''}`.trim(),
          rate: it[priceKey],
          discount: it.discount,
          tax: it.tax,
          grandTotal: it.lineTotal,
          amountPaid: '',
          balanceDue: ''
        });
      }
    }

    const totals = [
      `Active Total (${stats.activeCount})`,
      `Drafts: ${stats.draftCount} (${money(stats.draftGrandTotal)})`,
      `Void: ${stats.voidCount} (${money(stats.voidGrandTotal)})`,
      '',
      '',
      stats.activeQty,
      '',
      money(stats.activeDiscount),
      money(stats.activeTax),
      money(stats.activeGrandTotal),
      money(stats.activePaid),
      money(stats.activeBalanceDue)
    ];

    return { title: `${title} (Detailed)`, subtitle: exportSubtitle, columns, rows, totals };
  };

  const exportPdf = () => downloadReportPdf(buildExportPayload());
  const exportExcel = () => downloadReportExcel(buildExportPayload());

  const QUICK_TABS = [
    { id: 'ALL', label: `All (${tabCounts.ALL})` },
    { id: 'ACTIVE', label: `Active (${tabCounts.ACTIVE})` },
    { id: 'DRAFT', label: `Draft (${tabCounts.DRAFT})` },
    { id: 'PAID', label: `Paid (${tabCounts.PAID})` },
    { id: 'PARTIALLY_PAID', label: `Partial (${tabCounts.PARTIALLY_PAID})` },
    { id: 'POSTED', label: `Unpaid (${tabCounts.POSTED})` },
    { id: 'VOID', label: `Void (${tabCounts.VOID})` }
  ];

  const hasLocalFilters = Boolean(search || quickTab !== 'ALL');

  return (
    <PageLayout
      title={title}
      subtitle={subtitleText}
      actions={data && <ReportExportButtons onPdf={exportPdf} onExcel={exportExcel} />}
    >
      {error && <div className="mb-4 text-sm bg-ledger-roseLight text-ledger-rose px-3 py-2 rounded-lg">{error}</div>}

      {/* Top Server Filter Controls */}
      <div className="flex items-end gap-3 mb-4 flex-wrap">
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">{partyLabel}</span>
          <MultiSelect
            className="min-w-[200px]"
            options={parties.map((p) => ({ value: p._id, label: p.code ? `${p.name} (${p.code})` : p.name }))}
            selected={partyIds}
            onChange={setPartyIds}
            placeholder={`All ${partyPluralLabel}`}
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">Status</span>
          <MultiSelect
            className="min-w-[190px]"
            options={STATUS_OPTIONS}
            selected={selectedStatuses}
            onChange={setSelectedStatuses}
            placeholder="All statuses"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
        </label>

        <button onClick={run} disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? 'Running…' : 'Run Report'}
        </button>

        {(from || to) && (
          <button
            type="button"
            onClick={() => { setFrom(''); setTo(''); }}
            className="btn-ghost text-xs"
            title="Clear dates to include all history"
          >
            All Dates
          </button>
        )}
      </div>

      {!data && loading && (
        <div className="text-center py-12 text-slate-400">Loading register…</div>
      )}

      {data && (
        <>
          {/* 4 Smart KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">Total Documents</div>
              <div className="font-figures text-2xl font-semibold text-ink-900 mt-1">{stats.totalCount}</div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] font-medium">
                <span className="px-2 py-0.5 rounded-full bg-ledger-tealLight text-ledger-teal">{stats.activeCount} Active</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{stats.draftCount} Draft</span>
                <span className="px-2 py-0.5 rounded-full bg-ledger-roseLight text-ledger-rose">{stats.voidCount} Void</span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">Active Posted Total</div>
              <div className="font-figures text-2xl font-semibold text-ink-900 mt-1">{money(stats.activeGrandTotal)}</div>
              <div className="text-[11px] text-slate-500 mt-2">
                Net: {money(stats.activeNet)}
                {stats.activeDiscount > 0 ? ` · Disc: ${money(stats.activeDiscount)}` : ''}
                {stats.activeTax > 0 ? ` · Tax: ${money(stats.activeTax)}` : ''}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{paidLabel} &amp; Balance Due</div>
              <div className="font-figures text-xl font-semibold text-ledger-rose mt-1">
                {money(stats.activeBalanceDue)} <span className="text-xs font-normal text-slate-400">due</span>
              </div>
              <div className="text-[11px] text-ledger-teal font-medium mt-2">
                {paidLabel}: {money(stats.activePaid)}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">Draft &amp; Void (Non-Ledger)</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-xs text-slate-500">Draft ({stats.draftCount}):</span>
                <span className="font-figures text-sm font-semibold text-slate-700">{money(stats.draftGrandTotal)}</span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xs text-ledger-rose">Void ({stats.voidCount}):</span>
                <span className="font-figures text-sm font-semibold text-ledger-rose">{money(stats.voidGrandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Search, Quick Status Pills & Export Detail Toggle */}
          <FilterBar
            search={search}
            onSearch={setSearch}
            placeholder={`Search ${numberLabel.toLowerCase()}, doc #, ${partyLabel.toLowerCase()}, item, JV #, notes…`}
            showClear={hasLocalFilters}
            onClear={() => { setSearch(''); setQuickTab('ALL'); }}
          >
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 flex-wrap">
              {QUICK_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setQuickTab(t.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    quickTab === t.id ? 'bg-white text-ink-900 shadow-sm' : 'text-slate-600 hover:text-ink-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none ml-auto">
              <input
                type="checkbox"
                checked={includeItemsInExport}
                onChange={(e) => setIncludeItemsInExport(e.target.checked)}
                className="rounded border-slate-300 text-ledger-teal focus:ring-ledger-teal"
              />
              Include line items in PDF / Excel
            </label>

            {visibleRows.length > 0 && (
              <button
                type="button"
                onClick={toggleAllRows}
                className="btn-ghost text-xs inline-flex items-center gap-1 py-1.5 px-2.5"
              >
                {allExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </FilterBar>

          {/* Main Register Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-x-auto mb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs uppercase text-slate-500">
                  <th className="py-3 px-2.5 w-8"></th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">{numberLabel}</th>
                  <th className="py-3 px-3">Doc #</th>
                  <th className="py-3 px-3">{partyLabel}</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">JV #</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Gross</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Tax</th>
                  <th className="py-3 px-3 text-right">Grand Total</th>
                  <th className="py-3 px-3 text-right">{paidLabel}</th>
                  <th className="py-3 px-3 text-right">Balance Due</th>
                  <th className="py-3 px-3">Created By</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="text-center py-10 text-slate-400">
                      No documents match the selected filters.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((r) => {
                    const open = Boolean(expanded[r._id]);
                    const isVoid = r.status === 'VOID';
                    const isDraft = !ACTIVE_STATUSES.has(r.status) && !isVoid;

                    return (
                      <Fragment key={r._id}>
                        <tr
                          onClick={() => toggleRow(r._id)}
                          className={`border-b border-slate-100 hover:bg-slate-50/80 cursor-pointer transition-colors ${
                            isVoid ? 'bg-rose-50/20 text-slate-500' : isDraft ? 'bg-slate-50/40' : ''
                          }`}
                        >
                          <td className="py-2.5 px-2.5 text-slate-400">
                            {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{formatDate(r.date)}</td>
                          <td className="py-2.5 px-3 font-medium whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <Link to={`${detailBasePath}/${r._id}`} className="text-ledger-teal hover:underline">
                              {r[numberKey]}
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{r.docRef || '—'}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-ink-900">{r.partyName}</div>
                            {r.partyCode && <div className="text-[11px] text-slate-400">{r.partyCode}</div>}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge status={r.status} />
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {r.jvNumber ? <JvLink id={r.jvId} number={r.jvNumber} /> : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="py-2.5 px-3 text-right font-figures">{r.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-figures">{money(r.grossAmount)}</td>
                          <td className="py-2.5 px-3 text-right font-figures text-ledger-rose">
                            {r.discount > 0 ? money(r.discount) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-figures">
                            {r.tax > 0 ? money(r.tax) : '—'}
                          </td>
                          <td className={`py-2.5 px-3 text-right font-figures font-semibold ${
                            isVoid ? 'line-through text-ledger-rose/80' : isDraft ? 'text-slate-600' : 'text-ink-900'
                          }`}>
                            {money(r.grandTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-figures text-ledger-teal">
                            {r.amountPaid > 0 ? money(r.amountPaid) : '—'}
                          </td>
                          <td className={`py-2.5 px-3 text-right font-figures font-medium ${
                            r.balanceDue > 0 ? 'text-ledger-rose' : 'text-slate-400'
                          }`}>
                            {ACTIVE_STATUSES.has(r.status) ? money(r.balanceDue) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                            {r.createdByName || '—'}
                          </td>
                        </tr>

                        {open && (
                          <tr className="bg-slate-50/90 border-b border-slate-200">
                            <td colSpan={15} className="px-6 py-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                                  Line Items in {r[numberKey]} ({r.itemCount})
                                </div>
                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                                  {r.dueDate && <span>Due Date: <strong className="text-ink-800">{formatDate(r.dueDate)}</strong></span>}
                                  {r.paymentTerms && <span>Terms: <strong className="text-ink-800">{r.paymentTerms}</strong></span>}
                                  {r.roundOff !== 0 && <span>Round off: <strong className="text-ink-800">{money(r.roundOff)}</strong></span>}
                                </div>
                              </div>

                              <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                  <thead>
                                    <tr className="text-left text-slate-400 border-b border-slate-200">
                                      <th className="py-1.5 pr-3">SKU</th>
                                      <th className="py-1.5 px-3">Product</th>
                                      <th className="py-1.5 px-3">Warehouse</th>
                                      <th className="py-1.5 px-3 text-right">Qty</th>
                                      <th className="py-1.5 px-3 text-right">{priceLabel}</th>
                                      <th className="py-1.5 px-3 text-right">Gross</th>
                                      <th className="py-1.5 px-3 text-right">Disc</th>
                                      <th className="py-1.5 px-3 text-right">Tax</th>
                                      <th className="py-1.5 pl-3 text-right">Line Total</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(r.items || []).map((it, idx) => (
                                      <tr key={idx} className="border-b border-slate-100 last:border-0">
                                        <td className="py-1.5 pr-3 font-mono text-slate-500">{it.sku || '—'}</td>
                                        <td className="py-1.5 px-3 font-medium text-ink-800">{it.productName}</td>
                                        <td className="py-1.5 px-3 text-slate-500">{it.warehouseName || '—'}</td>
                                        <td className="py-1.5 px-3 text-right font-figures">{it.quantity} {it.unit}</td>
                                        <td className="py-1.5 px-3 text-right font-figures">{money(it[priceKey])}</td>
                                        <td className="py-1.5 px-3 text-right font-figures">{money(it.grossAmount)}</td>
                                        <td className="py-1.5 px-3 text-right font-figures text-ledger-rose">
                                          {it.discount > 0 ? `${money(it.discount)} (${it.discountRate}%)` : '—'}
                                        </td>
                                        <td className="py-1.5 px-3 text-right font-figures">
                                          {it.tax > 0 ? `${money(it.tax)} (${it.taxRate}%)` : '—'}
                                        </td>
                                        <td className="py-1.5 pl-3 text-right font-figures font-semibold text-ink-900">
                                          {money(it.lineTotal)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              {r.notes && (
                                <div className="mt-2 pt-2 border-t border-slate-200/70 text-xs text-slate-500">
                                  <span className="font-semibold text-slate-600">Notes:</span> {r.notes}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>

              {visibleRows.length > 0 && (
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-xs">
                  <tr className="font-semibold text-ink-900">
                    <td colSpan={7} className="py-2.5 px-3">
                      Active Posted Total ({stats.activeCount} document{stats.activeCount === 1 ? '' : 's'})
                    </td>
                    <td className="py-2.5 px-3 text-right font-figures">{stats.activeQty}</td>
                    <td className="py-2.5 px-3 text-right font-figures">{money(stats.activeGross)}</td>
                    <td className="py-2.5 px-3 text-right font-figures text-ledger-rose">{money(stats.activeDiscount)}</td>
                    <td className="py-2.5 px-3 text-right font-figures">{money(stats.activeTax)}</td>
                    <td className="py-2.5 px-3 text-right font-figures">{money(stats.activeGrandTotal)}</td>
                    <td className="py-2.5 px-3 text-right font-figures text-ledger-teal">{money(stats.activePaid)}</td>
                    <td className="py-2.5 px-3 text-right font-figures text-ledger-rose">{money(stats.activeBalanceDue)}</td>
                    <td></td>
                  </tr>
                  {stats.draftCount > 0 && (
                    <tr className="text-slate-600 border-t border-slate-200/70">
                      <td colSpan={7} className="py-2 px-3">
                        Draft Subtotal ({stats.draftCount} unposted draft{stats.draftCount === 1 ? '' : 's'})
                      </td>
                      <td className="py-2 px-3 text-right font-figures">{stats.draftQty}</td>
                      <td colSpan={3}></td>
                      <td className="py-2 px-3 text-right font-figures font-medium">{money(stats.draftGrandTotal)}</td>
                      <td colSpan={3} className="py-2 px-3 text-slate-400">Not posted to ledger</td>
                    </tr>
                  )}
                  {stats.voidCount > 0 && (
                    <tr className="text-ledger-rose border-t border-slate-200/70">
                      <td colSpan={7} className="py-2 px-3">
                        Void / Cancelled Subtotal ({stats.voidCount} document{stats.voidCount === 1 ? '' : 's'})
                      </td>
                      <td className="py-2 px-3 text-right font-figures">{stats.voidQty}</td>
                      <td colSpan={3}></td>
                      <td className="py-2 px-3 text-right font-figures font-medium line-through">{money(stats.voidGrandTotal)}</td>
                      <td colSpan={3} className="py-2 px-3 text-ledger-rose/80">Reversed / excluded from active sales</td>
                    </tr>
                  )}
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}
    </PageLayout>
  );
}
