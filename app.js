
const DATA_FILE = "data/lichendex_08102026.csv";
const F = {
  id:"ID", name:"Common name", structure:"Structure", inchikey:"InCHl key",
  verifiedNames:"Other names with results", unsupportedNames:"Other name with no results",
  formula:"Chemical formula", mass:"exact mass (Da)",
  kingdom:"Kingdom(ClassyFire)", superclass:"Superclass(ClassyFire)", className:"Class(ClassyFire)",
  subclass:"Subclass(ClassyFire)", parent:"Parent Level 1(ClassyFire)", smiles:"smiles",
  npClass:"class_results(NPClassifier)", npSuperclass:"superclass_results(NPClassifier)",
  npPathway:"pathway_results(NPClassifier)", lotus:"LOTUS link", chembl:"CheMBL link",
  npatlas:"NPAtlas ID", gnps:"GNPS link", npmrd:"NPMRD_id", refs:"References", notes:"Notes"
};

let records=[], filtered=[], currentPage=1, pageSize=50;
const $=id=>document.getElementById(id);
const val=(r,k)=>String(r?.[k]??"").trim();
const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
const category=r=>val(r,F.id).charAt(0).toUpperCase();

function parseCSV(text){
  const rows=[]; let row=[], field="", quote=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quote){
      if(c==='"' && text[i+1]==='"'){field+='"';i++}
      else if(c==='"'){quote=false}
      else field+=c;
    }else{
      if(c==='"') quote=true;
      else if(c===','){row.push(field);field=""}
      else if(c==='\n'){row.push(field);rows.push(row);row=[];field=""}
      else if(c!=='\r') field+=c;
    }
  }
  if(field.length || row.length){row.push(field);rows.push(row)}
  const headers=rows.shift().map(h=>h.trim());
  return rows.map(cells=>{
    const obj={}; headers.forEach((h,i)=>obj[h]=(cells[i]??"").trim()); return obj;
  });
}

function isValidRecord(r){ return /^[MSWQ]\d+$/i.test(val(r,F.id)); }
function isMissingValue(x){
  const s=String(x??"").trim().toLowerCase();
  return s==="" || ["n/a","na","nan","none","null"].includes(s);
}
function has(r,key){return !isMissingValue(val(r,key))}
function exactNumber(r){const n=Number(val(r,F.mass));return Number.isFinite(n)?n:null}
function allText(r){return Object.values(r).join(" ").toLowerCase()}

function addOptions(id,values){
  const sel=$(id), first=sel.options[0];
  sel.innerHTML=""; sel.appendChild(first);
  [...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b)).forEach(x=>{
    const o=document.createElement("option");o.value=x;o.textContent=x;sel.appendChild(o);
  });
}

function stats(){
  const counts={M:0,S:0,W:0,Q:0}; records.forEach(r=>{if(counts[category(r)]!==undefined)counts[category(r)]++});
  $("hero-count").textContent=records.length.toLocaleString();
  $("stat-total").textContent=records.length.toLocaleString();
  $("stat-formula").textContent=records.filter(r=>has(r,F.formula)).length.toLocaleString();
  $("stat-mass").textContent=records.filter(r=>exactNumber(r)!==null).length.toLocaleString();
  $("stat-ref").textContent=records.filter(r=>has(r,F.refs)).length.toLocaleString();
  $("stat-lotus").textContent=records.filter(r=>has(r,F.lotus)).length.toLocaleString();
  $("stat-npmrd").textContent=records.filter(r=>has(r,F.npmrd)).length.toLocaleString();
  ["M","S","W","Q"].forEach(k=>$("count-"+k).textContent=counts[k].toLocaleString()+" records");
}

function resources(r){
  const tags=[];
  if(has(r,F.lotus)) tags.push("LOTUS");
  if(has(r,F.chembl)) tags.push("ChEMBL");
  if(has(r,F.npatlas)) tags.push("NPAtlas");
  if(has(r,F.npmrd)) tags.push("NP-MRD");
  if(has(r,F.gnps)) tags.push("GNPS");
  return tags.length?tags.map(x=>`<span class="resource">${x}</span>`).join(""):"—";
}

function structurePath(r){
  const id=val(r,F.id);
  return id?`assets/structures/${encodeURIComponent(id)}.svg`:"";
}
function structureThumb(r){
  const src=structurePath(r);
  if(!src)return "—";
  const name=val(r,F.name)||val(r,F.id)||"compound";
  return `<div class="structure-thumb"><img src="${src}" alt="2D structure of ${esc(name)}" loading="lazy" onerror="this.parentElement.textContent='—'"></div>`;
}
function structurePreview(r){
  const src=structurePath(r);
  if(!src)return "";
  const name=val(r,F.name)||val(r,F.id)||"compound";
  return `<div class="structure-preview"><img src="${src}" alt="2D chemical structure of ${esc(name)}" onerror="this.parentElement.style.display='none'"></div>`;
}

function applyFilters(){
  const q=$("text-search").value.trim().toLowerCase();
  const cur=$("curation-filter").value, cls=$("class-filter").value, path=$("pathway-filter").value, res=$("resource-filter").value;
  filtered=records.filter(r=>{
    if(q && !allText(r).includes(q)) return false;
    if(cur && category(r)!==cur) return false;
    if(cls && val(r,F.className)!==cls) return false;
    if(path && val(r,F.npPathway)!==path) return false;
    if(res==="lotus"&&!has(r,F.lotus))return false;
    if(res==="chembl"&&!has(r,F.chembl))return false;
    if(res==="npmrd"&&!has(r,F.npmrd))return false;
    return true;
  });
  currentPage=1; renderTable();
}

function renderTable(){
  pageSize=Number($("page-size").value);
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
  currentPage=Math.min(currentPage,pages);
  const start=(currentPage-1)*pageSize, slice=filtered.slice(start,start+pageSize);
  $("result-count").textContent=`${filtered.length.toLocaleString()} of ${records.length.toLocaleString()} records`;
  $("record-rows").innerHTML=slice.length?slice.map((r,i)=>{
    const idx=start+i, id=val(r,F.id), c=category(r);
    return `<tr>
      <td><span class="id ${c}">${esc(id)}</span></td>
      <td><strong>${esc(val(r,F.name)||"—")}</strong></td>
      <td class="structure-cell">${structureThumb(r)}</td>
      <td>${esc(val(r,F.formula)||"—")}</td>
      <td>${esc(val(r,F.mass)||"—")}</td>
      <td>${esc(val(r,F.verifiedNames)||"—")}</td>
      <td>${esc(val(r,F.className)||"—")}</td>
      <td><div class="resources">${resources(r)}</div></td>
      <td><button class="view" data-filter-index="${idx}">View</button></td>
    </tr>`;
  }).join(""):`<tr><td colspan="9">No matching records.</td></tr>`;
  $("page-number").textContent=`Page ${currentPage} of ${pages}`;
  $("prev").disabled=currentPage<=1;$("next").disabled=currentPage>=pages;
  document.querySelectorAll("[data-filter-index]").forEach(b=>b.onclick=()=>openDetail(filtered[Number(b.dataset.filterIndex)]));
}

function row(label,content,raw=false){
  if(content===undefined||content===null||String(content).trim()==="")return "";
  return `<dt>${esc(label)}</dt><dd>${raw?content:esc(content)}</dd>`;
}
function externalLink(url,label){
  if(isMissingValue(url))return "";
  const href=/^https?:\/\//i.test(url)?url:(label==="NPAtlas"?`https://www.npatlas.org/explore/compounds/${encodeURIComponent(url)}`:"");
  return href?`<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`:`<span>${esc(label)}: ${esc(url)}</span>`;
}
function openDetail(r){
  const c=category(r);
  $("detail-badge").className=`badge ${c}`;$("detail-badge").textContent=c;
  $("detail-name").textContent=val(r,F.name)||"Unnamed record";$("detail-id").textContent=val(r,F.id);
  const links=[
    externalLink(val(r,F.lotus),"LOTUS"),
    externalLink(val(r,F.chembl),"ChEMBL"),
    externalLink(val(r,F.npatlas),"NPAtlas")
  ].filter(Boolean).join("");
  $("detail-body").innerHTML=`${structurePreview(r)}<dl class="detail-grid">
    ${row("Verified synonyms",val(r,F.verifiedNames))}
    ${row("Names with no supporting result",val(r,F.unsupportedNames))}
    ${row("Chemical formula",val(r,F.formula))}
    ${row("Exact mass (Da)",val(r,F.mass))}
    ${row("Structure string",val(r,F.structure),false)}
    ${row("SMILES",`<code>${esc(val(r,F.smiles))}</code>`,true)}
    ${row("InChIKey",`<code>${esc(val(r,F.inchikey))}</code>`,true)}
    ${row("ClassyFire kingdom",val(r,F.kingdom))}
    ${row("ClassyFire superclass",val(r,F.superclass))}
    ${row("ClassyFire class",val(r,F.className))}
    ${row("ClassyFire subclass",val(r,F.subclass))}
    ${row("ClassyFire parent",val(r,F.parent))}
    ${row("NPClassifier class",val(r,F.npClass))}
    ${row("NPClassifier superclass",val(r,F.npSuperclass))}
    ${row("NPClassifier pathway",val(r,F.npPathway))}
    ${row("NP-MRD ID",val(r,F.npmrd))}
    ${row("GNPS link",val(r,F.gnps))}
    ${row("External resources",`<div class="external">${links||"—"}</div>`,true)}
    ${row("References",val(r,F.refs))}
    ${row("Curator notes",val(r,F.notes))}
  </dl>`;
  $("detail-dialog").showModal();
}

function runMass(){
  const target=Number($("mass-query").value), ppm=Number($("ppm-query").value);
  if(!Number.isFinite(target)||target<=0||!Number.isFinite(ppm)||ppm<0){
    $("mass-summary").innerHTML="<strong>Please enter a valid positive mass and non-negative ppm tolerance.</strong>";
    $("mass-rows").innerHTML="";return;
  }
  const hits=records.map(r=>{
    const m=exactNumber(r); if(m===null)return null;
    const delta=m-target, dppm=delta/target*1e6;
    return {r,m,delta,dppm};
  }).filter(x=>x&&Math.abs(x.dppm)<=ppm).sort((a,b)=>Math.abs(a.dppm)-Math.abs(b.dppm));
  $("mass-summary").innerHTML=`<strong>${hits.length} candidate${hits.length===1?"":"s"} within ±${esc(ppm)} ppm of ${esc(target)} Da</strong>`;
  $("mass-rows").innerHTML=hits.length?hits.map((x,i)=>`<tr>
    <td><span class="id ${category(x.r)}">${esc(val(x.r,F.id))}</span></td>
    <td><strong>${esc(val(x.r,F.name)||"—")}</strong></td>
    <td>${esc(val(x.r,F.formula)||"—")}</td>
    <td>${x.m.toFixed(4)}</td>
    <td>${x.delta>=0?"+":""}${x.delta.toFixed(6)}</td>
    <td>${x.dppm>=0?"+":""}${x.dppm.toFixed(2)}</td>
    <td>${esc(val(x.r,F.className)||"—")}</td>
    <td><button class="view mass-view" data-id="${esc(val(x.r,F.id))}">View</button></td>
  </tr>`).join(""):`<tr><td colspan="8">No candidates within this tolerance.</td></tr>`;
  document.querySelectorAll(".mass-view").forEach(b=>b.onclick=()=>openDetail(records.find(r=>val(r,F.id)===b.dataset.id)));
}

function csvEscape(s){return `"${String(s??"").replaceAll('"','""')}"`}
function downloadFiltered(){
  if(!filtered.length)return;
  const headers=Object.keys(filtered[0]);
  const text=[headers.map(csvEscape).join(","),...filtered.map(r=>headers.map(h=>csvEscape(r[h])).join(","))].join("\n");
  const blob=new Blob([text],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="LichenDex_filtered.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}

function showPage(id){
  document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));
  document.querySelectorAll(".nav").forEach(x=>x.classList.remove("active"));
  $(id).classList.add("active");
  const n=document.querySelector(`.nav[data-page="${id}"]`);if(n)n.classList.add("active");
  history.replaceState(null,"","#"+id);window.scrollTo({top:0,behavior:"smooth"});
}

function renderPublications(){
  const pubs=window.LICHENDEX_PUBLICATIONS||[];
  $("publication-list").innerHTML=pubs.map(p=>`<article class="publication ${p.featured?"featured":""}">
    <div class="meta"><span class="pub-status">${esc(p.status)}</span>${p.journal?`<span>${esc(p.journal)}${p.year?" · "+esc(p.year):""}</span>`:""}</div>
    <h3>${esc(p.title)}</h3>
    ${p.authors?`<div class="authors">${esc(p.authors)}</div>`:""}
    ${p.description?`<p>${esc(p.description)}</p>`:""}
    <div class="actions">${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">Open publication</a>`:""}${p.doi?`<span>DOI: ${esc(p.doi)}</span>`:""}</div>
  </article>`).join("");
}

async function load(){
  try{
    const resp=await fetch(DATA_FILE);
    if(!resp.ok)throw new Error("HTTP "+resp.status);
    const text=await resp.text();
    records=parseCSV(text).filter(isValidRecord);
    filtered=[...records];
    addOptions("class-filter",records.map(r=>val(r,F.className)));
    addOptions("pathway-filter",records.map(r=>val(r,F.npPathway)));
    stats();renderTable();renderPublications();
    $("data-status").classList.add("hidden");
  }catch(e){
    console.error(e);$("data-status").className="status error";
    $("data-status").textContent="Could not load data/lichendex_08102026.csv. Confirm the data folder was uploaded with the site.";
  }
}

document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showPage(b.dataset.go));
["text-search","curation-filter","class-filter","pathway-filter","resource-filter"].forEach(id=>$(id).addEventListener("input",applyFilters));
$("clear-search").onclick=()=>{["text-search","curation-filter","class-filter","pathway-filter","resource-filter"].forEach(id=>$(id).value="");applyFilters()};
$("download-results").onclick=downloadFiltered;
$("page-size").onchange=()=>{currentPage=1;renderTable()};
$("prev").onclick=()=>{if(currentPage>1){currentPage--;renderTable()}};
$("next").onclick=()=>{if(currentPage<Math.ceil(filtered.length/pageSize)){currentPage++;renderTable()}};
$("run-mass").onclick=runMass;$("mass-query").addEventListener("keydown",e=>{if(e.key==="Enter")runMass()});
$("dialog-close").onclick=()=>$("detail-dialog").close();
const hash=location.hash.slice(1);if(["explore","mass","curation","publications","about"].includes(hash))showPage(hash);
load();
