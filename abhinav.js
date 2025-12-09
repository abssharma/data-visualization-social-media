const PALETTE = ['#8B0000','#DC143C','#FF8C00','#FF6B6B'];

function tip() {
  return d3.select('body').append('div')
    .style('position','absolute').style('pointer-events','none')
    .style('padding','6px 8px').style('background','#111').style('color','#fff')
    .style('border-radius','6px').style('font','12px/1.3 sans-serif').style('opacity',0);
}

function parseLongCSV(raw, map) {
  const D = Object.keys(raw[0]).find(c=>c.toLowerCase()==='date');
  const P = Object.keys(raw[0]).find(c=>c.toLowerCase()==='platform');
  const S = Object.keys(raw[0]).find(c=>c.toLowerCase()==='share_pct') || Object.keys(raw[0]).find(c=>c.toLowerCase()==='share');
  const C = Object.keys(raw[0]).find(c=>c.toLowerCase()==='category');
  if (D && P && S) {
    return raw.map(d=>({date:new Date(d[D]),platform:d[P],share:+d[S],category:C?d[C]:undefined}))
              .filter(d=>isFinite(d.share));
  }
  const dateCol = Object.keys(raw[0])[0];
  const out = [];
  raw.forEach(r=>{
    const dt = new Date(r[dateCol]);
    Object.keys(r).forEach(k=>{
      if (k!==dateCol) {
        const v = +r[k];
        if (isFinite(v)) out.push({date:dt,platform:map?.(k)||k,share:v,category:undefined});
      }
    });
  });
  return out;
}

// ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== 

(function chordViz(){
  const W=760,H=760,R=Math.min(W,H)*0.46,R2=R-14;
  const svg=d3.select('#chord').append('svg').attr('width',W).attr('height',H)
    .append('g').attr('transform',`translate(${W/2},${H/2})`);
  const t=tip();

  const nodes=['US','IN','GB','CA','DE','FR','JP','AU','BR','ZA','MX','KR'];
  const color=d3.scaleOrdinal().domain(nodes).range(PALETTE.concat(PALETTE,PALETTE));

  d3.tsv('data/countries.tsv').then(rows=>{
    const cleaned=rows.map(d=>({a:String(d.user_loc||'').trim().toUpperCase(),b:String(d.fr_loc||'').trim().toUpperCase(),w:+d.scaled_sci}))
      .filter(d=>d.a&&d.b&&d.a!==d.b&&isFinite(d.w)&&d.w>0);

    const idx=new Map(nodes.map((n,i)=>[n,i])), n=nodes.length;
    const M=Array.from({length:n},()=>Array(n).fill(0));
    cleaned.forEach(({a,b,w})=>{ if(idx.has(a)&&idx.has(b)){ M[idx.get(a)][idx.get(b)]+=w; M[idx.get(b)][idx.get(a)]+=w; }});
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) M[i][j]/=2;

    const chords=d3.chord().padAngle(0.02).sortSubgroups(d3.descending)(M);
    const arc=d3.arc().innerRadius(R2).outerRadius(R);
    const ribbon=d3.ribbon().radius(R2);

    const g=svg.selectAll('.grp').data(chords.groups).join('g').attr('class','grp');

    g.append('path')
      .attr('d',arc)
      .attr('fill',d=>color(nodes[d.index]))
      .attr('stroke',d=>d3.color(color(nodes[d.index])).darker(0.6))
      .on('mousemove',(ev,d)=>{ t.style('opacity',1).html(`<b>${nodes[d.index]}</b><br>Total SCI: ${d3.format(',')(d.value)}`).style('left',ev.pageX+12+'px').style('top',ev.pageY-18+'px'); fade(d.index,0.15); })
      .on('mouseleave',()=>{ t.style('opacity',0); fade(null,1); });

    g.append('text')
      .attr('dy','.35em').attr('font-family','sans-serif').attr('font-size',12).attr('fill','#2b2b2b')
      .attr('transform',d=>{ const a=(d.startAngle+d.endAngle)/2; return `rotate(${a*180/Math.PI-90}) translate(${R+10}) ${a>Math.PI?'rotate(180)':''}`; })
      .attr('text-anchor',d=>((d.startAngle+d.endAngle)/2)>Math.PI?'end':'start')
      .text(d=>nodes[d.index]);

    const links=svg.append('g').attr('fill-opacity',0.9).selectAll('path').data(chords).join('path')
      .attr('d',ribbon)
      .attr('fill',d=>color(nodes[d.target.index]))
      .attr('stroke',d=>d3.color(color(nodes[d.target.index])).darker(0.6))
      .on('mousemove',(ev,d)=>{ const A=nodes[d.source.index],B=nodes[d.target.index]; t.style('opacity',1).html(`<b>${A} ↔ ${B}</b><br>SCI: ${d3.format(',')(d.source.value)}`).style('left',ev.pageX+12+'px').style('top',ev.pageY-18+'px'); focus(d); })
      .on('mouseleave',()=>{ t.style('opacity',0); fade(null,1); });

    function fade(k,a){ links.attr('opacity',l=>k==null?1:((l.source.index===k||l.target.index===k)?1:a)); g.selectAll('path').attr('opacity',d=>k==null?1:(d.index===k?1:0.35)); }
    function focus(sel){ links.attr('opacity',l=>l===sel?1:0.12); g.selectAll('path').attr('opacity',d=>(d.index===sel.source.index||d.index===sel.target.index)?1:0.25); }
  }).catch(()=>d3.select('#chord').append('p').style('color','#b91c1c').text('Failed to load data/countries.tsv'));
})();

// ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== 

(function bumpViz(){
  const outer={w:1100,h:560}, m={top:56,right:240,bottom:52,left:92};
  const w=outer.w-m.left-m.right, h=outer.h-m.top-m.bottom;
  const svg=d3.select('#bump').append('svg').attr('width',outer.w).attr('height',outer.h);
  const g=svg.append('g').attr('transform',`translate(${m.left},${m.top})`);
  const t=tip();

  d3.csv('data/social_media.csv').then(raw=>{
    const long=parseLongCSV(raw);
    const byMonth=d3.groups(long,d=>+d3.timeMonth(d.date),d=>d.platform);
    const rows=[];
    byMonth.forEach(([key,arr])=>{
      const order=arr.map(([p,vals])=>({platform:p,share:d3.mean(vals,v=>v.share)})).sort((a,b)=>d3.descending(a.share,b.share));
      order.forEach((d,i)=>rows.push({date:+key,platform:d.platform,rank:i+1,share:d.share}));
    });

    const dates=Array.from(new Set(rows.map(d=>d.date))).sort((a,b)=>a-b).map(t=>new Date(+t));
    const platforms=Array.from(new Set(rows.map(d=>d.platform))).sort();
    const x=d3.scalePoint().domain(dates).range([0,w]).padding(0.35);
    const y=d3.scaleLinear().domain([1,platforms.length]).range([0,h]);
    const fmt=d3.timeFormat('%b %Y');
    const color=d3.scaleOrdinal().domain(platforms).range(PALETTE.concat(PALETTE,PALETTE,PALETTE));

    const series=d3.groups(rows,d=>d.platform).map(([platform,vals])=>{
      const map=new Map(vals.map(v=>[+v.date,v]));
      return {platform,values:dates.map(d=>{const v=map.get(+d);return {date:d,rank:v?v.rank:platforms.length,share:v?v.share:0};})};
    });

    g.append('g').call(d3.axisLeft(y).ticks(platforms.length).tickSize(-w).tickFormat(d=>d))
      .selectAll('line').attr('stroke','#eee');
    g.append('g').call(d3.axisTop(x).tickFormat(fmt)).selectAll('text').attr('dy',-10);

    const line=d3.line().x(d=>x(d.date)).y(d=>y(d.rank)).curve(d3.curveMonotoneX);

    const S=g.selectAll('.s').data(series).join('g').attr('class','s');
    S.append('path').attr('fill','none').attr('stroke',d=>color(d.platform)).attr('stroke-width',3).attr('d',d=>line(d.values)).attr('opacity',0.95);
    S.selectAll('circle').data(d=>d.values.map(v=>({...v,platform:d.platform}))).join('circle')
      .attr('r',4).attr('cx',d=>x(d.date)).attr('cy',d=>y(d.rank)).attr('fill',d=>color(d.platform))
      .on('mousemove',(ev,d)=>{ t.style('opacity',1).html(`<b>${d.platform}</b><br>${fmt(d.date)}<br>Rank: ${d.rank}${d.share?`<br>Share: ${d.share.toFixed(1)}%`:''}`).style('left',ev.pageX+12+'px').style('top',ev.pageY-18+'px'); })
      .on('mouseleave',()=>t.style('opacity',0));

    const legend=svg.append('g').attr('transform',`translate(${m.left+w+20},${m.top})`).attr('font-family','sans-serif');
    const row=legend.selectAll('g').data(platforms).join('g').attr('transform',(_,i)=>`translate(0,${i*22})`).style('cursor','pointer')
      .on('click',(ev,p)=>{
        const on=d3.select(ev.currentTarget).classed('on');
        legend.selectAll('g').classed('on',false).selectAll('text').attr('font-weight',null);
        g.selectAll('.s path,.s circle').attr('opacity',0.15);
        if(!on){ d3.select(ev.currentTarget).classed('on',true).select('text').attr('font-weight',700);
          g.selectAll('.s').filter(d=>d.platform===p).select('path').attr('opacity',1);
          g.selectAll('.s').filter(d=>d.platform===p).selectAll('circle').attr('opacity',1);
        } else { g.selectAll('.s path').attr('opacity',0.95); g.selectAll('.s circle').attr('opacity',1); }
      });
    row.append('rect').attr('width',14).attr('height',14).attr('rx',3).attr('fill',d=>color(d));
    row.append('text').attr('x',20).attr('y',11).attr('font-size',12).text(d=>d);
  }).catch(()=>d3.select('#bump').append('p').style('color','#b91c1c').text('Failed to load data/social_media.csv'));
})();

// ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== ==== 

(function donutViz(){
  const W=980,H=640,R0=110,R1=180,R2=230,R3=300,CX=W/2,CY=H/2+10;
  const container=d3.select('#donut');
  const svg=container.append('svg').attr('width',W).attr('height',H);
  const g=svg.append('g').attr('transform',`translate(${CX},${CY})`);
  const t=tip();

  const controls=container.append('div')
    .style('width',W+'px').style('margin','18px auto 0')
    .style('display','flex').style('justify-content','center')
    .style('align-items','center').style('gap','10px');
  const slider=controls.append('input').attr('type','range')
    .style('width','520px').style('accent-color','#2563eb');
  const lbl=controls.append('span')
    .style('margin-left','12px').style('font','14px/1.3 sans-serif')
    .style('color','#1f2937');

  const prefOrder=['Messaging','Social','Communities/Voice','Other'];
  const fmt=d3.timeFormat('%b %Y');

  function categoryFor(p){
    const x=(p||'').toLowerCase();
    if([].some(s=>x.includes(s))) return 'Messaging';
    if(['pinterest','news.ycombinator.com'].some(s=>x.includes(s))) return 'Communities/Voice';
    if(['facebook','instagram','twitter','youtube','linkedin','tumblr','vkontakte','fark'].some(s=>x.includes(s))) return 'Social';
    return 'Other';
  }

  d3.csv('data/social_media.csv').then(raw=>{
    const long=parseLongCSV(raw, k=>k).map(d=>{
      const C = Object.keys(raw[0]).find(c=>c.toLowerCase()==='category');
      return {...d, category: C ? d.category : categoryFor(d.platform)};
    });

    const catsAll = Array.from(new Set(long.map(d=>d.category)));
    const cats = prefOrder.filter(c=>catsAll.includes(c))
                  .concat(catsAll.filter(c=>!prefOrder.includes(c)));
    const CAT_COL = Object.fromEntries(cats.map((c,i)=>[c,PALETTE[i%PALETTE.length]]));

    const dates=Array.from(new Set(long.map(d=>+d3.timeMonth(d.date))))
      .sort((a,b)=>a-b).map(t=>new Date(t));

    const catByDate=new Map(
      d3.rollups(long,v=>d3.sum(v,d=>d.share),d=>+d3.timeMonth(d.date),d=>d.category)
        .map(([t,ent])=>[+t,new Map(ent)])
    );

    const platByDate=new Map();
    d3.rollups(long,v=>d3.sum(v,d=>d.share),d=>+d3.timeMonth(d.date),d=>d.category,d=>d.platform)
      .forEach(([t,cEntries])=>{
        const m=new Map();
        cEntries.forEach(([c,items])=>m.set(c,items.map(([p,s])=>({platform:p,share:s}))));
        platByDate.set(+t,m);
      });

    const legend=svg.append('g').attr('transform',`translate(${W-220},60)`)
      .attr('font-family','Inter, system-ui, sans-serif').attr('font-size',12);
    const lg=legend.selectAll('g').data(cats).join('g')
      .attr('transform',(_,i)=>`translate(0,${i*22})`);
    lg.append('rect').attr('width',14).attr('height',14).attr('rx',3)
      .attr('fill',d=>CAT_COL[d]);
    lg.append('text').attr('x',20).attr('y',11).text(d=>d);

    const arcCat=d3.arc().innerRadius(R0).outerRadius(R1);
    const arcPlat=d3.arc().innerRadius(R2).outerRadius(R3).cornerRadius(2);
    const pie=d3.pie().sort(null).value(d=>d.value).padAngle(0.01);

    const catLayer=g.append('g');
    const platLayer=g.append('g');
    g.append('circle').attr('r',R1+1).attr('fill','none').attr('stroke','#e5e7eb');
    g.append('circle').attr('r',R2-1).attr('fill','none').attr('stroke','#e5e7eb');

    function draw(i){
      const key=+dates[i];
      const cm=catByDate.get(key)||new Map();
      const data=cats.map(c=>({key:c,value:cm.get(c)||0}));
      const total=d3.sum(data,d=>d.value)||1;

      const catArcs=pie(data);
      catLayer.selectAll('path').data(catArcs,d=>d.data.key).join(
        e=>e.append('path').attr('fill',d=>CAT_COL[d.data.key]).attr('stroke','#fff').attr('stroke-width',1).attr('d',arcCat)
          .on('mousemove',(ev,d)=>{ const pct=(100*d.data.value/total).toFixed(1);
            t.style('opacity',1).html(`<b>${d.data.key}</b><br>${pct}%`)
             .style('left',ev.pageX+12+'px').style('top',ev.pageY-18+'px'); })
          .on('mouseleave',()=>t.style('opacity',0)),
        u=>u.transition().duration(450).attr('d',arcCat),
        x=>x.remove()
      );

      const catG=platLayer.selectAll('g.c').data(catArcs,d=>d.data.key)
        .join(e=>e.append('g').attr('class','c'),u=>u,x=>x.remove());

      catG.each(function(catArc){
        const list=(platByDate.get(key)?.get(catArc.data.key))||[];
        const sum=d3.sum(list,d=>d.share)||1;
        const rel=d3.pie().sort(null).value(d=>d.share).padAngle(0.002)(list);
        const ang=d3.scaleLinear().domain([0,2*Math.PI]).range([catArc.startAngle,catArc.endAngle]);
        const slices=rel.map(r=>({platform:r.data.platform,share:r.data.share,startAngle:ang(r.startAngle),endAngle:ang(r.endAngle),padAngle:r.padAngle}));

        d3.select(this).selectAll('path.p').data(slices,d=>d.platform).join(
          e=>e.append('path').attr('class','p')
            .attr('fill',d=>d3.color(CAT_COL[catArc.data.key]).brighter(0.6))
            .attr('stroke','#fff').attr('stroke-width',1).attr('d',arcPlat)
            .on('mousemove',(ev,d)=>{ const pct=(100*d.share/total).toFixed(1), inCat=(100*d.share/sum).toFixed(1);
              t.style('opacity',1).html(`<b>${d.platform}</b><br>${pct}% of all<br>${inCat}% of ${catArc.data.key}`)
               .style('left',ev.pageX+12+'px').style('top',ev.pageY-18+'px'); })
            .on('mouseleave',()=>t.style('opacity',0)),
          u=>u.transition().duration(450).attrTween('d',function(d){ const a=this._old||d,i=d3.interpolate(a,d); this._old=i(1); return t=>arcPlat(i(t)); }),
          x=>x.remove()
        );
      });
    }

    slider.attr('min',0).attr('max',dates.length-1).attr('step',1)
      .property('value',dates.length-1)
      .on('input',ev=>{ const i=+ev.currentTarget.value; lbl.text(fmt(dates[i])); draw(i); });

    lbl.text(dates.length?fmt(dates[dates.length-1]):'');
    if(dates.length) draw(dates.length-1);
  }).catch(()=>d3.select('#donut').append('p').style('color','#b91c1c').text('Failed to load data/social_media.csv'));
})();