"use strict";
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
    else if (key === "value") node.value = value;
    else if (key === "checked" || key === "disabled" || key === "hidden" || key === "selected" || key === "required") node[key] = Boolean(value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

function timeAgo(value) {
  if (!value) return "never";
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return "never";
  const seconds = Math.max(0, Math.round(diff / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function fmt(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "--";
  return Number(value).toLocaleString("en-US");
}

const seconds = 12;
let data, pages=[], index=0, left=seconds, paused=false;
const clock=el("time"), banner=el("div",{class:"tour-alert",role:"status"});
const nav=el("div",{class:"tour-nav"}), body=el("div",{class:"tour-body"});
const title=el("h2",{id:"tour-title"}), subtitle=el("div",{class:"tour-note"});
const progress=el("progress",{max:seconds,value:seconds,"aria-label":"Time until next view"});
const button=(text,onclick)=>el("button",{type:"button",text,onclick});
const pause=button("Pause",()=>{paused=!paused;pause.textContent=paused?"Resume":"Pause";});
const position=el("span");
const dialog=el("dialog",{id:"tour","aria-labelledby":"tour-title"},
  el("aside",{},el("div",{class:"brand-name",text:"CERBERUS"}),el("small",{text:"DEFENSE GRID  /  DEMO"}),
    nav,el("img",{src:"assets/images/guardian.webp",alt:""})),
  el("div",{class:"tour-main"},
    el("div",{class:"tour-head"},el("div",{},title,subtitle),clock),
    banner,body,
    el("div",{class:"tour-controls"},position,progress,button("‹ Previous",()=>step(-1)),pause,
      button("Next ›",()=>step(1)),button("Exit",()=>dialog.close()))));
document.body.append(dialog);
const control=el("dialog",{id:"port-control","aria-label":"Lab-Switch port controls"});
document.body.append(control);
control.addEventListener("keydown",e=>e.stopPropagation());
control.addEventListener("close",()=>clear(control));
const watts=p=>p.mode==="never"?"PoE disabled":p.poe==="on"?p.measured==null?"Power unknown":`${p.measured.toFixed(1)} W`:p.poe==="off"?"No draw":p.poe;
const link=p=>p.status==="connected"?`${p.speed} Mb/s`:p.status==="notconnect"?"Down":p.status;
function switchGrid(d) {
  const powered=d.ports.filter(p=>p.poe==="on");
  const sum=powered.every(p=>p.measured!=null)?`${powered.reduce((v,p)=>v+p.measured,0).toFixed(1)} W measured`:"Draw unavailable";
  const ups=(u,i)=>`UPS ${i+1} · ${u.status.includes("OB")?"Battery":u.status.includes("OL")?"Online":u.status} · ${u.battery??"—"}% · ${u.runtime==null?"—":Math.round(u.runtime/60)} min`;
  return el("div",{class:"switch-board"},
    el("div",{class:"switch-summary"},cell(sum),...[d.ups,d.ups2].map((u,i)=>cell(ups(u,i),u.status.includes("OB")?"warn":""))),
    el("div",{class:"switch-grid"},d.ports.map(p=>{
      const b=button("",()=>manage(d,p));
      b.append(cell(`P${p.n} · ${p.locked?"Protected":link(p)}`,p.status==="connected"?"good":p.status==="notconnect"?"":"warn"),
        cell(p.label||"Unassigned"),cell(watts(p),p.poe==="on"?"good":p.mode==="never"?"warn":""));
      return b;
    })));
}
const cell=(text,tone="")=>el("span",{text:String(text??"—"),class:tone});
const tone=s=>({active:"good",current:"good",normal:"good",critical:"bad",high:"bad",medium:"warn",warning:"warn",disconnected:"warn",stale:"bad",missing:"bad",invalid:"bad"}[s]||"");
const stat=(label,value,detail="",color="")=>el("div",{class:"tour-stat"},cell(label),cell(value,color),cell(detail));
const cards=(...items)=>el("div",{class:"tour-cards"},items);
const date=t=>new Date(t).toLocaleTimeString("en-GB");
const age=d=>d?.observed_at?`${date(d.observed_at)} · ${timeAgo(d.observed_at)}`:"No current sample";
function table(labels,rows) {
  return el("table",{},el("thead",{},el("tr",{},labels.map(text=>el("th",{text})))),
    el("tbody",{},rows.map(row=>el("tr",{},row.map(value=>el("td",{},value))))));
}
function build() {
  const {snapshots:s,station:h,alerts:a}=data;
  const w=s["wazuh-alerts"], n=s["network-telemetry"], devices=s.endpoints?.devices??[], host=h.host;
  const list=[];
  const add=(name,note,draw)=>list.push({name,note,draw});
  const rows=compact.matches?6:Math.max(3, Math.min(8,Math.floor((innerHeight-260)/55)));
  function paginate(name,note,items,draw) {
    for(let i=0;i<items.length;i+=rows) {
      const group=items.slice(i,i+rows);
      add(name,`${note}  ·  ${i+1}–${i+group.length} of ${items.length}`,()=>draw(group));
    }
  }
  const active=devices.filter(d=>d.status==="active").length;
  const recent=Object.values(h.status).filter(x=>x==="current").length;
  add("Overview","Security operations  /  simulation",()=>cards(
    stat("Snapshot feeds",`${recent+Number(Boolean(h.lab))} / 4`,"Current",recent===3&&h.lab?"good":"bad"),
    stat("Reporting endpoints",s.endpoints?`${active} / ${devices.length}`:"—","Agent status"),
    stat("Wazuh alerts",fmt(w?.alerts_24h),"Rolling 24 hours"),
    stat("High + critical",w?fmt(w.severity.high+w.severity.critical):"—","Wazuh · 24 hours",w?.severity.high||w?.severity.critical?"bad":""),
    stat("Traffic",n?`${n.sample_mbps.toFixed(2)} Mbps`:"—","Latest 10-second sample"),
    stat("Open alerts",a.open,"Cerberus queue",a.open?"warn":"")));
  if(w) add("Wazuh severity",`Rolling 24 hours  /  ${age(w)}`,()=>cards(
    ...["critical","high","medium","low"].map(k=>stat(k,fmt(w.severity[k]),w.alerts_24h?`${(100*w.severity[k]/w.alerts_24h).toFixed(2)}% of total`:"No alerts",w.severity[k]?tone(k):"")),
    stat("Reporting agents",w.reporting_agents,"Wazuh source"),stat("Total alerts",fmt(w.alerts_24h),`${w.invalid_records??0} invalid records`)));
  paginate("Endpoints",age(s.endpoints),devices,group=>table(["Endpoint","Platform","Agent status"],
    group.map(d=>[d.name,d.os,cell(d.status.toUpperCase(),tone(d.status))])));
  const d=h.lab;
  if(d){
    add("Lab-Switch",`${date(d.updated*1000)} · ${d.poe.used_w} / ${d.poe.available_w} W allocated · Select a port for controls`,()=>switchGrid(d));
    paginate("Port detail",`Lab-Switch · ${date(d.updated*1000)} · Traffic in Mbps`,d.ports,group=>table(["Port","Label","Link","PoE draw","Rx","Tx"],
      group.map(p=>[p.n,p.label||"—",link(p),watts(p),p.rx_mbps?.toFixed(2)??"—",p.tx_mbps?.toFixed(2)??"—"])));
  } else add("Lab-Switch","Controls locked",()=>cell("Fresh switch readings unavailable. Check the Hermes collector and wired connection.","warn"));
  if(n) add("Network traffic",`Test network  /  ${age(n)}`,()=>el("div",{class:"tour-network"},
    cards(stat("Throughput",`${n.sample_mbps.toFixed(2)} Mbps`,"10-second sample"),stat("Packets",fmt(n.packets),"Captured in sample"),
      stat("Baseline",n.baseline_status.toUpperCase(),"Traffic analysis",tone(n.baseline_status))),
    el("div",{class:"tour-history"},cell(`Recent samples · Mbps  /  ${date(h.history[0]?.at)} – ${date(h.history.at(-1)?.at)}`),
      el("div",{},h.history.map(x=>el("div",{},cell(x.mbps.toFixed(1)),el("meter",{min:0,max:Math.max(1,...h.history.map(y=>y.mbps)),value:x.mbps,"aria-label":date(x.at)})))))));
  if(host) {
    const pct=v=>v==null?"—":`${v}%`;
    add("Laptop health",`Cerberus  /  ${date(h.checkedAt)}`,()=>cards(
      stat("CPU",pct(host.cpu),"Average utilization"),
      stat("Temperature",host.temperature==null?"—":`${host.temperature} °C`,"CPU package",host.temperature>=90?"bad":""),
      stat("Memory",pct(host.memory),"RAM in use",host.memory>=95?"bad":""),stat("Swap",pct(host.swap),"Allocated swap",host.swap>=95?"warn":""),
      stat("Storage",pct(host.disk),"Home filesystem",host.disk>=95?"bad":""),
      stat("Uptime",`${Math.floor(host.uptime/3600)}h ${Math.floor(host.uptime%3600/60)}m`,"Since boot")));
  }
  add("Coverage","Feed freshness and monitoring limits",()=>table(["Source","Status","Last sample"],
    [["Wazuh alerts","wazuh-alerts"],["Network traffic","network-telemetry"],["Endpoints","endpoints"]].map(([label,k])=>
      [label,cell(h.status[k],tone(h.status[k])),age(s[k])]).concat([
      ["Lab-Switch & UPS",d?"Current":"Unavailable",d?date(d.updated*1000):"—"],
      ["Laptop sensors",host?"Simulated":"Unavailable",date(h.checkedAt)],
      ["Hermes host & cameras",Object.keys(data.metrics).some(k=>k.startsWith("hermes_"))?"See System Health":"No readings","—"],
      ["External probes",`${data.monitors.enabled??0} enabled`,"Simulation"],
      ["Alert delivery","Demo queue","No webhook"]])) );
  paginate("Alert queue","Latest Cerberus items",a.items,group=>table(["Severity","Alert","Status"],
    group.map(x=>[cell(x.severity,tone(x.severity)),x.title,x.status])));
  paginate("Recent Wazuh","Latest reported alerts · sample events",w?.recent_alerts??[],group=>table(["Time","Agent ID","Rule","Level","Severity"],
    group.map(x=>[date(x.timestamp),x.agent_id,x.rule_id,x.level,cell(x.severity.toUpperCase(),tone(x.severity))])));
  return list;
}

const compact=matchMedia("(max-width:1050px), (max-height:650px)");
const picker=el("select",{"aria-label":"Choose dashboard section",onchange:()=>{index=Number(picker.value);step(0);}});
banner.before(picker);
const outage=button("Simulate outage",()=>{
  lab.ups.status=lab.ups.status==="OL"?"OB":"OL";
  outage.textContent=lab.ups.status==="OB"?"Restore utility":"Simulate outage";
  computePower();
  index=pages.findIndex(p=>p.name==="Lab-Switch");
  step(0);
});
progress.after(outage);
function status(){
  clock.textContent=date(Date.now());
  progress.value=left;
  const battery=lab.ups.status==="OB";
  banner.className="tour-alert "+(battery?"warn":"good");
  banner.textContent=`SIMULATION  /  ${battery?"UPS 1 on battery":"Utility power"}  ·  ${data.alerts.open} open alerts  ·  Fictional data`;
}
function draw() {
  if(!dialog.open || !data) return;
  pages=build();
  index%=pages.length;
  const page=pages[index];
  title.textContent=page.name;
  subtitle.textContent=page.note;
  position.textContent=`${index+1} / ${pages.length}`;
  const signature=pages.map(p=>p.name).join("/");
  if(nav.dataset.signature!==signature){
  nav.dataset.signature=signature;
  clear(nav);
  clear(picker);
  for(const name of new Set(pages.map(p=>p.name))) {
    const b=button(name,()=>{index=pages.findIndex(p=>p.name===name);step(0);});
    picker.append(el("option",{text:name,value:pages.findIndex(p=>p.name===name)}));
    nav.append(b);
  }
  }
  picker.value=String(pages.findIndex(p=>p.name===page.name));
  for(const b of nav.children){
    if(b.textContent===page.name)b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  }
  clear(body).append(page.draw());
  status();
}
function step(delta) {
  index=(index+delta+pages.length)%pages.length;
  body.scrollTop=0; body.scrollLeft=0;
  left=seconds;
  draw();
}

dialog.addEventListener("close",()=>{location.replace("index.html");});
dialog.addEventListener("keydown",e=>{
  if(e.target===picker||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==="ArrowRight")step(1);
  if(e.key==="ArrowLeft")step(-1);
  if(e.key.toLowerCase()==="p")pause.click();
});
window.addEventListener("resize",draw);
data=sampleData;
dialog.showModal();
if(compact.matches||matchMedia("(prefers-reduced-motion: reduce)").matches)pause.click();
draw();
setInterval(()=>{
  if(document.hidden||control.open||paused)return;
  if(--left<=0)step(1);
  status();
},1000);
setInterval(()=>{
  if(document.hidden||control.open||paused)return;
  advance();
  if(!body.contains(document.activeElement))draw();
},10000);
