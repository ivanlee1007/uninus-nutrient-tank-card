/* UNiNUS Nutrient Tank Card v0.1.7 | Apache-2.0 */
var Q="0.1.7",q=["ph","ec","do","temp"],H={ph:"pH",ec:"EC",do:"DO",temp:"\u6C34\u6EAB"},C={ph:2,ec:2,do:2,temp:1,level:2},me={m:1,cm:.01,mm:.001},J=["metric","switch","health","engine"],I=["standard","compact"],ge=/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/,Z=/^[a-z0-9_]+\.[a-z0-9_]+$/;function y(o,e){return Number(o).toFixed(e)}function ee(o){if(typeof o!="number"||!Number.isFinite(o)||o<=0)return"";let e=new Date(o*1e3),t=a=>String(a).padStart(2,"0");return`${t(e.getHours())}:${t(e.getMinutes())}:${t(e.getSeconds())}`}function V(o){if(!o)return null;let e=o.state;if(typeof e!="string"||!ge.test(e.trim()))return null;let t=Number(e.trim());return Number.isFinite(t)?t:null}function be(o){let e=V(o);if(e===null||!o)return null;let t=String(o.unit||"").trim().toLowerCase(),a=me[t];return a===void 0?null:e*a}function P(o,e){if(!e||!o||!o.states)return null;let t=o.states[e];return t?{state:t.state,unit:t.attributes&&t.attributes.unit_of_measurement}:null}function R(o,e){let a=(e-o)*.18;return{min:o-a,max:e+a,lo:o,hi:e}}function M(o,e){return Math.max(0,Math.min(100,(e-o.min)/(o.max-o.min)*100))}function T(o){return typeof o=="string"&&Z.test(o)}function j(o){if(typeof o!="boolean"&&!(typeof o!="number"||!Number.isFinite(o)))return o}function A(o,e){if(typeof o!="string")return;let t=o.trim();if(!(!t||t.length>e))return t}function G(o){let e={},t=o&&typeof o=="object"?o:{},a=t.tank&&typeof t.tank=="object"?t.tank:{},n={},s=A(a.name,64);a.name!==void 0&&!s&&(e["tank.name"]="\u540D\u7A31\u9700\u70BA 1\u201364 \u5B57\u5143\u6587\u5B57"),s&&(n.name=s);let r=A(a.subtitle,64);!(a.subtitle===void 0||typeof a.subtitle=="string"&&a.subtitle.trim()==="")&&!r&&(e["tank.subtitle"]="\u526F\u6A19\u984C\u9700\u70BA 1\u201364 \u5B57\u5143\u6587\u5B57"),r&&(n.subtitle=r),a.level_sensor!==void 0&&(T(a.level_sensor)?n.level_sensor=a.level_sensor:e["tank.level_sensor"]="\u9700\u70BA entity_id \u683C\u5F0F\uFF08domain.name\uFF09");let d=j(a.scale_max);a.scale_max!==void 0&&d===void 0?e["tank.scale_max"]="\u9700\u70BA\u6709\u9650\u6578\u503C":d!==void 0&&(d<=0?e["tank.scale_max"]="\u9700\u70BA\u6B63\u6578\uFF08\u91CF\u7A0B\u4E0A\u9650\uFF09":n.scale_max=d);for(let u of["refill_low","refill_high","level_alarm_low","level_alarm_high"]){let g=j(a[u]);a[u]!==void 0&&g===void 0?e[`tank.${u}`]="\u9700\u70BA\u6709\u9650\u6578\u503C":g!==void 0&&(g<0?e[`tank.${u}`]="\u9700\u70BA\u975E\u8CA0\u6578\uFF08\u516C\u5C3A\uFF09":n[u]=g)}(n.refill_low!==void 0||n.refill_high!==void 0)&&(n.refill_low===void 0||n.refill_high===void 0?(e["tank.refill_low"]="\u88DC\u6C34\u5E36\u9700\u540C\u6642\u8A2D\u5B9A\u4E0B\u9650\u8207\u4E0A\u9650",e["tank.refill_high"]="\u88DC\u6C34\u5E36\u9700\u540C\u6642\u8A2D\u5B9A\u4E0B\u9650\u8207\u4E0A\u9650"):n.refill_low>=n.refill_high&&(e["tank.refill_high"]="\u88DC\u6C34\u5E36\u4E0A\u9650\u9700\u9AD8\u65BC\u4E0B\u9650"),n.level_sensor===void 0&&!e["tank.level_sensor"]&&(e["tank.level_sensor"]="\u8A2D\u5B9A\u88DC\u6C34\u5E36\u9700\u7D81\u5B9A\u6DB2\u4F4D\u611F\u6E2C\u5668"));let c=Array.isArray(t.subcards)?t.subcards:[],l=[];c.forEach((u,g)=>{let b=`subcards[${g}]`;if(!u||typeof u!="object"){e[b]="\u5B50\u5361\u9700\u70BA\u7269\u4EF6";return}let _=u.type;if(!J.includes(_)){e[`${b}.type`]=`\u672A\u77E5\u5B50\u5361\u985E\u578B\u300C${String(_)}\u300D\uFF08\u53EF\u7528\uFF1A${J.join("\u3001")}\uFF09`;return}if(_==="metric"){let k=typeof u.metric=="string"?u.metric.trim().toLowerCase():"";if(!q.includes(k)){e[`${b}.metric`]="\u9700\u70BA ph\u3001ec\u3001do \u6216 temp";return}if(!T(u.sensor)){e[`${b}.sensor`]="\u9700\u70BA entity_id \u683C\u5F0F\uFF08domain.name\uFF09";return}let x={type:_,metric:k,sensor:u.sensor},$=A(u.label,24);u.label!==void 0&&u.label!==""&&!$&&(e[`${b}.label`]="\u6A19\u7C64\u9700\u70BA 1\u201324 \u5B57\u5143"),$&&(x.label=$),u.enabled!==void 0&&(typeof u.enabled!="boolean"?e[`${b}.enabled`]="\u9700\u70BA true \u6216 false":x.enabled=u.enabled);for(let f of["low","high"]){let v=j(u[f]);u[f]!==void 0&&v===void 0?e[`${b}.${f}`]="\u9700\u70BA\u6709\u9650\u6578\u503C":v!==void 0&&(x[f]=v)}for(let f of["low_entity","high_entity"])u[f]!==void 0&&(T(u[f])?x[f]=u[f]:e[`${b}.${f}`]="\u9700\u70BA entity_id \u683C\u5F0F");x.low!==void 0&&x.high!==void 0&&x.low>=x.high&&(e[`${b}.high`]="\u5B57\u9762\u4E0A\u9650\u9700\u9AD8\u65BC\u4E0B\u9650"),l.push(x)}else if(_==="switch"){if(typeof u.entity!="string"||!u.entity.startsWith("switch.")||!T(u.entity)){e[`${b}.entity`]="\u9700\u70BA switch.* \u7684 entity_id";return}let k={type:_,entity:u.entity},x=A(u.label,24);u.label!==void 0&&u.label!==""&&!x&&(e[`${b}.label`]="\u6A19\u7C64\u9700\u70BA 1\u201324 \u5B57\u5143"),x&&(k.label=x),l.push(k)}else if(_==="health")l.push({type:_});else if(_==="engine"){let k={type:_};if(u.group!==void 0){let x=A(u.group,64);x?k.group=x:e[`${b}.group`]="\u7FA4\u7D44 id \u9700\u70BA 1\u201364 \u5B57\u5143"}l.push(k)}});let h=t.display&&typeof t.display=="object"?t.display:{},m=typeof h.mode=="string"?h.mode:"standard";return I.includes(m)||(e["display.mode"]=`\u672A\u77E5\u986F\u793A\u6A21\u5F0F\u300C${m}\u300D\uFF0C\u6539\u7528 standard`,m="standard"),{ok:Object.keys(e).length===0,errors:e,config:{tank:n,subcards:l,display:{mode:m}}}}function te(o){let e=new Set,t=o.tank||{};t.level_sensor&&e.add(t.level_sensor);for(let a of o.subcards||[])a.sensor&&e.add(a.sensor),a.low_entity&&e.add(a.low_entity),a.high_entity&&e.add(a.high_entity),a.entity&&e.add(a.entity);return[...e]}function K(o,e,t){if(e){let a=V(P(o,e));if(a!==null)return{value:a,src:"entity"}}return typeof t=="number"&&Number.isFinite(t)?{value:t,src:"literal"}:{value:null,src:null}}function ve(o,e){let t=P(e,o.sensor),a=V(t),n=t&&t.unit?String(t.unit):"",s=K(e,o.low_entity,o.low),r=K(e,o.high_entity,o.high),i=o.enabled!==!1,d="unbound";o.sensor&&(a===null?d="unavailable":i?s.value!==null&&a<s.value?d="low":r.value!==null&&a>r.value?d="high":d="ok":d="ok");let c=i&&(d==="low"||d==="high");return{value:a,unit:n,low:s.value,high:r.value,lowSrc:s.src,highSrc:r.src,state:d,alarm:c,enabled:i}}function ae(o,e){let t=P(e,o.level_sensor),a=o.level_sensor?be(t):null,n=!1,s=!1;o.level_sensor&&a!==null&&(o.level_alarm_low!=null&&a<o.level_alarm_low&&(n=!0),o.level_alarm_high!=null&&a>o.level_alarm_high&&(s=!0));let r=o.refill_low!=null?o.refill_low:null,i=o.refill_high!=null?o.refill_high:null,d="unknown";return a===null?d="unknown":r==null||i==null?d="no_band":a<r?d="below_band":a>i?d="above_band":d="in_band",{level:a,levelLow:n,levelHigh:s,relation:d,bandLow:r,bandHigh:i,unit:t&&t.unit?String(t.unit):""}}function W(o){switch(o){case"below_band":return{text:"\u2193 \u4F4E\u65BC\u88DC\u6C34\u9580\u6ABB",tone:"alarm"};case"above_band":return{text:"\u2191 \u9AD8\u65BC\u88DC\u6C34\u9580\u6ABB",tone:"limit"};case"in_band":return{text:"\u6C34\u4F4D\u5728\u88DC\u6C34\u9580\u6ABB\u5167",tone:""};case"no_band":return{text:"\u88DC\u6C34\u5E36\u672A\u8A2D\u5B9A",tone:""};default:return{text:"\u6DB2\u4F4D\u8B80\u503C\u7121\u6CD5\u89E3\u6790",tone:""}}}function xe(o,e){let t=o.entity&&e&&e.states?e.states[o.entity]:null;if(!t)return{exists:!1,on:!1,state:"unavailable",label:o.label||o.entity};let a=o.label||t.attributes&&t.attributes.friendly_name||o.entity;return t.state==="on"?{exists:!0,on:!0,state:"on",label:a}:t.state==="off"?{exists:!0,on:!1,state:"off",label:a}:{exists:!0,on:!1,state:t.state,label:a}}function ye(o,e,t,a){let n=[],s=[];o.level_sensor&&s.push({key:"level",bound:!0}),(e||[]).forEach((l,h)=>{l.type==="metric"&&s.push({key:l.metric,bound:!!l.sensor,idx:h})});let r=s.filter(l=>l.bound);if(!r.length)return{level:"noread",reasons:["\u5C1A\u672A\u7D81\u5B9A\u4EFB\u4F55\u611F\u6E2C\u5668"]};let i=0,d=0,c=ae(o,a);o.level_sensor&&(c.level===null&&(i+=1,n.push("\u6DB2\u4F4D\u611F\u6E2C\u5668\u7121\u8B80\u503C")),c.levelLow&&(d+=1,n.push("\u6DB2\u4F4D\u904E\u4F4E")),c.levelHigh&&(d+=1,n.push("\u6DB2\u4F4D\u904E\u9AD8")));for(let l of r){if(l.key==="level")continue;let h=t[l.idx];if(!h)continue;let m=H[l.key]||l.key;h.value===null&&(i+=1,n.push(`${m} \u7121\u8B80\u503C`)),h.alarm&&(d+=1,n.push(h.state==="low"?`${m} \u4F4E\u65BC\u8B66\u6212`:`${m} \u9AD8\u65BC\u8B66\u6212`))}return d>0?{level:"warning",reasons:n}:i===r.length?{level:"noread",reasons:n}:i>0?{level:"caution",reasons:n}:{level:"good",reasons:["\u6240\u6709\u7D81\u5B9A\u611F\u6E2C\u5668\u8B80\u503C\u6B63\u5E38"]}}function we(o,e,t,a,n){let s=[];o.levelLow&&s.push({cls:"high",text:"\u6DB2\u4F4D\u904E\u4F4E\u544A\u8B66"}),o.levelHigh&&s.push({cls:"high",text:"\u6DB2\u4F4D\u904E\u9AD8\u544A\u8B66"}),(n||[]).forEach((i,d)=>{if(i.type!=="switch")return;let c=t[d];c&&c.on&&s.push({cls:"run",text:`${c.label} \u958B\u555F\u4E2D`})});let r=[];(n||[]).forEach((i,d)=>{if(i.type!=="metric")return;let c=e[d];c&&c.alarm&&r.push({sc:i,ev:c})});for(let i of r.slice(0,2)){let d=i.sc.label||H[i.sc.metric]||i.sc.metric,c=i.ev.state==="low";s.push({cls:c?"lowv":"high",text:`${d} ${c?"\u4F4E\u65BC":"\u9AD8\u65BC"}\u8B66\u6212`})}return r.length>2&&s.push({cls:"",text:`+${r.length-2}`}),s.length||s.push({cls:"good",text:"\u6240\u6709\u8B66\u6212\u6B63\u5E38"}),s}function ne(o){let e={results:[],summaries:[],feeds:[],demands:[],faults:[]};if(!o||!o.states)return e;for(let[t,a]of Object.entries(o.states)){let n=a&&a.attributes||{},s=a?a.state:"";n.rule_id&&n.group_id&&Array.isArray(n.conditions)&&Array.isArray(n.actions)?e.results.push({entity_id:t,state:s,attrs:n}):t.startsWith("binary_sensor.")&&Array.isArray(n.faults)&&n.group_id?e.faults.push({entity_id:t,state:s,attrs:n}):n.group_id&&Array.isArray(n.rules)&&n.enabled_count!=null?e.summaries.push({entity_id:t,state:s,attrs:n}):Array.isArray(n.recent)&&n.record_count!=null?e.feeds.push({entity_id:t,state:s,attrs:n}):n.target&&"armed"in n&&Array.isArray(n.members)&&e.demands.push({entity_id:t,state:s,attrs:n})}return e}function D(o,e=new Set){if(typeof o=="string")Z.test(o)&&e.add(o);else if(Array.isArray(o))for(let t of o)D(t,e);else if(o&&typeof o=="object")for(let t of Object.values(o))D(t,e);return e}function ie(o,e,t={}){let a=new Set(e||[]),n=t.group||null,s={results:[],summaries:[],demands:[],faults:[],feeds:[]},r=new Set,i=l=>!n||l===n;for(let l of o.results||[]){if(!i(l.attrs.group_id))continue;[...D(l.attrs)].some(m=>a.has(m))&&(s.results.push(l),r.add(l.attrs.group_id))}for(let l of o.summaries||[]){if(!i(l.attrs.group_id))continue;let h=D(l.attrs);(r.has(l.attrs.group_id)||[...h].some(m=>a.has(m)))&&(s.summaries.push(l),r.add(l.attrs.group_id))}for(let l of o.demands||[])i(l.attrs.group_id)&&(a.has(l.attrs.target)||r.has(l.attrs.group_id))&&s.demands.push(l);for(let l of o.faults||[])i(l.attrs.group_id)&&r.has(l.attrs.group_id)&&s.faults.push(l);for(let l of o.feeds||[]){let h=(l.attrs.recent||[]).filter(m=>[...D(m&&m.actions||[])].some(g=>a.has(g)));h.length&&s.feeds.push({...l,matchedRecent:h})}let d=[];for(let l of s.summaries)d.push({kind:"group",name:l.attrs.name||l.attrs.group_id,state:l.state,autoMaster:l.attrs.auto_master,locked:!!l.attrs.locked,entityId:l.entity_id});for(let l of s.results)d.push({kind:"rule",name:l.attrs.rule&&l.attrs.rule.name||l.attrs.rule_id,groupName:l.attrs.group||"",matched:l.attrs.matched,lastFired:l.attrs.last_fired,firedCount:l.attrs.fired_count||0,state:l.state,entityId:l.entity_id});for(let l of s.demands)d.push({kind:"demand",name:l.attrs.target,group:l.attrs.group||l.attrs.group_id,armed:!!l.attrs.armed,gated:!!l.attrs.gated,state:l.state,entityId:l.entity_id});for(let l of s.faults)for(let h of l.attrs.faults||[])d.push({kind:"fault",name:l.attrs.group_id,text:String(h),entityId:l.entity_id});let c=(s.results[0]&&s.results[0].attrs.actuation_enabled)??(s.summaries[0]&&s.summaries[0].attrs.actuation_enabled)??(s.feeds[0]&&s.feeds[0].attrs.actuation_enabled)??null;return{matched:s,rows:d,actuationEnabled:c,touchedGroups:[...r]}}function X(o,e){let t=G(o),{tank:a,subcards:n,display:s}=t.config,r=ae(a,e),i={},d={};for(let h=0;h<n.length;h+=1){let m=n[h];m.type==="metric"?i[h]=ve(m,e):m.type==="switch"&&(d[h]=xe(m,e))}let c=null;for(let h=0;h<n.length;h+=1)n[h].type==="health"&&(c=ye(a,n,i,e));let l=we(r,i,d,a,n);return{ok:t.ok,errors:t.errors,config:t.config,tank:r,metrics:i,switches:d,health:c,pills:l,display:s}}var se='<svg viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',_e='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="14" r="5"/><path d="M10 9V5h6v4M15 14h5a2 2 0 0 1 2 2v3" stroke-linecap="round"/><path d="M3 19h6" stroke-linecap="round"/></svg>',ke='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.6-9.2-9A5 5 0 0 1 12 6.5 5 5 0 0 1 21.2 12c-2.2 4.4-9.2 9-9.2 9z" stroke-linejoin="round"/><path d="M7 12h2.5l1.5-3 2 6 1.5-3H17" stroke-linecap="round" stroke-linejoin="round"/></svg>',$e='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/></svg>',Ee={ph:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M12 3v6l-5.5 9A2 2 0 0 0 8.2 21h7.6a2 2 0 0 0 1.7-3L12 9V3"/><path d="M8 15h8" opacity=".5"/></svg>',ec:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2 5 13h5l-1 9 8-12h-5l1-8z" stroke-linejoin="round"/></svg>',do:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="14" r="4"/><circle cx="16" cy="8" r="3"/><circle cx="17" cy="17" r="2"/></svg>',temp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4.5 4.5 0 1 1-4 0z"/><path d="M12 9v6" stroke-linecap="round"/></svg>'},p=o=>String(o??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");function re(o,e,t,a){if(!o)return;let n=performance.now(),s=700,r=i=>{let d=Math.min(1,(i-n)/s),c=1-Math.pow(1-d,3);o.textContent=y(e+(t-e)*c,a),d<1&&requestAnimationFrame(r)};requestAnimationFrame(r)}var Se=`
.shell{
  --bg:#F4F6FA; --card:#FFFFFF; --ink:#202735; --muted:#8591A6; --muted-line:#6b7a8d;
  --line:#DCE3EF; --panel:#EDF1F7; --panel-line:#E6EBF3;
  --accent:#00AEEF; --cyan-bg:#DDF6FD; --good:#086352; --good-bg:#D9F4ED;
  --high:#FF3038; --high-bg:#F4DCDD; --high-border:#FF7078; --low:#175a92;
  --neutral:#5F6E82; --neutral-bg:#EDF1F7; --wait:#b45309; --wait-bg:#fbeed9;
  --ph:#6D5AE0; --ph-bg:#ECE9FB; --ec:#00AEEF; --ec-bg:#DDF6FD;
  --do:#0E9F6E; --do-bg:#D9F4ED; --temp:#D97706; --temp-bg:#FBEED9;
  container:card/inline-size;background:var(--bg);color:var(--ink);
  border:1px solid var(--line);border-radius:16px;
  padding:12px 14px 13px;box-shadow:0 14px 35px rgba(20,40,55,.16);
  transition:background .3s,color .3s;
  font:14px/1.45 system-ui,'Microsoft JhengHei',sans-serif;
  -webkit-font-smoothing:antialiased;position:relative;
}
.shell.dark{
  --bg:#17232e; --card:#243442; --ink:#e3eff9; --muted:#b5c7d8; --muted-line:#a3b7c9;
  --line:#496173; --panel:#233648; --panel-line:#39566e;
  --accent:#15638d; --cyan-bg:#25435c; --good:#b3efdc; --good-bg:#274c47;
  --high:#ffd1ca; --high-bg:#623635; --high-border:#8c4a4a; --low:#c3deff;
  --neutral:#d2e3f0; --neutral-bg:#354859; --wait:#ffe0aa; --wait-bg:#574127;
  --ph:#a99df5; --ph-bg:#33305a; --ec:#54c8f5; --ec-bg:#1d4459;
  --do:#4fd6a5; --do-bg:#1d4a41; --temp:#f5b455; --temp-bg:#4d3a20;
  box-shadow:0 14px 35px rgba(0,0,0,.45);
}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
h2,h3,p{margin:0}
button{font:inherit;cursor:pointer}
.shell :focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}

/* ===== header: identity left + anomaly pills right ===== */
.head{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:10px}
.dropicon{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--cyan-bg)}
.dropicon svg{width:15px;height:19px}
.dropicon svg path{stroke:#202735;stroke-width:1.4;stroke-linejoin:round;fill:#08B4EE}
.shell.dark .dropicon svg path{stroke:#0e1a24}
.head h2{font-size:17px;font-weight:800;letter-spacing:-.01em}
.head .sub{font-size:11px;color:var(--muted);overflow-wrap:anywhere}
.pill{font-size:10.5px;line-height:1.3;font-weight:700;padding:3px 9px;border-radius:999px;
  background:var(--neutral-bg);color:var(--neutral);white-space:nowrap}
.pill.good{background:var(--good-bg);color:var(--good)}
.pill.high{background:var(--high-bg);color:var(--high)}
.pill.lowv{background:#E3EDF7;color:var(--low)}
.shell.dark .pill.lowv{background:#27405c;color:var(--low)}
.pill.wait{background:var(--wait-bg);color:var(--wait)}
.pill.run{background:var(--cyan-bg);color:#0097d8}
.shell.dark .pill.run{color:#7fd4f5}
.anom-area{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;align-items:center;max-width:100%}

/* ===== config-error banner (degrade, never blank) ===== */
.cfgerr{background:var(--wait-bg);border:1px solid var(--wait);color:var(--wait);
  border-radius:10px;padding:7px 11px;font-size:11.5px;margin-bottom:9px}
.cfgerr b{font-weight:800}
.cfgerr ul{margin:4px 0 0;padding-left:18px}
.cfgerr li{overflow-wrap:anywhere}

/* ===== layout: main card full width; sub-card grid below (half width) =====
   Two columns are the normal case (a 4-column sections-view dashboard gives
   ~424px cards); stacking to one column is reserved for genuinely narrow
   containers (card <= ~349px, i.e. content box <= 319px). ================== */
.layout{display:flex;flex-direction:column;gap:9px}
.subgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
@container card (max-width:319px){.subgrid{grid-template-columns:1fr}}
.subgrid>.mpanel:only-child{grid-column:1/-1}

/* ===== panels ===== */
.panel,.mpanel{background:var(--card);border:1px solid var(--line);border-radius:14px;min-width:0;
  box-shadow:0 1px 3px rgba(20,40,55,.06),0 6px 18px rgba(20,40,55,.035)}

/* ===== tank hero (main card, full width) ===== */
.tank-hero{padding:11px 14px 12px}
.tank-hero.alarm{border-color:var(--high-border);box-shadow:0 0 0 1px rgba(255,112,120,.35),0 10px 28px rgba(20,40,55,.05)}
.tank-hero.refilling .th-ic{animation:drop-pulse 1.6s ease-in-out infinite, rise-flash .9s ease-out 1}
@keyframes drop-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.88);opacity:.8}}
@keyframes rise-flash{0%{box-shadow:0 0 0 0 rgba(8,180,238,.55)}100%{box-shadow:0 0 0 12px rgba(8,180,238,0)}}
.th-head{display:flex;align-items:center;gap:8px;margin-bottom:2px}
.th-ic{width:27px;height:27px;border-radius:8px;background:var(--cyan-bg);display:grid;place-items:center;flex:none}
.th-ic svg{width:14px;height:18px}
.th-ic svg path{stroke:#202735;stroke-width:1.4;stroke-linejoin:round;fill:#08B4EE}
.shell.dark .th-ic svg path{stroke:#0e1a24}
.th-name{font-size:13.5px;font-weight:700;color:var(--muted-line)}
.th-head .pill{margin-left:auto}
.th-body{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.th-read{min-width:0;align-self:center}
.th-valrow{display:flex;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums}
.th-valrow .value{font-size:38px;font-weight:800;letter-spacing:-.045em;line-height:1.05}
.th-valrow small{font-size:13px;font-weight:700;color:var(--muted)}
/* v0.1.7: value rows are more-info targets \u2014 click opens the bound sensor's
   HA history dialog. Cursor + hover dotted underline are the only
   affordances; geometry untouched so every height anchor still holds. */
[data-mi]{cursor:pointer}
[data-mi]:hover .value,[data-mi]:hover .mp-val{text-decoration:underline dotted;text-underline-offset:4px}
.relation{display:block;font-size:12px;font-weight:600;color:var(--neutral);margin-top:5px}
.relation[data-tone="alarm"]{color:var(--high);font-weight:800}
.relation[data-tone="limit"]{color:var(--low)}
.th-facts{display:flex;flex-direction:column;gap:3px;
  font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.th-facts b{color:var(--ink);font-weight:700}
@container card (min-width:720px){
  .th-body{flex-wrap:nowrap}
  .th-facts{margin-left:auto;align-self:center;text-align:right}
}

/* ===== metric / sub-card tiles (animation stack ported 1:1) ===== */
.mpanel{position:relative;padding:10px 13px 11px;overflow:hidden;display:flex;flex-direction:column;gap:7px;--band-c:var(--acc)}
.mpanel::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--acc),transparent 88%)}
.mpanel[data-m="ph"]{--acc:var(--ph);--acc-bg:var(--ph-bg)}
.mpanel[data-m="ec"]{--acc:var(--ec);--acc-bg:var(--ec-bg)}
.mpanel[data-m="do"]{--acc:var(--do);--acc-bg:var(--do-bg)}
.mpanel[data-m="temp"]{--acc:var(--temp);--acc-bg:var(--temp-bg)}
.mpanel[data-m="switch"]{--acc:var(--neutral);--acc-bg:var(--neutral-bg)}
.mpanel[data-m="health"]{--acc:var(--do);--acc-bg:var(--do-bg)}
.mpanel[data-m="engine"]{--acc:var(--ph);--acc-bg:var(--ph-bg)}
.mpanel.alarm{border-color:var(--high-border);background:linear-gradient(180deg,var(--high-bg),var(--card) 55%);--band-c:var(--high)}
.mpanel.alarm .mp-val{color:var(--high)}
.mpanel.unbound{border-style:dashed}
.mp-top{display:flex;align-items:center;gap:7px}
.mp-ic{width:26px;height:26px;border-radius:8px;background:var(--acc-bg);color:var(--acc);display:grid;place-items:center;flex:none}
.mp-ic svg{width:15px;height:15px}
.mp-name{font-size:12.5px;font-weight:700;color:var(--muted-line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.unbound-tag{font-size:9.5px;border:1px dashed var(--line);border-radius:5px;padding:0 4px;color:var(--muted)}
.mp-state{margin-left:auto;flex:none}
.mp-valrow{display:flex;align-items:baseline;gap:4px}
.mp-val{font-size:29px;font-weight:800;letter-spacing:-.045em;line-height:1;font-variant-numeric:tabular-nums}
.mp-unit{font-size:11px;font-weight:700;color:var(--muted)}

/* two-zone direction indicator (rise \u2192 green \u25B2 upper, fall \u2192 amber \u25BC lower);
   collapsed until a direction is known; sticky with float loop */
.valdir{display:none;grid-template-rows:1fr 1fr;place-items:center;flex:none;
  width:22px;height:40px;align-self:center}
.valdir.show-up,.valdir.show-down{display:inline-grid}
.valdir i{font-style:normal;font-size:15px;font-weight:800;line-height:1;opacity:0;transition:opacity .25s}
.valdir i.up{color:var(--good)}
.valdir i.down{color:var(--wait)}
.valdir.show-up i.up{opacity:1;animation:vd-float-up 1.8s ease-in-out infinite}
.valdir.show-down i.down{opacity:1;animation:vd-float-down 1.8s ease-in-out infinite}
@keyframes vd-float-up{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(-2.5px);opacity:.55}}
@keyframes vd-float-down{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(2.5px);opacity:.55}}
.mpanel .valdir{width:17px;height:30px}
.mpanel .valdir i{font-size:12px}

/* range bar: ambient band flow + breathing mark + looping event flash */
.rbar{margin-top:auto}
.rbar-track{position:relative;height:8px;border-radius:4px;background:var(--panel);border:1px solid var(--panel-line)}
.rbar-band{position:absolute;top:0;bottom:0;border-radius:3px;opacity:.3;
  background:repeating-linear-gradient(115deg,color-mix(in srgb,var(--band-c) 36%,transparent) 0 5px,color-mix(in srgb,var(--band-c) 11%,transparent) 5px 11px);
  animation:rbar-band-flow 3.4s linear infinite}
@keyframes rbar-band-flow{to{background-position:-22px 0}}
.mpanel.alarm .rbar-band{opacity:.35}
.rbar-mark{position:absolute;top:50%;width:13px;height:13px;border-radius:50%;background:var(--acc);color:var(--acc);
  border:2.5px solid var(--card);box-shadow:0 1px 3px rgba(20,40,55,.4);
  transform:translate(-50%,-50%);transition:left .7s cubic-bezier(.2,.7,.25,1),background .3s;
  animation:rbar-mark-breath 2.6s ease-in-out infinite}
@keyframes rbar-mark-breath{0%,100%{box-shadow:0 1px 3px rgba(20,40,55,.4),0 0 0 0 color-mix(in srgb,currentColor 42%,transparent)}
  50%{box-shadow:0 1px 3px rgba(20,40,55,.4),0 0 0 5px color-mix(in srgb,currentColor 0%,transparent)}}
.mpanel.alarm .rbar-mark{background:var(--high);color:var(--high);
  box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35);
  animation:rbar-mark-alarm 1.35s ease-in-out infinite}
@keyframes rbar-mark-alarm{0%,100%{box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35),0 0 0 0 color-mix(in srgb,var(--high) 0%,transparent)}
  50%{box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35),0 0 0 6px color-mix(in srgb,var(--high) 32%,transparent)}}
.rbar-ends{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-variant-numeric:tabular-nums;margin-top:3px}
.mpanel.unbound .rbar{opacity:.4}
.mpanel.unbound .rbar-mark{animation:none}
.rbar-flash{position:absolute;inset:0;border-radius:inherit;background:var(--band-c);filter:brightness(.75);
  opacity:0;transform:scaleX(0);transform-origin:left;pointer-events:none}
.rbar-flash.run-inc{animation:rbar-flash-inc 4s ease-out infinite}
.rbar-flash.run-dec{animation:rbar-flash-dec 4s ease-out infinite}
@keyframes rbar-flash-inc{0%{opacity:.5;transform:scaleX(var(--from,.3))}100%{opacity:0;transform:scaleX(1)}}
@keyframes rbar-flash-dec{0%{opacity:0;transform:scaleX(1)}
  55%{opacity:.45;transform:scaleX(calc((1 + var(--to,.3)) / 2))}
  100%{opacity:0;transform:scaleX(var(--to,.3))}}

/* ===== switch sub-card (manual toggle \u2014 the ONLY write path) ===== */
.rt-row{align-items:center;gap:12px}
.rt-state{font-size:29px}
.mpanel[data-m="switch"].rt-on .rt-state{color:var(--good)}
.mpanel[data-m="switch"]:not(.rt-on) .rt-state{color:var(--muted-line)}
.rt-toggle{min-height:30px;margin-left:auto}
.rt-track{width:46px;height:26px;border-radius:13px}
.rt-track::after{width:20px;height:20px}
.mode-switch[aria-checked="true"] .rt-track::after{transform:translateX(20px);background:#fff}
.rt-entity{margin-top:auto;font-size:10px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.mode-switch{display:flex;align-items:center;gap:6px;border:0;background:transparent;padding:0;min-height:30px;flex:none}
.mode-switch:disabled{opacity:.45;cursor:not-allowed}
.switch-track{width:34px;height:20px;border-radius:12px;background:var(--line);position:relative;flex:none;transition:background .15s ease}
.switch-track::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:var(--muted-line);transition:transform .15s ease,background .15s ease}
.mode-switch[aria-checked="true"] .switch-track{background:#155f55}
.mode-switch[aria-checked="true"] .switch-track::after{transform:translateX(14px);background:#fff}
.shell.dark .mode-switch[aria-checked="true"] .switch-track{background:#f4cf5a}
.shell.dark .mode-switch[aria-checked="true"] .switch-track::after{background:#10171b}

/* ===== health sub-card (v0.1.6: autofit inline reasons; name row pinned top) ===== */
.h-wrap{flex:1 0 auto;display:flex;align-items:center;justify-content:center;min-height:0}
.h-inline{font-size:11.5px;line-height:1.45;color:var(--muted-line);overflow-wrap:anywhere;text-align:center;max-width:100%}
.h-inline.warn{color:var(--high);font-weight:700}

/* ===== engine sub-card (read-only fingerprint layer) ===== */
.erows{display:flex;flex-direction:column;gap:4px;margin-top:2px}
.erow{display:flex;align-items:baseline;gap:6px;font-size:11.5px;min-width:0}
.erow .ek{flex:none;font-size:9px;font-weight:800;border-radius:4px;padding:1px 4px;
  background:var(--acc-bg);color:var(--acc)}
.erow .en{font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.erow .ev{margin-left:auto;flex:none;color:var(--muted-line);font-variant-numeric:tabular-nums;white-space:nowrap}
.erow.fault .en{color:var(--high)}
.erow.fault .ek{background:var(--high-bg);color:var(--high)}
.enote{margin-top:auto;padding-top:5px;font-size:9.5px;color:var(--muted);border-top:1px dashed var(--line)}
.eempty{font-size:11.5px;color:var(--muted);padding:6px 0}

/* ===== glass cylinder gauge \u2014 ported 1:1 (water-control lineage) ===== */
.vessel{--level:0%;
  position:relative; display:block; width:70px; height:88px; flex:none;
  border:1.6px solid #86a9af; border-radius:50%/9px;
  background:linear-gradient(180deg,#f8fcfc,#edf4f5);
  box-shadow:0 4px 10px rgba(30,60,70,.14),inset 0 1px 3px rgba(255,255,255,.65); }
.vclip{position:absolute; inset:0; border-radius:inherit; overflow:hidden; z-index:1;}
.water{--vt:#4abec6; --vm:#20a9b7; --vd:#0c768b;
  position:absolute; left:0; right:0; bottom:0;
  background:linear-gradient(180deg,var(--vt),var(--vm) 42%,var(--vd));
  transition:height .7s cubic-bezier(.2,.7,.25,1); }
.water.full{--vt:#2bc793; --vm:#10ae7a; --vd:#087955;}
.water.alert{--vt:#f8878a; --vm:#ee6166; --vd:#b53642;}
.water::before{content:''; position:absolute; inset:0; mix-blend-mode:screen; opacity:.45;
  background:radial-gradient(circle 10px at 34% 42%,rgba(255,255,255,.34),transparent 66%),
             radial-gradient(circle 8px at 68% 66%,rgba(255,255,255,.26),transparent 66%),
             radial-gradient(circle 13px at 50% 88%,rgba(255,255,255,.2),transparent 66%);
  animation:caustic-drift 7s ease-in-out infinite alternate;}
@keyframes caustic-drift{to{transform:translate(3px,-4px) scale(1.05);}}
.water::after{content:''; position:absolute; inset:0; opacity:0; transition:opacity .3s;
  background:repeating-linear-gradient(180deg,transparent 0 9px,rgba(255,255,255,.15) 9px 12px);}
.water.running::after{opacity:1; animation:flow-rise .75s linear infinite;}
@keyframes flow-rise{to{background-position:0 -24px;}}
.bub{position:absolute; left:26%; bottom:2%; width:3.6px; height:3.6px; border-radius:50%; opacity:0;
  background:radial-gradient(circle at 35% 35%,rgba(255,255,255,.95),rgba(255,255,255,.3) 65%,transparent 75%);
  animation:bub-rise 2.6s linear infinite; animation-play-state:paused;}
.bub.b2{left:60%; width:4.6px; height:4.6px; animation-duration:3.3s; animation-delay:-1.4s;}
.water.running .bub{animation-play-state:running;}
@keyframes bub-rise{
  0%{bottom:2%; transform:translateX(0); opacity:0;}
  12%{opacity:.9;}
  50%{transform:translateX(3px);}
  88%{opacity:.5;}
  100%{bottom:94%; transform:translateX(-2px); opacity:0;} }
.ripple{position:absolute; left:0; right:0; top:-6px; height:12px; border-radius:50%; z-index:1;
  background:radial-gradient(ellipse at 50% 38%,#c9f4f1,var(--vt) 74%);
  box-shadow:inset 0 -2px 3px rgba(0,0,0,.22),0 1px 0 rgba(255,255,255,.45);
  animation:surface-sheen 3s ease-in-out infinite alternate;
  transition:opacity .3s;}
.water.full .ripple{background:radial-gradient(ellipse at 50% 38%,#d9f9e8,var(--vt) 74%);}
.water.alert .ripple{background:radial-gradient(ellipse at 50% 38%,#ffe3e2,var(--vt) 74%);}
@keyframes surface-sheen{to{transform:scaleX(1.02); filter:brightness(1.07);}}
.vortex{position:absolute; left:50%; top:50%; width:38px; height:10px; margin:-5px 0 0 -19px; border-radius:50%;
  background:conic-gradient(from 0deg,rgba(255,255,255,0) 0 35deg,rgba(255,255,255,.6) 65deg,rgba(255,255,255,0) 110deg 175deg,rgba(255,255,255,.5) 205deg,rgba(255,255,255,0) 250deg 360deg);
  -webkit-mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
  mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
  animation:vortex-spin 1.15s linear infinite; opacity:0; transition:opacity .3s;}
.water.running .vortex{opacity:1;}
@keyframes vortex-spin{to{transform:rotate(360deg);}}
.sr{position:absolute; left:50%; top:50%; width:9px; height:3.4px; margin:-1.7px 0 0 -4.5px; border-radius:50%;
  border:1.3px solid rgba(255,255,255,.9); opacity:0;}
.water.running .sr{animation:sr-ping .9s ease-out infinite;}
.water.running .sr.s2{animation-delay:.45s;}
@keyframes sr-ping{0%{transform:scale(.4); opacity:.95;}100%{transform:scale(2.6); opacity:0;}}
.sheen{position:absolute; inset:0; border-radius:inherit; z-index:3; pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,.5) 2%,rgba(255,255,255,.06) 16%,transparent 40%,transparent 62%,rgba(255,255,255,.05) 84%,rgba(255,255,255,.42) 98%);}
.sheen::after{content:''; position:absolute; top:9%; bottom:12%; left:11%; width:1.8px; border-radius:2px; background:rgba(255,255,255,.65);}
.rim{position:absolute; left:0; right:0; top:-6.5px; height:14px; border-radius:50%; z-index:4; pointer-events:none;
  border:1.6px solid #86a9af;
  background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,.1) 55%,rgba(140,180,188,.22));
  transition:box-shadow .3s,border-color .3s;}
.vessel.running .rim{border-color:#5fc8ec; box-shadow:0 0 9px rgba(0,174,239,.65);}
.stream{position:absolute; top:5px; left:50%; margin-left:-1.7px; width:3.4px; z-index:5; overflow:hidden;
  border-radius:0 0 2px 2px; opacity:0; transition:opacity .25s;
  background:linear-gradient(180deg,#bfeefc,#39b6e8);
  height:calc(100% - var(--level) + 3px); max-height:calc(100% - 6px);}
.vessel.running .stream{opacity:.95;}
.stream::after{content:''; position:absolute; inset:0;
  background:repeating-linear-gradient(180deg,transparent 0 3px,rgba(255,255,255,.75) 3px 5px,transparent 5px 8px);
  animation:stream-flow .4s linear infinite;}
@keyframes stream-flow{to{background-position:0 8px;}}
.vessel.dry .ripple{opacity:0;}
.vessel{
  --tick-start:6px; --stem-x:13px;
  --low-tick:clamp(1px, var(--low-mark), 100% - 1px);
  --high-tick:clamp(1px, var(--high-mark), 100% - 1px);
  --low-badge:clamp(9px, var(--low-mark), 100% - 9px);
  --high-badge-min:9px;
}
.vessel[data-both-markers]{
  --low-badge:clamp(9px, min(var(--low-mark), (var(--low-mark) + var(--high-mark)) / 2 - 9px), 100% - 27px);
  --high-badge-min:calc(var(--low-badge) + 18px);
}
.vessel .low{--ink:#a32938; --tick:var(--low-tick); --badge:var(--low-badge);}
.vessel .high{--ink:#086352; --tick:var(--high-tick); --badge:clamp(var(--high-badge-min), var(--high-mark), 100% - 9px);}
.vessel-marker{position:absolute; left:var(--tick-start); width:calc(var(--stem-x) - var(--tick-start) + 1px);
  height:2px; z-index:6; color:var(--ink); border-top:2px solid; bottom:calc(var(--tick) - 1px); pointer-events:none;}
.marker-connector{position:absolute; inset:0; z-index:6; pointer-events:none;}
.marker-connector::before,.marker-connector::after{content:''; position:absolute; left:var(--stem-x); background:var(--ink);}
.marker-connector::before{width:1px; bottom:min(var(--tick), var(--badge));
  height:calc(max(var(--tick), var(--badge)) - min(var(--tick), var(--badge)) + 1px);}
.marker-connector::after{right:50%; height:1px; bottom:var(--badge);}
.marker-label{position:absolute; left:50%; z-index:7; transform:translate(-50%,50%);
  font:700 8px/11px system-ui,sans-serif; font-variant-numeric:tabular-nums; color:white; padding:0 2px;
  border-radius:2px; white-space:nowrap; max-width:100%; box-sizing:border-box;
  bottom:var(--badge); background:var(--ink);}
.marker-label[data-value-length="6"]{font-size:8px;}
.marker-label[data-value-length="7"]{font-size:7px;}
.vessel.alert{border-color:var(--high-border); animation:vessel-throb 1.35s ease-in-out infinite;}
@keyframes vessel-throb{0%,100%{box-shadow:0 0 0 0 rgba(255,48,56,0);}50%{box-shadow:0 0 0 1px rgba(255,48,56,.55),0 0 14px rgba(255,48,56,.35);}}
/* Wrapper hugs the scaled vessel's true visual box (rim top -6.5 \u2192 base 88,
   \xD71.6 = 151.2px); origin -18px lands the visual at 0.4\u2013151.6px inside. */
.vessel-wrap{position:relative;width:116px;height:152px;flex:none;margin:0 2px 0 0}
.vessel-wrap .vessel{transform:scale(1.6);transform-origin:0 -18px}

/* ===== compact mode (v0.1.4: height tightening \u2014 vessel 96px, head/gaps trimmed) ===== */
.shell[data-display-mode="compact"]{padding:5px 11px 6px}
.shell[data-display-mode="compact"] .head{margin-bottom:3px}
.shell[data-display-mode="compact"] .th-valrow .value{font-size:30px}
.shell[data-display-mode="compact"] .mp-val{font-size:23px}
.shell[data-display-mode="compact"] .rt-state{font-size:23px}
.shell[data-display-mode="compact"] .mpanel{padding:8px 10px 9px;gap:5px}
.shell[data-display-mode="compact"] .subgrid{gap:4px}
.shell[data-display-mode="compact"] .layout{gap:4px}
/* v0.1.4 two-card budget: trim hero padding + head icon so a compact card
   with 4 subcards lands \u2264 ~430px (2 cards + 8px HA gap \u2264 873px viewport). */
.shell[data-display-mode="compact"] .tank-hero{padding:6px 12px 7px}
.shell[data-display-mode="compact"] .th-head{margin-bottom:0}
.shell[data-display-mode="compact"] .dropicon{width:26px;height:26px}
.shell[data-display-mode="compact"] .dropicon svg{width:13px;height:16px}
/* Vessel at natural scale: visual box = rim top(-6.5) \u2192 base(88) = 94.5px.
   Wrapper 96px hugs it; margin-top 7px lands the rim at +0.5px inside. */
.shell[data-display-mode="compact"] .vessel-wrap{width:74px;height:96px}
.shell[data-display-mode="compact"] .vessel-wrap .vessel{transform:none;margin-top:7px}

/* ===== notice ===== */
.notice{padding:26px 16px;text-align:center;color:var(--muted);font-size:13px}
.notice b{color:var(--ink)}

@media (prefers-reduced-motion:reduce){
  .water,.ripple,.water::before,.water::after,.water.running::after,.water.running .sr,.bub,.vortex,.sr,.stream,.stream::after,.rim,.sheen,.vessel.alert,.tank-hero.refilling .th-ic{animation:none;transition:none}
  .rbar-mark{transition:none;animation:none}
  .rbar-band,.rbar-flash,.valdir i{animation:none}
  .switch-track,.switch-track::after{transition:none}
}
`,F={good:{pill:"good",text:"\u826F\u597D"},caution:{pill:"wait",text:"\u6CE8\u610F"},warning:{pill:"high",text:"\u8B66\u544A"},noread:{pill:"",text:"\u7121\u8B80\u503C"}},Y={group:"\u7FA4\u7D44",rule:"\u898F\u5247",demand:"\u9700\u6C42",fault:"\u6545\u969C"},B=class extends HTMLElement{constructor(){super(),this.attachShadow({mode:"open"}),this._hass=null,this._config=null,this._displayed={},this._lastDir={},this._dirTimers={},this._sig=null,this._bound=!1,this._engineAt=0,this._engineCache=null,this._panelCache={}}static getConfigElement(){return document.createElement("uninus-nutrient-tank-card-editor")}static getStubConfig(){return{}}setConfig(e){this._config=e||null,this._sig=null,this._onHass()}getCardSize(){let e=this._config&&Array.isArray(this._config.subcards)?this._config.subcards.length:0;return Math.max(4,5+Math.ceil(e/2)*2)}set hass(e){e!==this._hass&&(this._hass=e),this._onHass()}get hass(){return this._hass}connectedCallback(){this._bound||(this.shadowRoot.innerHTML=`<style>${Se}</style><div id="root"></div>`,this._root=this.shadowRoot.getElementById("root"),this._root.addEventListener("click",e=>this._onClick(e)),this._bound=!0),this._onHass()}disconnectedCallback(){for(let e of Object.values(this._dirTimers))clearTimeout(e);this._dirTimers={},this._fitRO&&(this._fitRO.disconnect(),this._fitRO=null)}_onHass(){if(!this._root||!this._config)return;let e=this._signature();(e!==this._sig||!this._root.querySelector(".shell"))&&(this._sig=e,this._renderFull()),this._updateLive()}_signature(){return JSON.stringify([this._config,this._isDark(),!!this._hass])}_isDark(){return!!(this._hass&&this._hass.themes&&this._hass.themes.darkMode)}_title(){let e=this._config&&this._config.tank;return e&&e.name||"\u990A\u6DB2\u6876"}_subtitle(e){return e&&e.subtitle||""}_renderFull(){let e=this._root;if(!e)return;let t=X(this._config,this._hass),{tank:a,subcards:n,display:s}=t.config,r=this._isDark(),i=t.tank,d=a.scale_max,c=i.level,l=i.bandLow,h=i.bandHigh,m=l!=null&&h!=null,u=c!==null&&d?Math.max(0,Math.min(100,c/d*100)):0,g=m&&d?Math.max(0,Math.min(100,l/d*100)):null,b=m&&d?Math.max(0,Math.min(100,h/d*100)):null,_=W(i.relation),k=i.levelLow||i.levelHigh,$=n.some((E,S)=>E.type==="switch"&&t.switches[S]&&t.switches[S].on)&&!i.levelLow,f=t.ok?"":`
      <div class="cfgerr" role="alert"><b>\u8A2D\u5B9A\u932F\u8AA4\uFF08\u7121\u6548\u90E8\u5206\u5DF2\u7565\u904E\uFF09\uFF1A</b><ul>${Object.entries(t.errors).map(([E,S])=>`<li><code>${p(E)}</code>\uFF1A${p(S)}</li>`).join("")}</ul></div>`,v=t.pills.map(E=>`<span class="pill ${p(E.cls)}">${p(E.text)}</span>`).join(""),z=[];if(d!=null&&z.push(`<span>\u91CF\u7A0B <b>${p(y(0,2))} \u2013 ${p(y(d,2))} m</b></span>`),m&&z.push(`<span>\u88DC\u6C34\u5E36 <b>${p(y(l,2))} \u2013 ${p(y(h,2))} m</b></span>`),a.level_alarm_low!=null||a.level_alarm_high!=null){let E=a.level_alarm_low,S=a.level_alarm_high,fe=`${E==null?"":`&lt;${p(y(E,2))}`}${E!=null&&S!=null?" / ":""}${S==null?"":`&gt;${p(y(S,2))}`}`;z.push(`<span>\u544A\u8B66 <b>${fe}</b></span>`)}let ce=z.length?`<div class="th-facts">${z.join("")}</div>`:"",pe=!!a.level_sensor&&m,U=this._subtitle(a),he=n.map((E,S)=>this._subcardHtml(E,S,t)).join(""),ue=n.length?`<div class="subgrid">${he}</div>`:"";e.innerHTML=`
      <div class="shell${r?" dark":""}" data-display-mode="${p(s.mode)}" data-card-version="${p(Q)}" aria-label="${p(this._title())} \u72C0\u614B\u5361">
        ${f}
        <header class="head">
          <span class="dropicon" aria-hidden="true">${se}</span>
          <div class="identity">
            <h2>${p(this._title())}</h2>
            ${U?`<div class="sub">${p(U)}</div>`:""}
          </div>
          <div class="anom-area" role="status" aria-live="polite" data-slot="anom">${v}</div>
        </header>
        <div class="layout">
          <div class="panel tank-hero${k?" alarm":""}${$?" refilling":""}" data-slot="hero">
            <div class="th-head">
              <span class="th-ic" aria-hidden="true">${se}</span>
              <span class="th-name">\u6DB2\u4F4D\u6DF1\u5EA6</span>
              ${this._levelPillHtml(a,i,c)}
            </div>
            <div class="th-body">
              <div class="vessel-wrap">
                <span class="vessel${k?" alert":""}${$?" running":""}${c!==null&&c<=.01?" dry":""}"
                  data-slot="vessel" role="meter"
                  aria-valuemin="0"${d!=null?` aria-valuemax="${p(y(d,2))}"`:""}${c!==null?` aria-valuenow="${p(y(c,2))}"`:""}
                  aria-label="${d!=null?`\u6C34\u4F4D\u91CF\u7A0B\uFF1A0\u2013${p(y(d,2))} m`:"\u6C34\u4F4D\u91CF\u7A0B"}"
                  ${g!==null&&b!==null?"data-both-markers":""}
                  style="--level:${u}%;${g!==null?`--low-mark:${g}%;`:""}${b!==null?`--high-mark:${b}%;`:""}">
                  <span class="vclip"><span class="water${c!==null&&m&&c>=h?" full":""}${c!==null&&m&&c<l?" alert":""}${$?" running":""}" data-slot="water" style="height:${u}%">
                    <span class="bub b1"></span><span class="bub b2"></span>
                    <span class="ripple"><span class="vortex"></span><span class="sr"></span><span class="sr s2"></span></span>
                  </span></span>
                  <span class="sheen"></span><span class="stream"></span><span class="rim"></span>
                  ${this._markerHtml("low",g,`\u4F4E\u88DC\u6C34 ${l!=null?y(l,2):"?"} m`)}
                  ${this._markerHtml("high",b,`\u9AD8\u88DC\u6C34 ${h!=null?y(h,2):"?"} m`)}
                </span>
              </div>
              <div class="th-read">
                <div class="th-valrow"${a.level_sensor?` data-mi="${p(a.level_sensor)}" title="\u9EDE\u64CA\u67E5\u770B\u6B77\u53F2\u5716\u8868"`:""}><span class="valdir${this._lastDir.level?` show-${this._lastDir.level}`:""}" data-vk="level" aria-hidden="true"><i class="up">\u25B2</i><i class="down">\u25BC</i></span><span class="value" data-val="level">${c===null?"\u2014":p(y(c,C.level))}</span><small> m</small></div>
                ${pe?`<span class="relation" data-slot="relation" data-tone="${p(_.tone)}">${p(_.text)}</span>`:""}
              </div>
              ${ce}
            </div>
          </div>
          ${ue}
        </div>
      </div>`,this._displayed={},this._panelCache={},this._fitHealthTiles(e),this._watchHealthGrid(e)}_levelPillHtml(e,t,a){return e.level_sensor?a===null?'<span class="pill wait" data-slot="level-pill">\u7121\u8B80\u503C</span>':t.levelLow?'<span class="pill high" data-slot="level-pill">\u904E\u4F4E</span>':t.levelHigh?'<span class="pill high" data-slot="level-pill">\u904E\u9AD8</span>':'<span class="pill good" data-slot="level-pill">\u6B63\u5E38</span>':'<span class="pill" data-slot="level-pill">\u672A\u7D81\u5B9A</span>'}_markerHtml(e,t,a){if(t===null)return"";let n=a.endsWith(" m")?a.slice(0,-2):a;return`
        <span class="vessel-marker ${e}" aria-hidden="true"></span>
        <span class="marker-connector ${e}" aria-hidden="true"></span>
        <span class="marker-label ${e}" aria-hidden="true" data-value-length="6" title="${p(a)}">${p(n)}</span>`}_subcardHtml(e,t,a){return e.type==="metric"?this._metricHtml(e,t,a.metrics[t]):e.type==="switch"?this._switchHtml(e,t,a.switches[t]):e.type==="health"?this._healthHtml(e,t,a.health):e.type==="engine"?this._engineHtml(e,t,a):""}_metricHtml(e,t,a){let n=e.label||H[e.metric]||e.metric,s=C[e.metric]!=null?C[e.metric]:2,i=a.low!=null&&a.high!=null?R(a.low,a.high):null,d=i&&a.value!==null?M(i,a.value):50,c=i?`left:${M(i,i.lo)}%;width:${Math.max(0,M(i,i.hi)-M(i,i.lo))}%`:"left:0;width:0",l=a.low!=null?p(y(a.low,e.metric==="temp"?0:1)):"\u2013",h=a.high!=null?p(y(a.high,e.metric==="temp"?0:1)):"\u2013";return`
      <div class="mpanel${a.state==="unbound"?" unbound":""}${a.alarm?" alarm":""}" data-m="${p(e.metric)}" data-sc="${t}" title="${p(n)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${Ee[e.metric]||""}</span>
          <span class="mp-name">${p(n)}${a.state==="unbound"?'<span class="unbound-tag">\u672A\u7D81\u5B9A</span>':""}</span>
          ${this._statePillHtml(a.state)}
        </div>
        <div class="mp-valrow"${e.sensor?` data-mi="${p(e.sensor)}" title="\u9EDE\u64CA\u67E5\u770B\u6B77\u53F2\u5716\u8868"`:""}>
          <span class="valdir${this._lastDir["m"+t]?` show-${this._lastDir["m"+t]}`:""}" data-vk="m${t}" aria-hidden="true"><i class="up">\u25B2</i><i class="down">\u25BC</i></span>
          <span class="mp-val" data-val="m${t}">${a.state==="unbound"||a.value===null?"\u2014":p(y(a.value,s))}</span>
          <span class="mp-unit">${p(a.unit)}</span>
        </div>
        <div class="rbar">
          <div class="rbar-track">
            <div class="rbar-band" style="${c}"></div>
            <div class="rbar-mark" style="left:${d}%;${a.value===null||a.state==="unbound"?"opacity:.35":""}"></div>
            <span class="rbar-flash" aria-hidden="true"></span>
          </div>
          <div class="rbar-ends"><span>${l}</span><span></span><span>${h}</span></div>
        </div>
      </div>`}_statePillHtml(e){return e==="ok"?'<span class="pill good mp-state">\u6B63\u5E38</span>':e==="high"?'<span class="pill high mp-state">\u904E\u9AD8</span>':e==="low"?'<span class="pill lowv mp-state">\u904E\u4F4E</span>':e==="unavailable"?'<span class="pill wait mp-state">\u7121\u8B80\u503C</span>':'<span class="pill mp-state">\u672A\u7D81\u5B9A</span>'}_switchHtml(e,t,a){let n=!!(a&&a.on),s=!!(a&&a.exists),r=s?n?"\u958B\u555F":"\u95DC\u9589":"\u7121\u5BE6\u9AD4",i=a&&a.label||e.label||e.entity;return`
      <div class="mpanel${n?" rt-on":""}" data-m="switch" data-sc="${t}" title="${p(i)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${_e}</span>
          <span class="mp-name">${p(i)}</span>
          <span class="pill mp-state">\u624B\u52D5</span>
        </div>
        <div class="mp-valrow rt-row">
          <span class="mp-val rt-state" data-slot="sw-state-${t}">${p(r)}</span>
          <button class="mode-switch rt-toggle" type="button" role="switch" data-act="sw" data-entity="${p(e.entity)}" data-sc="${t}"
            aria-checked="${n}" aria-label="${p(i)}"${s?"":" disabled"}>
            <span class="switch-track rt-track" aria-hidden="true"></span>
          </button>
        </div>
        <div class="rt-entity">${p(e.entity)}</div>
      </div>`}_healthHtml(e,t,a){let n=a||{level:"noread",reasons:["\u5C1A\u672A\u8A08\u7B97"]},s=F[n.level]||F.noread;return`
      <div class="mpanel" data-m="health" data-sc="${t}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${ke}</span>
          <span class="mp-name">\u6876\u5065\u5EB7\u72C0\u614B</span>
          <span class="${["pill",s.pill,"mp-state"].filter(Boolean).join(" ")}" data-slot="health-level-${t}">${p(s.text)}</span>
        </div>
        <div class="h-wrap"><div class="h-inline${n.level==="warning"?" warn":""}" data-slot="health-reasons-${t}">${this._healthReasonsHtml(n)}</div></div>
      </div>`}_healthReasonsText(e){return(e.reasons||[]).slice(0,6).join(" \xB7 ")}_healthReasonsHtml(e){return p(this._healthReasonsText(e))}_fitHealthTiles(e){for(let t of e.querySelectorAll('.mpanel[data-m="health"]'))this._fitHealthReasons(t)}_fitHealthReasons(e){let t=e.querySelector(".h-inline"),a=t&&t.parentElement;if(!t||!a||!a.classList.contains("h-wrap"))return;let n=t.textContent,s=t.style.display;t.style.display="none";let r=-1;for(let g of e.parentElement.children)g!==e&&Math.abs(g.offsetTop-e.offsetTop)<4&&(r=Math.max(r,g.clientHeight));let i=e.clientHeight-a.clientHeight;t.style.display=s;let d=r<0?0:r-i-4,c=n+"|"+Math.round(d)+"|"+Math.round(e.clientWidth);if(e._fitKey===c&&t.style.fontSize)return;if(e._fitKey=c,!(d>=30)){t.style.fontSize="";return}let l=g=>(t.style.fontSize=g+"px",t.getBoundingClientRect().height<=d);if(!l(10)){t.style.fontSize="10px";return}if(l(20)){t.style.fontSize="20px";return}let h=10,m=20,u=10;for(;m-h>.5;){let g=Math.round((h+m)/2*2)/2;if(g===h||g===m)break;l(g)?(u=g,h=g):m=g}t.style.fontSize=u+"px"}_watchHealthGrid(e){this._fitRO&&(this._fitRO.disconnect(),this._fitRO=null);let t=e.querySelector(".subgrid");!t||typeof ResizeObserver>"u"||(this._fitRO=new ResizeObserver(()=>{requestAnimationFrame(()=>{e.isConnected&&this._root===e&&this._fitHealthTiles(e)})}),this._fitRO.observe(t))}_engineHtml(e,t,a){let n=this._engineBodyHtml(e,a);return`
      <div class="mpanel" data-m="engine" data-sc="${t}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${$e}</span>
          <span class="mp-name">\u898F\u5247\u5F15\u64CE\u72C0\u614B</span>
          <span class="pill mp-state" data-slot="engine-pill-${t}">${p(this._enginePill(e,a))}</span>
        </div>
        <div data-slot="engine-body-${t}">${n}</div>
      </div>`}_engineMatch(e,t){if(!this._hass||!this._hass.states)return null;let a=Date.now();(!this._engineCache||a-this._engineAt>2e3)&&(this._engineCache=ne(this._hass),this._engineAt=a);let{config:n}=t;return ie(this._engineCache,te(n),e.group?{group:e.group}:{})}_enginePill(e,t){let a=this._engineMatch(e,t);return!a||!a.rows.length?"\u7121\u5F15\u64CE":a.actuationEnabled===!0?"D5 \u958B":a.actuationEnabled===!1?"D5 \u95DC":"\u552F\u8B80"}_engineBodyHtml(e,t){let a=this._engineMatch(e,t);if(!a||!a.rows.length)return`<div class="eempty">\u672A\u5075\u6E2C\u5230\u8207\u672C\u6876\u76F8\u95DC\u7684\u898F\u5247\u5F15\u64CE\u611F\u6E2C\u5668\u3002</div>
        <div class="enote">\u552F\u8B80\u6307\u7D0B\u6BD4\u5C0D \xB7 \u5F15\u64CE\u611F\u6E2C\u5668\u7D04 30 \u79D2\u66F4\u65B0 \xB7 \u547D\u4E2D\u8A18\u9304\u975E\u4E8B\u5BE6\u6EAF\u6E90</div>`;let n=a.rows.slice(0,8).map(r=>{if(r.kind==="fault")return`<div class="erow fault"><span class="ek">\u6545\u969C</span><span class="en">${p(r.text)}</span></div>`;if(r.kind==="group"){let i=r.autoMaster===void 0?"":r.autoMaster?" \xB7 \u81EA\u52D5":" \xB7 \u624B\u52D5";return`<div class="erow"><span class="ek">${p(Y.group)}</span><span class="en">${p(r.name)}</span><span class="ev">${p(r.state)}${p(i)}${r.locked?" \xB7 \u9396\u5B9A":""}</span></div>`}if(r.kind==="rule"){let i=r.state==="match"?"\u547D\u4E2D":r.state==="no_match"?"\u672A\u547D\u4E2D":"\u505C\u7528",d=r.lastFired?` \xB7 ${p(ee(r.lastFired))}`:"",c=r.firedCount?` \xB7 \xD7${p(String(r.firedCount))}`:"";return`<div class="erow"><span class="ek">${p(Y.rule)}</span><span class="en" title="${p(r.groupName||"")}">${p(r.name)}</span><span class="ev">${p(i)}${d}${c}</span></div>`}if(r.kind==="demand"){let i=r.armed?r.gated?"\u6B66\u88DD\xB7\u51CD\u7D50":"\u6B66\u88DD":"\u672A\u6B66\u88DD";return`<div class="erow"><span class="ek">${p(Y.demand)}</span><span class="en">${p(r.name)}</span><span class="ev">${p(i)} \xB7 ${p(r.state==="on"?"\u8F38\u51FA\u958B":"\u8F38\u51FA\u95DC")}</span></div>`}return""}).join(""),s=a.rows.length>8?`<div class="eempty">\u2026\u53E6\u6709 ${a.rows.length-8} \u7B46\uFF08\u5B8C\u6574\u7D00\u9304\u8ACB\u7528\u898F\u5247\u5F15\u64CE\u7BA1\u7406\u5361\uFF09</div>`:"";return`<div class="erows">${n}</div>${s}
      <div class="enote">\u552F\u8B80 \xB7 \u547D\u4E2D\u8A18\u9304\uFF08\u975E\u4E8B\u5BE6\u6EAF\u6E90\uFF09\xB7 \u5F15\u64CE\u611F\u6E2C\u5668\u7D04 30 \u79D2\u66F4\u65B0</div>`}_updateLive(){let e=this._root;if(!e||!this._config)return;let t=X(this._config,this._hass),{tank:a,subcards:n}=t.config,s=t.tank,r=a.scale_max,i=s.level,d=s.bandLow,c=s.bandHigh,l=d!=null&&c!=null,h=s.levelLow||s.levelHigh,u=n.some((f,v)=>f.type==="switch"&&t.switches[v]&&t.switches[v].on)&&!s.levelLow,g=e.querySelector('[data-slot="vessel"]'),b=e.querySelector('[data-slot="water"]');if(g&&b){let f=i!==null&&r?Math.max(0,Math.min(100,i/r*100)):0;g.style.setProperty("--level",`${f}%`),b.style.height=`${f}%`,i!==null?g.setAttribute("aria-valuenow",y(i,2)):g.removeAttribute("aria-valuenow"),b.classList.toggle("full",i!==null&&l&&i>=c),b.classList.toggle("alert",i!==null&&l&&i<d),b.classList.toggle("running",u),g.classList.toggle("alert",h),g.classList.toggle("running",u),g.classList.toggle("dry",i!==null&&i<=.01);let v=e.querySelector('[data-slot="hero"]');v&&(v.classList.toggle("alarm",h),v.classList.toggle("refilling",u))}let _=e.querySelector('[data-slot="relation"]');if(_){let f=W(s.relation);_.textContent=f.text,_.dataset.tone=f.tone}let k=e.querySelector('[data-slot="level-pill"]');if(k){let f=this._levelPillHtml(a,s,i);k.outerHTML!==f&&(k.outerHTML=f)}let x=e.querySelector('[data-slot="anom"]');if(x){let f=t.pills.map(v=>`<span class="pill ${p(v.cls)}">${p(v.text)}</span>`).join("");x.innerHTML!==f&&(x.innerHTML=f)}let $=e.querySelector('[data-val="level"]');if($){let f=this._displayed.level;i==null?($.textContent="\u2014",this._displayed.level=null,this._applyValDir(e,"level",!0)):f!=null&&Math.abs(f-i)>1e-9?(re($,f,i,C.level),this._displayed.level=i,this._lastDir.level=i>f?"up":"down",this._applyValDir(e,"level")):f==null&&($.textContent=y(i,C.level),this._displayed.level=i,this._applyValDir(e,"level"))}for(let f=0;f<n.length;f+=1){let v=n[f];v.type==="metric"?this._updateMetric(e,v,f,t.metrics[f]):v.type==="switch"?this._updateSwitch(e,v,f,t.switches[f]):v.type==="health"?this._updateHealth(e,f,t.health):v.type==="engine"&&this._updateEngine(e,v,f,t)}}_updateMetric(e,t,a,n){let s=e.querySelector(`.mpanel[data-sc="${a}"][data-m="${t.metric}"]`);if(!s)return;let r=C[t.metric]!=null?C[t.metric]:2,i="m"+a;s.classList.toggle("alarm",!!n.alarm);let d=s.querySelector(".mp-state");if(d){let m=this._statePillHtml(n.state);d.outerHTML!==m&&(d.outerHTML=m)}let c=s.querySelector(`[data-val="${i}"]`),l=this._displayed[i],h=!1;if(n.value===null||n.value===void 0){c&&(c.textContent="\u2014"),this._displayed[i]=null;let m=s.querySelector(".rbar-flash.run-inc, .rbar-flash.run-dec");m&&m.classList.remove("run-inc","run-dec"),this._applyValDir(e,i,!0)}else l==null?(c&&(c.textContent=y(n.value,r)),this._displayed[i]=n.value,this._applyValDir(e,i)):Math.abs(l-n.value)>1e-9&&(c&&re(c,l,n.value,r),this._displayed[i]=n.value,this._lastDir[i]=n.value>l?"up":"down",this._applyValDir(e,i),h=!0);if(n.low!=null&&n.high!=null){let m=R(n.low,n.high),u=s.querySelector(".rbar-mark");if(u&&n.value!==null){let g=`${M(m,n.value)}%`;u.style.left=g,u.style.opacity="1",h&&this._fireMetricPulse(s,m,n.value,n.value>l)}}}_fireMetricPulse(e,t,a,n){let s=M(t,a),r=e.querySelector(".rbar-flash");r&&(r.style.setProperty("--from",(s/100).toFixed(3)),r.style.setProperty("--to",(s/100).toFixed(3)),r.classList.remove("run-inc","run-dec"),r.offsetWidth,r.classList.add(n?"run-inc":"run-dec"))}_applyValDir(e,t,a){let n=e.querySelector(`.valdir[data-vk="${t}"]`);n&&(n.className="valdir"+(!a&&this._lastDir[t]?` show-${this._lastDir[t]}`:""))}_updateSwitch(e,t,a,n){let s=e.querySelector(`[data-act="sw"][data-sc="${a}"]`),r=e.querySelector(`[data-slot="sw-state-${a}"]`),i=e.querySelector(`.mpanel[data-sc="${a}"][data-m="switch"]`);if(!s)return;let d=!!(n&&n.exists),c=!!(n&&n.on);s.disabled=!d,s.setAttribute("aria-checked",String(c)),r&&(r.textContent=d?c?"\u958B\u555F":"\u95DC\u9589":"\u7121\u5BE6\u9AD4"),i&&i.classList.toggle("rt-on",c)}_updateHealth(e,t,a){let n=a||{level:"noread",reasons:[]},s=F[n.level]||F.noread,r=e.querySelector(`[data-slot="health-level-${t}"]`);r&&(r.textContent=s.text,r.className=["pill",s.pill,"mp-state"].filter(Boolean).join(" "));let i=e.querySelector(`[data-slot="health-reasons-${t}"]`);if(i){let d=this._healthReasonsText(n),c=`h-inline${n.level==="warning"?" warn":""}`,l=!1;if(i.textContent!==d&&(i.textContent=d,l=!0),i.className!==c&&(i.className=c,l=!0),l){let h=i.closest(".mpanel");h&&this._fitHealthReasons(h)}}}_updateEngine(e,t,a,n){let s=e.querySelector(`[data-slot="engine-pill-${a}"]`);if(s){let i=this._enginePill(t,n);s.textContent!==i&&(s.textContent=i)}let r=e.querySelector(`[data-slot="engine-body-${a}"]`);if(r){let i=this._engineBodyHtml(t,n);this._panelCache["engine-"+a]!==i&&(this._panelCache["engine-"+a]=i,r.innerHTML=i)}}_onClick(e){let t=e.target.closest("[data-mi]");if(t){let l=t.dataset.mi;l&&this._hass&&this._hass.states&&this._hass.states[l]&&this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:l}}));return}let a=e.target.closest("[data-act='sw']");if(!a||a.disabled)return;let n=a.dataset.entity;if(!n||!this._hass||!this._hass.states)return;let s=this._hass.states[n];if(!s)return;let r=s.state==="on",i=a.dataset.sc,d=this._root.querySelector(`[data-slot="sw-state-${i}"]`);a.disabled=!0,d&&(d.textContent="\u5207\u63DB\u4E2D\u2026");let c=()=>{a.disabled=!1};try{let l=this._hass.callService("switch",r?"turn_off":"turn_on",{entity_id:n});l&&typeof l.then=="function"&&l.then(c,c)}catch{c()}setTimeout(c,3e3)}};var w=o=>String(o??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),N={metric:"\u6C34\u8CEA\u6307\u6A19",switch:"\u958B\u95DC",health:"\u6876\u5065\u5EB7\u72C0\u614B",engine:"\u898F\u5247\u5F15\u64CE\u72C0\u614B"},Ce=[{key:"name",label:"\u540D\u7A31",kind:"text"},{key:"subtitle",label:"\u526F\u6A19\u984C\uFF08\u4F5C\u7269\u7B49\uFF09",kind:"text",placeholder:"\u7559\u767D\uFF1D\u4E0D\u986F\u793A\u526F\u6A19"},{key:"level_sensor",label:"\u6DB2\u4F4D\u611F\u6E2C\u5668",kind:"entity",domains:["sensor"],placeholder:"sensor.\u2026\uFF08m\uFF0Fcm\uFF0Fmm\uFF09"},{key:"scale_max",label:"\u91CF\u7A0B\u4E0A\u9650\uFF08m\uFF09",kind:"number"},{key:"refill_low",label:"\u88DC\u6C34\u5E36\u4E0B\u9650\uFF08m\uFF09",kind:"number"},{key:"refill_high",label:"\u88DC\u6C34\u5E36\u4E0A\u9650\uFF08m\uFF09",kind:"number"},{key:"level_alarm_low",label:"\u6DB2\u4F4D\u544A\u8B66\u4E0B\u9650\uFF08m\uFF09",kind:"number"},{key:"level_alarm_high",label:"\u6DB2\u4F4D\u544A\u8B66\u4E0A\u9650\uFF08m\uFF09",kind:"number"}],He={metric:[{key:"metric",label:"\u6307\u6A19",kind:"select",options:()=>q.map(o=>[o,H[o]||o])},{key:"sensor",label:"\u611F\u6E2C\u5668",kind:"entity",domains:["sensor"],placeholder:"sensor.\u2026"},{key:"label",label:"\u986F\u793A\u6A19\u7C64\uFF08\u9078\u586B\uFF09",kind:"text"},{key:"low_entity",label:"\u4E0B\u9650\u5BE6\u9AD4\uFF08\u512A\u5148\uFF09",kind:"entity",domains:["number","input_number","sensor"],placeholder:"number.\u2026\uFF0Finput_number.\u2026"},{key:"high_entity",label:"\u4E0A\u9650\u5BE6\u9AD4\uFF08\u512A\u5148\uFF09",kind:"entity",domains:["number","input_number","sensor"],placeholder:"number.\u2026\uFF0Finput_number.\u2026"},{key:"low",label:"\u4E0B\u9650\u5B57\u9762\u503C\uFF08\u5099\u63F4\uFF09",kind:"number"},{key:"high",label:"\u4E0A\u9650\u5B57\u9762\u503C\uFF08\u5099\u63F4\uFF09",kind:"number"},{key:"enabled",label:"\u555F\u7528\u8B66\u6212",kind:"bool"}],switch:[{key:"entity",label:"\u958B\u95DC\u5BE6\u9AD4",kind:"entity",domains:["switch"],placeholder:"switch.\u2026\uFF08\u5171\u7528\u958B\u95DC\u53EF\u591A\u5361\u7D81\u540C\u4E00\u5BE6\u9AD4\uFF09"},{key:"label",label:"\u986F\u793A\u6A19\u7C64\uFF08\u9078\u586B\uFF09",kind:"text"}],health:[],engine:[{key:"group",label:"\u5F15\u64CE\u7FA4\u7D44 id\uFF08\u9078\u586B\uFF09",kind:"text",placeholder:"\u7559\u7A7A\uFF1D\u6BD4\u5C0D\u6240\u6709\u7FA4\u7D44"}]},oe={health:"\u81EA\u6211\u8A08\u7B97\u7684\u6876\u5065\u5EB7\u72C0\u614B\uFF08\u826F\u597D\uFF0F\u6CE8\u610F\uFF0F\u8B66\u544A\uFF0F\u7121\u8B80\u503C\uFF09\uFF0B\u539F\u56E0\u6E05\u55AE\u3002\u7121\u8A2D\u5B9A\u6B04\u4F4D\u3002",engine:"\u552F\u8B80\u6307\u7D0B\u6BD4\u5C0D\u672C\u6876\u7D81\u5B9A\u5BE6\u9AD4\u7684\u5F15\u64CE\u611F\u6E2C\u5668\uFF08\u547D\u4E2D\u8A18\u9304\u3001D5\u3001auto_master\u3001\u5171\u7528\u9700\u6C42\u3001\u6545\u969C\uFF09\u3002\u7121\u63A7\u5236\u64CD\u4F5C\u3002"},le={metric:{type:"metric",metric:"ph"},switch:{type:"switch"},health:{type:"health"},engine:{type:"engine"}},Me=["metric","switch","health","engine"],ze=`
:host{display:block}
.settings{container:editor/inline-size;color:var(--primary-text-color,#1c2b36);font-size:14px;line-height:1.5;padding:2px}
.ebanner{background:var(--error-color,#b3261e);color:#fff;border-radius:10px;padding:8px 12px;font-size:12.5px;margin-bottom:12px}
.ebanner b{font-weight:800}
.ebanner ul{margin:5px 0 0;padding-left:18px}
.ebanner li{overflow-wrap:anywhere;margin-bottom:2px}
.ebanner code{font-family:ui-monospace,Consolas,monospace;font-size:11.5px}
.esec{margin-bottom:16px}
.esec>h3{font-size:13px;font-weight:800;margin:0 0 8px;color:var(--primary-text-color,#1c2b36)}
.efields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.efield{display:flex;flex-direction:column;gap:5px;min-width:0}
.efield>label{font-size:12px;color:var(--secondary-text-color,#5b7286);font-weight:600;overflow-wrap:anywhere}
.efield input[type=text],.efield input[type=number],.efield select{width:100%;box-sizing:border-box;border:1px solid var(--divider-color,#cddce7);border-radius:8px;padding:8px 9px;font-size:13px;font-family:inherit;background:var(--card-background-color,#fff);color:var(--primary-text-color,#1c2b36)}
.efield input:focus,.efield select:focus{outline:2px solid var(--primary-color,#075f92);outline-offset:1px}
.efield ha-entity-picker{display:block;width:100%;min-width:0;min-height:42px}
.efield.wide{grid-column:1/-1}
.estatic{font-size:12px;color:var(--secondary-text-color,#5b7286);padding:4px 0;overflow-wrap:anywhere}
.ebool{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--secondary-text-color,#5b7286);min-height:38px}
/* ---- sub-card blocks ---- */
.escard{border:1px solid var(--divider-color,#cddce7);border-radius:10px;padding:10px 12px;margin-bottom:10px}
.escard-head{display:flex;align-items:center;gap:8px;margin-bottom:9px;min-width:0}
.escard-type{flex:none;font-size:10.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:var(--primary-color,#075f92);color:var(--text-primary-color,#fff)}
.shell-dark .escard-type,.escard-type{background:color-mix(in srgb,var(--primary-color,#075f92) 16%,transparent);color:var(--primary-color,#075f92)}
.escard-title{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.escard-ops{flex:none;display:flex;gap:4px}
.escard-ops button{appearance:none;border:1px solid var(--divider-color,#cddce7);background:var(--card-background-color,#fff);color:var(--secondary-text-color,#5b7286);border-radius:7px;width:30px;height:28px;font-size:13px;font-family:inherit;cursor:pointer;line-height:1}
.escard-ops button:hover:not(:disabled){border-color:var(--primary-color,#075f92);color:var(--primary-color,#075f92)}
.escard-ops button:disabled{opacity:.35;cursor:default}
.escard-ops button[data-sc-act="del"]:hover{border-color:var(--error-color,#b3261e);color:var(--error-color,#b3261e)}
.eadd{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.eadd button{appearance:none;border:1px dashed var(--divider-color,#cddce7);background:transparent;color:var(--primary-text-color,#1c2b36);border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:600;font-family:inherit;cursor:pointer}
.eadd button:hover{border-color:var(--primary-color,#075f92);color:var(--primary-color,#075f92)}
.ehint{font-size:11.5px;color:var(--secondary-text-color,#5b7286);margin:10px 0 0}
.eempty{font-size:12.5px;color:var(--secondary-text-color,#5b7286);padding:6px 0}
`,O=class extends HTMLElement{constructor(){super();let e=this.attachShadow({mode:"open"}),t=document.createElement("style");t.textContent=ze,this._shell=document.createElement("div"),this._shell.className="settings",e.append(t,this._shell),this._hass=null,this._config=null,this._work=null,this._lastDispatched=null,this._rendered=!1,this._shell.addEventListener("change",a=>this._onChange(a)),this._shell.addEventListener("click",a=>this._onClick(a))}setConfig(e){let t=e&&typeof e=="object"?e:{};JSON.stringify(t)!==this._lastDispatched&&(this._config=t,this._work=structuredClone(t),this._render())}set hass(e){let t=!!this._hass;if(this._hass=e,!t&&this._work){this._render();return}for(let a of this._shell.querySelectorAll("ha-entity-picker,ha-switch,ha-selector"))a.hass=e}get hass(){return this._hass}_render(){this._rendered=!0;let e=this._work||{},t=e.tank||{},a=Array.isArray(e.subcards)?e.subcards:[],n=e.display||{},s=I.includes(n.mode)?n.mode:"standard",r=Ce.map(c=>this._fieldCell(c,t[c.key],`data-tf="${c.key}" data-tf-kind="${c.kind}"`,"")).join(""),i=a.map((c,l)=>this._scCard(c,l,a.length)).join(""),d=Me.map(c=>`<button type="button" data-add="${c}">\uFF0B ${w(N[c])}</button>`).join("");this._shell.innerHTML=`
      <div data-slot="ebanner"></div>
      <section class="esec">
        <h3>\u986F\u793A</h3>
        <div class="efields">
          ${this._fieldCell({label:"\u986F\u793A\u6A21\u5F0F",kind:"select",options:()=>[["standard","\u6A19\u6E96"],["compact","\u7DCA\u5BC6"]],placeholder:""},s,'data-df="mode"',"")}
        </div>
      </section>
      <section class="esec">
        <h3>\u990A\u6DB2\u6876\uFF08\u4E3B\u5361\uFF09</h3>
        <div class="efields">${r}</div>
      </section>
      <section class="esec">
        <h3>\u5B50\u5361\uFF08${a.length}\uFF09</h3>
        ${i||'<div class="eempty">\u5C1A\u7121\u5B50\u5361\u2014\u2014\u7528\u4E0B\u65B9\u6309\u9215\u65B0\u589E\u3002</div>'}
        <div class="eadd">${d}</div>
      </section>
      <p class="ehint">\u6240\u6709\u8A2D\u5B9A\u5B58\u5728\u9019\u5F35\u5361\u7247\u7684 YAML\uFF1B\u7528\u5100\u8868\u677F\u7684\u300C\u5132\u5B58\u300D\u4FDD\u7559\u8B8A\u66F4\u3002\u672C\u5361\u7121\u5F8C\u7AEF\u2014\u2014\u6C92\u6709\u5132\u5B58\u6309\u9215\u3001\u4E0D\u8D70 WebSocket\u3002\u958B\u95DC\u5B50\u5361\u53EA\u505A\u624B\u52D5\u5207\u63DB\uFF0C\u88DC\u6C34\uFF0F\u544A\u8B66\u7684\u81EA\u52D5\u63A7\u5236\u8ACB\u7528 water-control \u5361\u6216\u898F\u5247\u5F15\u64CE\u3002</p>`,this._enhance(),this._renderBanner()}_fieldCell(e,t,a,n){let s;if(e.kind==="select"){let r=(e.options?e.options():[]).map(([i,d])=>`<option value="${w(i)}"${i===t?" selected":""}>${w(d)}</option>`).join("");s=`<select ${a}>${r}</select>`}else{if(e.kind==="bool")return s=`<label class="ebool"><input type="checkbox" ${a}${t?" checked":""}><span>${w(e.label)}</span></label>`,`<div class="efield ${n}">${s}</div>`;if(e.kind==="entity"){let r=w(JSON.stringify(e.domains||["sensor"]));s=`<input type="text" ${a} data-entity="1" data-domains='${r}' value="${w(t||"")}" placeholder="${w(e.placeholder||"entity_id")}">`}else if(e.kind==="number"){let r=t==null?"":w(t);s=`<input type="number" step="any" ${a} value="${r}" placeholder="${w(e.placeholder||"")}">`}else s=`<input type="text" ${a} value="${w(t||"")}" placeholder="${w(e.placeholder||"")}">`}return`<div class="efield ${n}"><label>${w(e.label)}</label>${s}</div>`}_scTitle(e){if(e.type==="metric")return[H[e.metric]||e.metric||"?",e.sensor,e.label].filter(Boolean).join(" \xB7 ");if(e.type==="switch"){let t=[e.label,e.entity].filter(Boolean);return t.length?t.join(" \xB7 "):"\u958B\u95DC\uFF08\u672A\u8A2D\u5B9A\uFF09"}return e.type==="engine"?e.group?`\u898F\u5247\u5F15\u64CE \xB7 \u7FA4\u7D44 ${e.group}`:"\u898F\u5247\u5F15\u64CE\u72C0\u614B":N[e.type]||e.type}_scCard(e,t,a){let n=(He[e.type]||[]).map(i=>this._fieldCell(i,e[i.key],`data-sc="${t}" data-sf="${i.key}" data-sf-kind="${i.kind}"`,"")).join(""),s=oe[e.type]?`<div class="efield wide"><div class="estatic">${w(oe[e.type])}</div></div>`:"",r=N[e.type]?e.type:"metric";return`
      <div class="escard" data-sc-block="${t}">
        <div class="escard-head">
          <span class="escard-type">${w(N[r]||r)}</span>
          <span class="escard-title" title="${w(this._scTitle(e))}">${w(this._scTitle(e))}</span>
          <span class="escard-ops">
            <button type="button" data-sc-act="up" data-sc="${t}"${t===0?" disabled":""} aria-label="\u4E0A\u79FB">\u2191</button>
            <button type="button" data-sc-act="down" data-sc="${t}"${t===a-1?" disabled":""} aria-label="\u4E0B\u79FB">\u2193</button>
            <button type="button" data-sc-act="del" data-sc="${t}" aria-label="\u522A\u9664\u5B50\u5361">\u2715</button>
          </span>
        </div>
        <div class="efields">${n}${s}</div>
      </div>`}_enhance(){if(this._hass){if(customElements.get("ha-entity-picker"))for(let e of this._shell.querySelectorAll("input[data-entity]")){let t=["sensor"];try{t=JSON.parse(e.dataset.domains||"[]")}catch{t=["sensor"]}let a=document.createElement("ha-entity-picker");a.hass=this._hass,a.selector={entity:{domain:t.length?t:["sensor"],multiple:!1}},a.value=e.value||void 0;for(let n of e.attributes)n.name.startsWith("data-")&&a.setAttribute(n.name,n.value);a.addEventListener("value-changed",n=>{let s=n.detail&&n.detail.value;this._applyEntityValue(a,s?String(s):"")}),e.replaceWith(a)}if(customElements.get("ha-switch"))for(let e of this._shell.querySelectorAll('input[type="checkbox"][data-sf-kind="bool"]')){let t=document.createElement("ha-switch");t.checked=e.checked;for(let a of e.attributes)a.name.startsWith("data-")&&t.setAttribute(a.name,a.value);t.addEventListener("change",()=>{let a=this._subcard(Number(t.dataset.sc));a&&(a[t.dataset.sf]=!!t.checked,this._dispatch())}),e.replaceWith(t)}}}_subcard(e){let t=this._work&&this._work.subcards;return Array.isArray(t)&&Number.isInteger(e)&&t[e]?t[e]:null}_renderBanner(){let e=this._shell.querySelector("[data-slot='ebanner']");if(!e)return;let{errors:t}=G(this._work||{}),a=Object.keys(t);if(!a.length){e.innerHTML="";return}e.innerHTML=`<div class="ebanner" role="alert"><b>\u8A2D\u5B9A\u554F\u984C\uFF08${a.length}\uFF09\u2014\u2014\u5361\u7247\u6703\u7565\u904E\u7121\u6548\u90E8\u5206\u4E26\u986F\u793A\u540C\u6A23\u7684\u63D0\u793A\uFF1A</b><ul>${a.map(n=>`<li><code>${w(n)}</code>\uFF1A${w(t[n])}</li>`).join("")}</ul></div>`}_dispatch(){this._lastDispatched=JSON.stringify(this._work),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:structuredClone(this._work)},bubbles:!0,composed:!0})),this._renderBanner()}_applyEntityValue(e,t){if(e.dataset.tf){let a=this._work.tank||(this._work.tank={});t===""?delete a[e.dataset.tf]:a[e.dataset.tf]=t}else if(e.dataset.sf&&e.dataset.sc!==void 0){let a=this._subcard(Number(e.dataset.sc));if(!a)return;t===""?delete a[e.dataset.sf]:a[e.dataset.sf]=t}else return;this._dispatch()}_onChange(e){let t=e.target;if(!t||!t.matches||t.closest&&t.closest("ha-entity-picker,ha-switch,ha-selector"))return;if(t.matches("[data-df='mode']")){let s=this._work.display||(this._work.display={});s.mode=t.value,this._dispatch();return}let a=t.closest("[data-tf]");if(a&&this._work){let s=this._work.tank||(this._work.tank={}),r=a.dataset.tf,i=a.dataset.tfKind,d=this._readValue(i,a);d===void 0?delete s[r]:s[r]=d,this._dispatch();return}let n=t.closest("[data-sf]");if(n&&n.dataset.sc!==void 0){let s=this._subcard(Number(n.dataset.sc));if(!s)return;let r=this._readValue(n.dataset.sfKind,n);r===void 0?delete s[n.dataset.sf]:s[n.dataset.sf]=r,this._dispatch()}}_readValue(e,t){if(e==="bool")return!!t.checked;let a=String(t.value??"").trim();if(a!==""){if(e==="number"){let n=Number(a);return Number.isFinite(n)?n:a}return a}}_onClick(e){let t=e.target.closest("[data-add]");if(t){let i=t.dataset.add;if(!le[i]||!this._work)return;Array.isArray(this._work.subcards)||(this._work.subcards=[]),this._work.subcards.push(structuredClone(le[i])),this._dispatch(),this._render();return}let a=e.target.closest("[data-sc-act]");if(!a||a.disabled)return;let n=Number(a.dataset.sc),s=a.dataset.scAct,r=this._work&&this._work.subcards;if(!(!Array.isArray(r)||!Number.isInteger(n)||!r[n])){if(s==="del")r.splice(n,1);else if(s==="up"&&n>0){let i=r[n-1];r[n-1]=r[n],r[n]=i}else if(s==="down"&&n<r.length-1){let i=r[n+1];r[n+1]=r[n],r[n]=i}else return;this._dispatch(),this._render()}}};var L="uninus-nutrient-tank-card",de=`${L}-editor`;customElements.get(L)||customElements.define(L,B);customElements.get(de)||customElements.define(de,O);window.customCards=window.customCards||[];window.customCards.some(o=>o.type===L)||window.customCards.push({type:L,name:"UNiNUS Nutrient Tank",description:"\u990A\u6DB2\u6876\u986F\u793A\u5361\uFF1A\u6DB2\u4F4D\u52D5\u756B\u3001\u6C34\u8CEA\u8CC7\u8A0A\u3001\u958B\u95DC\u624B\u52D5\u5207\u63DB\u3001\u6876\u5065\u5EB7\u8207\u5F15\u64CE\u72C0\u614B\uFF08\u7D14\u986F\u793A\uFF0C\u4E0D\u542B\u63A7\u5236\u908F\u8F2F\uFF09",documentationURL:"https://github.com/ivanlee1007/uninus-nutrient-tank-card"});
