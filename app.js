let dictionary=[], verbs=[];
const $=id=>document.getElementById(id);
const norm=s=>(s||"").trim().toLocaleLowerCase("ca").normalize("NFC");
async function init(){
 try{
  const [d,v]=await Promise.all([fetch("./dictionary.json").then(r=>r.json()),fetch("./verbs.json").then(r=>r.json())]);
  dictionary=d.entries||[]; verbs=v.verbs||[];
  $("msg").textContent=`已载入 ${dictionary.length} 个词条；动词库 ${verbs.length} 个。`;
 }catch(e){$("msg").textContent="词库载入失败，请刷新页面。"}
}
function formsFor(v){
 const m=new Map();
 for(const [mood,ts] of Object.entries(v.tenses||{}))
  for(const [tense,rows] of Object.entries(ts))
   for(const [person,form] of rows){const k=norm(form);if(k&&!m.has(k))m.set(k,{mood,tense,person});}
 return m;
}
function find(q){
 const n=norm(q);
 let v=verbs.find(x=>norm(x.lemma)===n);
 if(v)return {type:"verb",item:v};
 for(const x of verbs){const m=formsFor(x);if(m.has(n))return {type:"verb",item:x,form:n,info:m.get(n)};}
 const d=dictionary.find(x=>norm(x.lemma)===n);
 if(d)return {type:"word",item:d};
 return null;
}
function list(k){try{return JSON.parse(localStorage.getItem(k)||"[]")}catch(e){return []}}
function save(k,v){const a=list(k).filter(x=>x!==v);a.unshift(v);localStorage.setItem(k,JSON.stringify(a.slice(0,100)))}
function render(q){
 const f=find(q);$("saved").hidden=true;
 if(!f){$("result").hidden=true;$("msg").textContent="暂未收录这个词。词库会持续扩充；目前不会猜测未收录的动词变位。";return;}
 const w=f.item;let h=`<div class="card"><div class="top"><div class="lemma">${w.lemma}</div><span class="tag">${f.type==="verb"?"动词":w.pos}</span></div>`;
 h+=`<div class="muted">${w.class||w.dialect||"Català central"}</div><div class="meaning">${w.meaning}</div>`;
 if(w.plural&&w.plural!=="—")h+=`<div class="muted">复数：${w.plural}</div>`;
 if(f.info)h+=`<div class="lookup">查询形式：<b>${f.form}</b><br>${f.info.mood} · ${f.info.tense} · ${f.info.person}</div>`;
 h+=`<button class="action" id="fav">☆ 收藏词条</button>`;
 if(w.tenses){
  for(const [mood,ts] of Object.entries(w.tenses)){
   h+=`<div class="section">${mood}</div>`;
   for(const [tense,rows] of Object.entries(ts)){
    h+=`<details class="tense" open><summary>${tense}</summary>`;
    for(const [p,form] of rows)h+=`<div class="person"><span class="muted">${p||"形式"}</span><b>${form}</b></div>`;
    h+="</details>";
   }
  }
 }
 h+="</div>";$("result").innerHTML=h;$("result").hidden=false;$("msg").textContent="";
 $("fav").onclick=()=>save("favorites",w.lemma);save("history",q);
}
$("go").onclick=()=>render($("q").value);
$("q").addEventListener("keydown",e=>{if(e.key==="Enter")render($("q").value)});
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
 document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
 $("result").hidden=true;
 if(b.dataset.tab==="dict"){$("saved").hidden=true;$("msg").textContent="输入加泰语单词开始查询。";return;}
 const a=list(b.dataset.tab);$("msg").textContent="";$("saved").hidden=false;
 $("saved").innerHTML=a.length?a.map(x=>`<div class="saveditem"><b>${x}</b><button class="action" data-q="${x}">查询</button></div>`).join(""):"<p class='muted'>暂无记录。</p>";
 document.querySelectorAll("[data-q]").forEach(x=>x.onclick=()=>{$("q").value=x.dataset.q;document.querySelector('[data-tab=dict]').click();render(x.dataset.q)});
});
init();
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
