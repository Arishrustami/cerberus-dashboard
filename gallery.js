const views=[
  ["switch","Lab-Switch","Compare measured power with the switch’s reserved budget."],
  ["overview","Overview","Check feed freshness, endpoint coverage and open alerts."],
  ["traffic","Network traffic","Follow a running series of simulated traffic samples."],
  ["ports","Port detail","Read link speeds, power draw and traffic by port."],
  ["alerts","Alert queue","Review simulated incidents by severity and status."]
];
const choices=document.querySelector("#choices");
for(const [id,name,description] of views){
  const button=document.createElement("button");
  button.textContent=name;
  button.setAttribute("aria-pressed",String(id==="switch"));
  button.onclick=()=>{
    for(const other of choices.children)other.setAttribute("aria-pressed",String(other===button));
    const image=document.querySelector("#shot");
    document.querySelector("#full").href=image.src=`docs/${id}.webp`;
    image.alt=`${name} screen with fictional readings. ${description}`;
    document.querySelector("#caption").textContent=`${name} · ${description}`;
  };
  choices.append(button);
}
