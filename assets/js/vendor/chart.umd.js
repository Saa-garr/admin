/* লোকাল Chart.js UMD র‍্যাপার (CDN-নির্ভর নয়) — Line, Area, Bar ও Doughnut চার্ট */
(function (global) {
  function bnNum(n) {
    const v = Number(n);
    return Number.isNaN(v) ? String(n) : v.toLocaleString('bn-BD');
  }

  class Chart {
    constructor(ctx, config) {
      this.canvas = ctx && ctx.canvas ? ctx.canvas : ctx;
      this.ctx = this.canvas.getContext('2d');
      this.config = config || {};
      this.ro = null;
      this.hoverIndex = -1;
      this._regions = [];

      this._onMove = (e) => this.handleMove(e);
      this._onLeave = () => {
        if (this.hoverIndex !== -1) {
          this.hoverIndex = -1;
          this.draw();
        }
      };
      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);

      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this.ro = new ResizeObserver(() => this.draw());
        this.ro.observe(this.canvas.parentElement);
      }
      this.draw();
    }

    destroy() {
      if (this.ro) this.ro.disconnect();
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
    }

    update() {
      this.draw();
    }

    handleMove(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let hit = -1;
      for (const r of this._regions) {
        if (r.type === 'arc') {
          const dx = x - r.cx;
          const dy = y - r.cy;
          const dist = Math.hypot(dx, dy);
          if (dist >= r.innerR && dist <= r.outerR) {
            let ang = Math.atan2(dy, dx);
            if (ang < -Math.PI / 2) ang += Math.PI * 2;
            if (ang >= r.start && ang <= r.end) {
              hit = r.index;
              break;
            }
          }
        } else if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          hit = r.index;
          break;
        }
      }
      if (hit !== this.hoverIndex) {
        this.hoverIndex = hit;
        this.draw();
      }
    }

    draw() {
      const parent = this.canvas.parentElement;
      const width = Math.max(240, (parent ? parent.clientWidth : this.canvas.clientWidth) || 480);
      const height = Math.max(200, Number(this.canvas.getAttribute('height')) || 240);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;
      this.canvas.style.width = width + 'px';
      this.canvas.style.height = height + 'px';

      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      this._regions = [];

      const type = this.config.type || 'bar';
      const data = this.config.data || { labels: [], datasets: [] };
      const styles = getComputedStyle(document.documentElement);
      const textCol = styles.getPropertyValue('--tx').trim() || '#1d2b24';
      const mutedCol = styles.getPropertyValue('--mu').trim() || '#6b7a72';
      const gridCol = styles.getPropertyValue('--bd').trim() || '#e3e8e1';
      const fontFam = styles.getPropertyValue('--font').trim() || 'sans-serif';

      ctx.font = `12px ${fontFam}`;

      if (type === 'doughnut' || type === 'pie') {
        this.drawDoughnut(ctx, width, height, data, textCol, mutedCol);
        return;
      }

      const labels = data.labels || [];
      const datasets = data.datasets || [];
      if (!labels.length || !datasets.length) return;

      const pad = { top: 20, right: 16, bottom: 34, left: 52 };
      const pw = Math.max(40, width - pad.left - pad.right);
      const ph = Math.max(40, height - pad.top - pad.bottom);

      let maxVal = 0;
      datasets.forEach((ds) => {
        (ds.data || []).forEach((v) => {
          if (Number(v) > maxVal) maxVal = Number(v);
        });
      });
      maxVal = maxVal <= 0 ? 10 : maxVal * 1.15;

      // গ্রিড লাইন
      const ticks = 4;
      ctx.strokeStyle = gridCol;
      ctx.fillStyle = mutedCol;
      ctx.lineWidth = 1;
      for (let i = 0; i <= ticks; i++) {
        const y = pad.top + (ph * i) / ticks;
        const val = Math.round(maxVal * (1 - i / ticks));
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + pw, y);
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(bnNum(val), pad.left - 8, y);
      }

      // X অক্ষের লেবেল
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const stepX = pw / Math.max(1, labels.length);
      labels.forEach((lbl, idx) => {
        const cx = type === 'bar' ? pad.left + stepX * (idx + 0.5) : pad.left + (pw * idx) / Math.max(1, labels.length - 1);
        if (labels.length <= 10 || idx % Math.ceil(labels.length / 8) === 0) {
          ctx.fillText(String(lbl).slice(0, 10), cx, pad.top + ph + 10);
        }
      });

      if (type === 'bar') {
        const dsCount = datasets.length;
        const groupW = stepX * 0.72;
        const barW = Math.max(6, (groupW - (dsCount - 1) * 4) / dsCount);
        datasets.forEach((ds, dIdx) => {
          const color = ds.backgroundColor || '#14573a';
          (ds.data || []).forEach((v, idx) => {
            const val = Number(v) || 0;
            const h = (val / maxVal) * ph;
            const x = pad.left + idx * stepX + (stepX - groupW) / 2 + dIdx * (barW + 4);
            const y = pad.top + ph - h;
            ctx.fillStyle = Array.isArray(color) ? color[idx % color.length] : color;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(x, y, barW, h, [4, 4, 0, 0]) : ctx.rect(x, y, barW, h);
            ctx.fill();
            this._regions.push({ type: 'rect', x, y: pad.top, w: barW, h: ph, index: idx });
          });
        });
      } else {
        datasets.forEach((ds) => {
          const stroke = ds.borderColor || '#14573a';
          const fill = ds.backgroundColor || 'rgba(46, 155, 79, 0.16)';
          const pts = (ds.data || []).map((v, idx) => ({
            x: pad.left + (pw * idx) / Math.max(1, labels.length - 1),
            y: pad.top + ph - ((Number(v) || 0) / maxVal) * ph,
          }));

          if (ds.fill && pts.length > 1) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pad.top + ph);
            pts.forEach((p) => ctx.lineTo(p.x, p.y));
            ctx.lineTo(pts[pts.length - 1].x, pad.top + ph);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
          }

          ctx.beginPath();
          pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          pts.forEach((p, idx) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, this.hoverIndex === idx ? 5.5 : 3.5, 0, Math.PI * 2);
            ctx.fillStyle = stroke;
            ctx.fill();
            this._regions.push({ type: 'rect', x: p.x - 12, y: pad.top, w: 24, h: ph, index: idx });
          });
        });
      }

      if (this.hoverIndex >= 0 && labels[this.hoverIndex] !== undefined) {
        const tipLines = [labels[this.hoverIndex]];
        datasets.forEach((ds) => {
          const v = ds.data?.[this.hoverIndex] ?? 0;
          tipLines.push(`${ds.label || 'মান'}: ${bnNum(v)}`);
        });
        this.drawTooltip(ctx, width, tipLines, textCol);
      }
    }

    drawDoughnut(ctx, width, height, data, textCol, mutedCol) {
      const ds = (data.datasets && data.datasets[0]) || { data: [], backgroundColor: [] };
      const vals = (ds.data || []).map((v) => Math.max(0, Number(v) || 0));
      const total = vals.reduce((a, b) => a + b, 0) || 1;
      const labels = data.labels || [];
      const colors = ds.backgroundColor || ['#14573a', '#2e9b4f', '#c8940f', '#2b6cb0'];

      const cx = Math.min(width * 0.36, 130);
      const cy = height / 2;
      const outerR = Math.min(cx - 14, height / 2 - 14);
      const innerR = outerR * 0.56;

      let start = -Math.PI / 2;
      vals.forEach((val, idx) => {
        const slice = (val / total) * Math.PI * 2;
        const end = start + slice;
        ctx.beginPath();
        ctx.arc(cx, cy, this.hoverIndex === idx ? outerR + 4 : outerR, start, end);
        ctx.arc(cx, cy, innerR, end, start, true);
        ctx.closePath();
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fill();
        this._regions.push({ type: 'arc', cx, cy, innerR, outerR: outerR + 6, start, end, index: idx });
        start = end;
      });

      ctx.fillStyle = textCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(bnNum(total), cx, cy);

      const lx = cx + outerR + 24;
      let ly = Math.max(24, cy - (labels.length * 24) / 2);
      ctx.textAlign = 'left';
      ctx.font = '12px sans-serif';
      labels.forEach((lbl, idx) => {
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fillRect(lx, ly - 5, 10, 10);
        ctx.fillStyle = this.hoverIndex === idx ? textCol : mutedCol;
        const pct = Math.round(((vals[idx] || 0) / total) * 100);
        ctx.fillText(`${lbl} (${bnNum(pct)}%)`, lx + 16, ly);
        ly += 24;
      });
    }

    drawTooltip(ctx, width, lines, textCol) {
      const boxW = 160;
      const boxH = 14 + lines.length * 18;
      const x = Math.max(12, width - boxW - 14);
      const y = 10;
      ctx.fillStyle = textCol;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, boxW, boxH, 6) : ctx.rect(x, y, boxW, boxH);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach((ln, i) => ctx.fillText(String(ln).slice(0, 22), x + 10, y + 8 + i * 18));
    }
  }

  global.Chart = Chart;
})(window);
