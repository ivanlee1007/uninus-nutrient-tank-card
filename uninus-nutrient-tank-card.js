/* UNiNUS Nutrient Tank Card v0.1.0 | Apache-2.0 */
var Y="0.1.0",le=["ph","ec","do","temp"],D={ph:"pH",ec:"EC",do:"DO",temp:"\u6C34\u6EAB"},S={ph:2,ec:2,do:2,temp:1,level:2},oe={m:1,cm:.01,mm:.001},G=["metric","switch","health","engine"],de=["standard","compact"],ce=/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/,W=/^[a-z0-9_]+\.[a-z0-9_]+$/;function v(i,e){return Number(i).toFixed(e)}function U(i){if(typeof i!="number"||!Number.isFinite(i)||i<=0)return"";let e=new Date(i*1e3),a=t=>String(t).padStart(2,"0");return`${a(e.getHours())}:${a(e.getMinutes())}:${a(e.getSeconds())}`}function q(i){if(!i)return null;let e=i.state;if(typeof e!="string"||!ce.test(e.trim()))return null;let a=Number(e.trim());return Number.isFinite(a)?a:null}function pe(i){let e=q(i);if(e===null||!i)return null;let a=String(i.unit||"").trim().toLowerCase(),t=oe[a];return t===void 0?null:e*t}function P(i,e){if(!e||!i||!i.states)return null;let a=i.states[e];return a?{state:a.state,unit:a.attributes&&a.attributes.unit_of_measurement}:null}function j(i,e){let t=(e-i)*.18;return{min:i-t,max:e+t,lo:i,hi:e}}function M(i,e){return Math.max(0,Math.min(100,(e-i.min)/(i.max-i.min)*100))}function z(i){return typeof i=="string"&&W.test(i)}function N(i){if(typeof i!="boolean"&&!(typeof i!="number"||!Number.isFinite(i)))return i}function C(i,e){if(typeof i!="string")return;let a=i.trim();if(!(!a||a.length>e))return a}function ue(i){let e={},a=i&&typeof i=="object"?i:{},t=a.tank&&typeof a.tank=="object"?a.tank:{},n={},s=C(t.name,64);t.name!==void 0&&!s&&(e["tank.name"]="\u540D\u7A31\u9700\u70BA 1\u201364 \u5B57\u5143\u6587\u5B57"),s&&(n.name=s);let o=C(t.subtitle,64);t.subtitle!==void 0&&t.subtitle!==""&&!o&&(e["tank.subtitle"]="\u526F\u6A19\u984C\u9700\u70BA 1\u201364 \u5B57\u5143\u6587\u5B57"),o&&(n.subtitle=o),t.level_sensor!==void 0&&(z(t.level_sensor)?n.level_sensor=t.level_sensor:e["tank.level_sensor"]="\u9700\u70BA entity_id \u683C\u5F0F\uFF08domain.name\uFF09");let r=N(t.scale_max);t.scale_max!==void 0&&r===void 0?e["tank.scale_max"]="\u9700\u70BA\u6709\u9650\u6578\u503C":r!==void 0&&(r<=0?e["tank.scale_max"]="\u9700\u70BA\u6B63\u6578\uFF08\u91CF\u7A0B\u4E0A\u9650\uFF09":n.scale_max=r);for(let c of["refill_low","refill_high","level_alarm_low","level_alarm_high"]){let y=N(t[c]);t[c]!==void 0&&y===void 0?e[`tank.${c}`]="\u9700\u70BA\u6709\u9650\u6578\u503C":y!==void 0&&(y<0?e[`tank.${c}`]="\u9700\u70BA\u975E\u8CA0\u6578\uFF08\u516C\u5C3A\uFF09":n[c]=y)}(n.refill_low!==void 0||n.refill_high!==void 0)&&(n.refill_low===void 0||n.refill_high===void 0?(e["tank.refill_low"]="\u88DC\u6C34\u5E36\u9700\u540C\u6642\u8A2D\u5B9A\u4E0B\u9650\u8207\u4E0A\u9650",e["tank.refill_high"]="\u88DC\u6C34\u5E36\u9700\u540C\u6642\u8A2D\u5B9A\u4E0B\u9650\u8207\u4E0A\u9650"):n.refill_low>=n.refill_high&&(e["tank.refill_high"]="\u88DC\u6C34\u5E36\u4E0A\u9650\u9700\u9AD8\u65BC\u4E0B\u9650"),n.level_sensor===void 0&&!e["tank.level_sensor"]&&(e["tank.level_sensor"]="\u8A2D\u5B9A\u88DC\u6C34\u5E36\u9700\u7D81\u5B9A\u6DB2\u4F4D\u611F\u6E2C\u5668"));let d=Array.isArray(a.subcards)?a.subcards:[],p=[];d.forEach((c,y)=>{let g=`subcards[${y}]`;if(!c||typeof c!="object"){e[g]="\u5B50\u5361\u9700\u70BA\u7269\u4EF6";return}let b=c.type;if(!G.includes(b)){e[`${g}.type`]=`\u672A\u77E5\u5B50\u5361\u985E\u578B\u300C${String(b)}\u300D\uFF08\u53EF\u7528\uFF1A${G.join("\u3001")}\uFF09`;return}if(b==="metric"){let _=typeof c.metric=="string"?c.metric.trim().toLowerCase():"";if(!le.includes(_)){e[`${g}.metric`]="\u9700\u70BA ph\u3001ec\u3001do \u6216 temp";return}if(!z(c.sensor)){e[`${g}.sensor`]="\u9700\u70BA entity_id \u683C\u5F0F\uFF08domain.name\uFF09";return}let m={type:b,metric:_,sensor:c.sensor},E=C(c.label,24);c.label!==void 0&&c.label!==""&&!E&&(e[`${g}.label`]="\u6A19\u7C64\u9700\u70BA 1\u201324 \u5B57\u5143"),E&&(m.label=E),c.enabled!==void 0&&(typeof c.enabled!="boolean"?e[`${g}.enabled`]="\u9700\u70BA true \u6216 false":m.enabled=c.enabled);for(let x of["low","high"]){let f=N(c[x]);c[x]!==void 0&&f===void 0?e[`${g}.${x}`]="\u9700\u70BA\u6709\u9650\u6578\u503C":f!==void 0&&(m[x]=f)}for(let x of["low_entity","high_entity"])c[x]!==void 0&&(z(c[x])?m[x]=c[x]:e[`${g}.${x}`]="\u9700\u70BA entity_id \u683C\u5F0F");m.low!==void 0&&m.high!==void 0&&m.low>=m.high&&(e[`${g}.high`]="\u5B57\u9762\u4E0A\u9650\u9700\u9AD8\u65BC\u4E0B\u9650"),p.push(m)}else if(b==="switch"){if(typeof c.entity!="string"||!c.entity.startsWith("switch.")||!z(c.entity)){e[`${g}.entity`]="\u9700\u70BA switch.* \u7684 entity_id";return}let _={type:b,entity:c.entity},m=C(c.label,24);c.label!==void 0&&c.label!==""&&!m&&(e[`${g}.label`]="\u6A19\u7C64\u9700\u70BA 1\u201324 \u5B57\u5143"),m&&(_.label=m),p.push(_)}else if(b==="health")p.push({type:b});else if(b==="engine"){let _={type:b};if(c.group!==void 0){let m=C(c.group,64);m?_.group=m:e[`${g}.group`]="\u7FA4\u7D44 id \u9700\u70BA 1\u201364 \u5B57\u5143"}p.push(_)}});let l=a.display&&typeof a.display=="object"?a.display:{},h=typeof l.mode=="string"?l.mode:"standard";return de.includes(h)||(e["display.mode"]=`\u672A\u77E5\u986F\u793A\u6A21\u5F0F\u300C${h}\u300D\uFF0C\u6539\u7528 standard`,h="standard"),{ok:Object.keys(e).length===0,errors:e,config:{tank:n,subcards:p,display:{mode:h}}}}function J(i){let e=new Set,a=i.tank||{};a.level_sensor&&e.add(a.level_sensor);for(let t of i.subcards||[])t.sensor&&e.add(t.sensor),t.low_entity&&e.add(t.low_entity),t.high_entity&&e.add(t.high_entity),t.entity&&e.add(t.entity);return[...e]}function X(i,e,a){if(e){let t=q(P(i,e));if(t!==null)return{value:t,src:"entity"}}return typeof a=="number"&&Number.isFinite(a)?{value:a,src:"literal"}:{value:null,src:null}}function he(i,e){let a=P(e,i.sensor),t=q(a),n=a&&a.unit?String(a.unit):"",s=X(e,i.low_entity,i.low),o=X(e,i.high_entity,i.high),r=i.enabled!==!1,d="unbound";i.sensor&&(t===null?d="unavailable":r?s.value!==null&&t<s.value?d="low":o.value!==null&&t>o.value?d="high":d="ok":d="ok");let p=r&&(d==="low"||d==="high");return{value:t,unit:n,low:s.value,high:o.value,lowSrc:s.src,highSrc:o.src,state:d,alarm:p,enabled:r}}function K(i,e){let a=P(e,i.level_sensor),t=i.level_sensor?pe(a):null,n=!1,s=!1;i.level_sensor&&t!==null&&(i.level_alarm_low!=null&&t<i.level_alarm_low&&(n=!0),i.level_alarm_high!=null&&t>i.level_alarm_high&&(s=!0));let o=i.refill_low!=null?i.refill_low:null,r=i.refill_high!=null?i.refill_high:null,d="unknown";return t===null?d="unknown":o==null||r==null?d="no_band":t<o?d="below_band":t>r?d="above_band":d="in_band",{level:t,levelLow:n,levelHigh:s,relation:d,bandLow:o,bandHigh:r,unit:a&&a.unit?String(a.unit):""}}function I(i){switch(i){case"below_band":return{text:"\u2193 \u4F4E\u65BC\u88DC\u6C34\u9580\u6ABB",tone:"alarm"};case"above_band":return{text:"\u2191 \u9AD8\u65BC\u88DC\u6C34\u9580\u6ABB",tone:"limit"};case"in_band":return{text:"\u6C34\u4F4D\u5728\u88DC\u6C34\u9580\u6ABB\u5167",tone:""};case"no_band":return{text:"\u88DC\u6C34\u5E36\u672A\u8A2D\u5B9A",tone:""};default:return{text:"\u6DB2\u4F4D\u8B80\u503C\u7121\u6CD5\u89E3\u6790",tone:""}}}function fe(i,e){let a=i.entity&&e&&e.states?e.states[i.entity]:null;if(!a)return{exists:!1,on:!1,state:"unavailable",label:i.label||i.entity};let t=i.label||a.attributes&&a.attributes.friendly_name||i.entity;return a.state==="on"?{exists:!0,on:!0,state:"on",label:t}:a.state==="off"?{exists:!0,on:!1,state:"off",label:t}:{exists:!0,on:!1,state:a.state,label:t}}function ge(i,e,a,t){let n=[],s=[];i.level_sensor&&s.push({key:"level",bound:!0}),(e||[]).forEach((l,h)=>{l.type==="metric"&&s.push({key:l.metric,bound:!!l.sensor,idx:h})});let o=s.filter(l=>l.bound);if(!o.length)return{level:"noread",reasons:["\u5C1A\u672A\u7D81\u5B9A\u4EFB\u4F55\u611F\u6E2C\u5668"]};let r=0,d=0,p=K(i,t);i.level_sensor&&(p.level===null&&(r+=1,n.push("\u6DB2\u4F4D\u611F\u6E2C\u5668\u7121\u8B80\u503C")),p.levelLow&&(d+=1,n.push("\u6DB2\u4F4D\u904E\u4F4E")),p.levelHigh&&(d+=1,n.push("\u6DB2\u4F4D\u904E\u9AD8")));for(let l of o){if(l.key==="level")continue;let h=a[l.idx];if(!h)continue;let c=D[l.key]||l.key;h.value===null&&(r+=1,n.push(`${c} \u7121\u8B80\u503C`)),h.alarm&&(d+=1,n.push(h.state==="low"?`${c} \u4F4E\u65BC\u8B66\u6212`:`${c} \u9AD8\u65BC\u8B66\u6212`))}return d>0?{level:"warning",reasons:n}:r===o.length?{level:"noread",reasons:n}:r>0?{level:"caution",reasons:n}:{level:"good",reasons:["\u6240\u6709\u7D81\u5B9A\u611F\u6E2C\u5668\u8B80\u503C\u6B63\u5E38"]}}function me(i,e,a,t,n){let s=[];i.levelLow&&s.push({cls:"high",text:"\u6DB2\u4F4D\u904E\u4F4E\u544A\u8B66"}),i.levelHigh&&s.push({cls:"high",text:"\u6DB2\u4F4D\u904E\u9AD8\u544A\u8B66"}),(n||[]).forEach((r,d)=>{if(r.type!=="switch")return;let p=a[d];p&&p.on&&s.push({cls:"run",text:`${p.label} \u958B\u555F\u4E2D`})});let o=[];(n||[]).forEach((r,d)=>{if(r.type!=="metric")return;let p=e[d];p&&p.alarm&&o.push({sc:r,ev:p})});for(let r of o.slice(0,2)){let d=r.sc.label||D[r.sc.metric]||r.sc.metric,p=r.ev.state==="low";s.push({cls:p?"lowv":"high",text:`${d} ${p?"\u4F4E\u65BC":"\u9AD8\u65BC"}\u8B66\u6212`})}return o.length>2&&s.push({cls:"",text:`+${o.length-2}`}),s.length||s.push({cls:"good",text:"\u6240\u6709\u8B66\u6212\u6B63\u5E38"}),s}function Q(i){let e={results:[],summaries:[],feeds:[],demands:[],faults:[]};if(!i||!i.states)return e;for(let[a,t]of Object.entries(i.states)){let n=t&&t.attributes||{},s=t?t.state:"";n.rule_id&&n.group_id&&Array.isArray(n.conditions)&&Array.isArray(n.actions)?e.results.push({entity_id:a,state:s,attrs:n}):a.startsWith("binary_sensor.")&&Array.isArray(n.faults)&&n.group_id?e.faults.push({entity_id:a,state:s,attrs:n}):n.group_id&&Array.isArray(n.rules)&&n.enabled_count!=null?e.summaries.push({entity_id:a,state:s,attrs:n}):Array.isArray(n.recent)&&n.record_count!=null?e.feeds.push({entity_id:a,state:s,attrs:n}):n.target&&"armed"in n&&Array.isArray(n.members)&&e.demands.push({entity_id:a,state:s,attrs:n})}return e}function L(i,e=new Set){if(typeof i=="string")W.test(i)&&e.add(i);else if(Array.isArray(i))for(let a of i)L(a,e);else if(i&&typeof i=="object")for(let a of Object.values(i))L(a,e);return e}function Z(i,e,a={}){let t=new Set(e||[]),n=a.group||null,s={results:[],summaries:[],demands:[],faults:[],feeds:[]},o=new Set,r=l=>!n||l===n;for(let l of i.results||[]){if(!r(l.attrs.group_id))continue;[...L(l.attrs)].some(c=>t.has(c))&&(s.results.push(l),o.add(l.attrs.group_id))}for(let l of i.summaries||[]){if(!r(l.attrs.group_id))continue;let h=L(l.attrs);(o.has(l.attrs.group_id)||[...h].some(c=>t.has(c)))&&(s.summaries.push(l),o.add(l.attrs.group_id))}for(let l of i.demands||[])r(l.attrs.group_id)&&(t.has(l.attrs.target)||o.has(l.attrs.group_id))&&s.demands.push(l);for(let l of i.faults||[])r(l.attrs.group_id)&&o.has(l.attrs.group_id)&&s.faults.push(l);for(let l of i.feeds||[]){let h=(l.attrs.recent||[]).filter(c=>[...L(c&&c.actions||[])].some(g=>t.has(g)));h.length&&s.feeds.push({...l,matchedRecent:h})}let d=[];for(let l of s.summaries)d.push({kind:"group",name:l.attrs.name||l.attrs.group_id,state:l.state,autoMaster:l.attrs.auto_master,locked:!!l.attrs.locked,entityId:l.entity_id});for(let l of s.results)d.push({kind:"rule",name:l.attrs.rule&&l.attrs.rule.name||l.attrs.rule_id,groupName:l.attrs.group||"",matched:l.attrs.matched,lastFired:l.attrs.last_fired,firedCount:l.attrs.fired_count||0,state:l.state,entityId:l.entity_id});for(let l of s.demands)d.push({kind:"demand",name:l.attrs.target,group:l.attrs.group||l.attrs.group_id,armed:!!l.attrs.armed,gated:!!l.attrs.gated,state:l.state,entityId:l.entity_id});for(let l of s.faults)for(let h of l.attrs.faults||[])d.push({kind:"fault",name:l.attrs.group_id,text:String(h),entityId:l.entity_id});let p=(s.results[0]&&s.results[0].attrs.actuation_enabled)??(s.summaries[0]&&s.summaries[0].attrs.actuation_enabled)??(s.feeds[0]&&s.feeds[0].attrs.actuation_enabled)??null;return{matched:s,rows:d,actuationEnabled:p,touchedGroups:[...o]}}function O(i,e){let a=ue(i),{tank:t,subcards:n,display:s}=a.config,o=K(t,e),r={},d={};for(let h=0;h<n.length;h+=1){let c=n[h];c.type==="metric"?r[h]=he(c,e):c.type==="switch"&&(d[h]=fe(c,e))}let p=null;for(let h=0;h<n.length;h+=1)n[h].type==="health"&&(p=ge(t,n,r,e));let l=me(o,r,d,t,n);return{ok:a.ok,errors:a.errors,config:a.config,tank:o,metrics:r,switches:d,health:p,pills:l,display:s}}var R='<svg viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',be='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="14" r="5"/><path d="M10 9V5h6v4M15 14h5a2 2 0 0 1 2 2v3" stroke-linecap="round"/><path d="M3 19h6" stroke-linecap="round"/></svg>',ve='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.6-9.2-9A5 5 0 0 1 12 6.5 5 5 0 0 1 21.2 12c-2.2 4.4-9.2 9-9.2 9z" stroke-linejoin="round"/><path d="M7 12h2.5l1.5-3 2 6 1.5-3H17" stroke-linecap="round" stroke-linejoin="round"/></svg>',xe='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/></svg>',we={ph:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M12 3v6l-5.5 9A2 2 0 0 0 8.2 21h7.6a2 2 0 0 0 1.7-3L12 9V3"/><path d="M8 15h8" opacity=".5"/></svg>',ec:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2 5 13h5l-1 9 8-12h-5l1-8z" stroke-linejoin="round"/></svg>',do:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="14" r="4"/><circle cx="16" cy="8" r="3"/><circle cx="17" cy="17" r="2"/></svg>',temp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4.5 4.5 0 1 1-4 0z"/><path d="M12 9v6" stroke-linecap="round"/></svg>'},u=i=>String(i??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");function ee(i,e,a,t){if(!i)return;let n=performance.now(),s=700,o=r=>{let d=Math.min(1,(r-n)/s),p=1-Math.pow(1-d,3);i.textContent=v(e+(a-e)*p,t),d<1&&requestAnimationFrame(o)};requestAnimationFrame(o)}var ye=`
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

/* ===== layout: main card full width; sub-card grid below (half width) ===== */
.layout{display:flex;flex-direction:column;gap:9px}
.subgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
@container card (max-width:559px){.subgrid{grid-template-columns:1fr}}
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
.rbar-src{font-size:9px;color:var(--muted);margin-top:2px;text-align:right}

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

/* ===== health sub-card ===== */
.h-reasons{list-style:none;margin:2px 0 0;padding:0;display:flex;flex-direction:column;gap:3px;
  font-size:11.5px;color:var(--muted-line)}
.h-reasons li{display:flex;gap:6px;align-items:baseline;overflow-wrap:anywhere}
.h-reasons li::before{content:'\\00B7';color:var(--muted);flex:none}
.h-reasons li.warn{color:var(--high);font-weight:700}
.h-level{font-size:22px;font-weight:800;letter-spacing:-.02em}
.h-level.good{color:var(--good)}
.h-level.caution{color:var(--wait)}
.h-level.warning{color:var(--high)}
.h-level.noread{color:var(--muted)}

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

/* ===== compact mode (v1: denser metrics + smaller vessel) ===== */
.shell[data-display-mode="compact"]{padding:9px 11px 10px}
.shell[data-display-mode="compact"] .th-valrow .value{font-size:30px}
.shell[data-display-mode="compact"] .mp-val{font-size:23px}
.shell[data-display-mode="compact"] .rt-state{font-size:23px}
.shell[data-display-mode="compact"] .mpanel{padding:8px 10px 9px;gap:5px}
.shell[data-display-mode="compact"] .subgrid{gap:7px}
.shell[data-display-mode="compact"] .layout{gap:7px}
.shell[data-display-mode="compact"] .vessel-wrap{width:90px;height:118px}
.shell[data-display-mode="compact"] .vessel-wrap .vessel{transform:scale(1.25);transform-origin:0 -14px}

/* ===== notice ===== */
.notice{padding:26px 16px;text-align:center;color:var(--muted);font-size:13px}
.notice b{color:var(--ink)}

@media (prefers-reduced-motion:reduce){
  .water,.ripple,.water::before,.water::after,.water.running::after,.water.running .sr,.bub,.vortex,.sr,.stream,.stream::after,.rim,.sheen,.vessel.alert,.tank-hero.refilling .th-ic{animation:none;transition:none}
  .rbar-mark{transition:none;animation:none}
  .rbar-band,.rbar-flash,.valdir i{animation:none}
  .switch-track,.switch-track::after{transition:none}
}
`,A={good:{cls:"good",text:"\u826F\u597D"},caution:{cls:"caution",text:"\u6CE8\u610F"},warning:{cls:"warning",text:"\u8B66\u544A"},noread:{cls:"noread",text:"\u7121\u8B80\u503C"}},V={group:"\u7FA4\u7D44",rule:"\u898F\u5247",demand:"\u9700\u6C42",fault:"\u6545\u969C"},F=class extends HTMLElement{constructor(){super(),this.attachShadow({mode:"open"}),this._hass=null,this._config=null,this._displayed={},this._lastDir={},this._dirTimers={},this._sig=null,this._bound=!1,this._engineAt=0,this._engineCache=null,this._panelCache={}}static getConfigElement(){return document.createElement("uninus-nutrient-tank-card-editor")}static getStubConfig(){return{type:"custom:uninus-nutrient-tank-card"}}setConfig(e){this._config=e||null,this._sig=null,this._onHass()}getCardSize(){let e=this._config&&Array.isArray(this._config.subcards)?this._config.subcards.length:0;return Math.max(4,5+Math.ceil(e/2)*2)}set hass(e){e!==this._hass&&(this._hass=e),this._onHass()}get hass(){return this._hass}connectedCallback(){this._bound||(this.shadowRoot.innerHTML=`<style>${ye}</style><div id="root"></div>`,this._root=this.shadowRoot.getElementById("root"),this._root.addEventListener("click",e=>this._onClick(e)),this._bound=!0),this._onHass()}disconnectedCallback(){for(let e of Object.values(this._dirTimers))clearTimeout(e);this._dirTimers={}}_onHass(){if(!this._root||!this._config)return;let e=this._signature();(e!==this._sig||!this._root.querySelector(".shell"))&&(this._sig=e,this._renderFull()),this._updateLive()}_signature(){return JSON.stringify([this._config,this._isDark(),!!this._hass])}_isDark(){return!!(this._hass&&this._hass.themes&&this._hass.themes.darkMode)}_title(){let e=this._config&&this._config.tank;return e&&e.name||"\u990A\u6DB2\u6876"}_subtitle(){let e=this._config&&this._config.tank;return e&&e.subtitle||"\u6C34\u8015\u990A\u6DB2\u76E3\u6E2C"}_renderFull(){let e=this._root;if(!e)return;let a=O(this._config,this._hass),{tank:t,subcards:n,display:s}=a.config,o=this._isDark(),r=a.tank,d=t.scale_max,p=r.level,l=r.bandLow,h=r.bandHigh,c=l!=null&&h!=null,y=p!==null&&d?Math.max(0,Math.min(100,p/d*100)):0,g=c&&d?Math.max(0,Math.min(100,l/d*100)):null,b=c&&d?Math.max(0,Math.min(100,h/d*100)):null,_=I(r.relation),m=r.levelLow||r.levelHigh,x=n.some((k,$)=>k.type==="switch"&&a.switches[$]&&a.switches[$].on)&&!r.levelLow,f=a.ok?"":`
      <div class="cfgerr" role="alert"><b>\u8A2D\u5B9A\u932F\u8AA4\uFF08\u7121\u6548\u90E8\u5206\u5DF2\u7565\u904E\uFF09\uFF1A</b><ul>${Object.entries(a.errors).map(([k,$])=>`<li><code>${u(k)}</code>\uFF1A${u($)}</li>`).join("")}</ul></div>`,w=a.pills.map(k=>`<span class="pill ${u(k.cls)}">${u(k.text)}</span>`).join(""),H=[];if(d!=null&&H.push(`<span>\u91CF\u7A0B <b>${u(v(0,2))} \u2013 ${u(v(d,2))} m</b></span>`),c&&H.push(`<span>\u88DC\u6C34\u5E36 <b>${u(v(l,2))} \u2013 ${u(v(h,2))} m</b></span>`),t.level_alarm_low!=null||t.level_alarm_high!=null){let k=t.level_alarm_low,$=t.level_alarm_high,se=`${k==null?"":`&lt;${u(v(k,2))}`}${k!=null&&$!=null?" / ":""}${$==null?"":`&gt;${u(v($,2))}`}`;H.push(`<span>\u544A\u8B66 <b>${se}</b></span>`)}let ae=H.length?`<div class="th-facts">${H.join("")}</div>`:"",ne=!!t.level_sensor&&c,re=n.map((k,$)=>this._subcardHtml(k,$,a)).join(""),ie=n.length?`<div class="subgrid">${re}</div>`:"";e.innerHTML=`
      <div class="shell${o?" dark":""}" data-display-mode="${u(s.mode)}" data-card-version="${u(Y)}" aria-label="${u(this._title())} \u72C0\u614B\u5361">
        ${f}
        <header class="head">
          <span class="dropicon" aria-hidden="true">${R}</span>
          <div class="identity">
            <h2>${u(this._title())}</h2>
            <div class="sub">${u(this._subtitle())}</div>
          </div>
          <div class="anom-area" role="status" aria-live="polite" data-slot="anom">${w}</div>
        </header>
        <div class="layout">
          <div class="panel tank-hero${m?" alarm":""}${x?" refilling":""}" data-slot="hero">
            <div class="th-head">
              <span class="th-ic" aria-hidden="true">${R}</span>
              <span class="th-name">\u6DB2\u4F4D\u6DF1\u5EA6</span>
              ${this._levelPillHtml(t,r,p)}
            </div>
            <div class="th-body">
              <div class="vessel-wrap">
                <span class="vessel${m?" alert":""}${x?" running":""}${p!==null&&p<=.01?" dry":""}"
                  data-slot="vessel" role="meter"
                  aria-valuemin="0"${d!=null?` aria-valuemax="${u(v(d,2))}"`:""}${p!==null?` aria-valuenow="${u(v(p,2))}"`:""}
                  aria-label="${d!=null?`\u6C34\u4F4D\u91CF\u7A0B\uFF1A0\u2013${u(v(d,2))} m`:"\u6C34\u4F4D\u91CF\u7A0B"}"
                  ${g!==null&&b!==null?"data-both-markers":""}
                  style="--level:${y}%;${g!==null?`--low-mark:${g}%;`:""}${b!==null?`--high-mark:${b}%;`:""}">
                  <span class="vclip"><span class="water${p!==null&&c&&p>=h?" full":""}${p!==null&&c&&p<l?" alert":""}${x?" running":""}" data-slot="water" style="height:${y}%">
                    <span class="bub b1"></span><span class="bub b2"></span>
                    <span class="ripple"><span class="vortex"></span><span class="sr"></span><span class="sr s2"></span></span>
                  </span></span>
                  <span class="sheen"></span><span class="stream"></span><span class="rim"></span>
                  ${this._markerHtml("low",g,`\u4F4E\u88DC\u6C34 ${l!=null?v(l,2):"?"} m`)}
                  ${this._markerHtml("high",b,`\u9AD8\u88DC\u6C34 ${h!=null?v(h,2):"?"} m`)}
                </span>
              </div>
              <div class="th-read">
                <div class="th-valrow"><span class="valdir${this._lastDir.level?` show-${this._lastDir.level}`:""}" data-vk="level" aria-hidden="true"><i class="up">\u25B2</i><i class="down">\u25BC</i></span><span class="value" data-val="level">${p===null?"\u2014":u(v(p,S.level))}</span><small> m</small></div>
                ${ne?`<span class="relation" data-slot="relation" data-tone="${u(_.tone)}">${u(_.text)}</span>`:""}
              </div>
              ${ae}
            </div>
          </div>
          ${ie}
        </div>
      </div>`,this._displayed={},this._panelCache={}}_levelPillHtml(e,a,t){return e.level_sensor?t===null?'<span class="pill wait" data-slot="level-pill">\u7121\u8B80\u503C</span>':a.levelLow?'<span class="pill high" data-slot="level-pill">\u904E\u4F4E</span>':a.levelHigh?'<span class="pill high" data-slot="level-pill">\u904E\u9AD8</span>':'<span class="pill good" data-slot="level-pill">\u6B63\u5E38</span>':'<span class="pill" data-slot="level-pill">\u672A\u7D81\u5B9A</span>'}_markerHtml(e,a,t){if(a===null)return"";let n=t.endsWith(" m")?t.slice(0,-2):t;return`
        <span class="vessel-marker ${e}" aria-hidden="true"></span>
        <span class="marker-connector ${e}" aria-hidden="true"></span>
        <span class="marker-label ${e}" aria-hidden="true" data-value-length="6" title="${u(t)}">${u(n)}</span>`}_subcardHtml(e,a,t){return e.type==="metric"?this._metricHtml(e,a,t.metrics[a]):e.type==="switch"?this._switchHtml(e,a,t.switches[a]):e.type==="health"?this._healthHtml(e,a,t.health):e.type==="engine"?this._engineHtml(e,a,t):""}_metricHtml(e,a,t){let n=e.label||D[e.metric]||e.metric,s=S[e.metric]!=null?S[e.metric]:2,r=t.low!=null&&t.high!=null?j(t.low,t.high):null,d=r&&t.value!==null?M(r,t.value):50,p=r?`left:${M(r,r.lo)}%;width:${Math.max(0,M(r,r.hi)-M(r,r.lo))}%`:"left:0;width:0",l=t.low!=null?u(v(t.low,e.metric==="temp"?0:1)):"\u2013",h=t.high!=null?u(v(t.high,e.metric==="temp"?0:1)):"\u2013",c=t.low!=null||t.high!=null?t.lowSrc==="entity"||t.highSrc==="entity"?"\u9580\u6ABB\uFF1A\u5BE6\u9AD4":"\u9580\u6ABB\uFF1A\u5B57\u9762":"";return`
      <div class="mpanel${t.state==="unbound"?" unbound":""}${t.alarm?" alarm":""}" data-m="${u(e.metric)}" data-sc="${a}" title="${u(n)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${we[e.metric]||""}</span>
          <span class="mp-name">${u(n)}${t.state==="unbound"?'<span class="unbound-tag">\u672A\u7D81\u5B9A</span>':""}</span>
          ${this._statePillHtml(t.state)}
        </div>
        <div class="mp-valrow">
          <span class="valdir${this._lastDir["m"+a]?` show-${this._lastDir["m"+a]}`:""}" data-vk="m${a}" aria-hidden="true"><i class="up">\u25B2</i><i class="down">\u25BC</i></span>
          <span class="mp-val" data-val="m${a}">${t.state==="unbound"||t.value===null?"\u2014":u(v(t.value,s))}</span>
          <span class="mp-unit">${u(t.unit)}</span>
        </div>
        <div class="rbar">
          <div class="rbar-track">
            <div class="rbar-band" style="${p}"></div>
            <div class="rbar-mark" style="left:${d}%;${t.value===null||t.state==="unbound"?"opacity:.35":""}"></div>
            <span class="rbar-flash" aria-hidden="true"></span>
          </div>
          <div class="rbar-ends"><span>${l}</span><span></span><span>${h}</span></div>
          ${c?`<div class="rbar-src">${u(c)}</div>`:""}
        </div>
      </div>`}_statePillHtml(e){return e==="ok"?'<span class="pill good mp-state">\u6B63\u5E38</span>':e==="high"?'<span class="pill high mp-state">\u904E\u9AD8</span>':e==="low"?'<span class="pill lowv mp-state">\u904E\u4F4E</span>':e==="unavailable"?'<span class="pill wait mp-state">\u7121\u8B80\u503C</span>':'<span class="pill mp-state">\u672A\u7D81\u5B9A</span>'}_switchHtml(e,a,t){let n=!!(t&&t.on),s=!!(t&&t.exists),o=s?n?"\u958B\u555F":"\u95DC\u9589":"\u7121\u5BE6\u9AD4",r=t&&t.label||e.label||e.entity;return`
      <div class="mpanel${n?" rt-on":""}" data-m="switch" data-sc="${a}" title="${u(r)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${be}</span>
          <span class="mp-name">${u(r)}</span>
          <span class="pill mp-state">\u624B\u52D5</span>
        </div>
        <div class="mp-valrow rt-row">
          <span class="mp-val rt-state" data-slot="sw-state-${a}">${u(o)}</span>
          <button class="mode-switch rt-toggle" type="button" role="switch" data-act="sw" data-entity="${u(e.entity)}" data-sc="${a}"
            aria-checked="${n}" aria-label="${u(r)}"${s?"":" disabled"}>
            <span class="switch-track rt-track" aria-hidden="true"></span>
          </button>
        </div>
        <div class="rt-entity">${u(e.entity)}</div>
      </div>`}_healthHtml(e,a,t){let n=t||{level:"noread",reasons:["\u5C1A\u672A\u8A08\u7B97"]},s=A[n.level]||A.noread;return`
      <div class="mpanel" data-m="health" data-sc="${a}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${ve}</span>
          <span class="mp-name">\u6876\u5065\u5EB7\u72C0\u614B</span>
        </div>
        <div class="mp-valrow"><span class="h-level ${s.cls}" data-slot="health-level-${a}">${u(s.text)}</span></div>
        <ul class="h-reasons" data-slot="health-reasons-${a}">${this._healthReasonsHtml(n)}</ul>
      </div>`}_healthReasonsHtml(e){return(e.reasons||[]).slice(0,6).map(a=>`<li class="${e.level==="warning"&&/警戒|過低|過高/.test(a)?"warn":""}">${u(a)}</li>`).join("")}_engineHtml(e,a,t){let n=this._engineBodyHtml(e,t);return`
      <div class="mpanel" data-m="engine" data-sc="${a}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${xe}</span>
          <span class="mp-name">\u898F\u5247\u5F15\u64CE\u72C0\u614B</span>
          <span class="pill mp-state" data-slot="engine-pill-${a}">${u(this._enginePill(e,t))}</span>
        </div>
        <div data-slot="engine-body-${a}">${n}</div>
      </div>`}_engineMatch(e,a){if(!this._hass||!this._hass.states)return null;let t=Date.now();(!this._engineCache||t-this._engineAt>2e3)&&(this._engineCache=Q(this._hass),this._engineAt=t);let{config:n}=a;return Z(this._engineCache,J(n),e.group?{group:e.group}:{})}_enginePill(e,a){let t=this._engineMatch(e,a);return!t||!t.rows.length?"\u7121\u5F15\u64CE":t.actuationEnabled===!0?"D5 \u958B":t.actuationEnabled===!1?"D5 \u95DC":"\u552F\u8B80"}_engineBodyHtml(e,a){let t=this._engineMatch(e,a);if(!t||!t.rows.length)return`<div class="eempty">\u672A\u5075\u6E2C\u5230\u8207\u672C\u6876\u76F8\u95DC\u7684\u898F\u5247\u5F15\u64CE\u611F\u6E2C\u5668\u3002</div>
        <div class="enote">\u552F\u8B80\u6307\u7D0B\u6BD4\u5C0D \xB7 \u5F15\u64CE\u611F\u6E2C\u5668\u7D04 30 \u79D2\u66F4\u65B0 \xB7 \u547D\u4E2D\u8A18\u9304\u975E\u4E8B\u5BE6\u6EAF\u6E90</div>`;let n=t.rows.slice(0,8).map(o=>{if(o.kind==="fault")return`<div class="erow fault"><span class="ek">\u6545\u969C</span><span class="en">${u(o.text)}</span></div>`;if(o.kind==="group"){let r=o.autoMaster===void 0?"":o.autoMaster?" \xB7 \u81EA\u52D5":" \xB7 \u624B\u52D5";return`<div class="erow"><span class="ek">${u(V.group)}</span><span class="en">${u(o.name)}</span><span class="ev">${u(o.state)}${u(r)}${o.locked?" \xB7 \u9396\u5B9A":""}</span></div>`}if(o.kind==="rule"){let r=o.state==="match"?"\u547D\u4E2D":o.state==="no_match"?"\u672A\u547D\u4E2D":"\u505C\u7528",d=o.lastFired?` \xB7 ${u(U(o.lastFired))}`:"",p=o.firedCount?` \xB7 \xD7${u(String(o.firedCount))}`:"";return`<div class="erow"><span class="ek">${u(V.rule)}</span><span class="en" title="${u(o.groupName||"")}">${u(o.name)}</span><span class="ev">${u(r)}${d}${p}</span></div>`}if(o.kind==="demand"){let r=o.armed?o.gated?"\u6B66\u88DD\xB7\u51CD\u7D50":"\u6B66\u88DD":"\u672A\u6B66\u88DD";return`<div class="erow"><span class="ek">${u(V.demand)}</span><span class="en">${u(o.name)}</span><span class="ev">${u(r)} \xB7 ${u(o.state==="on"?"\u8F38\u51FA\u958B":"\u8F38\u51FA\u95DC")}</span></div>`}return""}).join(""),s=t.rows.length>8?`<div class="eempty">\u2026\u53E6\u6709 ${t.rows.length-8} \u7B46\uFF08\u5B8C\u6574\u7D00\u9304\u8ACB\u7528\u898F\u5247\u5F15\u64CE\u7BA1\u7406\u5361\uFF09</div>`:"";return`<div class="erows">${n}</div>${s}
      <div class="enote">\u552F\u8B80 \xB7 \u547D\u4E2D\u8A18\u9304\uFF08\u975E\u4E8B\u5BE6\u6EAF\u6E90\uFF09\xB7 \u5F15\u64CE\u611F\u6E2C\u5668\u7D04 30 \u79D2\u66F4\u65B0</div>`}_updateLive(){let e=this._root;if(!e||!this._config)return;let a=O(this._config,this._hass),{tank:t,subcards:n}=a.config,s=a.tank,o=t.scale_max,r=s.level,d=s.bandLow,p=s.bandHigh,l=d!=null&&p!=null,h=s.levelLow||s.levelHigh,y=n.some((f,w)=>f.type==="switch"&&a.switches[w]&&a.switches[w].on)&&!s.levelLow,g=e.querySelector('[data-slot="vessel"]'),b=e.querySelector('[data-slot="water"]');if(g&&b){let f=r!==null&&o?Math.max(0,Math.min(100,r/o*100)):0;g.style.setProperty("--level",`${f}%`),b.style.height=`${f}%`,r!==null?g.setAttribute("aria-valuenow",v(r,2)):g.removeAttribute("aria-valuenow"),b.classList.toggle("full",r!==null&&l&&r>=p),b.classList.toggle("alert",r!==null&&l&&r<d),b.classList.toggle("running",y),g.classList.toggle("alert",h),g.classList.toggle("running",y),g.classList.toggle("dry",r!==null&&r<=.01);let w=e.querySelector('[data-slot="hero"]');w&&(w.classList.toggle("alarm",h),w.classList.toggle("refilling",y))}let _=e.querySelector('[data-slot="relation"]');if(_){let f=I(s.relation);_.textContent=f.text,_.dataset.tone=f.tone}let m=e.querySelector('[data-slot="level-pill"]');if(m){let f=this._levelPillHtml(t,s,r);m.outerHTML!==f&&(m.outerHTML=f)}let E=e.querySelector('[data-slot="anom"]');if(E){let f=a.pills.map(w=>`<span class="pill ${u(w.cls)}">${u(w.text)}</span>`).join("");E.innerHTML!==f&&(E.innerHTML=f)}let x=e.querySelector('[data-val="level"]');if(x){let f=this._displayed.level;r==null?(x.textContent="\u2014",this._displayed.level=null,this._applyValDir(e,"level",!0)):f!=null&&Math.abs(f-r)>1e-9?(ee(x,f,r,S.level),this._displayed.level=r,this._lastDir.level=r>f?"up":"down",this._applyValDir(e,"level")):f==null&&(x.textContent=v(r,S.level),this._displayed.level=r,this._applyValDir(e,"level"))}for(let f=0;f<n.length;f+=1){let w=n[f];w.type==="metric"?this._updateMetric(e,w,f,a.metrics[f]):w.type==="switch"?this._updateSwitch(e,w,f,a.switches[f]):w.type==="health"?this._updateHealth(e,f,a.health):w.type==="engine"&&this._updateEngine(e,w,f,a)}}_updateMetric(e,a,t,n){let s=e.querySelector(`.mpanel[data-sc="${t}"][data-m="${a.metric}"]`);if(!s)return;let o=S[a.metric]!=null?S[a.metric]:2,r="m"+t;s.classList.toggle("alarm",!!n.alarm);let d=s.querySelector(".mp-state");if(d){let c=this._statePillHtml(n.state);d.outerHTML!==c&&(d.outerHTML=c)}let p=s.querySelector(`[data-val="${r}"]`),l=this._displayed[r],h=!1;if(n.value===null||n.value===void 0){p&&(p.textContent="\u2014"),this._displayed[r]=null;let c=s.querySelector(".rbar-flash.run-inc, .rbar-flash.run-dec");c&&c.classList.remove("run-inc","run-dec"),this._applyValDir(e,r,!0)}else l==null?(p&&(p.textContent=v(n.value,o)),this._displayed[r]=n.value,this._applyValDir(e,r)):Math.abs(l-n.value)>1e-9&&(p&&ee(p,l,n.value,o),this._displayed[r]=n.value,this._lastDir[r]=n.value>l?"up":"down",this._applyValDir(e,r),h=!0);if(n.low!=null&&n.high!=null){let c=j(n.low,n.high),y=s.querySelector(".rbar-mark");if(y&&n.value!==null){let g=`${M(c,n.value)}%`;y.style.left=g,y.style.opacity="1",h&&this._fireMetricPulse(s,c,n.value,n.value>l)}}}_fireMetricPulse(e,a,t,n){let s=M(a,t),o=e.querySelector(".rbar-flash");o&&(o.style.setProperty("--from",(s/100).toFixed(3)),o.style.setProperty("--to",(s/100).toFixed(3)),o.classList.remove("run-inc","run-dec"),o.offsetWidth,o.classList.add(n?"run-inc":"run-dec"))}_applyValDir(e,a,t){let n=e.querySelector(`.valdir[data-vk="${a}"]`);n&&(n.className="valdir"+(!t&&this._lastDir[a]?` show-${this._lastDir[a]}`:""))}_updateSwitch(e,a,t,n){let s=e.querySelector(`[data-act="sw"][data-sc="${t}"]`),o=e.querySelector(`[data-slot="sw-state-${t}"]`),r=e.querySelector(`.mpanel[data-sc="${t}"][data-m="switch"]`);if(!s)return;let d=!!(n&&n.exists),p=!!(n&&n.on);s.disabled=!d,s.setAttribute("aria-checked",String(p)),o&&(o.textContent=d?p?"\u958B\u555F":"\u95DC\u9589":"\u7121\u5BE6\u9AD4"),r&&r.classList.toggle("rt-on",p)}_updateHealth(e,a,t){let n=t||{level:"noread",reasons:[]},s=A[n.level]||A.noread,o=e.querySelector(`[data-slot="health-level-${a}"]`);o&&(o.textContent=s.text,o.className=`h-level ${s.cls}`);let r=e.querySelector(`[data-slot="health-reasons-${a}"]`);if(r){let d=this._healthReasonsHtml(n);r.innerHTML!==d&&(r.innerHTML=d)}}_updateEngine(e,a,t,n){let s=e.querySelector(`[data-slot="engine-pill-${t}"]`);if(s){let r=this._enginePill(a,n);s.textContent!==r&&(s.textContent=r)}let o=e.querySelector(`[data-slot="engine-body-${t}"]`);if(o){let r=this._engineBodyHtml(a,n);this._panelCache["engine-"+t]!==r&&(this._panelCache["engine-"+t]=r,o.innerHTML=r)}}_onClick(e){let a=e.target.closest("[data-act='sw']");if(!a||a.disabled)return;let t=a.dataset.entity;if(!t||!this._hass||!this._hass.states)return;let n=this._hass.states[t];if(!n)return;let s=n.state==="on",o=a.dataset.sc,r=this._root.querySelector(`[data-slot="sw-state-${o}"]`);a.disabled=!0,r&&(r.textContent="\u5207\u63DB\u4E2D\u2026");let d=()=>{a.disabled=!1};try{let p=this._hass.callService("switch",s?"turn_off":"turn_on",{entity_id:t});p&&typeof p.then=="function"&&p.then(d,d)}catch{d()}setTimeout(d,3e3)}};var T=class extends HTMLElement{setConfig(e){this._config=e,this._render()}set hass(e){this._hass=e}_render(){this._rendered||(this._rendered=!0,this.innerHTML=`
      <div style="padding:14px;font:13px/1.6 system-ui,'Microsoft JhengHei',sans-serif;color:var(--primary-text-color,#202735)">
        <p style="margin:0 0 8px;font-weight:700">\u8996\u89BA\u7DE8\u8F2F\u5668\u958B\u767C\u4E2D\uFF08M2\uFF09</p>
        <p style="margin:0;color:var(--secondary-text-color,#5F6E82)">
          \u672C\u5361\u70BA\u7D14\u986F\u793A\u5361\uFF0C\u6240\u6709\u8A2D\u5B9A\u5B58\u5728 Lovelace YAML\uFF08\u7121\u5F8C\u7AEF\u3001\u7121 WebSocket\uFF09\u3002
          \u6B04\u4F4D\u7D50\u69CB\u8207\u7BC4\u4F8B\u8ACB\u898B repo \u5167 docs/PLAN.zh-hant.md \xA73\u3002
        </p>
      </div>`)}};var B="uninus-nutrient-tank-card",te=`${B}-editor`;customElements.get(B)||customElements.define(B,F);customElements.get(te)||customElements.define(te,T);window.customCards=window.customCards||[];window.customCards.push({type:B,name:"UNiNUS Nutrient Tank",description:"\u990A\u6DB2\u6876\u986F\u793A\u5361\uFF1A\u6DB2\u4F4D\u52D5\u756B\u3001\u6C34\u8CEA\u8CC7\u8A0A\u3001\u958B\u95DC\u624B\u52D5\u5207\u63DB\u3001\u6876\u5065\u5EB7\u8207\u5F15\u64CE\u72C0\u614B\uFF08\u7D14\u986F\u793A\uFF0C\u4E0D\u542B\u63A7\u5236\u908F\u8F2F\uFF09"});
