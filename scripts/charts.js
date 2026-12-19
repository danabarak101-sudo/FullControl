/*
 * charts.js - draws the pie chart and the bar chart as SVG, without external libraries.
 * Exposes the "charts" property on the global object.
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#14b8a6', '#ec4899', '#84cc16'];

  /* Creates an SVG element with the given attributes */
  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    return el;
  }

  /* Formats a number with two decimal places */
  function fmt(n) { return n.toFixed(2); }

  /* Draws a pie chart. data: [{category, sum}] */
  function drawPie(container, data, currency) {
    container.replaceChildren();
    const items = data.filter(function (d) { return d.sum > 0; });
    if (items.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'No costs for the selected month.';
      container.appendChild(p);
      return;
    }
    const total = items.reduce(function (acc, d) { return acc + d.sum; }, 0);
    const svg = svgEl('svg', { viewBox: '-110 -110 220 220', width: '320', height: '320' });
    const legend = document.createElement('ul');
    legend.className = 'legend';
    let angle = -Math.PI / 2;
    items.forEach(function (d, i) {
      const color = COLORS[i % COLORS.length];
      const slice = (d.sum / total) * Math.PI * 2;
      let shape;
      if (items.length === 1) {
        shape = svgEl('circle', { r: 100, fill: color });
      } else {
        const x1 = 100 * Math.cos(angle), y1 = 100 * Math.sin(angle);
        const x2 = 100 * Math.cos(angle + slice), y2 = 100 * Math.sin(angle + slice);
        const large = slice > Math.PI ? 1 : 0;
        shape = svgEl('path', {
          d: 'M0 0 L' + x1 + ' ' + y1 + ' A100 100 0 ' + large + ' 1 ' + x2 + ' ' + y2 + ' Z',
          fill: color
        });
      }
      const title = svgEl('title');
      title.textContent = d.category + ': ' + fmt(d.sum) + ' ' + currency;
      shape.appendChild(title);
      svg.appendChild(shape);
      angle += slice;

      const li = document.createElement('li');
      const swatch = document.createElement('i');
      swatch.style.background = color;
      li.appendChild(swatch);
      li.appendChild(document.createTextNode(
        d.category + ' - ' + fmt(d.sum) + ' ' + currency + ' (' + Math.round((d.sum / total) * 100) + '%)'
      ));
      legend.appendChild(li);
    });
    container.appendChild(svg);
    container.appendChild(legend);
  }

  /* Draws a bar chart of 12 months. data: [{month, sum}] */
  function drawBars(container, data, currency) {
    container.replaceChildren();
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    // The size of the drawing area and the space left for the labels
    const width = 520, height = 300, left = 56, bottom = 30, top = 20;
    // The tallest bar sets the scale (at least 1, so an empty year does not divide by zero)
    const max = Math.max.apply(null, data.map(function (d) { return d.sum; }).concat([1]));
    const svg = svgEl('svg', { viewBox: '0 0 ' + width + ' ' + height, width: '100%' });
    const plotH = height - bottom - top;
    // Each month gets an equal horizontal slot
    const slot = (width - left) / 12;

    // Horizontal grid lines with value labels
    for (let i = 0; i <= 4; i++) {
      const y = top + plotH - (plotH * i) / 4;
      svg.appendChild(svgEl('line', { x1: left, x2: width, y1: y, y2: y, stroke: '#e5e7eb' }));
      const label = svgEl('text', { x: left - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#6b7280' });
      label.textContent = Math.round((max * i) / 4);
      svg.appendChild(label);
    }
    // One bar and one month name for each month
    data.forEach(function (d, i) {
      const h = (d.sum / max) * plotH;
      const x = left + i * slot + slot * 0.15;
      const rect = svgEl('rect', { x: x, y: top + plotH - h, width: slot * 0.7, height: h, fill: '#2563eb' });
      // The tooltip shown when the mouse is over the bar
      const title = svgEl('title');
      title.textContent = names[i] + ': ' + fmt(d.sum) + ' ' + currency;
      rect.appendChild(title);
      svg.appendChild(rect);
      const label = svgEl('text', { x: x + slot * 0.35, y: height - 10, 'text-anchor': 'middle', 'font-size': 11, fill: '#374151' });
      label.textContent = names[i];
      svg.appendChild(label);
    });
    // The currency name in the top left corner
    const unit = svgEl('text', { x: 4, y: 12, 'font-size': 11, fill: '#6b7280' });
    unit.textContent = currency;
    svg.appendChild(unit);
    container.appendChild(svg);
  }

  global.charts = { drawPie: drawPie, drawBars: drawBars };
})(window);