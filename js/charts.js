/* ==========================================================================
   DOSECHECK — charts.js
   Lightweight vanilla-JS canvas charts. No external chart library.
   ========================================================================== */

const DCCharts = (function(){

  function setupCanvas(canvas){
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    return { ctx, w: rect.width, h: rect.height };
  }

  /* Grouped bar chart: data = { labels:[], series:[{name,color,values:[]}] } */
  function barChart(canvasId, data){
    const canvas = document.getElementById(canvasId);
    if(!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { top:16, right:10, bottom:26, left:30 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;
    const max = Math.max(...data.series.flatMap(s=>s.values)) * 1.2 || 1;

    // gridlines
    ctx.strokeStyle = "rgba(139,108,240,.09)";
    ctx.lineWidth = 1;
    ctx.font = "11px 'Plus Jakarta Sans'";
    ctx.fillStyle = "#9791AC";
    for(let i=0;i<=4;i++){
      const y = pad.top + chartH - (chartH*i/4);
      ctx.beginPath(); ctx.moveTo(pad.left,y); ctx.lineTo(w-pad.right,y); ctx.stroke();
      ctx.fillText(Math.round(max*i/4), 2, y+3);
    }

    const groupW = chartW / data.labels.length;
    const barW = Math.min(14, (groupW / data.series.length) * 0.55);
    const gap = 4;

    data.labels.forEach((label, gi)=>{
      const groupX = pad.left + gi*groupW;
      data.series.forEach((s, si)=>{
        const val = s.values[gi];
        const barH = (val/max) * chartH;
        const x = groupX + groupW/2 - (data.series.length*(barW+gap))/2 + si*(barW+gap);
        const y = pad.top + chartH - barH;
        const grad = ctx.createLinearGradient(0,y,0,pad.top+chartH);
        grad.addColorStop(0, s.color); grad.addColorStop(1, s.color2 || s.color);
        ctx.fillStyle = grad;
        roundRect(ctx, x, y, barW, barH, 5);
        ctx.fill();
      });
      ctx.fillStyle = "#9791AC";
      ctx.textAlign = "center";
      ctx.fillText(label, groupX + groupW/2, h-6);
      ctx.textAlign = "left";
    });
  }

  /* Donut chart: data = [{label,value,color}] */
  function donutChart(canvasId, data, centerLabel){
    const canvas = document.getElementById(canvasId);
    if(!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0,0,w,h);
    const cx = w/2, cy = h/2, radius = Math.min(w,h)/2 - 8, thickness = radius*0.38;
    const total = data.reduce((a,b)=>a+b.value,0);
    let start = -Math.PI/2;
    data.forEach(seg=>{
      const angle = (seg.value/total) * Math.PI*2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, start+angle);
      ctx.arc(cx, cy, radius-thickness, start+angle, start, true);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      start += angle;
    });
    if(centerLabel){
      ctx.fillStyle = "#2B2740";
      ctx.textAlign = "center";
      ctx.font = "700 15px 'Sora'";
      ctx.fillText(centerLabel.value, cx, cy-2);
      ctx.font = "600 10px 'Plus Jakarta Sans'";
      ctx.fillStyle = "#9791AC";
      ctx.fillText(centerLabel.label, cx, cy+14);
    }
  }

  /* Line chart: data = { labels:[], values:[], color } */
  function lineChart(canvasId, data){
    const canvas = document.getElementById(canvasId);
    if(!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { top:14, right:14, bottom:24, left:14 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;
    const max = Math.max(...data.values) * 1.15 || 1;
    const min = Math.min(...data.values) * 0.85;
    const range = max-min || 1;
    const stepX = chartW / (data.values.length-1);

    const pts = data.values.map((v,i)=>({
      x: pad.left + i*stepX,
      y: pad.top + chartH - ((v-min)/range)*chartH
    }));

    // fill area
    const grad = ctx.createLinearGradient(0,pad.top,0,pad.top+chartH);
    grad.addColorStop(0, (data.color||"#8B6CF0")+"55");
    grad.addColorStop(1, (data.color||"#8B6CF0")+"02");
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pad.top+chartH);
    pts.forEach(p=>ctx.lineTo(p.x,p.y));
    ctx.lineTo(pts[pts.length-1].x, pad.top+chartH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // line
    ctx.beginPath();
    pts.forEach((p,i)=> i===0 ? ctx.moveTo(p.x,p.y) : ctx.lineTo(p.x,p.y));
    ctx.strokeStyle = data.color || "#8B6CF0";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();

    // dots
    pts.forEach(p=>{
      ctx.beginPath(); ctx.arc(p.x,p.y,4,0,Math.PI*2);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.lineWidth=2.5; ctx.strokeStyle = data.color || "#8B6CF0"; ctx.stroke();
    });

    // labels
    ctx.fillStyle = "#9791AC"; ctx.font = "10px 'Plus Jakarta Sans'"; ctx.textAlign="center";
    data.labels.forEach((l,i)=> ctx.fillText(l, pts[i].x, h-4));
  }

  function roundRect(ctx,x,y,w,h,r){
    if (h < 0) { y += h; h = Math.abs(h); }
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y, x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x, y+h, r);
    ctx.arcTo(x, y+h, x, y, r);
    ctx.arcTo(x, y, x+w, y, r);
    ctx.closePath();
  }

  function heatmap(containerId, weeks=20){
    const el = document.getElementById(containerId);
    if(!el) return;
    el.innerHTML = "";
    const shades = ["#F4F2F7","#DDEBFF","#B9A2FF","#8B6CF0","#6C4CE0"];
    for(let i=0;i<weeks*5;i++){
      const cell = document.createElement("div");
      cell.className = "heat-cell";
      const level = Math.floor(Math.random()*shades.length);
      cell.style.background = shades[level];
      el.appendChild(cell);
    }
  }

  return { barChart, donutChart, lineChart, heatmap };
})();
