let dictionary=[], verbs=[];
const $=id=>document.getElementById(id);
const norm=s=>(s||"").trim().toLocaleLowerCase("ca").normalize("NFC");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function init(){
 try{
  const [d,v]=await Promise.all([fetch("./dictionary.json").then(r=>r.json()),fetch("./verbs.json").then(r=>r.json())]);
  dictionary=d.entries||[]; verbs=v.verbs||[];
  $("msg").textContent=`已载入 ${dictionary.length} 个词条；已建立 ${verbs.length} 个动词的变位反查索引。`;
 }catch(e){$("msg").textContent="词库载入失败，请刷新页面。"}
}
function find(q){
 const n=norm(q);
 let v=verbs.find(x=>norm(x.lemma)===n);
 if(v)return {type:"verb",item:v};
 for(const x of verbs){
  const hits=x.forms?.[n];
  if(hits?.length)return {type:"verb",item:x,form:n,infos:hits};
 }
 const d=dictionary.find(x=>norm(x.lemma)===n);
 if(d)return {type:"word",item:d};
 return null;
}
function list(k){try{return JSON.parse(localStorage.getItem(k)||"[]")}catch(e){return []}}
function save(k,v){const a=list(k).filter(x=>x!==v);a.unshift(v);localStorage.setItem(k,JSON.stringify(a.slice(0,100)))}
function render(q){
 const f=find(q);$("saved").hidden=true;
 if(!f){$("result").hidden=true;$("msg").textContent="暂未收录这个词或变位形式。目前只对已录入的动词形式进行识别，不会猜测变位。";return;}
 const w=f.item;
 const entry=dictionary.find(x=>norm(x.lemma)===norm(w.lemma));
 let h=`<article class="card"><div class="top"><div class="lemma">${esc(w.lemma)}</div><span class="tag">${esc(entry?.pos||"动词")}</span></div>`;
 if(f.infos){
  const unique=[...new Map(f.infos.map(i=>[i.mood+"|"+i.tense+"|"+i.person, i])).values()];
  h+=`<div class="lookup"><div class="lookup-title">变位识别</div><div>你查询的是：<b>${esc(q)}</b></div>`;
  unique.forEach(i=>h+=`<div>${esc(i.mood)} · ${esc(i.tense)} · ${esc(i.person)}</div>`);
  h+=`<div class="muted">同一形式可能对应多个时态或人称，以上列出词库中匹配的全部结果。</div></div>`;
 }
 if(entry){
  h+=`<div class="muted">${esc(entry.dialect||"Català central")}</div>`;
  if(entry.gender)h+=`<div class="meta">词性/性别：${esc(entry.gender)}</div>`;
  if(entry.plural)h+=`<div class="meta">复数：${esc(entry.plural)}</div>`;
  if(entry.verb_info)h+=`<div class="meta">过去分词：<b>${esc(entry.verb_info.participle)}</b>　副动词：<b>${esc(entry.verb_info.gerund)}</b></div>`;
  (entry.meanings||[]).forEach((m,i)=>{
   h+=`<section class="sense"><div class="sense-title">${i+1}. ${esc(m.zh)}</div>`;
   (m.examples||[]).forEach(ex=>h+=`<div class="example"><div class="ca">${esc(ex.ca)}</div><div class="zh">${esc(ex.zh)}</div></div>`);
   if(m.collocations?.length)h+=`<div class="collocations">常见搭配：${m.collocations.map(esc).join(" · ")}</div>`;
   h+=`</section>`;
  });
 }else{
  h+=`<div class="muted">该动词已建立变位索引，但词典释义尚待补充。</div>`;
 }
 h+=`<button class="action" id="fav">☆ 收藏词条</button></article>`;
 $("result").innerHTML=h;$("result").hidden=false;$("msg").textContent="";
 $("fav").onclick=()=>save("favorites",w.lemma);save("history",q);
}
$("go").onclick=()=>render($("q").value);
$("q").addEventListener("keydown",e=>{if(e.key==="Enter")render($("q").value)});
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
 document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
 $("result").hidden=true;
 if(b.dataset.tab==="dict"){$("saved").hidden=true;$("msg").textContent="输入加泰语单词开始查询。";return;}
 const a=list(b.dataset.tab);$("msg").textContent="";$("saved").hidden=false;
 $("saved").innerHTML=a.length?a.map(x=>`<div class="saveditem"><b>${esc(x)}</b><button class="action" data-q="${esc(x)}">查询</button></div>`).join(""):"<p class='muted'>暂无记录。</p>";
 document.querySelectorAll("[data-q]").forEach(x=>x.onclick=()=>{$("q").value=x.dataset.q;document.querySelector('[data-tab=dict]').click();render(x.dataset.q)});
});
init();
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
