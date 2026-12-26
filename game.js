/* 回声档案：第七频道 — 游戏引擎 */
(function(){
"use strict";
const D=window.ECHO_DATA;
const SAVE="echo_archive_v2";
const NAV=[
  {id:"console",name:"控制台",en:"CONSOLE",icon:"◈"},
  {id:"archive",name:"档案库",en:"ARCHIVE",icon:"▤"},
  {id:"forum",name:"夜航 BBS",en:"FORUM",icon:"▣"},
  {id:"mail",name:"邮件箱",en:"MAIL",icon:"✉"},
  {id:"news",name:"白沙公众网",en:"PUBLIC WEB",icon:"▦"},
  {id:"npc",name:"人员询问",en:"INTERVIEW",icon:"◎"},
  {id:"cipher",name:"密码工作台",en:"CIPHER",icon:"⌘"},
  {id:"board",name:"线索板 / 结案",en:"BOARD",icon:"⚖"},
  {id:"ex",name:"EX 收藏",en:"SECRETS",icon:"✦"}
];
function fresh(){return{
  seenPages:[],keywords:[],ciphers:[],talkLog:{},trust:{},stats:{insight:1,cipher:1,clearance:1},
  xp:0,level:1,points:0,hours:0,erosion:0,note:"",ending:null,sound:true,ambient:false
};}
let S=fresh();
try{const raw=localStorage.getItem(SAVE);if(raw)S=Object.assign(fresh(),JSON.parse(raw));}catch(e){}
function save(){try{localStorage.setItem(SAVE,JSON.stringify(S));}catch(e){}}
let view="console",lastView="",docId=null,cipherId=1,npcId="luoping",searchNote="",toastTimer=null;
const T={caesarShift:0,subMap:{},subSel:null,vigKey:"",morseInput:"",railCount:2,railRev:false,showSquare:false,baconBits:false,crib:"THE",cribPos:1,_keyHandler:null};
const PAGE_BY_ID=Object.fromEntries(D.PAGES.map(p=>[p.id,p]));
const CIPHER_BY_ID=Object.fromEntries(D.CIPHERS.map(c=>[c.id,c]));
const NPC_BY_ID=Object.fromEntries(D.NPCS.map(n=>[n.id,n]));

/* ---------- helpers ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function norm(s){return String(s||"").trim().toUpperCase().replace(/\s+/g," ");}
function clean(s){return String(s||"").toUpperCase().replace(/[^A-Z]/g,"");}
function toast(msg){const e=document.getElementById("toast");e.textContent=msg;e.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove("show"),2600);}
let audioCtx=null,morseTimers=[];
function beep(f,d,type){if(!S.sound)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();
  const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type||"sine";o.frequency.value=f;const t=audioCtx.currentTime;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.11,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+d+.02);}catch(e){}}
function sfx(k){if(k==="ok"){beep(660,.11);setTimeout(()=>beep(880,.2),100);}else if(k==="bad"){beep(180,.2,"sawtooth");}else beep(520,.03);}
function stopMorse(){morseTimers.forEach(clearTimeout);morseTimers=[];}
function playMorse(seq){stopMorse();const u=.075;let t=0;const toks=seq.toUpperCase().replace(/[^.\-\s/]/g,"").trim().split(/\s+/);
  for(const tok of toks){if(tok==="/"){t+=4;continue;}for(const sym of tok){if(sym==="."){morseTimers.push(setTimeout(()=>beep(640,u),t*1000));t+=1;}
    else if(sym==="-"){morseTimers.push(setTimeout(()=>beep(640,u*3),t*1000));t+=3;}t+=1;}t+=2;}}
function decodeMorse(s){return s.toUpperCase().replace(/\//g,"   ").split(/\s{3,}/).map(w=>w.trim().split(/\s+/).filter(Boolean).map(t=>{
  const r=Object.fromEntries(Object.entries(D.MORSE).map(([k,v])=>[v,k]));return r[t]||"?";}).join("")).join(" ");}

/* 低频环境音（默认关闭，用户主动开启） */
let drone=null,droneGain=null;
function stopDrone(){try{if(drone){drone.stop();drone.disconnect();}if(droneGain)droneGain.disconnect();}catch(e){}drone=null;droneGain=null;}
function startDrone(){if(!S.ambient||!S.sound)return;try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();
  drone=audioCtx.createOscillator();droneGain=audioCtx.createGain();drone.type="sine";drone.frequency.value=47;
  droneGain.gain.value=.035;drone.connect(droneGain);droneGain.connect(audioCtx.destination);drone.start();
}catch(e){}}

/* 信号侵蚀：克制的心理恐怖层 */
function addErosion(n){
  const before=S.erosion;S.erosion=Math.min(100,S.erosion+n);
  if(Math.floor(before/20)!==Math.floor(S.erosion/20)){
    const msgs={20:"终端检测到一次未授权的值班回显。",40:"页脚出现了不属于本班次的时间戳。",60:"检测到重复值班记录：当前在岗人数 2。",80:"系统提示：您已读本页 47 次；距下班 ——",100:"本班次已开始。请不要回头。"};
    showWarning(msgs[Math.floor(S.erosion/20)]||"");
  }
}
function showWarning(msg){
  const el=document.getElementById("echoWarning");if(!el)return;
  el.textContent=msg;el.classList.toggle("show",!!msg);
}
function erosionNote(pid){
  const notes=D.HORROR_NOTES&&D.HORROR_NOTES[pid];
  if(!notes||!S.erosion)return "";
  const idx=S.erosion>=80?1:S.erosion>=40?0:-1;
  if(idx<0)return "";
  const picked=notes[Math.min(idx,notes.length-1)];
  return picked?`<div class="postscript">${esc(picked)}</div>`:"";
}

/* ---------- progression ---------- */
function levelNeed(lv){return [60,150,270,420][lv-1]||99999;}
function addXp(n){S.xp+=n;let up=false;
  while(S.xp>=levelNeed(S.level)){S.level++;S.points++;up=true;}
  if(up){sfx("ok");setTimeout(()=>toast("等级提升：Lv."+S.level+" · 获得 1 点属性，请前往控制台分配"),300);}
}
function isCipherReady(c){
  if(c.unlockAfter==="start")return true;
  const [k,v]=c.unlockAfter.split(":");
  if(k==="kw")return S.keywords.includes(v);
  if(k==="cipher")return S.ciphers.includes(Number(v));
  return false;
}
function isPageVisible(p){
  const u=p.unlock;
  if(u.type==="start")return true;
  if(u.type==="keyword")return S.keywords.includes(u.kw);
  if(u.type==="cipher")return S.ciphers.includes(u.id);
  if(u.type==="stat")return S.stats[u.stat]>=u.min && S.seenPages.includes(u.after);
  if(u.type==="ex")return S.keywords.includes(u.kw);
  return false;
}
function isNpcReady(n){if(!n.unlockAfter)return true;const [k,v]=n.unlockAfter.split(":");
  if(k==="cipher")return S.ciphers.includes(Number(v));
  if(k==="kw")return S.keywords.includes(v);return true;}
function evidenceIds(){return D.PAGES.filter(p=>p.evidence&&S.seenPages.includes(p.id)).map(p=>p.evidence.id);}
function currentChapter(){
  if(!S.ciphers.includes(1))return 1;
  if(!S.keywords.includes("ECHO"))return 2;
  if(!S.ciphers.includes(2))return 3;
  if(!S.ciphers.includes(3))return 4;
  if(!S.ciphers.includes(4))return 5;
  if(!S.ciphers.includes(6))return 6;
  if(!S.keywords.includes("静默协议"))return 7;
  return 8;
}
function unlockKeyword(k){
  const kk=String(k||"").trim();if(!kk)return 0;
  let freshKw=false;
  if(!S.keywords.some(x=>x.toUpperCase()===kk.toUpperCase())){S.keywords.push(kk);freshKw=true;addXp(12);}
  return freshKw?1:0;
}
function syncPages(){
  let added=0;
  for(const p of D.PAGES)if(isPageVisible(p)&&!S.seenPages.includes(p.id)){
    S.seenPages.push(p.id);addXp(p.site==="ex"?20:8);added++;
    if(p.horror)addErosion(p.site==="ex"?7:4);
  }
  if(added)save();
  return added;
}
const STAT_CN={洞察:"insight",破译:"cipher",权限:"clearance"};
function renderBody(text){
  return String(text||"").split(/\n\n+/).map(para=>{
    const sm=para.match(/^\[stat:([^\s]+)\s+(\d+)\]([\s\S]*)$/);
    if(sm){
      const [,name,min,rest]=sm,key=STAT_CN[name]||name;
      const cur=S.stats[key]||0;
      if(cur>=Number(min))return `<div class="statline"><b style="color:var(--green);font-family:var(--mono);font-size:11px">▸ 深度分析（${esc(name)} ${min}）</b><br>${kwHtml(rest)}</div>`;
      return `<div class="lockline">▸ 本段被加密权限锁定：需 ${esc(name)} ${min}（当前 ${cur}）</div>`;
    }
    return `<p>${kwHtml(para)}</p>`;
  }).join("");
}
function kwHtml(s){
  return esc(s).replace(/\[kw:([^\]]+)\]/g,(m,w)=>{
    const found=S.keywords.some(k=>k.toUpperCase()===w.toUpperCase());
    return `<button class="kw ${found?"found":""}" data-kw="${esc(w)}" title="检索：${esc(w)}">${esc(w)} ⌕</button>`;
  });
}

/* ---------- search ---------- */
function doSearch(raw){
  const q=norm(raw);
  if(!q){searchNote="请先输入关键词。";renderSearchNote();return;}
  const key=Object.keys(D.KEYWORD_MAP).find(k=>norm(k)===q);
  if(key){
    const before=S.seenPages.length;
    unlockKeyword(key);
    S.hours=Math.round((S.hours+.5)*10)/10;
    const targets=D.KEYWORD_MAP[key]||[];
    const newOnes=targets.filter(id=>!S.seenPages.includes(id));
    syncPages();
    const fresh=newOnes.map(id=>PAGE_BY_ID[id]).filter(Boolean);
    if(fresh.length){
      sfx("ok");
      searchNote=`命中「${esc(key)}」，解锁 ${fresh.length} 份档案：${fresh.map(p=>esc(p.title)).join("、")}。`;
      save();
      docId=fresh[0].id;
      view={forum:"forum",mail:"mail",news:"news",ex:"ex"}[fresh[0].site]||"archive";
      renderAll();window.scrollTo({top:0,behavior:"smooth"});
      if(fresh.length>1)toast(`解锁 ${fresh.length} 份档案`);
    }else{
      searchNote=`「${esc(key)}」已检索过。本词对应档案已收入列表（共 ${S.seenPages.length} / ${D.PAGES.length} 页）。`;
      save();renderAll();
    }
    return;
  }
  const flavor=Object.keys(D.FLAVOR_KW).find(k=>norm(k)===q);
  if(flavor){searchNote=D.FLAVOR_KW[flavor];sfx("click");renderSearchNote();return;}
  if(D.ANOMALY_404&&S.erosion>=25&&Math.random()<.5){
    const a=D.ANOMALY_404[Math.floor(Math.random()*D.ANOMALY_404.length)];
    addErosion(2);sfx("bad");save();
    document.getElementById("viewBox").innerHTML=`<section class="card pad anomaly creep">
      <div class="sec-h"><span>404 // 异常回显</span><span class="tag amber">PAGE ${String(S.seenPages.length+1).padStart(2,"0")} / ${D.PAGES.length}</span></div>
      <div class="doc-head"><div><h2>${esc(a.title)}</h2><div class="doc-meta">检索词：${esc(q)} · 来源：未知终端</div></div><div class="doc-num">NOT FOUND</div></div>
      <div class="doc-body">${a.text.split("\n\n").map(p=>`<p>${esc(p)}</p>`).join("")}</div></section>`;
    renderHud();renderSearchNote();return;
  }
  searchNote=D.NOT_FOUND[Math.floor(Math.random()*D.NOT_FOUND.length)];
  sfx("bad");renderSearchNote();
}
function renderSearchNote(){
  document.getElementById("searchHint").innerHTML=searchNote||"提示：点击正文中的 <b>琥珀色虚线词</b> 可直接检索；英文答案与中文别名同样有效。";
}

/* ---------- HUD & nav ---------- */
function renderHud(){
  document.getElementById("hudPages").textContent=S.seenPages.length+"/"+D.PAGES.length;
  document.getElementById("hudTime").textContent=S.hours.toFixed(1)+"h";
  document.getElementById("hudLevel").textContent="Lv."+S.level;
  document.getElementById("hudErosion").textContent=S.erosion+"%";
  const cur=levelNeed(S.level),prev=S.level===1?0:levelNeed(S.level-1);
  document.getElementById("hudXp").style.width=Math.min(100,Math.round((S.xp-prev)/(cur-prev)*100))+"%";
  const pEl=document.getElementById("hudPoints");pEl.style.display=S.points>0?"flex":"none";
  document.getElementById("hudPt").textContent=S.points;
  document.getElementById("railChapter").textContent=String(currentChapter()).padStart(2,"0")+" "+D.CHAPTERS[currentChapter()-1].title.split(" · ")[1];
  document.getElementById("btnSound").textContent=S.sound?"音效 开":"音效 关";
  document.getElementById("btnSound").classList.toggle("on",!S.sound);
  const ab=document.getElementById("btnAmbient");
  if(ab){ab.textContent=S.ambient?"环境音 开":"环境音 关";ab.classList.toggle("on",S.ambient);}
  const lv=S.erosion>=80?4:S.erosion>=60?3:S.erosion>=40?2:S.erosion>=20?1:0;
  document.body.classList.remove("erode-1","erode-2","erode-3","erode-4");
  if(lv)document.body.classList.add("erode-"+lv);
  if(S.erosion>=100)showWarning("本班次已开始。请不要回头。");
}
function navBadge(id){
  if(id==="archive")return S.seenPages.filter(x=>x[0]==="p").length+"/31";
  if(id==="forum")return S.seenPages.filter(x=>x[0]==="f").length+"/7";
  if(id==="mail")return S.seenPages.filter(x=>x[0]==="m").length+"/9";
  if(id==="news")return S.seenPages.filter(x=>x[0]==="n").length+"/5";
  if(id==="npc")return Object.keys(S.trust).length+"/6";
  if(id==="cipher")return S.ciphers.length+"/6";
  if(id==="board")return evidenceIds().length+"/"+D.EVIDENCE.length;
  if(id==="ex")return S.seenPages.filter(x=>x[0]==="e").length+"/8";
  return "";
}
function renderNav(){
  document.getElementById("navBox").innerHTML=NAV.map(n=>`<button class="nav ${view===n.id?"active":""}" data-nav="${n.id}">
    <span class="ni">${n.icon}</span><span>${n.name}</span><span class="nb">${navBadge(n.id)}</span></button>`).join("");
  document.querySelectorAll("[data-nav]").forEach(b=>b.addEventListener("click",()=>{
    stopMorse();view=b.dataset.nav;searchNote="";renderAll();window.scrollTo({top:0,behavior:"smooth"});sfx("click");
  }));
}

/* ---------- document renderer（拟真多皮肤） ---------- */
function bodyHtml(text){
  return renderBody(text).replace(/\[█([^\]]*)█\]/g,(m,inner)=>`<span class="redaction">${"█".repeat(Math.max(6,Math.min(18,inner.length||9)))}</span>`);
}
function docCard(p){
  const num=String(D.PAGES.indexOf(p)+1).padStart(2,"0");
  const m=p.meta||{},total=D.PAGES.length;
  const siteLabel={archive:"白沙地面监听站 · 档案库",forum:"夜航 BBS",mail:"站内邮件",news:"白沙县公众信息网",ex:"隐藏记录"}[p.site]||"档案";
  let ev="";
  if(p.evidence){
    const got=evidenceIds().includes(p.evidence.id);
    ev=`<div class="doc-ev"><b>${got?"✦ 已收入线索板":"✧ 新证据 · 自动收录"}：${esc(p.evidence.title)}</b>${esc(p.evidence.desc)}</div>`;
  }
  const ps=erosionNote(p.id);
  const head=`<div class="doc-head"><div><h2>${esc(p.title)}</h2>
      <div class="doc-meta">${esc(siteLabel)} · ${esc(p.date)}${p.author?" · 作者 "+kwHtml(p.author):""}</div></div>
      <div class="doc-num">PAGE ${num} / ${total}</div></div>`;
  const main=`<div class="doc-body">${bodyHtml(p.body)}</div>`;

  if(p.site==="forum"){
    const replies=(p.replies||[]).map((r,i)=>`<div class="post"><div class="post-h"><b>${kwHtml(r.who)}</b><span>${esc(r.date)}</span>
      <span class="floor">${i+2} 楼 · ${esc(m.ip||"218.44.16.7")}</span></div>
      <div class="post-b">${kwHtml(r.text)}<div class="sig">—— 来自 夜航 BBS 2.1 · 签名档自动附加</div></div></div>`).join("");
    return `<article class="card forum pad creep">
      <div class="forum-chrome"><span>夜航 BBS ≫ 短波与旧设备 ≫ 主题 ${num}</span><span>浏览 ${esc(m.hits||"47")} · IP ${esc(m.ip||"218.44.16.7")} · 最后回复 ${esc(m.last||p.date)}</span></div>
      ${head}${main}
      ${replies?`<div style="margin-top:12px"><div class="lbl" style="color:#4a6280;margin-bottom:8px">回复列表 / ${p.replies.length} 条</div>${replies}</div>`:""}
      ${ps}${ev}</article>`;
  }
  if(p.site==="mail"){
    const att=(m.attachment||"").split(",").filter(Boolean).map(a=>`<span class="attach">📎 ${esc(a.trim())}</span>`).join("");
    return `<article class="card mail pad creep">
      <div class="mail-grid"><span class="mk">发件人</span><span class="mv">${esc(m.from||"bs-station@localhost")}</span>
        <span class="mk">收件人</span><span class="mv">${esc(m.to||"shendu@bs-station.local")}</span>
        <span class="mk">时间</span><span class="mv">${esc(p.date)}${att?`<div style="margin-top:6px">${att}</div>`:""}</span></div>
      ${head}${main}${ps}${ev}
      <details class="raw"><summary class="lbl" style="cursor:pointer">显示邮件原文 / RAW HEADERS</summary>
        <pre>Received: from 10.2.7.24 (B2 值守台) by bs-station.local; ${esc(p.date)}
Message-ID: &lt;${num}-${p.id}@bs-station.local&gt;
X-Archive-Seal: ${S.erosion>=40?"REPLAYED: 47 TIMES":"VERIFIED"}
X-Carrier: 7.24 MHz / 11s / 47min
Status: ${S.erosion>=60?"READ 47 TIMES":"READ"}</pre></details>
    </article>`;
  }
  if(p.site==="news"){
    const comments=p.body.includes("评论区")||p.body.includes("网友留言");
    return `<article class="card news pad creep">
      <div class="news-top"><span>白沙县公众信息网 · BAI SHA COUNTY GOV PORTAL</span><span>${esc(m.url||"https://bsq.gov.cn/")}</span></div>
      <div class="crumb">首页 ≫ 政务公开 ≫ ${esc(m.source||"公告")} ≫ 正文</div>
      ${head}${main}${ps}${ev}
      ${comments?`<div class="comment"><div class="ch">✎ 页面互动 · 评论由系统自动归档，IP ${esc(m.ip||"218.44.16.7")}</div>
        <div class="hint" style="color:#788896">本页评论仅保留 1 条；其余 ${S.erosion>=40?"47":"0"} 条被自动删除。</div></div>`:""}
      <div class="news-foot"><span>来源：${esc(m.source||"白沙县公众信息网")} · 浏览 ${esc(m.hits||"1,024")}</span><span>白ICP备 2102-047 号 · 本站支持 7.24 MHz 无障碍收听</span></div>
    </article>`;
  }
  // archive / ex：拟真扫描档案纸
  const wave=p.id==="p28"?`<div class="wave-img">采样标记：A A A A B · A A B A B · B B A A B · A A A B B · B A B A A · A B B A B …（共 65 点，纸带局部污损）</div>`:"";
  return `<article class="card paper pad creep">
    <div class="paper-redhead">白沙地面监听站 · 内部档案解码系统</div>
    <div class="paper-chrome"><span>档号：${esc(m.file||p.id.toUpperCase())}</span><span>密级/状态：${esc(m.stamp||"已归档")}${m.seal?" · "+esc(m.seal):""}</span></div>
    ${head}${wave}${main}${ps}${ev}
    <div class="paper-seal">白沙地面<br>监听站<br>${esc(m.seal||"档案专用章")}</div>
    <div class="paper-foot"><span>打印时间：${esc(m.printed||p.date)}</span><span>内部资料 · 禁止外传 · PAGE ${num} / ${total}</span></div>
  </article>`;
}

/* ---------- views ---------- */
function renderConsole(){
  const ch=currentChapter();
  const chapters=D.CHAPTERS.map(c=>{
    const cls=c.id<ch?"done":c.id===ch?"now":"";
    return `<div class="chapter ${cls}"><span class="ch-n">${c.id<ch?"✓":String(c.id).padStart(2,"0")}</span>
      <div><b>${esc(c.title)}</b><p>${esc(c.goal)}</p></div></div>`;
  }).join("");
  const statNames={insight:["洞察","发现文档中的隐藏段落与矛盾"],cipher:["破译","开启工作台高级分析建议"],clearance:["权限","调阅委员会一级密档"]};
  const sheet=Object.entries(statNames).map(([k,[name,desc]])=>`<div class="stat-box">
    <div class="sn">${name} / ${k.toUpperCase()}</div><div class="sv">${S.stats[k]}</div><div class="sd">${desc}</div>
    ${S.points>0?`<button class="btn small primary" data-stat="${k}">+1（余 ${S.points}）</button>`:""}
  </div>`).join("");
  const ach=[
    ["初遇回声",S.seenPages.length>=5],["关键词猎手",S.keywords.length>=10],["密码学徒",S.ciphers.length>=2],
    ["密码专家",S.ciphers.length===6],["夜航常客",S.seenPages.includes("f06")],["公示网巡查",S.seenPages.includes("n02")],
    ["档案全收",S.seenPages.length===60],["EX 收藏家",S.seenPages.filter(x=>x[0]==="e").length===8],
    ["侵蚀 40%",S.erosion>=40],["侵蚀 80%",S.erosion>=80]
  ].map(([n,on])=>`<span class="${on?"on":""}">${on?"★":"☆"} ${n}</span>`).join("");
  const min=String(Math.floor(47-((S.hours*60)%47))).padStart(2,"0");
  const logs=`<div class="term-log">
    <div>bs-station terminal v2.4 · node 10.2.7.24 · carrier 7.24 MHz</div>
    <div class="ok">[OK] 档案索引挂载完成：${S.seenPages.length}/${D.PAGES.length} 页 · 关键词 ${S.keywords.length} 条</div>
    <div class="${S.erosion>=40?"err":"warn"}">[${S.erosion>=40?"WARN":"INFO"}] 信号侵蚀 ${S.erosion}% · 距下次载波约 47 分 ${min} 秒 · 在岗记录 1+${Math.floor(S.erosion/40)}</div>
    <div class="${S.erosion>=60?"err":"ok"}">[${S.erosion>=60?"ERR":"OK"}] ${S.erosion>=60?"检测到重复值班记录：当前在岗人数 2":"值班员：沈渡（工号 404）· 班次结束：——"}</div>
    <div class="prompt">shendu@bs:~$ <span style="color:var(--amber)">_</span></div></div>`;
  return `<section class="card pad">
    <div class="sec-h"><span>案件控制台 / CASE CONSOLE</span><span class="tag">CHAPTER ${ch} / 8</span></div>
    <div class="brief" style="border-left:2px solid var(--amber2);background:rgba(232,180,100,.05);padding:11px 14px;margin-bottom:14px;font-size:13px;color:var(--text2)">
      2149.05.16 22:00 · 白沙地面监听站。周砚失踪，7.24 MHz 恢复广播，B2 旧档将于 05.17 02:00 销毁。每 47 分钟一次 11 秒载波——你翻过的每一页，似乎都比你更早存在。
    </div>
    <div class="lbl" style="margin-bottom:8px">调查阶段 / CHAPTERS</div><div class="stack">${chapters}</div>
    <div style="margin-top:14px">${logs}</div>
  </section>
  <section class="card pad">
    <div class="sec-h"><span>调查员档案 / CHARACTER SHEET</span><span class="tag amber">${S.points>0?"可分配属性点 "+S.points:"EXP "+S.xp}</span></div>
    <div class="sheet">${sheet}</div>
    <div class="hint" style="margin-top:9px">等级 ${S.level} · 经验 ${S.xp} · 累计调查 ${S.hours.toFixed(1)} 小时 · 已解锁关键词 ${S.keywords.length} 个 · 侵蚀 ${S.erosion}%</div>
  </section>
  <section class="card pad"><div class="sec-h"><span>成就 / ACHIEVEMENTS</span><span class="tag">${S.seenPages.filter(x=>x[0]==="e").length}/8 EX</span></div><div class="ach">${ach}</div></section>`;
}
function renderArchive(){
  const vis=D.PAGES.filter(p=>p.site==="archive"&&isPageVisible(p));
  const list=vis.map(p=>`<button class="list-row ${docId===p.id?"active":""} ${S.seenPages.includes(p.id)?"read":""}" data-doc="${p.id}">
    <span class="lr-id">${p.id.toUpperCase()}</span><span class="lr-main"><b>${esc(p.title)}</b><span>${esc(p.date)}</span></span>
    ${p.cipher?`<span class="lr-badge">CIPHER #${p.cipher}</span>`:""}</button>`).join("");
  const active=vis.find(p=>p.id===docId)||vis[vis.length-1];
  docId=active?active.id:null;
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>档案索引 · 扫描件</span><span class="tag">${vis.length}/31</span></div><div class="stack">${list||'<div class="hint">暂无可见档案</div>'}</div></div>
    ${active?docCard(active):""}
  </div>`;
}
function renderForum(){
  const vis=D.PAGES.filter(p=>p.site==="forum"&&isPageVisible(p));
  const active=vis.find(p=>p.id===docId)||vis[0];docId=active?active.id:null;
  const list=vis.map(p=>`<button class="list-row ${docId===p.id?"active":""}" data-doc="${p.id}">
    <span class="lr-id">${p.id.toUpperCase()}</span><span class="lr-main"><b>${esc(p.title)}</b><span>版主/作者：${esc(p.author||"")}</span></span></button>`).join("");
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>主题列表 · 夜航 BBS</span><span class="tag">${vis.length}/7</span></div><div class="stack">${list}</div></div>
    ${active?docCard(active):""}
  </div>`;
}
function renderMail(){
  const vis=D.PAGES.filter(p=>p.site==="mail"&&isPageVisible(p));
  const active=vis.find(p=>p.id===docId)||vis[0];docId=active?active.id:null;
  const list=vis.map(p=>`<button class="list-row ${docId===p.id?"active":""}" data-doc="${p.id}">
    <span class="lr-id">${p.id.toUpperCase()}</span><span class="lr-main"><b>${esc(p.title)}</b><span>${esc(p.date)}</span></span></button>`).join("");
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>收件箱 · 站内邮件</span><span class="tag">${vis.length}/9</span></div><div class="stack">${list}</div></div>
    ${active?docCard(active):""}
  </div>`;
}
function renderNews(){
  const vis=D.PAGES.filter(p=>p.site==="news"&&isPageVisible(p));
  const active=vis.find(p=>p.id===docId)||vis[0];docId=active?active.id:null;
  const list=vis.map(p=>`<button class="list-row ${docId===p.id?"active":""}" data-doc="${p.id}">
    <span class="lr-id">${p.id.toUpperCase()}</span><span class="lr-main"><b>${esc(p.title)}</b><span>${esc(p.date)}</span></span></button>`).join("");
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>公示栏目 · bsq.gov.cn</span><span class="tag">${vis.length}/5</span></div><div class="stack">${list||'<div class="hint">暂无栏目可访问</div>'}</div></div>
    ${active?docCard(active):""}
  </div>`;
}
function renderEx(){
  const vis=D.PAGES.filter(p=>p.site==="ex"&&isPageVisible(p));
  const active=vis.find(p=>p.id===docId)||vis[0];docId=active?active.id:null;
  const all=D.PAGES.filter(p=>p.site==="ex").map(p=>{
    const ok=vis.includes(p);
    return `<button class="list-row ${ok?"":"locked"} ${docId===p.id?"active":""}" ${ok?`data-doc="${p.id}"`:"disabled"}>
      <span class="lr-id">EX</span><span class="lr-main"><b>${ok?esc(p.title):"未发现的隐藏记录"}</b><span>${ok?"已收录":"关键词藏在其他档案的角落"}</span></span></button>`;
  }).join("");
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>隐藏记录</span><span class="tag">${vis.length}/8</span></div><div class="stack">${all}</div></div>
    ${active?docCard(active):`<div class="card pad"><div class="hint">在正文中留意不显眼的词：频道号、旧手机输入法、代号、年份，以及一句提醒你「别回头」的字。</div></div>`}
  </div>`;
}
function renderNpc(){
  const ready=D.NPCS.filter(isNpcReady);
  if(!ready.some(n=>n.id===npcId))npcId=ready[0].id;
  const list=D.NPCS.map(n=>{
    const ok=isNpcReady(n),tr=S.trust[n.id]||0;
    return `<button class="npc-card ${n.id===npcId?"active":""} ${ok?"":"locked"}" ${ok?`data-npc="${n.id}"`:"disabled"}>
      <div class="avatar">${esc(n.name.slice(0,1))}</div><div style="flex:1;min-width:0">
        <b>${ok?esc(n.name):"尚未接触"}</b><span>${ok?esc(n.role):"完成第 4 道密码后接入"}</span>
        <div class="trust"><i style="width:${Math.max(0,Math.min(100,(tr+2)/7*100))}%"></i></div>
      </div></button>`;
  }).join("");
  const n=NPC_BY_ID[npcId];
  const node=n.nodes[0];
  const evs=evidenceIds();
  const choices=node.choices.map((c,i)=>{
    const key=n.id+":"+node.id+":"+i;
    const locked=c.needEvidence&&!evs.includes(c.needEvidence);
    return `<button class="choice" data-choice="${key}" ${locked?"disabled":""}>
      ${locked?"🔒 ":"▸ "}${esc(c.text)}${locked?` <span style="color:var(--dim);font-size:11px">（需证据 ${c.needEvidence}）</span>`:""}</button>`;
  }).join("");
  const logged=S.talkLog[n.id+":"+node.id];
  const last=typeof logged==="number"?node.choices[logged]:null;
  return `<div class="split">
    <div class="card pad"><div class="sec-h"><span>关系人</span><span class="tag">${ready.length}/6</span></div><div class="stack">${list}</div></div>
    <div class="card pad"><div class="sec-h"><span>${esc(n.name)} · ${esc(n.role)}</span><span class="tag amber">信任 ${S.trust[n.id]||0}</span></div>
      <p style="font-size:13.5px;color:var(--text2);margin-bottom:12px">${kwHtml(n.intro)}</p>
      <div class="reply" style="margin-top:0;border-color:var(--amber2);background:rgba(232,180,100,.05)">${kwHtml(node.text)}</div>
      <div style="margin-top:12px">${choices}</div>
      ${last?`<div class="reply"><b style="color:var(--green);font-family:var(--mono);font-size:11px">回复 //</b><br>${kwHtml(last.reply)}</div>`:""}
    </div>
  </div>`;
}

/* ---------- cipher tools ---------- */
function renderCipherTool(c){
  const ct=c.cipher,id=c.id;
  let inner="";
  if(c.type==="caesar"){
    const shift=T.caesarShift,dec=D.caesar(ct.replace(/\s+/g,""),-shift),freq=(()=>{const m={};for(const ch of ct.replace(/[^A-Z]/g,""))m[ch]=(m[ch]||0)+1;return Object.entries(m).sort((a,b)=>b[1]-a[1]);})();
    const max=freq[0]?freq[0][1]:1;
    inner=`<div class="row"><span class="lbl">位移量 SHIFT</span><input type="range" id="caesarRange" min="0" max="25" value="${shift}"><b id="shiftVal" style="font-family:var(--mono);color:var(--amber)">${shift}</b></div>
      <div class="wheel"><span class="l">明文 A–Z</span><span class="r">${D.ALPH}</span><span class="l">密文 +${shift}</span><span class="r" id="wheelRow">${D.caesar(D.ALPH,shift)}</span></div>
      <div><div class="lbl" style="margin-bottom:4px">密文字母频率（TOP 8）</div><div class="freq">${freq.slice(0,8).map(([ch,n])=>`<div class="fc"><div class="fb" style="height:${Math.round(n/max*52)}px"></div><div class="fl">${ch} ${n}</div></div>`).join("")}</div></div>
      <div><div class="lbl" style="margin-bottom:5px">实时解密预览</div><div class="preview" id="toolPreview">${esc(dec)}</div></div>
      <div class="row">${S.stats.cipher>=2?`<button class="btn small" id="btnAutoShift">高级分析：按最高频字为 E 尝试</button>`:""}<span class="hint">短文本频率可能失真，请结合词形核验。</span></div>`;
  }else if(c.type==="substitution"){
    const dec=ct.split("").map(ch=>ch===" "?" ":(T.subMap[ch]||"·")).join("");
    const mapped=Object.keys(T.subMap).length;
    inner=`<div class="row"><span class="lbl">点选密文字母，再按键盘 A–Z 或点下方字母建立映射</span><span class="lbl" style="margin-left:auto">已映射 ${mapped}/26</span></div>
      <div class="subgrid">${D.ALPH.split("").map(ch=>{const p=T.subMap[ch]||"";return `<div class="subcell ${T.subSel===ch?"sel":""} ${p?"mapped":""}" data-c="${ch}"><span class="c">${ch}</span><span class="p">${p}</span></div>`;}).join("")}</div>
      <div class="apick">${D.ALPH.split("").map(ch=>`<button data-p="${ch}" class="${Object.values(T.subMap).includes(ch)?"used":""}">${ch}</button>`).join("")}</div>
      <div><div class="lbl" style="margin-bottom:5px">实时替换预览（· 为未映射）</div><div class="preview" id="toolPreview">${esc(dec)}</div></div>
      <div class="row"><button class="btn small" id="btnFreqGuess">频率猜测（ETAOIN）</button><button class="btn small" id="btnSubClear">清空映射</button>
        <span class="hint">高频顺序：${(()=>{const m={};for(const ch of ct.replace(/[^A-Z]/g,""))m[ch]=(m[ch]||0)+1;return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+"("+v+")").join(" ");})()}</span></div>`;
  }else if(c.type==="vigenere"){
    const key=T.vigKey.toUpperCase().replace(/[^A-Z]/g,""),dec=D.vigenere(ct.replace(/\s+/g,""),key,true);
    inner=`<div class="row"><span class="lbl">周期密钥 KEY</span><input class="field" id="vigKey" style="max-width:230px" placeholder="输入循环密钥（A–Z）" value="${esc(T.vigKey)}">
      <button class="btn small" id="btnVigClear">清空</button><button class="btn small" id="btnVigSquare">${T.showSquare?"收起":"展开"}维吉尼亚方阵</button></div>
      <div><div class="lbl" style="margin-bottom:5px">实时解密预览</div><div class="preview" id="toolPreview">${esc(dec||"（输入密钥后显示明文）")}</div></div>
      <div class="row" style="border-top:1px solid var(--line);padding-top:11px"><span class="lbl">Crib 推算 · 已知明文</span>
        <input class="field" id="cribText" style="max-width:110px" value="${esc(T.crib)}"><span class="lbl">起始位</span>
        <input class="field" id="cribPos" style="max-width:64px" type="number" min="1" value="${T.cribPos}">
        <button class="btn small" id="btnCrib">反推密钥片段</button><span class="hint" id="cribOut"></span></div>
      ${T.showSquare?`<div class="vigwrap"><table class="vigtable"><thead><tr><th>+</th>${D.ALPH.split("").map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>
        ${D.ALPH.split("").map((row,i)=>`<tr><th>${row}</th>${D.ALPH.split("").map((col,j)=>`<td class="${key.includes(row)?"hi":""}">${D.ALPH[(i+j)%26]}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div><div class="hint">行 = 密钥字母，列 = 密文字母，交点 = 明文；高亮行为当前密钥所含字母。</div>`:""}`;

  }else if(c.type==="morse"){
    inner=`<div class="row"><button class="btn" id="btnPlayMorse">▶ 播放截获脉冲</button><button class="btn small" id="btnStopMorse">停止</button>
      <span class="hint">用空格分字母、三个空格或 / 分词；也可播放音频辅助听辨</span></div>
      <div class="row" style="margin-bottom:6px">
        ${[["· · 点","."],["− − 划","-"],["字母间隔"," "],["词间隔","   "]].map(([lab,k])=>`<button class="chip" data-mk="${esc(k)}">${lab}</button>`).join("")}
        <button class="chip" id="btnMorseBack">退格</button><button class="chip" id="btnMorseClear">清空</button>
      </div>
      <input class="field" id="morseInput" value="${esc(T.morseInput)}" placeholder="在此输入点划序列…">
      <div style="margin-top:9px"><div class="lbl" style="margin-bottom:5px">实时译码（? 为未识别组合）</div><div class="preview" id="toolPreview">${esc(decodeMorse(T.morseInput)||"（等待输入）")}</div></div>
      <details style="margin-top:9px"><summary class="lbl" style="cursor:pointer;user-select:none">展开摩尔斯对照表</summary>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:4px;margin-top:9px;font-family:var(--mono);font-size:12px">
        ${Object.entries(D.MORSE).map(([k,v])=>`<div><span style="color:var(--amber)">${k}</span> <span style="color:var(--green)">${v}</span></div>`).join("")}</div></details>`;
  }else if(c.type==="bacon"){
    const dec=D.baconDecode(ct);
    inner=`<div class="row"><span class="lbl">高低电平译码：A = 低电平，B = 高电平，每 5 位一字母</span>
      <button class="chip ${T.baconBits?"on":""}" id="btnBaconBits">${T.baconBits?"显示 A/B":"显示 0/1"}</button></div>
      <div class="preview" id="baconGroups" style="letter-spacing:.22em">${esc(T.baconBits?ct.replace(/[AB]/g,x=>x==="A"?"0":"1"):ct)}</div>
      <div><div class="lbl" style="margin-bottom:5px">实时译码预览</div><div class="preview" id="toolPreview">${esc(dec)}</div></div>
      <details style="margin-top:9px"><summary class="lbl" style="cursor:pointer;user-select:none">展开培根 5 位字母对照表</summary>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:4px;margin-top:9px;font-family:var(--mono);font-size:11.5px">
        ${D.ALPH.split("").map((ch,i)=>{const bits=i.toString(2).padStart(5,"0").replace(/0/g,"A").replace(/1/g,"B");
          return `<div><span style="color:var(--amber)">${ch}</span> <span style="color:var(--green)">${bits}</span></div>`;}).join("")}</div></details>`;
  }else{
    const n=T.railCount,rev=T.railRev;
    const src=rev?D.reverse(ct.replace(/\s+/g,"")):ct.replace(/\s+/g,"");
    const dec=D.railFenceDecrypt(src,n);
    function mapRows(){const len=src.length,pat=[];let r=0,d=1;for(let i=0;i<len;i++){pat.push(r);if(r===0)d=1;else if(r===n-1)d=-1;r+=d;}
      const cnt=new Array(n).fill(0);for(const x of pat)cnt[x]++;const rows=[];let idx=0;
      for(let r2=0;r2<n;r2++){rows.push(src.slice(idx,idx+cnt[r2]));idx+=cnt[r2];}
      return rows.map((s,i)=>`<div>R${i+1}  ${s}</div>`).join("");}
    inner=`<div class="row"><span class="lbl">栅栏层数</span>${[2,3,4,5,6,7,8].map(r=>`<button class="chip ${r===n?"on":""}" data-rail="${r}">${r} 层</button>`).join("")}
      <button class="chip ${rev?"on":""}" id="btnRailRev">倒序还原：${rev?"开":"关"}</button></div>
      <div style="margin-top:9px"><div class="lbl" style="margin-bottom:5px">当前分层切分</div><div class="railmap">${mapRows()}</div></div>
      <div style="margin-top:9px"><div class="lbl" style="margin-bottom:5px">实时栅栏解密预览（词间空格已移除）</div><div class="preview" id="toolPreview">${esc(dec)}</div></div>`;
  }
  const solved=S.ciphers.includes(id);
  return `<section class="card pad">
    <div class="sec-h"><span>密文 // ${esc(c.title)}</span><span class="tag ${solved?"":"amber"}">${solved?"DECRYPTED":"INTERCEPTED"}</span></div>
    <div class="cipher-display"><div class="cd ${c.type==="morse"?"morse":""}" id="cipherOut">${esc(ct)}</div></div>
    <div class="hint" style="margin-top:7px">${esc(c.brief)}</div>
  </section>
  <section class="card pad">
    <div class="sec-h"><span>密码分析工作台 #${id}</span><span class="tag amber">${c.type.toUpperCase()}</span></div>
    ${inner}
    <form class="answer-form" id="cipherForm" autocomplete="off">
      <input class="field" id="cipherAnswer" placeholder="${solved?"本关已破译":"提交明文中的关键词（不区分大小写）"}" ${solved?"disabled":""}>
      <button class="btn primary" type="submit" ${solved?"disabled":""}>校验破译</button>
    </form>
    <div class="feedback" id="cipherFeedback">${solved?`✓ 已破译：${esc(c.plain)} · 解锁关键词「${esc(c.keyword)}」`:""}</div>
  </section>`;
}
function renderCipher(){
  const ready=D.CIPHERS.filter(isCipherReady);
  if(!ready.some(c=>c.id===cipherId))cipherId=ready[0].id;
  const tabs=D.CIPHERS.map(c=>{
    const ok=isCipherReady(c),done=S.ciphers.includes(c.id);
    return `<button class="chip ${c.id===cipherId?"on":""} ${done?"":""}" data-cid="${c.id}" ${ok?"":"disabled"}>
      ${done?"✓ ":""}${ok?"#"+c.id+" "+esc(c.type.toUpperCase()):"#"+c.id+" 未接入"}</button>`;
  }).join("");
  return `<div class="row" style="margin-bottom:2px">${tabs}</div>${renderCipherTool(CIPHER_BY_ID[cipherId])}`;
}
function bindTool(){
  const c=CIPHER_BY_ID[cipherId];
  if(!c||S.ciphers.includes(c.id))return;
  const box=document.getElementById("viewBox");
  if(c.type==="caesar"){
    const r=document.getElementById("caesarRange");
    r.addEventListener("input",()=>{T.caesarShift=Number(r.value);document.getElementById("shiftVal").textContent=T.caesarShift;
      document.getElementById("wheelRow").textContent=D.caesar(D.ALPH,T.caesarShift);
      document.getElementById("toolPreview").textContent=D.caesar(c.cipher.replace(/\s+/g,""),-T.caesarShift);});
    const ab=document.getElementById("btnAutoShift");
    if(ab)ab.addEventListener("click",()=>{const m={};for(const ch of c.cipher.replace(/[^A-Z]/g,""))m[ch]=(m[ch]||0)+1;
      const top=Object.entries(m).sort((a,b)=>b[1]-a[1])[0][0];
      T.caesarShift=((D.ALPH.indexOf("E")-D.ALPH.indexOf(top))%26+26)%26;r.value=T.caesarShift;r.dispatchEvent(new Event("input"));toast("已按频率猜测位移，仍需人工核验");});
  }else if(c.type==="substitution"){
    function redraw(){
      box.querySelectorAll("[data-c]").forEach(el=>{el.classList.toggle("sel",el.dataset.c===T.subSel);el.classList.toggle("mapped",!!T.subMap[el.dataset.c]);
        el.querySelector(".p").textContent=T.subMap[el.dataset.c]||"";});
      box.querySelectorAll("[data-p]").forEach(el=>el.classList.toggle("used",Object.values(T.subMap).includes(el.dataset.p)));
      box.querySelector("#toolPreview").textContent=c.cipher.split("").map(ch=>ch===" "?" ":(T.subMap[ch]||"·")).join("");
    }
    box.querySelectorAll("[data-c]").forEach(el=>el.addEventListener("click",()=>{T.subSel=el.dataset.c;sfx("click");redraw();}));
    box.querySelectorAll("[data-p]").forEach(el=>el.addEventListener("click",()=>assign(el.dataset.p)));
    function assign(ch){if(!T.subSel)return;for(const k of Object.keys(T.subMap))if(T.subMap[k]===ch)delete T.subMap[k];
      T.subMap[T.subSel]=ch;const A=D.ALPH.split("");T.subSel=A[(A.indexOf(T.subSel)+1)%26];sfx("click");redraw();}
    document.getElementById("btnFreqGuess").addEventListener("click",()=>{
      const m={};for(const ch of c.cipher.replace(/[^A-Z]/g,""))m[ch]=(m[ch]||0)+1;
      Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6).forEach(([ch],i)=>{T.subMap[ch]=D.FREQ[i];});
      toast("已按英文频率填入初始猜测");sfx("click");redraw();});
    document.getElementById("btnSubClear").addEventListener("click",()=>{T.subMap={};T.subSel=null;redraw();});
    T._keyHandler=e=>{if(view!=="cipher"||cipherId!==2||/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))return;
      const ch=e.key.toUpperCase();if(/^[A-Z]$/.test(ch)&&T.subSel){assign(ch);e.preventDefault();}};
    document.addEventListener("keydown",T._keyHandler);
  }else if(c.type==="vigenere"){
    const inp=document.getElementById("vigKey");
    inp.addEventListener("input",()=>{T.vigKey=inp.value;const k=clean(inp.value);
      document.getElementById("toolPreview").textContent=D.vigenere(c.cipher.replace(/\s+/g,""),k,true)||"（输入密钥后显示明文）";
      document.querySelectorAll(".vigtable tbody tr").forEach(tr=>{const row=tr.querySelector("th").textContent;
        tr.querySelectorAll("td").forEach(td=>td.classList.toggle("hi",k.includes(row)));});});
    document.getElementById("btnVigClear").addEventListener("click",()=>{T.vigKey="";T.showSquare=false;renderAll();});
    document.getElementById("btnVigSquare").addEventListener("click",()=>{T.showSquare=!T.showSquare;renderAll();});
    document.getElementById("btnCrib").addEventListener("click",()=>{
      const crib=clean(document.getElementById("cribText").value),pos=Math.max(1,parseInt(document.getElementById("cribPos").value,10)||1)-1;
      const ct=c.cipher.replace(/\s+/g,"");
      if(!crib||pos+crib.length>ct.length){document.getElementById("cribOut").textContent="片段超出密文范围";return;}
      let out="";for(let i=0;i<crib.length;i++)out+=D.caesar(ct[pos+i],-(crib.charCodeAt(i)-65));
      document.getElementById("cribOut").innerHTML=`由第 ${pos+1} 位推算密钥片段：<b style="color:var(--green)">${out}</b>`;sfx("click");});
  }else if(c.type==="morse"){
    const inp=document.getElementById("morseInput");
    box.querySelectorAll("[data-mk]").forEach(b=>b.addEventListener("click",()=>{T.morseInput+=b.dataset.mk;inp.value=T.morseInput;
      document.getElementById("toolPreview").textContent=decodeMorse(T.morseInput);beep(b.dataset.mk.trim()==="-"?620:640,b.dataset.mk.trim()==="-"?.18:.06);}));
    inp.addEventListener("input",()=>{T.morseInput=inp.value;document.getElementById("toolPreview").textContent=decodeMorse(T.morseInput);});
    document.getElementById("btnMorseBack").addEventListener("click",()=>{T.morseInput=T.morseInput.slice(0,-1);inp.value=T.morseInput;
      document.getElementById("toolPreview").textContent=decodeMorse(T.morseInput);});
    document.getElementById("btnMorseClear").addEventListener("click",()=>{T.morseInput="";stopMorse();renderAll();});
    document.getElementById("btnPlayMorse").addEventListener("click",()=>{playMorse(c.cipher.replace(/\s+/g,""));toast("正在播放截获脉冲…");});
    document.getElementById("btnStopMorse").addEventListener("click",stopMorse);
  }else if(c.type==="bacon"){
    document.getElementById("btnBaconBits").addEventListener("click",()=>{
      T.baconBits=!T.baconBits;renderAll();sfx("click");
    });
  }else{
    box.querySelectorAll("[data-rail]").forEach(b=>b.addEventListener("click",()=>{T.railCount=Number(b.dataset.rail);renderAll();sfx("click");}));
    document.getElementById("btnRailRev").addEventListener("click",()=>{T.railRev=!T.railRev;renderAll();sfx("click");});
  }
  document.getElementById("cipherForm").addEventListener("submit",e=>{
    e.preventDefault();const val=document.getElementById("cipherAnswer").value;
    if(!val.trim()){document.getElementById("cipherFeedback").textContent="请输入关键词。";return;}
    if(clean(val)===clean(c.answer)){
      S.ciphers.push(c.id);unlockKeyword(c.keyword);S.hours=Math.round((S.hours+.5)*10)/10;
      addXp(40);if(c.id>=5)addErosion(5);syncPages();save();sfx("ok");renderAll();
      toast(`密码 #${c.id} 破译成功 · 解锁关键词「${c.keyword}」`);
    }else{document.getElementById("cipherFeedback").textContent="✗ 校验失败。请核对明文中的关键词。";sfx("bad");}
  });
}
function renderBoard(){
  const evs=D.EVIDENCE.map(e=>{
    const got=evidenceIds().includes(e.id);
    return `<div class="ev-card" style="${got?"":"opacity:.45"}"><b>${got?"✦":"✧"} ${got?esc(e.title):"未收集证据"}</b><p>${got?esc(e.desc):`藏于 PAGE ${String(D.PAGES.findIndex(p=>p.evidence&&p.evidence.id===e.id)+1).padStart(2,"0")}`}</p></div>`;
  }).join("");
  const qs=D.FINAL_QUESTIONS.map(q=>`<div class="q-block"><h4>${esc(q.title)}</h4>
    ${q.options.map(o=>`<label><input type="radio" name="${q.id}" value="${o.id}"><span>${esc(o.text)}</span></label>`).join("")}</div>`).join("");
  return `<section class="card pad"><div class="sec-h"><span>证据链 / EVIDENCE</span><span class="tag">${evidenceIds().length}/${D.EVIDENCE.length}</span></div><div class="ev-grid">${evs}</div></section>
  <section class="card pad"><div class="sec-h"><span>最终推理 / FINAL DEDUCTION</span><span class="tag amber">提交后结案</span></div>
    <p class="hint" style="margin-bottom:11px">回答 ${D.FINAL_QUESTIONS.length} 项核心问题。证据越完整、推理越准确，结局越接近真相；集齐 8 个 EX 彩蛋与洞察 3 级，或许还能按下回发键。结案后仍可重新提交推理。</p>
    ${qs}
    <div class="row" style="margin-top:6px"><button class="btn primary" id="btnDeduce">提交最终推理</button>
      ${S.ending?`<span class="hint" style="color:var(--green)">当前记录：${esc(D.ENDINGS[S.ending].title)}</span>`:""}</div></section>`;
}

/* ---------- ending ---------- */
function deduce(){
  const ans={};let picked=0;
  for(const q of D.FINAL_QUESTIONS){const el=document.querySelector(`input[name="${q.id}"]:checked`);if(el){ans[q.id]=el.value;picked++;}}
  if(picked<D.FINAL_QUESTIONS.length){toast(`请完成全部 ${D.FINAL_QUESTIONS.length} 项推理后再提交`);return;}
  const correct=D.FINAL_QUESTIONS.filter(q=>ans[q.id]===q.correct).length;
  const ev=evidenceIds().length,exCount=S.seenPages.filter(x=>x[0]==="e").length;
  let key;
  if(correct===4&&ev>=11&&exCount===8&&S.stats.insight>=3)key="seventh";
  else if(correct===4)key=ev>=10?"truth":"partial";
  else if(correct===3)key="mixed";
  else key="cover";
  if(!S.ending){addXp(50);syncPages();}
  S.ending=key;addErosion(key==="cover"?6:3);save();sfx("ok");
  const e=D.ENDINGS[key],best=key==="truth"||key==="seventh";
  document.getElementById("modalBody").innerHTML=`
    <div class="sec-h"><span>CASE CLOSED // 结案报告</span><span class="tag">${e.rank}</span></div>
    <h3>${esc(e.title)}</h3>
    ${e.text.split("\n\n").map(p=>`<p>${esc(p)}</p>`).join("")}
    <div class="secret"><div class="pt">推理正确 ${correct}/${D.FINAL_QUESTIONS.length} · 证据 ${ev}/${D.EVIDENCE.length} · 档案 ${S.seenPages.length}/${D.PAGES.length} · EX ${exCount}/8 · 侵蚀 ${S.erosion}%</div>
      <div style="font-size:12px;color:var(--muted);margin-top:4px">调查时长 ${S.hours.toFixed(1)}h · 等级 Lv.${S.level} · 已解锁关键词 ${S.keywords.length}</div></div>
    ${!best?`<p class="hint">提示：还有更完整的证据链与隐藏结局等待发掘。可继续检索、收集 EX、分配洞察属性后重新提交推理。</p>`:""}
    <div class="row" style="justify-content:flex-end;margin-top:14px">
      <button class="btn" id="btnEndClose">继续调查</button>
      ${!best?`<button class="btn primary" id="btnEndRetry">重新推理</button>`:""}
    </div>`;
  document.getElementById("modalOverlay").classList.add("show");
  document.getElementById("btnEndClose").addEventListener("click",()=>document.getElementById("modalOverlay").classList.remove("show"));
  const r=document.getElementById("btnEndRetry");if(r)r.addEventListener("click",()=>document.getElementById("modalOverlay").classList.remove("show"));
}

/* ---------- main render ---------- */
function renderAll(){
  syncPages();
  if(T._keyHandler){document.removeEventListener("keydown",T._keyHandler);T._keyHandler=null;}
  stopMorse();
  renderHud();renderNav();renderSearchNote();
  const box=document.getElementById("viewBox");
  if(view==="console")box.innerHTML=renderConsole();
  else if(view==="archive")box.innerHTML=renderArchive();
  else if(view==="forum")box.innerHTML=renderForum();
  else if(view==="mail")box.innerHTML=renderMail();
  else if(view==="news")box.innerHTML=renderNews();
  else if(view==="ex")box.innerHTML=renderEx();
  else if(view==="npc")box.innerHTML=renderNpc();
  else if(view==="cipher")box.innerHTML=renderCipher();
  else if(view==="board")box.innerHTML=renderBoard();
  // delegated events
  box.querySelectorAll("[data-kw]").forEach(b=>b.addEventListener("click",()=>{
    document.getElementById("searchInput").value=b.dataset.kw;doSearch(b.dataset.kw);
  }));
  box.querySelectorAll("[data-doc]").forEach(b=>b.addEventListener("click",()=>{docId=b.dataset.doc;renderAll();}));
  box.querySelectorAll("[data-npc]").forEach(b=>b.addEventListener("click",()=>{npcId=b.dataset.npc;renderAll();sfx("click");}));
  box.querySelectorAll("[data-cid]").forEach(b=>b.addEventListener("click",()=>{cipherId=Number(b.dataset.cid);renderAll();sfx("click");}));
  box.querySelectorAll("[data-choice]").forEach(b=>b.addEventListener("click",()=>{
    const [nid,nod,idx]=b.dataset.choice.split(":");
    const n=NPC_BY_ID[nid],node=n.nodes.find(x=>x.id===nod),ch=node.choices[Number(idx)];
    const key=nid+":"+nod;
    if(S.talkLog[key]===undefined){
      S.trust[nid]=(S.trust[nid]||0)+(ch.trust||0);
      addXp(ch.xp||0);S.hours=Math.round((S.hours+1)*10)/10;
      if(n.horror)addErosion(3);
      S.talkLog[key]=Number(idx);
      if(ch.keyword)unlockKeyword(ch.keyword);
      sfx("ok");
    }
    syncPages();save();renderAll();
    if(ch.keyword)toast(`获得关键词「${ch.keyword}」`);
  }));
  box.querySelectorAll("[data-stat]").forEach(b=>b.addEventListener("click",()=>{
    if(S.points<=0)return;const k=b.dataset.stat;S.stats[k]++;S.points--;save();sfx("ok");
    syncPages();renderAll();toast(`${k.toUpperCase()} 提升至 ${S.stats[k]}`);
  }));
  const bd=document.getElementById("btnDeduce");if(bd)bd.addEventListener("click",deduce);
  if(view==="cipher")bindTool();
  if(lastView!==view){window.scrollTo({top:0,behavior:"auto"});lastView=view;}
  document.getElementById("notesText").value=S.note;
}

/* ---------- global bindings ---------- */
document.getElementById("btnSearch").addEventListener("click",()=>doSearch(document.getElementById("searchInput").value));
document.getElementById("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")doSearch(e.target.value);});
document.getElementById("btnHome").addEventListener("click",()=>{view="console";renderAll();});
document.getElementById("btnNotes").addEventListener("click",()=>document.getElementById("notesDrawer").classList.toggle("show"));
document.getElementById("btnCloseNotes").addEventListener("click",()=>document.getElementById("notesDrawer").classList.remove("show"));
document.getElementById("notesText").addEventListener("input",e=>{S.note=e.target.value;save();});
document.getElementById("btnSound").addEventListener("click",()=>{S.sound=!S.sound;save();renderHud();if(!S.sound){stopMorse();stopDrone();}else if(S.ambient)startDrone();});
document.getElementById("btnAmbient").addEventListener("click",()=>{S.ambient=!S.ambient;save();renderHud();if(S.ambient)startDrone();else stopDrone();});
document.getElementById("btnHelp").addEventListener("click",()=>document.getElementById("helpOverlay").classList.add("show"));
document.getElementById("btnCloseHelp").addEventListener("click",()=>document.getElementById("helpOverlay").classList.remove("show"));
document.getElementById("helpOverlay").addEventListener("click",e=>{if(e.target.id==="helpOverlay")e.target.classList.remove("show");});
document.getElementById("modalOverlay").addEventListener("click",e=>{if(e.target.id==="modalOverlay")e.target.classList.remove("show");});
document.getElementById("btnReset").addEventListener("click",()=>{
  if(!confirm("确定清空调查进度、等级与笔记，重新开始吗？"))return;
  S=fresh();T.caesarShift=0;T.subMap={};T.subSel=null;T.vigKey="";T.morseInput="";T.railCount=2;T.railRev=false;
  stopDrone();showWarning("");
  view="console";docId=null;cipherId=1;npcId="luoping";searchNote="";
  save();renderAll();window.scrollTo({top:0});toast("调查已重置");
});
/* 克制的定时异化：侵蚀达到 60% 后，偶发一条终端回显 */
setInterval(()=>{
  if(S.erosion<60||!document.getElementById("echoWarning"))return;
  if(Math.random()<.22){
    const lines=["对讲机：今晚是不是你值班？","终端：上一次值班员：沈渡","载波倒计时：00:47 · 重复","缓冲区发现 1 条尚未生成的页面"];
    showWarning(lines[Math.floor(Math.random()*lines.length)]);
    setTimeout(()=>{if(S.erosion<100)showWarning("");},4200);
  }
},47000);
window.addEventListener("beforeunload",save);
renderAll();

/* 供自动化校验 */
window.__ECHO_ENGINE__={S,D,isPageVisible,isCipherReady,doSearch,deduce};
})();
