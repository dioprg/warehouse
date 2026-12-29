/*
 * RobotMap — 산업용 2D 그리드 / 로봇 표시 컴포넌트 (외부 라이브러리 없음)
 * 좌표: col,row는 0부터 시작. x는 우측, y는 하단으로 증가.
 * 각도: 0=오른쪽, 90=아래, 180=왼쪽, 270=위. 양수는 시계 방향.
 * 주행부 중심은 회전축. 이적재부 및 충전 접점만 회전 그룹에 포함.
 * 실제 로봇 제어, 경로 계획, 충돌 검사는 하지 않음. animate*는 시각화 예시용.
 */
(function(root){
  'use strict';
  const NS='http://www.w3.org/2000/svg';
  const CELL=54; // 로봇 원본 도형의 기준 셀 크기; 다른 셀 크기는 scale로 대응
  const COLORS={outer:'#DFE1E7',grid:'#DCE2E8',line:'#B2BDC9',drive:'#EDF0F4',panel:'#354254',transfer:'#DCE2E9',carrier:'#527EAE',led:'#299EFF',error:'#DF3745'};
  const DEFAULTS=[
    {id:'R-001',col:1,row:1,angle:0,battery:85,loaded:true,status:'moving'},
    {id:'R-002',col:6,row:1,angle:90,battery:48,loaded:false,status:'transferring'},
    {id:'R-003',col:3,row:4,angle:180,battery:18,loaded:true,status:'idle'},
    {id:'R-004',col:8,row:5,angle:270,battery:78,loaded:true,status:'idle',error:true},
    {id:'R-005',col:5,row:5,angle:0,battery:95,loaded:false,status:'idle'}
  ];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const num=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const fmt=n=>Math.round(n*1000)/1000;
  let serial=0;
  function config(o={}){return {cols:Math.max(1,Math.floor(num(o.cols,10))),rows:Math.max(1,Math.floor(num(o.rows,7))),cell:Math.max(12,num(o.cell,54)),margin:Math.max(0,num(o.margin,20)),shadow:o.shadow!==false,animate:o.animate!==false,high:clamp(num(o.high,60),0,100),low:clamp(num(o.low,30),0,100),prefix:String(o.prefix||'rm').replace(/[^a-zA-Z0-9_-]/g,'_')};}
  function state(s={}){return {id:String(s.id??'R-001'),col:num(s.col),row:num(s.row),angle:num(s.angle),battery:clamp(num(s.battery,100),0,100),loaded:!!s.loaded,status:['idle','moving','transferring'].includes(s.status)?s.status:'idle',error:!!s.error,extension:clamp(num(s.extension),0,1),grip:s.grip==null?null:clamp(num(s.grip),0,1),target:!!s.target};}
  function batteryColor(b,c){return b>=c.high?'#2BB77B':b>=Math.min(c.low,c.high)?'#E6BB32':'#EE4B53';}
  // 원본 그림자: 방향성 없는 8% 중심 그림자. 로봇 도형에 별도 오프셋 없음.
  function defs(c){return `<defs><filter id="${c.prefix}-shadow" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.5"/></filter><filter id="${c.prefix}-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
<style>
.rm-robot{font-family:Arial,'Noto Sans KR',sans-serif}.rm-id{font-size:11px;font-weight:600;text-anchor:middle;fill:#465366}.rm-robot.is-error .rm-id{fill:#CE3743}.rm-led-live,.rm-transfer-light,.rm-warning{display:none}.rm-robot.is-moving:not(.is-error) .rm-led-live,.rm-robot.is-transfer:not(.is-error) .rm-transfer-light,.rm-robot.is-error .rm-warning{display:inline}.rm-robot.is-moving:not(.is-error) .rm-led-off{display:none}
/* 동작 LED: 주행부는 순차 점등, 이적재부는 네 모서리가 함께 점등. */
.rm-animated .rm-led-live{animation:rm-led 1.2s ease-in-out infinite}.rm-animated .rm-led-live:nth-of-type(1){animation-delay:0s}.rm-animated .rm-led-live:nth-of-type(2){animation-delay:.3s}.rm-animated .rm-led-live:nth-of-type(3){animation-delay:.6s}.rm-animated .rm-led-live:nth-of-type(4){animation-delay:.9s}.rm-animated .rm-transfer-light{animation:rm-corner 1.6s ease-in-out infinite}
@keyframes rm-led{0%,100%{opacity:.2}24%{opacity:1}55%{opacity:.25}}@keyframes rm-corner{0%,100%{opacity:.3}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.rm-animated .rm-led-live,.rm-animated .rm-transfer-light{animation:none}}
</style>`;}
  const corners='M-20 -12V-20H-12M12 -20H20V-12M20 12V20H12M-12 20H-20V12';
  function carrier(){return `<rect x="-12" y="-13" width="24" height="26" rx="3" fill="#527EAE" stroke="#365B83"/><rect x="-9" y="-10" width="18" height="20" rx="2" fill="#A0C2E7" stroke="#C7DFF5" stroke-width=".6"/><path d="M-6 -6H6M-6 -2H6M-6 2H6M-6 6H6" stroke="#6D96C2" stroke-width=".9"/>`;}
  // 각 그룹은 고유 역할을 갖는다. 회전/인출과 상태 아이콘을 독립적으로 수정 가능.
  function robotTemplate(c){return `
<!-- 그림자: 주행부 중심과 이적재부 중심에 동일한 블러, 0 오프셋 -->
<g data-part="shadow" fill="#26394D" opacity=".08" filter="url(#${c.prefix}-shadow)"><rect x="-23" y="-23" width="46" height="46" rx="6"/><g data-part="shadow-rot"><rect data-part="shadow-link" x="20" y="-7" width="15" height="14" rx="2"/><rect data-part="shadow-transfer" x="31" y="-23" width="46" height="46" rx="5"/></g></g>
<!-- 회전 그룹: 충전부는 항상 이적재부 정반대. 좌표 -26~ -19로 주행부 셀 안에 위치 -->
<g data-part="rot"><g data-part="charge"><rect x="-26" y="-12" width="7" height="24" rx="2" fill="#536071"/><rect x="-25" y="-9" width="4" height="6" rx="1" fill="#D4B06B"/><rect x="-25" y="3" width="4" height="6" rx="1" fill="#D4B06B"/></g>
<!-- 연결부: 인출 시 길이만 늘어남 -->
<rect data-part="link" x="20" y="-7" width="16" height="14" rx="2" fill="#8593A5" stroke="#738194" stroke-width=".7"/>
<g data-part="rails" fill="#8190A2" display="none"><rect data-part="rail-a" x="20" y="-9" width="16" height="4" rx="1"/><rect data-part="rail-b" x="20" y="5" width="16" height="4" rx="1"/></g>
<!-- 이적재부 전체를 이동시킨다. 그리퍼와 적재 Carrier도 같은 그룹에 포함. -->
<g data-part="transfer"><rect x="-23" y="-23" width="46" height="46" rx="5" fill="#DCE2E9" stroke="#8593A5"/><rect x="-15" y="-16" width="32" height="32" rx="3" fill="#B9C5D2"/><rect x="-23" y="-23" width="9" height="46" rx="3" fill="#EDF0F4" stroke="#A6B1BF" stroke-width=".8"/>
<g data-part="jaw-top"><path d="M-12 -19H20V-11" stroke="#68788B" stroke-width="5.5" fill="none" stroke-linejoin="round"/><rect x="17" y="-15" width="6" height="7" rx="1.5" fill="#388DE5"/></g>
<g data-part="jaw-bottom"><path d="M-12 19H20V11" stroke="#68788B" stroke-width="5.5" fill="none" stroke-linejoin="round"/><rect x="17" y="8" width="6" height="7" rx="1.5" fill="#388DE5"/></g>
<g data-part="carrier">${carrier()}</g>
<g class="rm-transfer-light"><path d="${corners}" stroke="#299EFF" stroke-width="7" opacity=".15" fill="none" stroke-linecap="round"/><path d="${corners}" stroke="#299EFF" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="${corners}" stroke="#D3F1FF" stroke-width="1" fill="none" stroke-linecap="round"/></g></g>
<!-- 픽업 대상 Carrier: 데모 전용, 기본 로봇 점유 영역과 별개 -->
<g data-part="target" transform="translate(108 0)" display="none">${carrier()}</g></g>
<!-- 주행부: 회전 중 고정, 배터리 도넛과 LED도 화면 기준 고정 -->
<rect x="-23" y="-23" width="46" height="46" rx="6" fill="#EDF0F4" stroke="#8290A0"/><rect x="-19" y="-19" width="38" height="38" rx="5" fill="#354254" stroke="#647286" stroke-width=".7"/>
<circle r="12.5" fill="none" stroke="#586578" stroke-width="4"/><circle data-part="battery" r="12.5" fill="none" stroke-width="4" stroke-linecap="round" transform="rotate(-90)"/>
<g class="rm-led-off" fill="#647286">${[[-15,-15],[15,-15],[15,15],[-15,15]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.6"/>`).join('')}</g>
<g>${[[-15,-15],[15,-15],[15,15],[-15,15]].map((p,i)=>`<g class="rm-led-live" transform="translate(${p.join(' ')})" opacity="${i===0?1:.25}"><circle r="4.5" fill="#249AFF" opacity=".22"/><circle r="2.1" fill="#77CAFF"/><circle r=".9" fill="#E1F5FF"/></g>`).join('')}</g>
<!-- 에러 외곽선: 기본 2셀 전체, 인출 거리만큼 전방 확장. 중앙 경고는 회전하지 않음. -->
<g class="rm-warning" data-part="error-rot"><rect data-part="error-border" x="-26" y="-26" width="106" height="52" rx="8" fill="none" stroke="#DF3745" stroke-width="2.2"/></g>
<g class="rm-warning"><path d="M0 -7.5L8 6H-8Z" fill="#EF414B" stroke-linejoin="round"/><path d="M0 -3V1" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cy="3.8" r="1" fill="#fff"/></g>
<!-- ID는 로봇 전체의 화면상 하단 중앙. 방향에 상관없이 정방향. -->
<text data-part="label" class="rm-id"/>`;}
  // 상태별 속성 계산: 정적인 SVG와 HTML 런타임 모두 동일한 로직을 이용한다.
  function attributes(s,c){const a=s.angle*Math.PI/180,d=CELL*(1+s.extension),ex=CELL*s.extension,cs=Math.cos(a),sn=Math.sin(a),grip=s.grip??(s.loaded?1:0),scale=c.cell/CELL;
    const bottom=Math.max(23, d*sn+23*(Math.abs(cs)+Math.abs(sn))); // 회전 중에도 하단 라벨 유지
    return {group:{transform:`translate(${fmt(c.margin+(s.col+.5)*c.cell)} ${fmt(c.margin+(s.row+.5)*c.cell)}) scale(${fmt(scale)})`,class:`rm-robot ${s.error?'is-error':s.status==='moving'?'is-moving':s.status==='transferring'?'is-transfer':''}`, 'data-id':s.id,'aria-label':`${s.id}, battery ${s.battery}%, ${s.loaded?'loaded':'empty'}, ${s.error?'error':s.status}`},parts:{
      shadow:{display:c.shadow?'inline':'none'},'shadow-rot':{transform:`rotate(${s.angle})`},'shadow-link':{width:15+ex},'shadow-transfer':{x:31+ex},rot:{transform:`rotate(${s.angle})`},link:{width:16+ex},rails:{display:ex>0?'inline':'none'},'rail-a':{width:16+ex},'rail-b':{width:16+ex},transfer:{transform:`translate(${d} 0)`},'jaw-top':{transform:`translate(0 ${4*grip})`},'jaw-bottom':{transform:`translate(0 ${-4*grip})`},carrier:{display:s.loaded?'inline':'none'},target:{display:s.target?'inline':'none'},battery:{stroke:batteryColor(s.battery,c),'stroke-dasharray':`${fmt(s.battery/100*2*Math.PI*12.5)} ${fmt(2*Math.PI*12.5)}`,visibility:s.battery===0?'hidden':'visible'},'error-rot':{transform:`rotate(${s.angle})`},'error-border':{width:106+ex},label:{x:fmt(d*cs/2),y:fmt(bottom+12)}}};}
  function attrString(a){return Object.entries(a).map(([k,v])=>` ${k}="${esc(v)}"`).join('');}
  function robotString(s,c){const a=attributes(s,c);let body=robotTemplate(c).replace(/<([\w-]+)([^>]*?data-part="([^"]+)"[^>]*?)(\/?)>/g,(match,tag,rest,part,slash)=>{const props=a.parts[part];if(!props)return match;for(const k of Object.keys(props))rest=rest.replace(new RegExp('\\s'+k+'="[^"]*"','g'),'');return `<${tag}${rest}${attrString(props)}${slash}>`;});body=body.replace(/(<text[^>]*data-part="label"[^>]*?)\/>/,`$1>${esc(s.id)}</text>`);return `<g${attrString(a.group)} role="img">${body}</g>`;}
  function base(c){const w=c.cols*c.cell,h=c.rows*c.cell,m=c.margin,W=w+2*m,H=h+2*m;let lines='';for(let i=0;i<=c.cols;i++)lines+=`M${m+i*c.cell} ${m}V${m+h} `;for(let i=0;i<=c.rows;i++)lines+=`M${m} ${m+i*c.cell}H${m+w} `;return {W,H,markup:`${defs(c)}<!-- 맵 배경 및 최소한의 정사각 격자선 --><rect width="${W}" height="${H}" fill="${COLORS.outer}"/><rect x="${m}" y="${m}" width="${w}" height="${h}" fill="${COLORS.grid}"/><path d="${lines}" fill="none" stroke="${COLORS.line}" stroke-width=".75"/>`};}
  function renderSvg(robots=DEFAULTS,options={}){const c=config(options),b=base(c);return `<svg xmlns="${NS}" width="${b.W}" height="${b.H}" viewBox="0 0 ${b.W} ${b.H}" class="${c.animate?'rm-animated':''}" role="img" aria-label="산업용 로봇 그리드"><title>Robot grid</title>${b.markup}<g data-layer="robots">${robots.map(s=>robotString(state(s),c)).join('')}</g></svg>`;}
  // DOM API: 맵을 한 번 생성한 후 각 로봇의 속성만 변경. LED 애니메이션은 재시작하지 않음.
  function mount(svg,options={}){const c=config({...options,prefix:options.prefix||`rm-${++serial}`}),b=base(c);const states=new Map(),nodes=new Map(),jobs=new Map();let dead=false;
    svg.setAttribute('viewBox',`0 0 ${b.W} ${b.H}`);svg.classList.toggle('rm-animated',c.animate);svg.innerHTML=b.markup+'<g data-layer="robots"/>';const layer=svg.querySelector('[data-layer="robots"]');
    function apply(el,a){for(const [k,v] of Object.entries(a))el.setAttribute(k,v);}
    function update(id,patch={}){if(dead)return;id=String(id);const s=state({...states.get(id),...patch,id});let n=nodes.get(id);if(!n){const el=document.createElementNS(NS,'g');el.setAttribute('role','img');el.innerHTML=robotTemplate(c);layer.append(el);n={el,parts:Object.fromEntries([...el.querySelectorAll('[data-part]')].map(x=>[x.dataset.part,x]))};nodes.set(id,n);}states.set(id,s);const a=attributes(s,c);apply(n.el,a.group);for(const [k,v] of Object.entries(a.parts))apply(n.parts[k],v);n.parts.label.textContent=s.id;return {...s};}
    function get(id){const s=states.get(String(id));return s?{...s}:undefined;}
    function cancel(id){const j=jobs.get(String(id));if(j){cancelAnimationFrame(j.frame);jobs.delete(String(id));j.resolve(false);}}
    function tween(id,ms,fn){cancel(id);id=String(id);return new Promise(resolve=>{if(dead||!states.has(id)){resolve(false);return;}const start=performance.now(),duration=Math.max(0,num(ms));const job={frame:0,resolve};jobs.set(id,job);function tick(now){if(dead||jobs.get(id)!==job)return;const t=duration===0?1:Math.min(1,(now-start)/duration),e=t*t*(3-2*t);update(id,fn(e,t));if(t<1)job.frame=requestAnimationFrame(tick);else{jobs.delete(id);resolve(true);}}job.frame=requestAnimationFrame(tick);});}
    // 시각화 전용: 실제 제어 명령이 아님. 호출 측에서 경로/충돌/인터록 검증 필요.
    async function rotate(id,delta=90,ms=350){const s=get(id);if(!s||s.extension>0||s.error)return false;return tween(id,ms,e=>({angle:s.angle+delta*e}));}
    async function move(id,col,row,ms=400){const s=get(id);if(!s||s.extension>0||s.error)return false;update(id,{status:'moving'});const ok=await tween(id,ms,e=>({col:s.col+(col-s.col)*e,row:s.row+(row-s.row)*e}));if(ok)update(id,{status:'idle'});return ok;}
    async function transferDemo(id,ms=500){const s=get(id);if(!s||s.extension>0||s.error)return false;const pickup=!s.loaded;update(id,{status:'transferring',target:pickup,grip:pickup?0:1});if(!await tween(id,ms,e=>({extension:e})))return false;if(!await tween(id,220,e=>({grip:pickup?e:1-e})))return false;update(id,{loaded:pickup,target:!pickup});if(!await tween(id,ms,e=>({extension:1-e})))return false;update(id,{status:'idle',grip:null});return true;}
    function remove(id){id=String(id);cancel(id);nodes.get(id)?.el.remove();nodes.delete(id);states.delete(id);}
    function setShadow(v){c.shadow=!!v;states.forEach(s=>update(s.id,{}));}
    function setAnimation(v){c.animate=!!v;svg.classList.toggle('rm-animated',c.animate);}
    function destroy(){for(const id of jobs.keys())cancel(id);dead=true;svg.innerHTML='';}
    (options.robots||DEFAULTS).forEach(s=>update(s.id,s));return {update,get,remove,cancel,rotate,move,transferDemo,setShadow,setAnimation,destroy,toSvg:()=>renderSvg([...states.values()],c)};
  }
  const api={COLORS,CELL,DEFAULTS,renderSvg,mount};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RobotMap=api;
})(typeof globalThis!=='undefined'?globalThis:this);
