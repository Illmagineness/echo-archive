/* 回声档案：第七频道 — 静态游戏数据（无外部依赖） */
window.ECHO_DATA = (function(){
"use strict";
const ALPH="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MORSE={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--.."};
const FREQ="ETAOINSHRDLCUMWFGYPBVKJXQZ";

function shiftChar(ch,n){return ALPH[((ch.charCodeAt(0)-65+n)%26+26)%26];}
function caesar(t,s){return t.toUpperCase().replace(/[A-Z]/g,c=>shiftChar(c,s));}
function keyedAlphabet(key){const seen=new Set();let o="";for(const c of (key||"").toUpperCase().replace(/[^A-Z]/g,"")){if(!seen.has(c)){seen.add(c);o+=c;}}for(const c of ALPH)if(!seen.has(c))o+=c;return o;}
function substituteEncrypt(t,key){const ka=keyedAlphabet(key);return t.toUpperCase().replace(/[A-Z]/g,c=>ka[ALPH.indexOf(c)]);}
function vigenere(t,key,dec){const k=(key||"").toUpperCase().replace(/[^A-Z]/g,"");if(!k)return t.toUpperCase().replace(/[^A-Z ]/g,"");let j=0;return t.toUpperCase().replace(/[A-Z]/g,c=>{const s=k.charCodeAt(j%k.length)-65;j++;return shiftChar(c,dec?-s:s);});}
function railFenceEncrypt(t,rails){const c=t.toUpperCase().replace(/[^A-Z]/g,"");if(rails<2||rails>c.length)return c;const rows=Array.from({length:rails},()=>[]);let row=0,dir=1;for(const ch of c){rows[row].push(ch);if(row===0)dir=1;else if(row===rails-1)dir=-1;row+=dir;}return rows.map(r=>r.join("")).join("");}
function railFenceDecrypt(t,rails){const c=t.toUpperCase().replace(/[^A-Z]/g,""),n=c.length;if(rails<2||rails>n)return c;const pat=[];let row=0,dir=1;for(let i=0;i<n;i++){pat.push(row);if(row===0)dir=1;else if(row===rails-1)dir=-1;row+=dir;}const cnt=new Array(rails).fill(0);for(const r of pat)cnt[r]++;const rows=[];let idx=0;for(let r=0;r<rails;r++){rows.push(c.slice(idx,idx+cnt[r]).split(""));idx+=cnt[r];}const cur=new Array(rails).fill(0);let o="";for(const r of pat)o+=(rows[r][cur[r]++]||"");return o;}
function group(s,n){const c=String(s).toUpperCase().replace(/[^A-Z]/g,""),o=[];for(let i=0;i<c.length;i+=n)o.push(c.slice(i,i+n));return o.join(" ");}
function reverse(s){return s.split("").reverse().join("");}
function textToMorse(t){return t.toUpperCase().replace(/[^A-Z ]/g,"").trim().split(/\s+/).map(w=>w.split("").map(c=>MORSE[c]).join(" ")).join(" / ");}

/* 密码闸门：密文由明文运行时生成，保证与答案严格一致 */
const CIPHERS=[
  {id:1,title:"7.24 MHz 截获报文 #1",type:"caesar",plain:"THE FIRST DOOR OPENS AT DAWN",answer:"DAWN",keyword:"黎明",param:{shift:7},
   brief:"值班终端自动录入的短波报文。空格被重新分组为每 5 字母一块，字符整体发生固定位移。",
   unlockAfter:"start"},
  {id:2,title:"夜航论坛加密私信",type:"substitution",plain:"FOLLOW THE SILENT WIRE",answer:"SILENT",keyword:"静默",param:{key:"ECHO"},
   brief:"从「旧频点」的旧帖里翻出的私信。字母表被一次性重排，词间空格保留。",
   unlockAfter:"kw:ECHO"},
  {id:3,title:"B2 密库口令页",type:"vigenere",plain:"THE VAULT CODE IS MERIDIAN",answer:"MERIDIAN",keyword:"子午线",param:{key:"ECHO"},
   brief:"密库终端打印出来的口令校验页。同一个字母在不同位置对应不同密文，密钥循环使用。",
   unlockAfter:"kw:密库"},
  {id:4,title:"脉冲记录纸带（无间隔）",type:"morse",plain:"THE NORTH STAR IS FALSE",answer:"NORTH",keyword:"北极星",param:{},
   brief:"老式电传机打出的点划纸带，字母与词间空格全部粘连。需手动切分。",
   unlockAfter:"kw:摩尔斯"},
  {id:5,title:"母带末尾的通行口令",type:"rail",plain:"ECHO NEVER SLEEPS",answer:"ECHO NEVER SLEEPS",keyword:"回声永不眠",param:{rails:3,reversed:true},
   brief:"03:12 母带最后 3 秒叠加的口令，先作之字形排列，又被整串倒序写入。",
   unlockAfter:"cipher:4"}
];
CIPHERS.forEach(c=>{
  if(c.type==="caesar")c.cipher=group(caesar(c.plain,c.param.shift),5);
  else if(c.type==="substitution")c.cipher=substituteEncrypt(c.plain,c.param.key);
  else if(c.type==="vigenere")c.cipher=group(vigenere(c.plain,c.param.key,false),5);
  else if(c.type==="morse")c.cipher=textToMorse(c.plain).replace(/[\s/]+/g,"").match(/.{1,40}/g).join("\n");
  else if(c.type==="rail")c.cipher=group(reverse(railFenceEncrypt(c.plain,c.param.rails)),4);
});

/* 关键词 → 解锁页面（别名共用） */
const KEYWORD_MAP={
  "周砚":["p05"], "罗屏":["p06"], "北辰计划":["p07"], "回声号":["p08"],
  "磁带":["p09"], "夜航":["f02"], "ECHO":["f03"], "回声":["f03"],
  "黎明":["p04"], "DAWN":["p04"],
  "静默":["f04"], "SILENT":["f04"],
  "叶知秋":["p11"], "维吉尼亚":["p12"], "VIGENERE":["p12"], "密库":["p13"],
  "子午线":["p14"], "MERIDIAN":["p14"],
  "母带":["m04"], "不要播":["m05"], "摩尔斯":["p15"], "MORSE":["p15"],
  "北极星":["p16"], "NORTH":["p16"], "星图":["f05"], "唐骁":["p17"],
  "求救":["p18"], "回声永不眠":["p20"], "ECHO NEVER SLEEPS":["p20"],
  "委员会":["m06"], "销毁":["p21"], "维护工单":["m07"],
  "委托":["m02"], "录音":["m03"],
  "404":["ex01"], "九宫格":["ex02"], "拾音者":["ex03"], "47":["ex04"], "不要回头":["ex05"]
};

/* 线索提示型关键词（不解锁页面，给出叙事反馈） */
const FLAVOR_KW={
  "03:12":"终端只回显一行残缺的时间码：03:12:??。母带标签上被人用红笔划掉了秒数。",
  "7.24 MHz":"旧频段登记表显示：7.24 MHz 自 2102 年起被划为「静默备用频」，2149 年 5 月 16 日 22:04 首次出现载波。",
  "白沙站":"白沙地面监听站，建于 2098 年，名义上负责近地轨道遥测；现有编制 4 人。",
  "苏晚":"夜航 BBS 版主，前白沙站通信员，2141 年因「纪律原因」离职。论坛签名档是一串未解码的点划。",
  "陈默":"2102 年回声号总工程师，官方事故报告中列为第一殉职者。",
  "许澜":"2102 年回声号通信官，负责上行链路与密码本管理。",
  "备用电源":"回声号设计文档第 4 章：同位素温差电池可维持最低功耗信标运行 60 年。",
  "月背":"2102 年 11 月 17 日 03:12，站外深空天线曾记录到一次来自月背方向的异常回波。",
  "自动信标":"信标每 47 分钟重复发送一段 11 秒的加密脉冲，内容至今无人译出。",
  "2102":"2102 年是北辰计划关键年份：06 月回声号入轨，11 月 17 日 03:12 失联。"
};

/* 基础档案 / 论坛帖 / 邮件 / EX 彩蛋（horror-ext.js 继续扩写至 60 页） */
const PAGES=[
  {id:"p01",site:"archive",chapter:1,title:"值班交接单",date:"2149.05.16 22:00",unlock:{type:"start"},evidence:{id:"e1",title:"交接单上的异常时间戳",desc:"周砚在 21:58 签退，但监控室门禁在 22:04 才被打开；签名笔迹与平时不符。"},
   body:"接替人：沈渡（档案修复员，代号[kw:拾音者]）。交班人：[kw:周砚]（夜班工程师）。\n\n交接备注只有一行字：「7.24 MHz 又有载波了，别碰[kw:03:12]那段母带。」\n\n签名时间 21:58，可楼道的门禁记录显示，22:04 有人用周砚的卡刷开了监控室。更奇怪的是，交接单右下角被压了一个模糊的红章：[kw:白沙站]资产销毁专用。\
\n\n终端附言：本班次起，所有旧档检索需经站内关键词索引；输入文档中出现的可疑词，可调出隐藏记录。"},

  {id:"p02",site:"archive",chapter:1,title:"便签：不要相信 03:12 的录音",date:"2149.05.16 21:40",unlock:{type:"start"},
   body:"便签贴在 B2 档案室门后，纸角还带着胶带的折痕：\n\n「不要相信[kw:03:12]的录音。也不要相信[kw:不要播]三个字是写给我的。[kw:磁带]盒里还有半截没洗掉的东西。——周」\n\n背面用铅笔写着一行更小的字：从第 [kw:404] 号频道开始查，别从正面查。\n\n纸张边缘印着「[kw:北辰计划] · 内部流转」，但这份计划早在四十多年前就已解密。"},

  {id:"p03",site:"archive",chapter:1,title:"7.24 MHz 截获报文 #1",date:"2149.05.16 22:04",unlock:{type:"start"},cipher:1,
   body:"自动译码失败。系统判定为「单表固定位移」，移位量未知。\n\n原始报文见密码工作台 #1。破译后请提交报文中出现的关键词，以调取对应的门禁档案。\n\n备注：载波持续 11 秒后中断，间隔 47 分钟再次出现；上一次记录停在 [kw:47] 天前。"},

  {id:"p04",site:"archive",chapter:2,title:"旧站地下通道门禁记录",date:"2149.05.16 22:31",unlock:{type:"keyword",kw:"黎明"},
   body:"B2 通道门禁 22:31 被刷开一次，持卡人：[kw:周砚]。\n\n通道尽头的旧防火门上没有刷卡点，却留着新鲜的划痕，像被硬物撬过。门后是 2102 年封存的[kw:北辰计划]原始纸档区。\n\n值班表补充：站长[kw:罗屏]在 21:30 曾下达「夜间禁止下 B2」的口头指令，未留书面记录。"},

  {id:"p05",site:"archive",chapter:2,title:"周砚人事简档",date:"2147.09.03",unlock:{type:"keyword",kw:"周砚"},
   body:"姓名：周砚，34 岁，白沙站夜班工程师。专长：旧式磁带机、短波抗干扰。\n\n入职审查栏：其祖父周启明为 2102 年回声号地面测控组工程师，事故后调离。\n\n备注：近三个月多次申请调阅 B2 封存档案，均被[kw:罗屏]驳回。最后一次申请附件名为「[kw:维护工单]_0312」。\n\n[stat:洞察 2]补充：周砚的工号尾数 404，与便签中提到的频道号一致。"},

  {id:"p06",site:"archive",chapter:2,title:"罗屏：资产销毁内部通告",date:"2149.05.15",unlock:{type:"keyword",kw:"罗屏"},evidence:{id:"e2",title:"销毁清单上的北辰计划编号",desc:"通告要求于 05.17 02:00 前销毁编号 BC-2102-11 的全部母带与纸档，恰好覆盖 03:12 时段。"},
   body:"各班组：根据上级[kw:委员会]指示，[kw:白沙站] B2 库房内编号 BC-[kw:2102]-11 之旧介质即日起进入[kw:销毁]流程，05.17 02:00 前完成湿消磁。\n\n严禁私自复制、转存或对外通信。夜班人员不得单独进入 B2。\n\n签发：罗屏。\n\n页脚有一行手写体被涂黑，透出来还能辨出两个字：「[kw:录音]」。"},

  {id:"p07",site:"archive",chapter:2,title:"北辰计划 · 公开史料",date:"2102.02.11",unlock:{type:"keyword",kw:"北辰计划"},
   body:"北辰计划：近地—月背中继链路验证工程。主星「[kw:回声号]」于 2102 年 06 月入轨，设计寿命 15 年。\n\n总工程师：[kw:陈默]；通信官：[kw:许澜]；记录员：[kw:叶知秋]；安保官：[kw:唐骁]。\n\n2102.11.17 03:12，地面站与回声号失去全部遥测联系。官方结论：强太阳风暴造成主控舱损毁，乘员 4 人全员殉职，信号永久中断。"},

  {id:"p08",site:"archive",chapter:2,title:"回声号结构说明（节选）",date:"2102.05.20",unlock:{type:"keyword",kw:"回声号"},
   body:"第 4 章 · 应急供电：同位素温差电池独立于主反应堆，可在主舱失压后维持[kw:备用电源]与低频[kw:自动信标]运行不少于 60 年。\n\n第 7 章 · 异常回波协议：若天线接收到无法归因的[kw:月背]反射信号，须立即封存原始波形并上报总工程师，不得自行重发。\n\n第 9 章 · 密码本：本星上行链路采用周期密钥体制，基准词取自计划代号。\n\n[stat:破译 2]技术注记：基准词与计划代号同源，4 字母。"},

  {id:"p09",site:"archive",chapter:3,title:"磁带盒内衬手写频点表",date:"2149.05.16",unlock:{type:"keyword",kw:"磁带"},
   body:"磁带盒内衬的方格纸上抄着一串频点：7.24 / 9.08 / 11.32 / 03:12。\n\n最下方写着：「老人们还在[kw:夜航]上聊这个。搜 [kw:ECHO]，别搜我的名字。」\n\n另一行几乎被橡皮擦掉：「密码本不是随机表，是[kw:回声]两个字。」"},
  {id:"f01",site:"forum",chapter:2,title:"【夜航】7.24 MHz 有人还在听吗？",date:"2143.11.08",unlock:{type:"start"},
   author:"旧频点",replies:[
    {who:"旧频点",date:"2143.11.08",text:"半夜调到本地旧频段，能听见 11 秒一段的重复脉冲。有人知道那是什么吗？"},
    {who:"[kw:苏晚]",date:"2143.11.09",text:"别乱记频点。那台机器早就该拆了。真要查，去翻老帖子里的 [kw:ECHO]，那是当年密码本的基准词。"},
    {who:"路人甲",date:"2143.11.10",text:"楼上不是白沙站出来的吗？怎么一句话说一半…"},
    {who:"旧频点",date:"2143.11.11",text:"懂了。顺手把当年一段加密私信贴在下面，谁有旧工具试试：见档案 #2。"}
   ],body:"主题：半夜的 7.24 MHz 脉冲（[kw:夜航]旧帖归档）"},

  {id:"f02",site:"forum",chapter:3,title:"夜航 BBS 版规与旧帖索引",date:"2144.01.02",unlock:{type:"keyword",kw:"夜航"},
   author:"[kw:苏晚]",body:"本版只谈短波、旧设备与公开史料。禁止讨论 B2 封存档案与未解密母带。\n\n旧帖归档索引：\n· 「谁还记得 ECHO 替换表」→ 已移至加密区\n· 「[kw:九宫格]输入法与老式备忘录」→ 普通闲聊\n· 注明「[kw:不要回头]」的帖子请务必按编号顺序读。\n\n版主签名：信号不会说谎，转述信号的人会。"},

  {id:"f03",site:"forum",chapter:3,title:"谁还记得 ECHO 替换表？",date:"2142.06.19",unlock:{type:"keyword",kw:"ECHO"},
   author:"天线影子",replies:[
    {who:"天线影子",date:"2142.06.19",text:"2102 年那批通信兵培训时发过一张替换表，用计划代号做关键词生成字母表。有人还留着吗？"},
    {who:"[kw:苏晚]",date:"2142.06.20",text:"有。发私信给你了。顺带说一句，最后管这张表的人叫 [kw:叶知秋]，她留过一份船员名单残页。"},
    {who:"系统",date:"2149.05.16",text:"该用户已离职；其私信已由档案修复终端恢复，见密码工作台 #2。"}
   ],body:"主题：旧密码本的构造方式"},

  {id:"p10",site:"archive",chapter:3,title:"加密的论坛私信（恢复件）",date:"2142.06.20",unlock:{type:"keyword",kw:"ECHO"},cipher:2,
   body:"发件人：苏晚 → 天线影子。\n\n正文为单表替换密文，空格保留。破译后提交其中的关键词，可调取被删帖的备份。\n\n附注：替换表关键词见帖名。"},

  {id:"f04",site:"forum",chapter:3,title:"被删帖备份：静默导线",date:"2142.07.01",unlock:{type:"keyword",kw:"静默"},
   author:"[kw:苏晚]",body:"有人问我为什么离开白沙站。因为 2141 年我替一位工程师校过一段旧报文，用的是[kw:维吉尼亚]周期密钥，报头写着「THE」。\n\n那份报文后来被定为「不应存在」。我保存的副本里提到了 [kw:密库] 和 [kw:叶知秋]。\n\n别去问[kw:罗屏]，去问 B2 的锁。"},

  {id:"p11",site:"archive",chapter:3,title:"2102 年船员名单（残页）",date:"2102.10.30",unlock:{type:"keyword",kw:"叶知秋"},
   body:"纸页只剩左半边，边缘有烧灼痕。\n\n总工程师 [kw:陈默]｜通信官 [kw:许澜]｜记录员 [kw:叶知秋]｜安保官 [kw:唐骁]。\n\n备注栏：叶知秋兼任 03:12 时段磁带记录；许澜持有上行链路密码本；唐骁负责星图校准复核。\n\n铅笔补记：「若上行链路被切断，谁能在地面复现信标？」"},

  {id:"m01",site:"mail",chapter:1,title:"匿名委托（第 1 封）",date:"2149.05.15 19:12",unlock:{type:"start"},
   body:"收件人：沈渡（[kw:拾音者]）。\n\n白沙站即将裁撤，B2 库房本周完成[kw:销毁]。昨夜 7.24 MHz 恢复[kw:录音]载波，值班工程师[kw:周砚]下落不明。\n\n[kw:委托]内容：在销毁前查清 2102.11.17 [kw:03:12] 发生了什么，以及周砚去了哪里。报酬从优，身份保密。\n\n落款：一个仍在听的人。"},

  {id:"m02",site:"mail",chapter:2,title:"委托附件：保密条款",date:"2149.05.15 19:13",unlock:{type:"keyword",kw:"委托"},
   body:"条款第三条：不得向站长[kw:罗屏]出示本邮件。\n\n条款第五条：若调查触及「[kw:委员会]」字样，请将结论写入值班终端，而非提交书面报告。\n\n附件末行：B2 的锁不认人，只认口令。口令藏在旧密码手册的周期系统里。"},

  {id:"m03",site:"mail",chapter:3,title:"周砚发来的定时邮件",date:"2149.05.16 21:55（定时）",unlock:{type:"keyword",kw:"录音"},
   body:"沈渡，如果你收到这封，说明我已经没机会当面说了。\n\n[kw:不要播]那段母带不是命令，是警告。03:12 的真相被写进了 B2 [kw:密库]的口令页，用的是老式[kw:维吉尼亚]周期密钥。密钥四个字母，和「回声」同源。\n\n报头是 THE，你可以从报头反推密钥。\n\n——周砚"},

  {id:"p12",site:"archive",chapter:3,title:"密码分析手册 · 周期密钥",date:"2095.04.18",unlock:{type:"keyword",kw:"维吉尼亚"},
   body:"维吉尼亚体制：设密钥 k = k₁k₂…kₘ 循环使用，则 Cᵢ = Pᵢ + kᵢ (mod 26)。\n\n已知明文攻击（Crib）：若已知报文以「THE」开头，则 k₁k₂k₃ = C₁−T, C₂−H, C₃−E。\n\n手册边缘有一句批注：「回声号那批人总爱用 [kw:子午线] 做口令词。」"},

  {id:"p13",site:"archive",chapter:4,title:"B2 密库口令校验页",date:"2149.05.16",unlock:{type:"keyword",kw:"密库"},cipher:3,
   body:"终端打印纸：请输入周期密钥以还原校验口令。\n\n提示：报头为 THE，密钥长度 4，基准词与计划代号同源。\n\n破译后提交口令中的关键词，以调取 B2 门禁记录。"},

  {id:"p14",site:"archive",chapter:4,title:"B2 密库门禁解锁记录",date:"2149.05.16 23:07",unlock:{type:"keyword",kw:"子午线"},evidence:{id:"e4",title:"B2 密库门禁解锁记录",desc:"23:07，有人用正确口令打开了 B2 密库并取走 03:12 母带；刷卡记录却显示门禁处于「离线维护」状态。"},
   body:"23:07，B2 密库开启。操作方式：口令校验（非刷卡）。\n\n取走物品：BC-2102-11 / [kw:母带] 一盘，标签「[kw:03:12] · [kw:不要播]」。\n\n异常：门禁日志同时间段标记为「离线维护」，即系统声称当时无人进出。\n\n[stat:洞察 2]页脚残留一行操作员工号：404 —— 周砚。"},

  {id:"m04",site:"mail",chapter:4,title:"许澜致叶知秋的未发送邮件",date:"2102.11.16 23:41",unlock:{type:"keyword",kw:"母带"},
   body:"发件箱草稿，从未发出。\n\n「知秋：03:12 那次[kw:月背]回波我复核了三遍，波形尾部叠着一段不属于 2102 年的编码。陈默让我封存原始带，标上[kw:不要播]。\n\n如果明天我没能下舱，记得把带子的最后三秒留下来。」\n\n附件被剥离，仅存一个文件名：MORSE_TAIL.TXT"},

  {id:"m05",site:"mail",chapter:4,title:"音频修复单：03:12 / 不要播",date:"2149.05.17 00:18",unlock:{type:"keyword",kw:"不要播"},
   body:"修复员：周砚（未完成）。\n\n母带最后 11 秒为纯电报脉冲，[kw:摩尔斯]码，但字母与词间空格在多次转录中被抹平。\n\n备注：「破译这段能拿到校准坐标，顺便验证一件事——[kw:星图]到底是谁改的。」"},

  {id:"p15",site:"archive",chapter:4,title:"脉冲记录纸带（无间隔）",date:"2149.05.17 00:20",unlock:{type:"keyword",kw:"摩尔斯"},cipher:4,
   body:"纸带宽 19 mm，连续点划共 47 个符号，无字母间隔、无词间隔。\n\n工作台 #4 可插入空格切分，也可播放音频辅助听辨。\n\n破译后提交其中的方向词，以调取星图差错报告。"},

  {id:"p16",site:"archive",chapter:5,title:"星图校准差错报告",date:"2102.11.10",unlock:{type:"keyword",kw:"北极星"},evidence:{id:"e5",title:"星图校准差错报告",desc:"2102.11.10，回声号星图基准被人为偏移 2.3°，签核人唐骁，复核栏却为空。"},
   body:"工程复核：回声号定向天线指向偏差 2.3°，将导致上行链路错过地面接收窗。\n\n处理意见：按[kw:唐骁]提交的修正表重写入星图基准。\n\n异常：修正表把「[kw:北极星]」标为不可用基准，理由栏写着「它不是它看起来的样子」。复核栏签字为空。\n\n[stat:洞察 2]墨迹鉴定：签字笔压与总工程师[kw:陈默]的批注一致。"},

  {id:"p17",site:"archive",chapter:5,title:"安保官唐骁的核查笔记",date:"2102.11.18",unlock:{type:"keyword",kw:"唐骁"},evidence:{id:"e6",title:"唐骁：上行链路被手动切断",desc:"唐骁在事故次日记录：03:12 后陈默在主控室手动断开了上行链路，并禁止重连。"},
   body:"2102.11.18，地面回收的纸档，唐骁手写。\n\n「官方说太阳风暴烧了主控。可 03:12 之后，上行链路是被人从内部手动切断的，开关在总工台。我看见[kw:陈默]按下去的。\n\n他说：『不能回发，回了就等于把它带进来。』\n\n我问『它』是什么，他让我去看[kw:叶知秋]的磁带，最后一句里有[kw:求救]。」"},

  {id:"f05",site:"forum",chapter:5,title:"夜航旧帖：北极星为什么是假的？",date:"2140.03.14",unlock:{type:"keyword",kw:"星图"},
   author:"[kw:苏晚]",replies:[
    {who:"苏晚",date:"2140.03.14",text:"有人问过我，为什么回声号当年的信标总偏着一点。因为有人故意把基准星挪走了，好让后来的搜救船找不到它。"},
    {who:"天线影子",date:"2140.03.15",text:"那他们想藏什么？"},
    {who:"苏晚",date:"2140.03.16",text:"藏一句[kw:求救]。当年记录员留过一段转写，缺了几个字，完整口令压在母带最后。别告诉站里的人。"}
   ],body:"主题：关于 2102 年星图偏移"},

  {id:"p18",site:"archive",chapter:5,title:"03:12 录音的文字转写（缺字）",date:"2102.11.17 03:12",unlock:{type:"keyword",kw:"求救"},
   body:"转写稿，多处缺字：\n\n「……这里还有人……不要回发……[kw:回声]……永不……」\n\n后半句被磁粉脱落抹去，只在母带最后 3 秒以数字口令形式叠写。\n\n纸页底部盖着 [kw:叶知秋] 的记录章，旁边是一行极小的字：「若有人听见，请把口令交给[kw:不要回头]的人。」"},

  {id:"p19",site:"archive",chapter:6,title:"母带末尾的通行口令",date:"2149.05.17 00:41",unlock:{type:"cipher",id:4},cipher:5,
   body:"从 03:12 母带末尾提取的数字叠层：字符先按之字形写入若干栏，随后整串倒序。\n\n工作台 #5 可切换栏数与倒序开关。\n\n破译并提交完整口令，可调出回声号自动信标日志的最后一页。"},

  {id:"p20",site:"archive",chapter:6,title:"回声号自动信标日志（最后一页）",date:"2149.05.16 22:04",unlock:{type:"keyword",kw:"回声永不眠"},
   body:"日志时间戳从 2102.11.17 03:12 直接跳到 2149.05.16 22:04，中间 47 年只有每 47 分钟一次的自动重发计数。\n\n最后一条：\n「备用电池余量 11%。信标继续。若地面有人解码，请查看 B2 交接链。」\n\n批注：所谓[kw:委员会]，并非 2149 年才成立；它从 2102 年起就负责封存此次事件。\n\n[stat:洞察 2]页边有一句被划掉的话：「[kw:不要回头]。」"},

  {id:"m06",site:"mail",chapter:6,title:"罗屏致委员会的请示",date:"2149.05.16 23:50",unlock:{type:"keyword",kw:"委员会"},
   body:"「关于 BC-2102-11 母带及值班员周砚一事：\n\n周砚已于昨夜取走母带并破坏 B2 离线日志。已按预案限制其站内权限，暂不报警，避免频段外泄。\n\n请求批准 05.17 02:00 前完成全部[kw:销毁]，并以设备故障结案。\n\n另：新一期值班员人选已定，若沈渡继续追查，建议一并处理。」\n\n回执栏空白，但收件地址指向一个不存在的内部域。"},

  {id:"p21",site:"archive",chapter:6,title:"销毁清单：2149.05.17 02:00",date:"2149.05.16 23:58",unlock:{type:"keyword",kw:"销毁"},
   body:"清单共 14 项，第 7 项被红笔圈出：BC-2102-11 / 03:12 原始母带 / 状态「待取回」。\n\n第 14 项：B2 值班室纸档一箱，附注「含周砚[kw:维护工单]与旧值夜表」。\n\n清单末尾手写：「沈渡，别签交接回执。签了就轮到你守夜了。」"},

  {id:"m07",site:"mail",chapter:6,title:"周砚留下的维护工单",date:"2149.05.16 20:10",unlock:{type:"keyword",kw:"维护工单"},
   body:"工单号 MNT-404：检修 B2 离线日志模块。\n\n故障描述：「离线状态可被人为置位，用于掩盖非授权开门。」\n\n处理措施：「保留原始日志，镜像写入[kw:拾音者]终端缓存。」\n\n附注：「如果有人读到这张工单，说明镜像已经生效。接下来该你决定怎么处理那盘带子了。」"},

  {id:"p22",site:"archive",chapter:6,title:"隐藏页：B2 墙后的手写值夜表",date:"2102–2149",unlock:{type:"stat",stat:"insight",min:2,after:"p21"},evidence:{id:"e7",title:"B2 墙后的手写值夜表",desc:"47 年间共有 19 名值夜员在墙后留下名字，最后一行是周砚，第一行是陈默。"},
   body:"撬开防火门后的夹层，里面是一张跨越 47 年的值夜表。\n\n2102.11.17 夜：陈默（签字，批注「等我回来」）。\n2103–2148：陆续 17 个名字，多数只值一夜便调离。\n2149.05.16：周砚，批注「我不签回执」。\n\n最后一行是空白，日期已预先填好：2149.05.17。\n\n[stat:洞察 3]墨迹与你的入职登记表一致——有人提前把你的名字留了出来。"},

  {id:"p23",site:"archive",chapter:6,title:"权限档案：北辰计划真正任务书",date:"2102.01.09",unlock:{type:"stat",stat:"clearance",min:2,after:"p20"},evidence:{id:"e8",title:"北辰计划真正任务书",desc:"公开史料称北辰计划是链路验证；真正任务书要求接收并封存月背异常回波，严禁回发。"},
   body:"密级：委员会一级。\n\n任务一：建立月背中继链路。\n任务二：接收并完整记录 2102.11.17 03:12 可能出现的异常回波。\n任务三：严禁任何形式的回发、转播或公开，必要时切断上行链路，人员不得撤离。\n\n附件页脚：「回声号并非失联，它是被留在轨道上的一台录音机。47 分钟后自动重发一次，直到电池耗尽。」"},

  {id:"ex01",site:"ex",chapter:0,title:"EX-01 · 不存在的第 404 号频道",date:"??",unlock:{type:"ex",kw:"404"},
   body:"频段表第 404 行原本是空白，用紫外灯照过才显出字：\n\n「如果你查到这一页，说明你已经在用非正常方式读档。别停。真正的档案从来不在目录里。」"},
  {id:"ex02",site:"ex",chapter:0,title:"EX-02 · 旧密码本扉页",date:"2142",unlock:{type:"ex",kw:"九宫格"},
   body:"扉页贴着一张九宫格便签：2=ABC, 3=DEF……当年的人用手机键盘把 ECHO 敲成 32646。\n\n背面写着：「密钥从来不是秘密，愿意去翻旧帖的人才是。」"},
  {id:"ex03",site:"ex",chapter:0,title:"EX-03 · 沈渡的入职体检单",date:"2149.04.02",unlock:{type:"ex",kw:"拾音者"},
   body:"体检结论：夜班适应性 A，长期独处耐受 A，听力阈值优于常人。\n\n医生备注：「代号『拾音者』沿用自 2102 年旧档，上一任持该代号者未办理交接。」"},
  {id:"ex04",site:"ex",chapter:0,title:"EX-04 · 47 年的整点信号计数",date:"2102–2149",unlock:{type:"ex",kw:"47"},
   body:"有人把每一次 47 分钟间隔的载波都记在挂历上，密密麻麻记了 47 年。\n\n最后一页只写：「今天轮到谁听？」"},
  {id:"ex05",site:"ex",chapter:0,title:"EX-05 · 终端的最后一行",date:"2149.05.17",unlock:{type:"ex",kw:"不要回头"},
   body:"终端在 02:00 前会弹出一行没有来源的提示：\n\n「不要回头。回头的不是你，是上一次的值夜员。」\n\n按回车后，光标停在一盏亮着的红灯上。"}
];

/* NPC 对话：选项可提升信任、给出关键词或线索 */
const NPCS=[
  {id:"luoping",name:"罗屏",role:"白沙站站长",intro:"「档案修复员？B2 的东西本周就清完了，你不必白跑一趟。」",
   nodes:[
    {id:"root",text:"「周砚昨夜没签退。你知道他去哪了吗？」",choices:[
      {text:"出示交接单上的异常时间戳（需证据 e1）",needEvidence:"e1",trust:2,xp:20,reply:"罗屏的目光在 22:04 上停了两秒：「门禁故障，老毛病。别把巧合写成报告。」",next:"push"},
      {text:"直接问 2102 年 03:12 的母带",trust:-1,xp:10,reply:"「那盘带子四十多年前就消磁了。你再提，我就按违纪处理。」",next:"push"},
      {text:"先不追问，记下他的反应",trust:1,xp:8,reply:"他松了口气，转身时把一份[kw:销毁]通告留在了桌角。",next:"done"}
    ]},
    {id:"push",text:"「你到底想从这座旧站里拿到什么？」",choices:[
      {text:"「我只想知道，谁在 2149 年还在替 2102 年守夜。」",trust:1,xp:25,reply:"他沉默很久，最后说：「有些人拿了报酬，就得一直守着。别学周砚。」",keyword:"委员会",next:"done"},
      {text:"退出对话",trust:0,xp:0,reply:"「回去吧，值班室灯还亮着。」",next:"done"}
    ]}
   ]},
  {id:"suwan",name:"苏晚",role:"夜航 BBS 版主 · 前通信员",intro:"「你也是被那 11 秒的脉冲引来的？比我预想的晚了一点。」",
   nodes:[
    {id:"root",text:"「你在 2141 年离开白沙站，是因为 03:12 吗？」",choices:[
      {text:"「论坛旧帖里，你提到了 ECHO 替换表。」",trust:2,xp:20,reply:"「那是我留给后来人的第一把钥匙。表里关键词就是 [kw:ECHO]，去夜航翻旧帖吧。」",keyword:"ECHO",next:"done"},
      {text:"「周砚让我不要相信 03:12 的录音。」",trust:2,xp:20,reply:"「他说的对，但只对一半。录音本身是真的，被人剪掉了最后 3 秒。去查[kw:摩尔斯]脉冲。」",keyword:"摩尔斯",next:"done"},
      {text:"「罗屏说你因纪律问题离职。」",trust:-1,xp:8,reply:"「纪律？」她笑了一声，「我只是拒绝在一张销毁单上签字。」",next:"done"}
    ]}
   ]},
  {id:"qinche",name:"秦澈",role:"白沙站维修技师",intro:"「B2 的门我修不了，电子锁是委员会直接封的。」",
   nodes:[
    {id:"root",text:"「昨夜 23:07，B2 密库日志显示离线维护，但有人开了门。」",choices:[
      {text:"「离线状态能不能被人为置位？」",trust:2,xp:20,reply:"「能，只要碰得到检修口。周砚给我留过一张[kw:维护工单]，说镜像写进了你的终端。」",keyword:"维护工单",next:"done"},
      {text:"「备用电源真的能撑 47 年？」",trust:1,xp:15,reply:"「同位素电池设计寿命 60 年。所以它不是幽灵，是台还没断气的机器。」",keyword:"47",next:"done"},
      {text:"「站长让你别帮我？」",trust:1,xp:10,reply:"「他让我别帮，可我没说我不帮。B2 夹层里还压着一张旧值夜表，眼神好就自己找。」",next:"done"}
    ]}
   ]},
  {id:"yezhiqiu",name:"叶知秋（录音残响）",role:"2102 · 回声号记录员",intro:"磁带里浮出一道女声，像隔着 47 年的玻璃：「……有人在听吗？」",
   unlockAfter:"cipher:4",
   nodes:[
    {id:"root",text:"「03:12 到底收到了什么？」",choices:[
      {text:"「我听到了母带里的求救。」",trust:2,xp:30,reply:"「那不是向我们求救……是向 47 年后求救。把最后 3 秒译出来，别让[kw:回声永不眠]断在这里。」",keyword:"求救",next:"done"},
      {text:"「陈默为什么切断上行链路？」",trust:2,xp:25,reply:"「他怕回发会把异常带回地球。他把自己和我们都留在了轨道上，就为了不让那东西落地。」",keyword:"回声号",next:"done"}
    ]}
   ]}
];

/* 线索板证据 */
const EVIDENCE=[];
PAGES.forEach(p=>{if(p.evidence)EVIDENCE.push(Object.assign({page:p.id},p.evidence));});

/* 终局推理与结局 */
const FINAL_QUESTIONS=[
  {id:"q1",title:"「回声号」47 年后仍在广播的直接原因？",options:[
    {id:"a",text:"同位素备用电源驱动自动信标持续重发"},
    {id:"b",text:"有人在月面重新启用了中继站"},
    {id:"c",text:"白沙站地面设备伪造了信号"}
  ],correct:"a"},
  {id:"q2",title:"2102.11.17 03:12 究竟发生了什么？",options:[
    {id:"a",text:"太阳风暴烧毁主控舱，全员殉职"},
    {id:"b",text:"收到来自月背的异常回波，陈默手动切断上行链路并封存母带"},
    {id:"c",text:"四名船员叛逃，留下自动信标"}
  ],correct:"b"},
  {id:"q3",title:"周砚失踪与「委员会」的关系？",options:[
    {id:"a",text:"周砚主动潜逃，与委员会无关"},
    {id:"b",text:"罗屏按委员会指示限制其权限、阻止母带外泄，并将其困在站内"},
    {id:"c",text:"周砚在检修 B2 时意外失足"}
  ],correct:"b"}
];
const ENDINGS={
  truth:{id:"truth",title:"结局 A · 让回声被听见",rank:"TRUE END",
    text:"你在 02:00 前把完整母带、星图差错与北辰任务书镜像推送至全部公开频段。47 分钟后，7.24 MHz 的脉冲第一次被世界听见。\n\n三周后，国际联合调查组接管白沙站。罗屏被停职，周砚在 B2 夹层的一间备用机房里被找到——他没被带走，只是被断水断网地锁了三天，只为等一个愿意读完 60 页旧档的人。\n\n回声号仍在轨道上，每 47 分钟重发一次。但这一次，终于有人在听。"},
  partial:{id:"partial",title:"结局 B · 静默频段",rank:"NORMAL END",
    text:"你还原了 03:12 的真相，却没能把足够多的证据拼成完整链条。公开的版本只剩「旧站设备故障」与「值班员周砚失踪」。\n\n罗屏体面退休，委员会的名字从所有记录里消失。临走那夜，你把自己名字写进了 B2 墙后的值夜表。\n\n7.24 MHz 依旧每 47 分钟响一次。你知道那是什么，但没有第二个人知道。"},
  cover:{id:"cover",title:"结局 C · 新的值班员",rank:"BAD END",
    text:"你签下了交接回执，按销毁清单完成了湿消磁，并把结论写成「设备老化导致误发」。\n\n02:00，磁带机停转，频段归于寂静。罗屏拍了拍你的肩：「做得好，下一班交给你了。」\n\n47 分钟后，红灯又亮了一次。你下意识伸手去调音量，却发现机房里只剩下你一个人，和一张早已写好日期的值夜表。"},
  mixed:{id:"mixed",title:"结局 D · 未寄出的回执",rank:"GRAY END",
    text:"你查到了大部分真相，却在关键处交出了一份模棱两可的报告：既没有全盘公开，也没有替委员会彻底抹平。\n\n周砚被找回，但拒绝再谈母带；罗屏留任，对你客气而戒备。\n\n那年冬天，一封没有收件地址的邮件躺在你的草稿箱里，标题只有两个字：「回声」。你始终没有按下发送。"}
};

const CHAPTERS=[
  {id:1,title:"到岗 · 22:00",goal:"读完交接单与便签，破译 7.24 MHz 截获报文 #1，找出第一个关键词。"},
  {id:2,title:"旧档与夜航",goal:"沿关键词检索旧站档案与夜航 BBS，找出 ECHO 替换表的线索。"},
  {id:3,title:"密库与周期密钥",goal:"破译论坛私信，查清维吉尼亚密钥，打开 B2 密库口令页。"},
  {id:4,title:"03:12 的脉冲",goal:"破译无间隔摩尔斯纸带，确认星图被人为篡改。"},
  {id:5,title:"母带的最后三秒",goal:"还原母带末尾口令，读回 47 年前的真实记录。"},
  {id:6,title:"结案 · 02:00",goal:"收集证据、分配属性点解锁隐藏档案，在 02:00 前于线索板提交最终推理。"}
];

/* 开局提示词 / 无匹配搜索的伪造 404 文案 */
const NOT_FOUND=[
  "索引未命中。旧站检索器只认文档里出现过的词，试试点选正文中的高亮关键词。",
  "404 / 该词不在销毁清单的索引范围内。换个说法，或从旧帖的评论里找线索。",
  "检索器返回空白纸带。也许它不是一个词，而是一组数字或代号。",
  "没有匹配记录。提示：并非所有线索都指向新页面，有些只是背景。"
];

return {ALPH,MORSE,FREQ,CIPHERS,KEYWORD_MAP,FLAVOR_KW,PAGES,NPCS,EVIDENCE,FINAL_QUESTIONS,ENDINGS,CHAPTERS,NOT_FOUND,
  caesar,keyedAlphabet,substituteEncrypt,vigenere,railFenceEncrypt,railFenceDecrypt,reverse,group,textToMorse};
})();
