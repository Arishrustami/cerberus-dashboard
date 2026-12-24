// All readings, connections, labels and events are invented for this browser tab.
const startTime=Date.now();
const iso=ms=>new Date(ms).toISOString();
const units=["Transit","Display A","Beacon A","Studio A","Display B","Beacon B","","Sensor A",
  "Studio B","Screen A","Monitor","","","Desk A","Desk B","Beacon C","Screen B","",
  "Sensor B","","Display C","Relay","","Core"];
const loads=[0,8.5,6.2,0,9.6,7.3,0,3.4,0,5.5,0,0,0,0,0,7.6,4.7,0,3.1,0,8.9,0,0,0];
const ports=units.map((label,i)=>({
  n:i+1,label,locked:i===0||i===23,load:loads[i],mode:"auto",enabled:true,
  speed:i%4===1?100:1000
}));
const lab={ports,updated:0,poe:{available_w:240},ups:{status:"OL",battery:98,runtime:3120},ups2:{status:"OL",battery:95,runtime:4320}};
const traffic=[22,30,26,42,39,35,21,32,55,53,36,48,63,45,38,27,25,29,45,34,31,37,52,44];
const sampleData={
  snapshots:{
    endpoints:{devices:["Relay A","Sensor A","Studio A","Station A","Beacon B","Display B","Relay B","Station B"].map((name,i)=>({
      name,os:["Gateway","Embedded","Linux","Desktop"][i%4],status:i===6?"disconnected":"active"}))},
    "network-telemetry":{baseline_status:"normal"},
    "wazuh-alerts":{alerts_24h:2540,severity:{critical:0,high:1,medium:122,low:2417},reporting_agents:7,
      recent_alerts:Array.from({length:8},(_,i)=>({timestamp:iso(startTime-22000-i*73000),agent_id:`Demo ${i%6+1}`,rule_id:`Test ${i+1}`,level:[12,7,4,3,5,7,3,4][i],severity:i===0?"high":i%4===1?"medium":"low"}))}
  },
  station:{lab,issues:[],host:{cpu:24,memory:42,disk:31,temperature:47,uptime:220320,swap:4},
    history:traffic.map((mbps,i)=>({at:iso(startTime-(24-i)*10000),mbps})),
    status:{endpoints:"current","network-telemetry":"current","wazuh-alerts":"current"}},
  metrics:{},monitors:{enabled:0},alerts:{open:2,items:[]}
};
function computePower(){
  for(const p of ports){
    const on=p.load>0&&p.mode==="auto"&&p.enabled;
    p.status=!p.enabled?"disabled":!p.label||(p.load&&!on)?"notconnect":"connected";
    p.poe=on?"on":"off";
    p.measured=on?p.load:0;
    p.rx_mbps=p.status==="connected"?((p.n*17)%33)/2:0;
    p.tx_mbps=p.status==="connected"?((p.n*13)%29)/3:0;
  }
  lab.poe.used_w=ports.filter(p=>p.poe==="on").length*15;
  const outage=lab.ups.status==="OB";
  const items=[
    {severity:"high",title:"Demo sign-in policy threshold reached",status:"open"},
    {severity:"medium",title:"Relay B stopped reporting",status:"open"},
    {severity:"low",title:"Scheduled test completed",status:"resolved"}
  ];
  if(outage)items.unshift({severity:"high",title:"UPS 1 switched to battery",status:"open"});
  sampleData.alerts={items,open:outage?3:2};
}
function advance(){
  const now=Date.now(),stamp=iso(now);
  lab.updated=Math.floor(now/1000);
  const {station,snapshots}=sampleData;
  station.checkedAt=stamp;
  for(const reading of Object.values(snapshots))reading.observed_at=stamp;
  const mbps=+(28+Math.random()*33).toFixed(2);
  station.history.shift();
  station.history.push({at:stamp,mbps});
  Object.assign(snapshots["network-telemetry"],{sample_mbps:mbps,packets:Math.round(mbps*1250)});
  station.host.cpu=Math.round(12+Math.random()*30);
  computePower();
}
advance();
function manage(d,p){
  const close=button("Close",()=>control.close());
  const change=(text,fn)=>button(text,()=>{
    fn();
    computePower();
    draw();
    manage(d,p);
  });
  clear(control).append(el("h2",{text:`P${p.n} · ${p.label||"Unassigned"}`}),
    el("p",{text:`Simulation only · ${link(p)} · ${watts(p)}`}),
    el("p",{text:p.locked?"Protected connection. Try a powered port such as Display A.":"This changes the fictional switch in this tab. Reload to reset the demo."}));
  if(!p.locked){
    if(p.load&&p.enabled)control.append(change(p.mode==="auto"?"Simulate PoE off":"Restore simulated PoE",()=>{p.mode=p.mode==="auto"?"never":"auto";}));
    control.append(change(p.enabled?"Simulate port shutdown":"Enable simulated port",()=>{p.enabled=!p.enabled;}));
  }
  control.append(close);
  if(!control.open)control.showModal();
  close.focus();
}
