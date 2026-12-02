/* ===== Price, power and mileage map: a quadrant scatter with a trend line ===== */
var TR={view:'pm',sel:null,names:false};
var TR_VIEWS={
 pm:{label:'Price and mileage',x:'price',y:'eff',s:'pow',q:['Cheap and efficient','Pricey and efficient','Cheap and thirsty','Pricey and thirsty']},
 pp:{label:'Price and power',x:'price',y:'pow',s:'eff',q:['Cheap and strong','Pricey and strong','Cheap and gentle','Pricey and gentle']},
 wm:{label:'Power and mileage',x:'pow',y:'eff',s:'price',q:['Gentle and efficient','Strong and efficient','Gentle and thirsty','Strong and thirsty']}
};
var TR_VAR={
 price:{label:'Starting price',log:true,get:function(c){return c.p[0];},fmt:function(v){return fmtLakh(v);},ticks:[5,10,20,50,100,200,500],tl:function(v){return v>=100?'₹'+(v/100)+' Cr':'₹'+v+' L';}},
 pow:{label:'Power (bhp)',log:true,get:function(c){return c.pw;},fmt:function(v){return Math.round(v)+' bhp';},ticks:[50,100,200,400,800],tl:function(v){return String(v);}},
 eff:{label:'Mileage (km per kWh)',log:false,get:function(c){return c.re/c.bat;},fmt:function(v){return v.toFixed(1)+' km/kWh';},ticks:null,tl:function(v){return String(v);}}
};
function trCars(){ return CARS.filter(function(c){return c.pw&&c.re;}); }
function trBand(c){ var p=c.p[0]; return p<25?1:p<60?2:3; }
function trMedian(a){ var b=a.slice().sort(function(x,y){return x-y;}), m=Math.floor(b.length/2); return b.length%2?b[m]:(b[m-1]+b[m])/2; }
function trTf(v,log){ return log?Math.log(v):v; }
function trStrength(r2){ return r2<0.1?'hardly at all':r2<0.3?'only loosely':r2<0.6?'fairly well':'closely'; }
function trSentence(view,fit,n){
  var v=TR_VIEWS[view], sg=function(x){return x>=0?'+':'−';};
  var t, s=trStrength(fit.r2);
  if(view==='pm'){ var d=fit.slope*Math.LN2; t='Trend: each time the price doubles, mileage '+(Math.abs(d)<0.05?'barely changes':(d<0?'drops':'rises')+' by about '+Math.abs(d).toFixed(1)+' km per kWh')+'.'; }
  else if(view==='pp'){ var g=(Math.pow(2,fit.slope)-1)*100; t='Trend: each time the price doubles, power '+(g>=0?'rises':'falls')+' by about '+Math.abs(Math.round(g))+'%.'; }
  else { var d2=fit.slope*Math.LN2; t='Trend: each time power doubles, mileage '+(Math.abs(d2)<0.05?'barely changes':(d2<0?'drops':'rises')+' by about '+Math.abs(d2).toFixed(1)+' km per kWh')+'.'; }
  return t+' The '+n+' cars follow it '+s+'.';
}
function trendSection(){
  var cs=trCars(), miss=CARS.length-cs.length;
  var btns=Object.keys(TR_VIEWS).map(function(k){ return '<button type="button" class="tr-v" data-trv="'+k+'" aria-pressed="'+(k===TR.view)+'">'+TR_VIEWS[k].label+'</button>'; }).join('');
  return '<section class="sec" id="cars-map">'+secHead('','The big picture','Price, power and mileage in one map','Each dot is a car. The dashed lines split the cars at the middle, so every car lands in one of four boxes. The dashed slope is the trend. Tap a dot to see the car.')+
   '<div class="tr-views" role="group" aria-label="Choose what to compare">'+btns+'</div>'+
   '<div class="tr-wrap" id="tr-wrap"><svg id="tr-svg" role="group" aria-label="Chart of cars. Use the table below for the same numbers."></svg></div>'+
   '<div class="tr-key small"><span id="tr-size"><b></b></span><span><i class="k b1"></i>Under ₹25 L</span><span><i class="k b2"></i>₹25 to 60 L</span><span><i class="k b3"></i>Over ₹60 L</span><span><i class="k dash"></i>Dashed edge: stronger version may exist</span></div>'+
   '<p class="tr-trend" id="tr-trend"></p>'+
   '<div class="tr-sel" id="tr-sel" aria-live="polite"></div>'+
   '<details class="tr-tbl"><summary>See the numbers (table)</summary><div class="tbl" id="tr-table"></div></details>'+
   '<details class="tr-tbl"><summary>How to read this</summary><ul class="small" style="margin:8px 0 0;padding-left:18px"><li>Dot size shows the third thing: power in the first view, mileage in the second, price in the third.</li><li>Mileage is real km per kWh (tested or estimated range divided by battery size). More is better.</li><li>Power is the highest motor figure we found, in bhp. A dashed edge means a stronger version may exist.</li><li>'+cs.length+' of '+CARS.length+' cars are shown. '+miss+' are missing a power figure or a real-range figure.</li><li>Power sources: CarWale spec pages and Autocar India. Prices are the starting ex-showroom price.</li></ul></details>'+
  '</section>';
}
function bindTrend(){
  var svg=document.getElementById('tr-svg'); if(!svg) return;
  var wrap=document.getElementById('tr-wrap'), NS='http://www.w3.org/2000/svg';
  function el(n,a,txt){ var e=document.createElementNS(NS,n); for(var k in a) e.setAttribute(k,a[k]); if(txt!=null) e.textContent=txt; return e; }
  function draw(){
    var V=TR_VIEWS[TR.view], X=TR_VAR[V.x], Y=TR_VAR[V.y], S=TR_VAR[V.s], cs=trCars();
    var W=Math.max(300,Math.min(wrap.clientWidth||640,820)), H=W<520?400:460, ml=W<520?44:54, mr=12, mt=14, mb=48;
    svg.setAttribute('width',W); svg.setAttribute('height',H); svg.setAttribute('viewBox','0 0 '+W+' '+H); svg.textContent='';
    function dom(Vr){ var vals=cs.map(Vr.get), lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals); if(Vr.log){ return [lo/1.18,hi*1.18]; } var pad=(hi-lo)*0.06||0.5; return [Math.floor((lo-pad)*2)/2,Math.ceil((hi+pad)*2)/2]; }
    var dx=dom(X), dy=dom(Y);
    function px(v){ var a=trTf(dx[0],X.log), b=trTf(dx[1],X.log); return ml+(trTf(v,X.log)-a)/(b-a)*(W-ml-mr); }
    function py(v){ var a=trTf(dy[0],Y.log), b=trTf(dy[1],Y.log); return H-mb-(trTf(v,Y.log)-a)/(b-a)*(H-mb-mt); }
    var sv=cs.map(S.get), slo=Math.min.apply(null,sv), shi=Math.max.apply(null,sv);
    function rad(c){ var v=S.get(c), t=S.log?(Math.log(v)-Math.log(slo))/((Math.log(shi)-Math.log(slo))||1):(v-slo)/((shi-slo)||1); return (W<520?4:5)+t*(W<520?7:8); }
    var xt=X.ticks||[], yt=Y.ticks;
    if(!yt){ yt=[]; for(var t=Math.ceil(dy[0]); t<=dy[1]; t++) yt.push(t); }
    var g=el('g',{});
    yt.forEach(function(t){ if(t<dy[0]||t>dy[1]) return; var y=py(t); g.appendChild(el('line',{x1:ml,x2:W-mr,y1:y,y2:y,class:'tr-grid'})); g.appendChild(el('text',{x:ml-6,y:y+4,class:'tr-tick','text-anchor':'end'},Y.tl(t))); });
    xt.forEach(function(t){ if(t<dx[0]||t>dx[1]) return; var x=px(t); g.appendChild(el('line',{x1:x,x2:x,y1:mt,y2:H-mb,class:'tr-grid'})); g.appendChild(el('text',{x:x,y:H-mb+16,class:'tr-tick','text-anchor':'middle'},X.tl(t))); });
    g.appendChild(el('text',{x:ml+(W-ml-mr)/2,y:H-8,class:'tr-axis','text-anchor':'middle'},X.label+' →'));
    var yl=el('text',{x:12,y:mt+(H-mt-mb)/2,class:'tr-axis','text-anchor':'middle',transform:'rotate(-90 12 '+(mt+(H-mt-mb)/2)+')'},Y.label+' →'); g.appendChild(yl);
    // median lines + quadrant names
    var mx=trMedian(cs.map(X.get)), my=trMedian(cs.map(Y.get)), qx=px(mx), qy=py(my);
    g.appendChild(el('line',{x1:qx,x2:qx,y1:mt,y2:H-mb,class:'tr-med'})); g.appendChild(el('line',{x1:ml,x2:W-mr,y1:qy,y2:qy,class:'tr-med'}));
    var q=V.q, fs=W<520?10.5:12;
    g.appendChild(el('text',{x:ml+6,y:mt+13,class:'tr-q','font-size':fs},q[0])); g.appendChild(el('text',{x:W-mr-6,y:mt+13,class:'tr-q','text-anchor':'end','font-size':fs},q[1]));
    g.appendChild(el('text',{x:ml+6,y:H-mb-8,class:'tr-q','font-size':fs},q[2])); g.appendChild(el('text',{x:W-mr-6,y:H-mb-8,class:'tr-q','text-anchor':'end','font-size':fs},q[3]));
    // trend line
    var xs=cs.map(function(c){return trTf(X.get(c),X.log);}), ys=cs.map(function(c){return trTf(Y.get(c),Y.log);}), fit=linfit(xs,ys);
    var x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs);
    function back(v,log){ return log?Math.exp(v):v; }
    var ya=fit.intercept+fit.slope*x0, yb=fit.intercept+fit.slope*x1;
    g.appendChild(el('line',{x1:px(back(x0,X.log)),y1:py(back(ya,Y.log)),x2:px(back(x1,X.log)),y2:py(back(yb,Y.log)),class:'tr-trendline'}));
    svg.appendChild(g);
    // dots, biggest first so small ones stay tappable
    var order=cs.slice().sort(function(a,b){return rad(b)-rad(a);}), dg=el('g',{});
    var lab={}; [[X.get,1],[X.get,-1],[Y.get,1],[Y.get,-1]].forEach(function(p){ var b=cs[0]; cs.forEach(function(c){ if((p[0](c)-p[0](b))*p[1]>0) b=c; }); lab[b.id]=1; });
    order.forEach(function(c){
      var cx=px(X.get(c)), cy=py(Y.get(c)), r=rad(c), on=TR.sel===c.id;
      var qi=(Y.get(c)>=my?0:2)+(X.get(c)>=mx?1:0);
      var gg=el('g',{class:'tr-dot b'+trBand(c)+(c.pwp?' part':'')+(on?' on':''),tabindex:0,role:'button','data-id':c.id,'aria-label':c.br+' '+c.nm+', '+fmtLakh(c.p[0])+', '+c.pw+' bhp, '+(c.re/c.bat).toFixed(1)+' km per kWh. '+q[qi]});
      gg.appendChild(el('circle',{cx:cx,cy:cy,r:Math.max(r,12),class:'hit'})); gg.appendChild(el('circle',{cx:cx,cy:cy,r:r,class:'dot'}));
      dg.appendChild(gg);
    });
    svg.appendChild(dg);
    var lg=el('g',{class:'tr-labels'});
    cs.forEach(function(c){ if(!(TR.names||lab[c.id]||TR.sel===c.id)) return; var cx=px(X.get(c)), cy=py(Y.get(c)), r=rad(c), right=cx<W*0.62; var nm=c.nm.replace(/ \(.*\)/,'').replace(/ EV$/,'').slice(0,18);
      lg.appendChild(el('text',{x:right?cx+r+4:cx-r-4,y:cy+4,class:'tr-name'+(TR.sel===c.id?' on':''),'text-anchor':right?'start':'end','font-size':W<520?10:11},nm)); });
    svg.appendChild(lg);
    document.getElementById('tr-trend').textContent=trSentence(TR.view,fit,cs.length);
    document.querySelector('#tr-size b').textContent='Bigger dot = '+({pow:'more power',eff:'better mileage',price:'higher price'})[V.s];
    sel();
  }
  function sel(){
    var box=document.getElementById('tr-sel'), c=TR.sel&&carById(TR.sel);
    if(!c){ box.innerHTML='<p class="small muted" style="margin:6px 0 0">Nothing selected. <button type="button" class="tr-names" id="tr-names" aria-pressed="'+TR.names+'">'+(TR.names?'Hide':'Show')+' all car names</button></p>'; return; }
    var V=TR_VIEWS[TR.view], X=TR_VAR[V.x], Y=TR_VAR[V.y], cs=trCars(), mx=trMedian(cs.map(X.get)), my=trMedian(cs.map(Y.get)), qi=(Y.get(c)>=my?0:2)+(X.get(c)>=mx?1:0);
    box.innerHTML='<div class="card tr-card"><div class="row between"><div><div class="br">'+esc(c.br)+'</div><h3 style="margin:0">'+esc(c.nm)+'</h3></div><span class="pill info">'+V.q[qi]+'</span></div>'+
     '<div class="tr-facts"><div><b class="num">'+fmtLakh(c.p[0])+'</b><span>starts at</span></div><div><b class="num">'+(c.pwp?'at least ':'')+c.pw+' bhp</b><span>'+esc(c.pwn||'')+'</span></div><div><b class="num">'+(c.re/c.bat).toFixed(1)+'</b><span>km per kWh</span></div><div><b class="num">'+c.re+' km</b><span>'+(c.rk==='T'?'tested range':'estimated range')+'</span></div></div>'+
     '<div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sm pri" data-trgo="'+c.id+'">Open its card</button><button type="button" class="btn sm" id="tr-clear">Clear</button></div></div>';
  }
  function table(){
    var cs=trCars().sort(function(a,b){return a.p[0]-b.p[0];});
    document.getElementById('tr-table').innerHTML='<table><caption class="sr">Cars with price, power and mileage</caption><thead><tr><th scope="col">Car</th><th scope="col" class="r">Starts at</th><th scope="col" class="r">Power (bhp)</th><th scope="col" class="r">km per kWh</th><th scope="col" class="r">Range (km)</th></tr></thead><tbody>'+
     cs.map(function(c){ return '<tr><td>'+esc(c.br+' '+c.nm)+'</td><td class="r num">'+fmtLakh(c.p[0])+'</td><td class="r num">'+(c.pwp?'≥ ':'')+c.pw+'</td><td class="r num">'+(c.re/c.bat).toFixed(1)+'</td><td class="r num">'+c.re+(c.rk==='T'?'':' est.')+'</td></tr>'; }).join('')+'</tbody></table>';
  }
  var sec=document.getElementById('cars-map');
  sec.addEventListener('click',function(e){
    var v=e.target.closest('[data-trv]'); if(v){ TR.view=v.getAttribute('data-trv'); $$('[data-trv]',sec).forEach(function(b){ b.setAttribute('aria-pressed',b.getAttribute('data-trv')===TR.view); }); draw(); return; }
    var d=e.target.closest('.tr-dot'); if(d){ TR.sel=d.getAttribute('data-id'); draw(); return; }
    if(e.target.closest('#tr-clear')){ TR.sel=null; draw(); return; }
    if(e.target.closest('#tr-names')){ TR.names=!TR.names; draw(); return; }
    var go=e.target.closest('[data-trgo]'); if(go){ var c=carById(go.getAttribute('data-trgo')), q=$('#x-q'); if(q){ q.value=c.nm; q.dispatchEvent(new Event('input',{bubbles:true})); } var t=document.getElementById('cars-find'); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); }
  });
  sec.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('tr-dot')){ e.preventDefault(); TR.sel=e.target.getAttribute('data-id'); draw(); var again=svg.querySelector('.tr-dot[data-id="'+TR.sel+'"]'); if(again) again.focus(); } });
  var _rt; window.addEventListener('resize',function(){ clearTimeout(_rt); _rt=setTimeout(function(){ if(document.getElementById('tr-svg')===svg) draw(); },150); });
  table(); draw();
}
