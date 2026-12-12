/* ImageUploader, GalleryUploader (ড্র্যাগ ক্রম + মূল ছবি star + প্রিভিউ) ও FileUploader */

import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';

export function renderImageUploader({
  label = 'ছবি আপলোড করুন',
  name = 'image',
  value = '',
  hint = 'বর্গাকার ৮০০×৮০০ px, সর্বোচ্চ ১৫০ KB',
} = {}) {
  const src = value ? (value.startsWith('data:') || value.startsWith('http') || value.startsWith('..') ? value : `../${value}`) : '';
  return `
    <div class="tb-field" data-single-uploader data-name="${esc(name)}">
      <span class="tb-label">${esc(label)}</span>
      <div class="tb-dropzone" tabindex="0" role="button" aria-label="${esc(label)}">
        ${src
          ? `<img src="${esc(src)}" alt="প্রিভিউ" style="width:96px;height:96px;object-fit:cover;border-radius:var(--r-md);border:1px solid var(--bd);">`
          : ic('upload', 'tb-ic--lg')}
        <div style="font-size:var(--fs-sm);font-weight:600;">ছবি এখানে টেনে আনুন বা ক্লিক করে বাছাই করুন</div>
        <div class="tb-help">${esc(hint)}</div>
        <input type="file" accept="image/*" hidden>
        <input type="hidden" name="${esc(name)}" value="${esc(value)}">
      </div>
    </div>`;
}

export function renderGalleryUploader({
  label = 'পণ্যের ছবি গ্যালারি',
  name = 'images',
  images = [],
  hint = 'বর্গাকার ৮০০×৮০০, ≤১৫০KB · ড্র্যাগ করে ক্রম বদলান · তারকা আইকনে মূল ছবি বাছাই',
} = {}) {
  const items = images.map((im, idx) => {
    const url = typeof im === 'string' ? im : im.url;
    const isMain = typeof im === 'object' ? Boolean(im.is_main) : idx === 0;
    const src = url.startsWith('data:') || url.startsWith('http') || url.startsWith('..') ? url : `../${url}`;
    return `
      <div class="tb-gallery-item${isMain ? ' is-main' : ''}" data-sort-item data-url="${esc(url)}">
        <img src="${esc(src)}" alt="পণ্যের ছবি" loading="lazy">
        <div class="tb-gallery-acts">
          <button type="button" class="tb-gallery-act${isMain ? ' is-starred' : ''}" data-star-img title="মূল ছবি হিসেবে সেট করুন" aria-label="মূল ছবি">
            ${ic('star', 'tb-ic--sm')}
          </button>
          <button type="button" class="tb-gallery-act" data-remove-img title="মুছুন" aria-label="ছবি মুছুন">
            ${ic('trash-2', 'tb-ic--sm')}
          </button>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="tb-field" data-gallery-uploader data-name="${esc(name)}">
      <span class="tb-label">${esc(label)}</span>
      <div class="tb-dropzone" tabindex="0" role="button" aria-label="${esc(label)}">
        ${ic('image', 'tb-ic--lg')}
        <div style="font-size:var(--fs-sm);font-weight:600;">একাধিক ছবি ড্র্যাগ-ড্রপ বা ক্লিক করে যোগ করুন</div>
        <div class="tb-help">${esc(hint)}</div>
        <input type="file" accept="image/*" multiple hidden>
      </div>
      <div class="tb-gallery-grid" data-gallery-list>${items}</div>
      <input type="hidden" name="${esc(name)}" value="${esc(JSON.stringify(images))}">
    </div>`;
}

export function bindUploaders(root = document) {
  // একক ছবি আপলোডার
  root.querySelectorAll('[data-single-uploader]').forEach((wrap) => {
    const zone = wrap.querySelector('.tb-dropzone');
    const fileIn = wrap.querySelector('input[type="file"]');
    const hidden = wrap.querySelector('input[type="hidden"]');

    const handleFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        hidden.value = reader.result;
        let img = zone.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          img.style.cssText = 'width:96px;height:96px;object-fit:cover;border-radius:var(--r-md);border:1px solid var(--bd);';
          zone.prepend(img);
        }
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };

    zone?.addEventListener('click', () => fileIn?.click());
    zone?.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-drag'); });
    zone?.addEventListener('dragleave', () => zone.classList.remove('is-drag'));
    zone?.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-drag');
      handleFile(e.dataTransfer?.files?.[0]);
    });
    fileIn?.addEventListener('change', () => handleFile(fileIn.files?.[0]));
  });

  // গ্যালারি আপলোডার
  root.querySelectorAll('[data-gallery-uploader]').forEach((wrap) => {
    const zone = wrap.querySelector('.tb-dropzone');
    const fileIn = wrap.querySelector('input[type="file"]');
    const list = wrap.querySelector('[data-gallery-list]');
    const hidden = wrap.querySelector('input[type="hidden"]');

    const sync = () => {
      const items = [...list.querySelectorAll('.tb-gallery-item')].map((el, idx) => ({
        url: el.dataset.url,
        is_main: el.classList.contains('is-main'),
        order: idx + 1,
      }));
      hidden.value = JSON.stringify(items);
    };

    if (window.Sortable && list) {
      window.Sortable.create(list, { onEnd: sync });
    }

    const addFiles = (files) => {
      [...(files || [])].forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const isFirst = list.children.length === 0;
          const div = document.createElement('div');
          div.className = `tb-gallery-item${isFirst ? ' is-main' : ''}`;
          div.dataset.sortItem = '';
          div.dataset.url = reader.result;
          div.setAttribute('draggable', 'true');
          div.innerHTML = `
            <img src="${reader.result}" alt="নতুন ছবি">
            <div class="tb-gallery-acts">
              <button type="button" class="tb-gallery-act${isFirst ? ' is-starred' : ''}" data-star-img aria-label="মূল ছবি">${ic('star', 'tb-ic--sm')}</button>
              <button type="button" class="tb-gallery-act" data-remove-img aria-label="ছবি মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
            </div>`;
          list.appendChild(div);
          sync();
        };
        reader.readAsDataURL(file);
      });
    };

    list?.addEventListener('click', (e) => {
      const starBtn = e.target.closest('[data-star-img]');
      if (starBtn) {
        list.querySelectorAll('.tb-gallery-item').forEach((el) => el.classList.remove('is-main'));
        list.querySelectorAll('[data-star-img]').forEach((b) => b.classList.remove('is-starred'));
        starBtn.classList.add('is-starred');
        starBtn.closest('.tb-gallery-item')?.classList.add('is-main');
        sync();
        return;
      }
      const rmBtn = e.target.closest('[data-remove-img]');
      if (rmBtn) {
        rmBtn.closest('.tb-gallery-item')?.remove();
        sync();
      }
    });

    zone?.addEventListener('click', () => fileIn?.click());
    zone?.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-drag'); });
    zone?.addEventListener('dragleave', () => zone.classList.remove('is-drag'));
    zone?.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-drag');
      addFiles(e.dataTransfer?.files);
    });
    fileIn?.addEventListener('change', () => addFiles(fileIn.files));
  });
}
