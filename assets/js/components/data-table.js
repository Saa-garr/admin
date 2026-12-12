/* DataTable কম্পোনেন্ট — সার্চ, সর্ট, ফিল্টার চিপ, বাল্ক অ্যাকশন, পেজিনেশন, কলাম টগল ও মোবাইল কার্ড */

import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton, renderActionMenu, bindActionMenus } from './button.js';
import { renderEmptyState, renderTableSkeleton } from './misc.js';

/**
 * @param {HTMLElement} container
 * @param {Object} props
 * @param {Array} props.columns [{ key, label, sortable, visible, render(row) }]
 * @param {Array} props.rows
 * @param {Array} [props.filters] [{ key, label, options:[{value,label}] }]
 * @param {Array} [props.bulkActions] [{ id, label, danger }]
 * @param {Function} [props.onRowAction] (action, rowId, row)
 * @param {Function} [props.onBulkAction] (actionId, selectedIds)
 * @param {Function} [props.onToggle] (rowId, checked)
 * @param {string} [props.emptyTitle]
 * @param {string} [props.emptyActionLabel]
 * @param {Function} [props.onEmptyAction]
 */
export function mountDataTable(container, props = {}) {
  if (!container) return null;

  const state = {
    search: props.initialSearch || '',
    sortKey: props.initialSort?.key || '',
    sortDir: props.initialSort?.dir || 'asc',
    page: 1,
    pageSize: props.pageSize || 10,
    selected: new Set(),
    activeFilters: { ...(props.initialFilters || {}) },
    hiddenCols: new Set(
      (props.columns || []).filter((c) => c.visible === false).map((c) => c.key)
    ),
    loading: Boolean(props.loading),
    error: props.error || '',
    rows: Array.isArray(props.rows) ? props.rows : [],
  };

  function getFilteredRows() {
    let list = [...state.rows];

    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((row) =>
        (props.searchKeys || Object.keys(row)).some((k) =>
          String(row[k] ?? '').toLowerCase().includes(q)
        )
      );
    }

    Object.entries(state.activeFilters).forEach(([k, val]) => {
      if (val && val !== 'all') {
        const filterDef = (props.filters || []).find((f) => f.key === k);
        if (filterDef && typeof filterDef.match === 'function') {
          list = list.filter((r) => filterDef.match(r, val));
        } else {
          list = list.filter((r) => String(r[k]) === String(val));
        }
      }
    });

    if (state.sortKey) {
      list.sort((a, b) => {
        const av = a[state.sortKey] ?? '';
        const bv = b[state.sortKey] ?? '';
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv), 'bn');
        return state.sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return list;
  }

  function render() {
    const filtered = getFilteredRows();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * state.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + state.pageSize);
    const visCols = (props.columns || []).filter((c) => !state.hiddenCols.has(c.key));
    const selectable = props.selectable !== false;

    const filterChips = Object.entries(state.activeFilters)
      .filter(([, val]) => val && val !== 'all')
      .map(([k, val]) => {
        const f = (props.filters || []).find((x) => x.key === k);
        const opt = f?.options?.find((o) => String(o.value) === String(val));
        return `
          <span class="tb-filter-chip">
            <span>${esc(f?.label || k)}: <strong>${esc(opt?.label || val)}</strong></span>
            <button type="button" data-clear-filter="${esc(k)}" aria-label="ফিল্টার সরান">${ic('x', 'tb-ic--sm')}</button>
          </span>`;
      })
      .join('');

    const bulkBarHtml =
      selectable && state.selected.size > 0
        ? `<div class="tb-dt-bulk">
             <span><strong>${bn(state.selected.size)}টি</strong> নির্বাচিত</span>
             <div class="tb-row">
               ${(props.bulkActions || [
                 { id: 'activate', label: 'সক্রিয় করুন' },
                 { id: 'deactivate', label: 'নিষ্ক্রিয় করুন' },
                 { id: 'delete', label: 'মুছুন', danger: true },
               ])
                 .map((a) =>
                   renderButton({
                     label: a.label,
                     size: 'sm',
                     variant: a.danger ? 'danger' : 'outline',
                     attrs: `data-bulk-act="${esc(a.id)}"`,
                   })
                 )
                 .join('')}
             </div>
           </div>`
        : '';

    let bodyContent = '';
    if (state.loading) {
      bodyContent = `<div style="padding:16px;">${renderTableSkeleton(5, visCols.length + 2)}</div>`;
    } else if (state.error) {
      bodyContent = renderEmptyState({
        icon: 'alert-circle',
        title: 'ডেটা লোড করা যায়নি',
        description: state.error,
        actionLabel: 'আবার চেষ্টা করুন',
        actionId: 'tb-dt-retry',
      });
    } else if (!pageRows.length) {
      bodyContent = renderEmptyState({
        icon: props.emptyIcon || 'package',
        title: props.emptyTitle || 'কোনো তথ্য পাওয়া যায়নি',
        description: props.emptyDesc || 'নতুন তথ্য যোগ করুন অথবা ফিল্টার পরিবর্তন করুন।',
        actionLabel: props.emptyActionLabel || '',
        actionId: 'tb-dt-empty-act',
      });
    } else {
      const allSelectedOnPage = pageRows.every((r) => state.selected.has(String(r.id)));
      const headCells = visCols
        .map((col) => {
          const isSorted = state.sortKey === col.key;
          return `
            <th scope="col">
              ${col.sortable
                ? `<button type="button" class="tb-sort-btn${isSorted ? ' is-active' : ''}" data-sort="${esc(col.key)}">
                     <span>${esc(col.label)}</span>
                     ${ic(isSorted ? (state.sortDir === 'asc' ? 'chevron-up' : 'chevron-down') : 'arrow-up-down', 'tb-ic--sm')}
                   </button>`
                : esc(col.label)}
            </th>`;
        })
        .join('');

      const rowsHtml = pageRows
        .map((row) => {
          const rid = String(row.id);
          const isSel = state.selected.has(rid);
          const cells = visCols
            .map((col) => `<td>${col.render ? col.render(row) : esc(row[col.key] ?? '—')}</td>`)
            .join('');
          const actionsHtml = props.renderActions
            ? props.renderActions(row)
            : `
              <div class="tb-row" style="gap:4px;flex-wrap:nowrap;">
                <button type="button" class="tb-btn-ic" data-row-act="edit" data-id="${esc(rid)}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-row-act="delete" data-id="${esc(rid)}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                ${props.moreActions ? renderActionMenu({
                  id: rid,
                  items: props.moreActions(row).map((m) => ({ ...m, id: rid })),
                }) : ''}
              </div>`;

          return `
            <tr class="${isSel ? 'is-selected' : ''}" data-row-id="${esc(rid)}">
              ${selectable ? `<td style="width:42px;"><input type="checkbox" data-sel-row="${esc(rid)}" ${isSel ? 'checked' : ''} aria-label="সারি নির্বাচন"></td>` : ''}
              ${cells}
              <td style="width:120px;">${actionsHtml}</td>
            </tr>`;
        })
        .join('');

      // মোবাইল কার্ড-লিস্ট
      const cardsHtml = pageRows
        .map((row) => {
          const rid = String(row.id);
          const mainCol = visCols[0];
          const secondCol = visCols[1];
          const restCols = visCols.slice(2, 5);
          return `
            <article class="tb-dt-card" data-row-id="${esc(rid)}">
              <div class="tb-dt-card-top">
                <div class="tb-dt-card-main">
                  ${selectable ? `<input type="checkbox" data-sel-row="${esc(rid)}" ${state.selected.has(rid) ? 'checked' : ''} aria-label="নির্বাচন">` : ''}
                  <div style="min-width:0;flex:1;">
                    <div>${mainCol?.render ? mainCol.render(row) : esc(row[mainCol?.key] ?? '')}</div>
                    ${secondCol ? `<div class="tb-muted" style="font-size:12px;">${secondCol.render ? secondCol.render(row) : esc(row[secondCol.key] ?? '')}</div>` : ''}
                  </div>
                </div>
                <div class="tb-row" style="gap:2px;">
                  <button type="button" class="tb-btn-ic" data-row-act="edit" data-id="${esc(rid)}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                  <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-row-act="delete" data-id="${esc(rid)}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                </div>
              </div>
              <div class="tb-dt-card-meta">
                ${restCols
                  .map(
                    (c) => `<div><span class="tb-muted">${esc(c.label)}: </span><span>${c.render ? c.render(row) : esc(row[c.key] ?? '—')}</span></div>`
                  )
                  .join('')}
              </div>
            </article>`;
        })
        .join('');

      bodyContent = `
        <div class="tb-dt-scroll">
          <table class="tb-table">
            <thead>
              <tr>
                ${selectable ? `<th scope="col" style="width:42px;"><input type="checkbox" id="tb-dt-sel-all" ${allSelectedOnPage ? 'checked' : ''} aria-label="সব নির্বাচন"></th>` : ''}
                ${headCells}
                <th scope="col">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="tb-dt-cards">${cardsHtml}</div>`;
    }

    const fromNum = total === 0 ? 0 : startIdx + 1;
    const toNum = Math.min(total, startIdx + state.pageSize);

    container.innerHTML = `
      <div class="tb-dt-wrap" data-component="data-table">
        <div class="tb-dt-top">
          <div class="tb-dt-search">
            ${ic('search', 'tb-dt-search-ic tb-ic--sm')}
            <input type="search" class="tb-input" id="tb-dt-search-in"
                   value="${esc(state.search)}"
                   placeholder="${esc(props.searchPlaceholder || 'তালিকায় খুঁজুন…')}"
                   aria-label="টেবিল সার্চ">
          </div>
          <div class="tb-dt-tools">
            ${(props.filters || [])
              .map(
                (f) => `<select class="tb-select" style="width:auto;min-height:40px;" data-filter-key="${esc(f.key)}" aria-label="${esc(f.label)}">
                  <option value="all">${esc(f.label)}: সব</option>
                  ${(f.options || [])
                    .map(
                      (o) => `<option value="${esc(o.value)}" ${String(state.activeFilters[f.key] ?? 'all') === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`
                    )
                    .join('')}
                </select>`
              )
              .join('')}
            <div class="tb-pop-wrap">
              <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-dt-cols-btn" aria-label="কলাম দেখানো বা লুকানো">
                ${ic('sliders-horizontal', 'tb-ic--sm')} <span>কলাম</span>
              </button>
              <div class="tb-pop-menu" id="tb-dt-cols-menu" hidden>
                <div class="tb-pop-head"><span>কলাম নির্বাচন</span></div>
                ${(props.columns || [])
                  .map(
                    (c) => `<label class="tb-check" style="padding:4px 8px;">
                      <input type="checkbox" data-col-toggle="${esc(c.key)}" ${!state.hiddenCols.has(c.key) ? 'checked' : ''}>
                      <span>${esc(c.label)}</span>
                    </label>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        ${filterChips ? `<div class="tb-dt-chips">${filterChips}</div>` : ''}
        ${bulkBarHtml}
        ${bodyContent}

        <div class="tb-dt-foot">
          <div class="tb-row">
            <span>${bn(fromNum)}–${bn(toNum)} / মোট ${bn(total)}</span>
            <select id="tb-dt-size" class="tb-select" style="width:auto;min-height:34px;padding:4px 8px;" aria-label="প্রতি পেজে সারি">
              ${[10, 20, 50].map((s) => `<option value="${s}" ${state.pageSize === s ? 'selected' : ''}>${bn(s)} সারি</option>`).join('')}
            </select>
          </div>
          <div class="tb-pagination">
            <button type="button" class="tb-page-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>পূর্ববর্তী</button>
            <span style="padding:0 8px;">পেজ ${bn(state.page)} / ${bn(totalPages)}</span>
            <button type="button" class="tb-page-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>পরবর্তী</button>
          </div>
        </div>
      </div>
    `;

    // ইভেন্ট বাইন্ডিং
    const searchIn = container.querySelector('#tb-dt-search-in');
    searchIn?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      render();
      const restored = container.querySelector('#tb-dt-search-in');
      restored?.focus();
      restored?.setSelectionRange(state.search.length, state.search.length);
    });

    container.querySelectorAll('[data-filter-key]').forEach((sel) => {
      sel.addEventListener('change', () => {
        state.activeFilters[sel.dataset.filterKey] = sel.value;
        state.page = 1;
        render();
      });
    });

    container.querySelectorAll('[data-clear-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        delete state.activeFilters[btn.dataset.clearFilter];
        state.page = 1;
        render();
      });
    });

    container.querySelectorAll('[data-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortKey = key;
          state.sortDir = 'asc';
        }
        render();
      });
    });

    container.querySelector('#tb-dt-sel-all')?.addEventListener('change', (e) => {
      pageRows.forEach((r) => {
        if (e.target.checked) state.selected.add(String(r.id));
        else state.selected.delete(String(r.id));
      });
      render();
    });

    container.querySelectorAll('[data-sel-row]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.selRow;
        if (cb.checked) state.selected.add(id);
        else state.selected.delete(id);
        render();
      });
    });

    container.querySelectorAll('[data-bulk-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof props.onBulkAction === 'function') {
          props.onBulkAction(btn.dataset.bulkAct, [...state.selected]);
        }
      });
    });

    container.querySelectorAll('[data-row-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.dataset.id;
        const row = state.rows.find((r) => String(r.id) === String(rid));
        if (typeof props.onRowAction === 'function') {
          props.onRowAction(btn.dataset.rowAct, rid, row);
        }
      });
    });

    container.querySelectorAll('[data-toggle-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (typeof props.onToggle === 'function') {
          props.onToggle(cb.dataset.toggleId, cb.checked);
        }
      });
    });

    const colsBtn = container.querySelector('#tb-dt-cols-btn');
    const colsMenu = container.querySelector('#tb-dt-cols-menu');
    colsBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (colsMenu) colsMenu.hidden = !colsMenu.hidden;
    });

    container.querySelectorAll('[data-col-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.hiddenCols.delete(cb.dataset.colToggle);
        else state.hiddenCols.add(cb.dataset.colToggle);
        render();
      });
    });

    container.querySelector('#tb-dt-size')?.addEventListener('change', (e) => {
      state.pageSize = Number(e.target.value);
      state.page = 1;
      render();
    });

    container.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.page = Number(btn.dataset.page);
        render();
      });
    });

    container.querySelector('#tb-dt-empty-act')?.addEventListener('click', () => {
      if (typeof props.onEmptyAction === 'function') props.onEmptyAction();
    });

    container.querySelector('#tb-dt-retry')?.addEventListener('click', () => {
      if (typeof props.onRetry === 'function') props.onRetry();
    });

    bindActionMenus(container, (action, id) => {
      const row = state.rows.find((r) => String(r.id) === String(id));
      if (typeof props.onRowAction === 'function') {
        props.onRowAction(action, id, row);
      }
    });
  }

  render();

  return {
    setRows(nextRows) {
      state.rows = Array.isArray(nextRows) ? nextRows : [];
      state.selected.clear();
      state.loading = false;
      render();
    },
    setLoading(flag) {
      state.loading = Boolean(flag);
      render();
    },
    setError(msg) {
      state.error = msg || '';
      state.loading = false;
      render();
    },
    setFilter(key, val) {
      state.activeFilters[key] = val;
      state.page = 1;
      render();
    },
  };
}
