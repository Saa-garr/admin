/* ফর্ম ফিল্ড, টগল, স্লাগ, ট্যাগ ইনপুট, কালার পিকার ও রিচ-টেক্সট এডিটর কম্পোনেন্ট */

import { ic } from '../core/icons.js';
import { esc, slugify, sanitizeHtml } from '../core/format.js';

export function renderFormSection({ title, description = '', bodyHtml = '', id = '' }) {
  return `
    <section class="tb-form-section" ${id ? `id="${esc(id)}"` : ''}>
      <div class="tb-form-section-head">
        <h3 class="tb-form-section-title">${esc(title)}</h3>
        ${description ? `<p class="tb-form-section-desc">${esc(description)}</p>` : ''}
      </div>
      ${bodyHtml}
    </section>`;
}

export function renderFormRow(colsHtml = [], cols = 2) {
  return `<div class="tb-form-row${cols === 3 ? ' tb-form-row--3' : ''}">${colsHtml.join('')}</div>`;
}

export function renderField({
  label = '',
  name = '',
  id = '',
  required = false,
  help = '',
  error = '',
  controlHtml = '',
}) {
  const fid = id || `f-${name || Math.random().toString(36).slice(2, 7)}`;
  return `
    <div class="tb-field${error ? ' has-error' : ''}" data-field="${esc(name)}">
      ${label ? `<label class="tb-label" for="${esc(fid)}">${esc(label)}${required ? '<span class="tb-req" aria-hidden="true">*</span>' : ''}</label>` : ''}
      ${controlHtml.replace('__ID__', esc(fid))}
      ${error ? `<span class="tb-error-msg" role="alert">${esc(error)}</span>` : ''}
      ${help ? `<span class="tb-help">${esc(help)}</span>` : ''}
    </div>`;
}

export function renderInput({
  label = '',
  name = '',
  value = '',
  type = 'text',
  placeholder = '',
  required = false,
  disabled = false,
  help = '',
  error = '',
  addon = '',
  attrs = '',
} = {}) {
  const input = `<input id="__ID__" name="${esc(name)}" type="${esc(type)}" class="tb-input"
    value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''} ${attrs}>`;
  const controlHtml = addon
    ? `<div class="tb-input-group"><span class="tb-input-addon">${esc(addon)}</span>${input}</div>`
    : input;
  return renderField({ label, name, required, help, error, controlHtml });
}

export function renderNumberInput(props = {}) {
  return renderInput({ ...props, type: 'number', addon: props.addon ?? '৳' });
}

export function renderTextarea({
  label = '',
  name = '',
  value = '',
  placeholder = '',
  rows = 3,
  required = false,
  disabled = false,
  help = '',
  error = '',
} = {}) {
  const controlHtml = `<textarea id="__ID__" name="${esc(name)}" rows="${rows}" class="tb-textarea"
    placeholder="${esc(placeholder)}" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''}>${esc(value)}</textarea>`;
  return renderField({ label, name, required, help, error, controlHtml });
}

export function renderSelect({
  label = '',
  name = '',
  value = '',
  options = [],
  required = false,
  disabled = false,
  help = '',
  error = '',
  attrs = '',
} = {}) {
  const optsHtml = options
    .map((o) => {
      const val = typeof o === 'object' ? o.value : o;
      const lbl = typeof o === 'object' ? o.label : o;
      return `<option value="${esc(val)}" ${String(val) === String(value) ? 'selected' : ''}>${esc(lbl)}</option>`;
    })
    .join('');
  const controlHtml = `<select id="__ID__" name="${esc(name)}" class="tb-select" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''} ${attrs}>${optsHtml}</select>`;
  return renderField({ label, name, required, help, error, controlHtml });
}

export function renderToggle({ label = '', name = '', checked = false, disabled = false, attrs = '' } = {}) {
  return `
    <label class="tb-toggle">
      <input type="checkbox" name="${esc(name)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} ${attrs}>
      <span class="tb-toggle-track" aria-hidden="true"></span>
      ${label ? `<span>${esc(label)}</span>` : ''}
    </label>`;
}

export function renderCheckbox({ label = '', name = '', value = '1', checked = false, disabled = false } = {}) {
  return `
    <label class="tb-check">
      <input type="checkbox" name="${esc(name)}" value="${esc(value)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      <span>${esc(label)}</span>
    </label>`;
}

export function renderRadioGroup({ label = '', name = '', value = '', options = [] } = {}) {
  const radios = options
    .map(
      (o) => `<label class="tb-radio">
        <input type="radio" name="${esc(name)}" value="${esc(o.value)}" ${String(o.value) === String(value) ? 'checked' : ''}>
        <span>${esc(o.label)}</span>
      </label>`
    )
    .join('');
  return renderField({ label, name, controlHtml: `<div class="tb-row">${radios}</div>` });
}

export function renderColorPicker({ label = '', name = '', value = '#14573a', token = '' } = {}) {
  const controlHtml = `
    <div class="tb-color-pick">
      <input id="__ID__" type="color" class="tb-color-swatch" value="${esc(value)}" data-color-swatch ${token ? `data-token="${esc(token)}"` : ''}>
      <input type="text" name="${esc(name)}" class="tb-input tb-mono" value="${esc(value)}" maxlength="9" data-color-hex ${token ? `data-token="${esc(token)}"` : ''}>
    </div>`;
  return renderField({ label, name, controlHtml });
}

export function renderSlugInput({ label = 'URL স্লাগ', name = 'slug', value = '', sourceSelector = '' } = {}) {
  const controlHtml = `
    <div class="tb-input-group">
      <span class="tb-input-addon">/</span>
      <input id="__ID__" name="${esc(name)}" type="text" class="tb-input tb-mono" value="${esc(value)}" data-slug-input data-slug-source="${esc(sourceSelector)}">
    </div>`;
  return renderField({ label, name, help: 'বাংলা নাম লিখলে ইংরেজি স্লাগ স্বয়ংক্রিয়ভাবে তৈরি হবে', controlHtml });
}

export function renderTagInput({ label = 'ট্যাগ', name = 'tags', tags = [], placeholder = 'ট্যাগ লিখে Enter চাপুন' } = {}) {
  const chips = tags
    .map(
      (tag) => `<span class="tb-tag-chip" data-tag="${esc(tag)}"><span>${esc(tag)}</span>
        <button type="button" data-remove-tag aria-label="${esc(tag)} সরান">${ic('x', 'tb-ic--sm')}</button></span>`
    )
    .join('');
  const controlHtml = `
    <div class="tb-tag-box" data-tag-widget data-name="${esc(name)}">
      ${chips}
      <input id="__ID__" type="text" class="tb-tag-input" placeholder="${esc(placeholder)}">
      <input type="hidden" name="${esc(name)}" value="${esc(JSON.stringify(tags))}">
    </div>`;
  return renderField({ label, name, controlHtml });
}

export function renderRichText({ label = 'বিবরণ', name = 'description', value = '' } = {}) {
  const controlHtml = `
    <div class="tb-rte" data-rte-widget>
      <div class="tb-rte-bar">
        <button type="button" class="tb-rte-btn" data-cmd="bold" title="মোটা"><b>B</b></button>
        <button type="button" class="tb-rte-btn" data-cmd="italic" title="বাঁকা"><i>I</i></button>
        <button type="button" class="tb-rte-btn" data-cmd="insertUnorderedList" title="তালিকা">• তালিকা</button>
        <button type="button" class="tb-rte-btn" data-cmd="formatBlock" data-val="H3" title="শিরোনাম">H3</button>
      </div>
      <div class="tb-rte-area" contenteditable="true" data-rte-editor>${sanitizeHtml(value)}</div>
      <textarea name="${esc(name)}" hidden>${esc(value)}</textarea>
    </div>`;
  return renderField({ label, name, controlHtml });
}

/** ফর্মের ইন্টারেক্টিভ উইজেট (স্লাগ, ট্যাগ, কালার, রিচ-টেক্সট, ইনলাইন ভ্যালিডেশন) বাইন্ড করে */
export function bindFormWidgets(root = document) {
  // স্লাগ অটো-জেনারেট
  root.querySelectorAll('[data-slug-input]').forEach((slugEl) => {
    const srcSel = slugEl.dataset.slugSource;
    const srcEl = srcSel ? root.querySelector(srcSel) : null;
    if (srcEl) {
      srcEl.addEventListener('input', () => {
        if (!slugEl.dataset.manual) {
          slugEl.value = slugify(srcEl.value);
        }
      });
    }
    slugEl.addEventListener('input', () => {
      slugEl.dataset.manual = slugEl.value.trim() ? '1' : '';
    });
  });

  // কালার পিকার সিঙ্ক
  root.querySelectorAll('.tb-color-pick').forEach((wrap) => {
    const swatch = wrap.querySelector('[data-color-swatch]');
    const hex = wrap.querySelector('[data-color-hex]');
    swatch?.addEventListener('input', () => {
      hex.value = swatch.value;
      hex.dispatchEvent(new Event('change', { bubbles: true }));
    });
    hex?.addEventListener('input', () => {
      if (/^#[0-9a-f]{6}$/i.test(hex.value.trim())) {
        swatch.value = hex.value.trim();
      }
    });
  });

  // ট্যাগ ইনপুট
  root.querySelectorAll('[data-tag-widget]').forEach((box) => {
    const input = box.querySelector('.tb-tag-input');
    const hidden = box.querySelector('input[type="hidden"]');
    const sync = () => {
      const vals = [...box.querySelectorAll('.tb-tag-chip')].map((c) => c.dataset.tag);
      hidden.value = JSON.stringify(vals);
    };
    box.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-tag]');
      if (rm) {
        rm.closest('.tb-tag-chip')?.remove();
        sync();
      }
    });
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        const val = input.value.trim().replace(/,$/, '');
        if (!val) return;
        const chip = document.createElement('span');
        chip.className = 'tb-tag-chip';
        chip.dataset.tag = val;
        chip.innerHTML = `<span>${esc(val)}</span><button type="button" data-remove-tag aria-label="সরান">${ic('x', 'tb-ic--sm')}</button>`;
        box.insertBefore(chip, input);
        input.value = '';
        sync();
      }
    });
  });

  // রিচ-টেক্সট
  root.querySelectorAll('[data-rte-widget]').forEach((rte) => {
    const editor = rte.querySelector('[data-rte-editor]');
    const ta = rte.querySelector('textarea');
    rte.querySelectorAll('.tb-rte-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
        ta.value = sanitizeHtml(editor.innerHTML);
      });
    });
    editor?.addEventListener('input', () => {
      ta.value = sanitizeHtml(editor.innerHTML);
    });
  });

  // ইনলাইন ভ্যালিডেশন (ব্লার করলে)
  root.querySelectorAll('.tb-field input, .tb-field textarea, .tb-field select').forEach((ctrl) => {
    ctrl.addEventListener('blur', () => {
      const field = ctrl.closest('.tb-field');
      if (!field) return;
      let errMsg = '';
      if (ctrl.hasAttribute('required') && !String(ctrl.value).trim()) {
        errMsg = 'এই ঘরটি পূরণ করা আবশ্যক';
      } else if (ctrl.type === 'number' && ctrl.min !== '' && Number(ctrl.value) < Number(ctrl.min)) {
        errMsg = `মান কমপক্ষে ${ctrl.min} হতে হবে`;
      }
      field.classList.toggle('has-error', Boolean(errMsg));
      let msgEl = field.querySelector('.tb-error-msg');
      if (errMsg) {
        if (!msgEl) {
          msgEl = document.createElement('span');
          msgEl.className = 'tb-error-msg';
          msgEl.setAttribute('role', 'alert');
          field.appendChild(msgEl);
        }
        msgEl.textContent = errMsg;
      } else if (msgEl) {
        msgEl.remove();
      }
    });
  });
}
