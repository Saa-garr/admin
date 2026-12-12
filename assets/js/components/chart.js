/* Chart.js র‍্যাপার — থিম টোকেন থেকে রং নেয় এবং Line, Area, Bar, Doughnut চার্ট রেন্ডার করে */

function tokenColor(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function renderChart(canvasEl, { type = 'line', labels = [], datasets = [] } = {}) {
  if (!canvasEl || !window.Chart) return null;

  if (canvasEl._tbChart) {
    canvasEl._tbChart.destroy();
  }

  const g = tokenColor('--g', '#14573a');
  const g2 = tokenColor('--g2', '#2e9b4f');
  const gold = tokenColor('--gold', '#c8940f');
  const info = tokenColor('--info', '#2b6cb0');
  const palette = [g, g2, gold, info];

  const isArea = type === 'area';
  const chartType = isArea ? 'line' : type;

  const styledDatasets = datasets.map((ds, idx) => {
    const color = ds.color || palette[idx % palette.length];
    if (chartType === 'doughnut') {
      return {
        ...ds,
        backgroundColor: ds.backgroundColor || palette,
      };
    }
    if (chartType === 'bar') {
      return {
        ...ds,
        backgroundColor: ds.backgroundColor || color,
      };
    }
    return {
      ...ds,
      borderColor: ds.borderColor || color,
      backgroundColor: isArea ? `${color}26` : 'transparent',
      fill: isArea || Boolean(ds.fill),
    };
  });

  const instance = new window.Chart(canvasEl, {
    type: chartType,
    data: { labels, datasets: styledDatasets },
  });
  canvasEl._tbChart = instance;
  return instance;
}
