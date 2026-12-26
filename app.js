(function(){
'use strict';
var API='',PAGE='';
/* 화면만 따로 있는 앱(WEB)은 가계부 주소를 코드에 두지 않고 휴대폰마다 한 번 받음 */
var WEB=true;
/* c: 달과 상관없는 내용, m: 달마다의 내역, ops: 아직 저장 중인 고침, d: 지금 화면에 그리는 내용 */
var S={tab:'home',who:'',cat:'',token:'',c:null,m:{},at:{},ops:[],d:null,ym:'',busy:'',last:0,seq:0,gen:0,q:'',hits:null,cal:'',day:'',page:'',nav:[],on:{}};
var $=function(id){return document.getElementById(id)};

/* 화면 조각 만들기: 글은 모두 textContent로 넣어 알림 문구가 코드로 실행되지 않음 */
function h(tag,a){
  var e=document.createElement(tag),i,c;
  for(var k in a||{}){
    if(k==='on')e.addEventListener('click',a[k]);
    else if(a[k]===true)e.setAttribute(k,'');
    else if(a[k]!==false&&a[k]!=null)e.setAttribute(k,a[k]);
  }
  for(i=2;i<arguments.length;i++){c=arguments[i];
    if(Array.isArray(c))c.flat(9).forEach(function(x){if(x)e.appendChild(x)});
    else if(c!=null&&c!==false)e.appendChild(typeof c==='object'?c:document.createTextNode(c));}
  return e;
}
var P={
  home:'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z',month:'M4 20V10M10 20V4M16 20v-8M21 20H3',
  list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  add:'M12 5v14M5 12h14',
  check:'M20 7L10 17l-5-5',
  asset:'M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h.01',
  gear:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  find:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20',x:'M6 6l12 12M18 6L6 18',
  drop:'M12 3.5s6 6.6 6 10.7a6 6 0 0 1-12 0C6 10.1 12 3.5 12 3.5z',
  down:'M5 9l7 7 7-7',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  reload:'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6'
};
function icon(n,s){
  var v=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');
  v.setAttribute('width',s||24);v.setAttribute('height',s||24);v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');
  p.setAttribute('d',P[n]);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','2.1');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');
  v.appendChild(p);return v;
}
/* 이름 옆에 그림을 붙임. 화면에만 쓰고, 서버에 보내거나 견주는 값은 늘 이름 그대로 */
function nm(n,k){var m=(k||(S.d||{}).marks||{})[n];return m?n+' '+m:n}
function won(n){return String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+$)/g,',')}
function ro(w){var c=(w.charCodeAt(w.length-1)-0xAC00)%28;return w+(c>0&&c!==8?'으로':'로')}
function amt(n){return (n<0?'-':'')+won(n)+'원'}
function put(id,x){var e=typeof id==='string'?$(id):id;e.textContent='';[].concat(x).forEach(function(c){[].concat(c).forEach(function(n){if(n)e.appendChild(n)})})}

/* 서버와 주고받기 */
function call(a,d,ok,bad){
  var b=JSON.stringify(Object.assign({a:a,t:S.token,v:4},d||{})),gen=S.gen;
  function done(r){
    if(gen!==S.gen)return;
    if(r&&r.login){forget();login(r.msg);return}
    if(!r||r.error){(bad||fail)(r&&r.error||'인터넷 연결을 확인한 뒤 다시 눌러 주세요.');return}
    ok(r);
  }
  function second(){
    if(!WEB&&window.google&&google.script&&google.script.run)google.script.run.withSuccessHandler(function(t){done(JSON.parse(t))}).withFailureHandler(function(){done(null)}).api(b);
    else done(null);
  }
  fetch(API,{method:'POST',body:b,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'}).then(function(r){return r.json()}).then(done,second);
}
function fail(m){toast(m)}
function toast(m,act,fn){
  clearTimeout(S.tt);
  put('toast',h('div',{'class':'toast',role:'status'},h('span',{},m),act&&h('button',{on:function(){put('toast',null);fn()}},act)));
  S.tt=setTimeout(function(){put('toast',null)},act?8000:3500);
}

/* 이 휴대폰의 열쇠: 주소 끝에 붙여 두면 홈 화면 아이콘으로 열 때 암호를 다시 묻지 않음 */
function remember(t){
  S.token=t;
  try{localStorage.setItem('ledger',t);if(WEB)localStorage.setItem('ledger-api',apiId(API))}catch(e){}
  if(WEB)return;  // 이 앱에서는 열쇠를 주소에 남기지 않음
  try{google.script.history.replace(null,{},'t='+t)}catch(e){try{location.hash='t='+t}catch(x){}}
}
/* 로그아웃하거나 열쇠가 끊기면 이 휴대폰에 남긴 내용까지 모두 지움 */
function forget(){
  S.gen++;S.sending=false;S.token='';S.c=S.d=null;S.m={};S.at={};S.ops=[];S.ym='';S.busy='';S.last=0;S.tab='home';S.page='';S.nav=[];S.on={};S.who=S.cat=S.addWho=S.q=S.cal=S.day='';S.hits=null;
  try{localStorage.removeItem('ledger');localStorage.removeItem('ledger-data')}catch(e){}
  if(WEB)return;
  try{google.script.history.replace(null,{},'')}catch(e){try{location.hash=''}catch(x){}}
}
/* 마지막에 본 내용을 이 휴대폰에만 남겨 두고, 다음에 열 때 먼저 보여 줌. 로그인한 열쇠가 같을 때만 씀 */
function keep(){
  try{localStorage.setItem('ledger-data',JSON.stringify({t:S.token,c:S.c,m:S.m}))}catch(e){try{localStorage.removeItem('ledger-data')}catch(x){}}
}
function day0(){var d=new Date(Date.now()+324e5);return d.toISOString().slice(0,10)}
function recall(){
  try{
    var k=JSON.parse(localStorage.getItem('ledger-data')),t=day0();
    if(!k||k.t!==S.token||!k.c||k.c.today.slice(0,7)!==t.slice(0,7)||!k.m[t.slice(0,7)])return;
    k.c.today=t;S.c=k.c;S.m=k.m;S.ym=t.slice(0,7);show();
  }catch(e){}
}
/* 가계부 주소에서 바뀌는 부분만 꺼냄. 구글 앱스 스크립트 주소가 아니면 빈 글 */
function apiId(u){var m=/^https:\/\/script\.google\.com\/(?:a\/[^\/?#]+\/)?macros\/(?:u\/\d+\/)?s\/([\w-]{20,200})\/exec$/.exec(String(u||'').trim().replace(/[?#].*$/,''));return m?m[1]:''}
function setApi(id){API='https://script.google.com/macros/s/'+id+'/exec'}
/* 주소는 # 뒤에만 둠. # 뒤는 인터넷으로 보내지지 않고, 홈 화면 아이콘에는 그대로 남아 다시 묻지 않아도 됨 */
function bootWeb(){
  if(window.top!==window.self)return;  // 다른 사이트 안에 끼워 넣으면 열지 않음
  var t='',id='',m=/[#&]a=([\w-]{20,200})(?:&|$)/.exec(location.hash);
  try{t=localStorage.getItem('ledger')||'';id=localStorage.getItem('ledger-api')||''}catch(e){}
  if(!/^[\w-]{20,}$/.test(t)||!/^[\w-]{20,200}$/.test(id))t='';
  if(!t&&m)id=m[1];
  if(!/^[\w-]{20,200}$/.test(id)){address('');return}
  setApi(id);
  if(t){put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));S.token=t;recall();load();return}
  if(inSafari())install();else knock();
}
function inSafari(){return 'standalone' in navigator&&!navigator.standalone||/KAKAOTALK/i.test(navigator.userAgent)}
/* 주소가 맞는지 보고 암호를 물음 */
function knock(){
  put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));
  call('status',{},function(r){if(r.ready)login('');else address('아직 암호를 정하지 않은 가계부예요. 주소를 다시 확인해 주세요.')},function(){address('가계부를 찾지 못했어요. 인터넷 연결을 보고, 주소를 다시 붙여 넣어 주세요.')});
}
function address(msg){
  put('tabs',null);put('over',null);
  var i=h('input',{'class':'in',id:'api',type:'url',inputmode:'url',autocomplete:'off',autocapitalize:'off',placeholder:'https://script.google.com/…'}),er=h('div',{'class':'err',role:'alert'},msg||'');
  put('main',h('div',{'class':'login'},h('h1',{},'부부 가계부'),h('p',{'class':'sub'},'이 휴대폰에서 처음 여는 거예요. 가계부 주소를 한 번만 붙여 넣어 주세요.'),h('label',{'for':'api'},'가계부 주소'),i,er,
    h('button',{'class':'btn',on:function(){
      var id=apiId(i.value);if(!id){er.textContent='script.google.com으로 시작하고 /exec로 끝나는 주소를 붙여 넣어 주세요.';return}
      setApi(id);history.replaceState(null,'','#a='+id);
      if(inSafari())install();else knock();
    }},'다음')));
}
function install(){
  var kakao=/KAKAOTALK/i.test(navigator.userAgent);
  put('main',h('div',{'class':'login'},h('h1',{},kakao?'Safari로 열어 주세요':'홈 화면에 추가하세요'),
    h('p',{'class':'sub'},kakao?'카카오톡 안에서는 홈 화면에 추가할 수 없어요.':'암호는 새 아이콘으로 연 다음에 한 번만 넣으면 돼요.'),
    h('ol',{'class':'steps'},(kakao?['오른쪽 아래 메뉴에서 Safari로 열기를 눌러요.']:['공유 버튼을 눌러요. 안 보이면 ··· 버튼을 먼저 눌러요.','홈 화면에 추가를 눌러요. 웹 앱으로 열기가 보이면 켜 두고, 추가를 눌러요.','홈 화면에 새로 생긴 가계부 아이콘을 눌러 열어요.']).map(function(x,i){return h('li',{},(i+1)+'. '+x)})),
    !kakao&&h('button',{'class':'link',on:knock},'홈 화면에 추가하지 않고 여기서 열기')));
}
/* 구글 안내 문구가 없는 앱으로 옮기기: 가계부 주소를 # 뒤에 붙인 링크를 줌 */
function moveApp(){
  sheet('새 앱으로 옮기기',[h('p',{'class':'sub'},'맨 위 회색 안내가 없는 앱이에요. 적힌 내용과 카드 알림은 그대로예요.'),
    h('ol',{'class':'steps'},h('li',{},'1. 복사를 눌러요.',copy(PAGE+'#a='+apiId(API))),h('li',{},'2. Safari를 열고 주소창에 붙여 넣어 열어요.'),h('li',{},'3. 화면에 나오는 순서대로 홈 화면에 추가해요.'),h('li',{},'4. 새 아이콘으로 열어 암호를 넣고 이름을 골라요. 잘 열리면 지금 쓰는 아이콘은 지워도 돼요.')),
    h('p',{'class':'sub'},'이 링크에는 가계부 주소가 들어 있으니 다른 사람에게 보내지 마세요.'),h('button',{'class':'btn',on:close},'닫기')]);
}
function boot(){
  if(WEB){bootWeb();return}
  var t='';
  function start(){S.token=t;recall();load()}
  try{t=localStorage.getItem('ledger')||''}catch(e){}
  if(t){if(!/^[\w-]{20,}$/.test(t)){forget();t=''}else{put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));start();return}}
  function go(hash){
    var m=/t=([\w-]{20,})/.exec(hash||'');t=m&&m[1];
    if(t){try{localStorage.setItem('ledger',t)}catch(e){}start()}else call('status',{},function(r){login('',!r.ready)},function(m){login(m)});
  }
  put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));
  if(window.google&&google.script&&google.script.url)google.script.url.getLocation(function(l){go(l.hash)});else go(location.hash);
}
function login(msg,first){
  put('tabs',null);put('over',null);
  var p=h('input',{'class':'in',type:'password',autocomplete:first?'new-password':'current-password',id:'pw'}),
      q=first&&h('input',{'class':'in',type:'password',autocomplete:'new-password',id:'pw2'}),er=h('div',{'class':'err',role:'alert'},msg||'');
  var b=h('button',{'class':'btn',on:function(){
    if(p.value.length<10){er.textContent='암호는 10자 이상이에요.';return}
    if(first&&p.value!==q.value){er.textContent='두 칸의 암호가 달라요.';return}
    b.disabled=true;er.textContent='';
    call(first?'setup':'login',{pass:p.value},function(r){pick(r,p.value)},function(m){b.disabled=false;er.textContent=m});
  }},first?'암호 정하기':'열기');
  put('main',h('div',{'class':'login'},h('h1',{},'부부 가계부'),
    h('p',{'class':'sub'},first?'두 사람이 함께 쓸 암호를 새로 지어 주세요. 다른 곳에서 쓰는 암호는 쓰지 마세요.':'두 사람이 함께 쓰는 암호를 넣어 주세요.'),
    h('label',{'for':'pw'},first?'새 암호 (10자 이상)':'암호'),p,first&&h('label',{'for':'pw2'},'한 번 더'),q,er,b,WEB&&h('button',{'class':'link',style:'margin-top:12px',on:function(){address('')}},'가계부 주소 다시 넣기')));
}
function pick(r,pass){
  put('main',h('div',{'class':'login'},h('h1',{},'누구의 휴대폰이에요?'),h('p',{'class':'sub'},'이 휴대폰에서 적는 송금과 현금에 이름이 붙어요.'),
    r.people.map(function(n){return h('button',{'class':'btn',style:'margin-top:12px',on:function(){
      call('login',{pass:pass,who:n},function(x){remember(x.token);load(function(){if(!WEB)welcome()})});
    }},nm(n,r.marks||{}))})));
}
function welcome(){
  sheet('이제 홈 화면에 추가하세요',[h('p',{'class':'sub'},'다음부터는 아이콘만 누르면 열려요. 암호를 다시 넣지 않아도 되니, 이 화면의 주소는 다른 사람에게 보내지 마세요.'),
    h('ol',{'class':'steps'},h('li',{},'1. 아래쪽 공유 버튼을 눌러요.'),h('li',{},'2. 홈 화면에 추가를 누르고, 이름을 가계부로 적어요.')),
    h('button',{'class':'btn',on:close},'알겠어요')]);
}

/* 화면 */
/* 서버에서 온 내용을 담음. 바뀐 것이 있을 때만 다시 그림 */
function store(r){
  var c=Object.assign({},r),ms=c.months,old=JSON.stringify([S.c,S.m[S.ym]]);delete c.months;delete c.ym;
  S.c=c;Object.keys(ms).forEach(function(k){S.m[k]=ms[k];S.at[k]=Date.now()});
  if(!S.ym)S.ym=r.ym;
  if(c.people.indexOf(S.who)<0)S.who='';
  if(c.people.indexOf(S.addWho)<0)S.addWho='';
  S.last=Date.now();keep();
  return old!==JSON.stringify([S.c,S.m[S.ym]]);
}
function load(then){
  var ym=S.ym||'new',seq=S.seq;
  if(S.busy===ym&&!then)return;
  S.busy=ym;
  call('home',{ym:S.ym},function(r){
    if(S.busy===ym)S.busy='';
    if(seq!==S.seq){load(then);return}  // 읽는 사이에 저장이 끝났으면 옛 내용이라 다시 읽음
    var first=!S.d||S.d.wait;if(store(r)||first)show();if(then)then();
  },function(m){
    if(S.busy===ym)S.busy='';
    if(S.d&&!S.d.wait){if(then)toast(m);return}
    put('main',h('div',{'class':'empty'},m,h('button',{'class':'btn',style:'margin-top:16px',on:function(){load(then)}},'다시 열기')));
  });
}
/* 화면에 쓸 내용 = 서버에서 온 내용 + 아직 저장 중인 고침 */
function show(all){
  if(!S.c)return;
  var now=S.c.today.slice(0,7);if(S.tab==='home'&&S.ym!==now){S.ym=now;if(!S.m[now])load()} // 홈은 언제나 이번 달
  var m=S.m[S.ym],d=Object.assign({},S.c,{ym:S.ym,tx:m?m.tx:[],prev:m?m.prev:{all:0},wait:!m});
  if(S.ops.length){d=JSON.parse(JSON.stringify(d));S.ops.forEach(function(o){o.fn(d)})}
  S.d=d;
  if(!all&&S.page==='list'&&$('hb')){put('hb',listBody());bar()}else draw();
}
/* 고친 것을 화면에 먼저 보이고 차례로 저장함. 저장하지 못하면 되돌리고 알림 */
function save(a,d,fn,ok,bad){
  S.ops.push({a:a,d:Object.assign({o:Date.now().toString(36)+Math.random().toString(36).slice(2,12)},d),fn:fn,ok:ok,bad:bad});
  close();show();pump();
}
function pump(){
  var o=S.ops[0];
  if(!o||S.sending)return;
  S.sending=true;
  call(o.a,Object.assign({ym:S.ym},o.d),function(r){
    S.sending=false;S.ops.shift();S.seq++;S.at={};if(r.home)store(r.home);else load();show();if(S.q)seek();if(o.ok)o.ok(r);pump();
  },function(m){
    S.sending=false;S.ops.shift();S.seq++;show();toast(o.bad?m:'저장하지 못해 되돌렸어요. '+m);if(o.bad)o.bad(m);load();pump();
  });
}
function here(l,x){var k=l.filter(function(y){return y.key===x.key});return k.filter(function(y){return y.row===x.row})[0]||k[0]||{}}
function without(l,x){var y=here(l,x);return l.filter(function(z){return z!==y})}
function spent(x){return x.cat!==S.d.notSpent}
function sum(l){return l.reduce(function(a,x){return a+x.amount},0)}
/* 결제일을 몰라 아직 나눠 적지 못하는 할부. 같은 사람의 같은 카드는 한 번만 물음 */
function ask0(){var k={};return (S.d.plans||[]).filter(function(x){var c=x.who+'|'+(x.card||x.shop);if(x.next||k[c])return false;k[c]=1;return true})}
/* 알림의 잔액이 적어 둔 금액과 달라, 같은 통장인지 물어볼 자산 */
function ask1(){return S.d.assets.filter(function(x){return x.ask||x.q})}
/* 바로 고르는 지갑. 이름은 서버가 보냄. 한 사람의 지갑 하나를 [잔액, 캐시백] 줄로 돌려줌 */
function wal(who,i){return [0,1].map(function(p){return S.d.assets.filter(function(x){return x.w&&x.w[0]===i&&x.w[1]===p&&x.who===who})[0]||null})}
/* 잔액과 캐시백 두 줄을 한 줄로 묶어 보임 */
function bundle(l){
  var W=S.d.wals||[],out=[];
  l.forEach(function(x){
    var w=x.w&&W[x.w[0]],g=w&&w.parts&&wal(x.who,x.w[0]);
    if(!g||!g[0]||x!==g[0]&&x!==g[1]){out.push(x);return}
    if(x===g[1])return;
    out.push(Object.assign({},x,{of:x,name:w.name,amount:x.amount+(g[1]?g[1].amount:0),note:g[1]?w.parts[0]+' '+amt(g[0].amount)+' · '+w.parts[1]+' '+amt(g[1].amount):w.parts[1]+'까지 합친 금액'}));
  });
  return out;
}
function todo(){return S.d.misc.length+S.d.review.length+ask0().length+ask1().length}
/* 화면은 첫 화면에서 눌러 들어가고, 뒤로 가기로 나옴. 돌아가면 보던 자리와 달 그대로 */
var TABS={month:1,list:1,check:1};
function at(p){S.page=p;S.tab=TABS[p]?p:'home'}
function open(p,cat){return function(){
  S.nav.push({p:S.page,y:window.pageYOffset||0,ym:S.ym,cat:S.cat,q:S.q,hits:S.hits,cal:S.cal,day:S.day,who:S.who});
  S.cat=cat||'';S.q='';S.hits=null;S.cal=S.day=S.who='';at(p);show(1);window.scrollTo(0,0);
}}
function back(){var o=S.nav.pop()||{p:'',y:0,ym:S.ym};S.cat=o.cat||'';S.q=o.q||'';S.hits=o.hits||null;S.cal=o.cal||'';S.day=o.day||'';S.who=o.who||'';S.ym=o.ym;at(o.p);show(1);window.scrollTo(0,o.y)}
function draw(){put('main',({'':home,month:month,list:list,check:check}[S.page])());bar()}
function bar(){put('tabs',h('button',{'class':'plus','aria-label':'적기',on:function(){add()}},icon('add',30)))}
function near(ym,k){var a=ym.split('-'),n=+a[0]*12+(+a[1])-1+k;return Math.floor(n/12)+'-'+('0'+(n%12+1)).slice(-2)}
function move(k){return function(){
  S.ym=near(S.ym,k);show();
  // 옆 달까지 미리 받아 두어 다음에 넘길 때도 바로 보이게 함
  var n=near(S.ym,1);
  if(!S.m[near(S.ym,-1)]||(n<=S.c.today.slice(0,7)&&!S.m[n])||Date.now()-(S.at[S.ym]||0)>60000)load();
}}
function head(title){
  var a=S.d.ym.split('-');
  return h('div',{'class':'top'},h('button',{'class':'ic',style:'margin-left:-12px','aria-label':'뒤로 가기',on:back},icon('left',24)),title?h('h1',{},title):h('div',{'class':'month',style:'margin-left:auto;margin-right:auto;padding-right:32px'},h('button',{'class':'ic','aria-label':'이전 달',on:move(-1)},icon('left',20)),
      h('b',{},(a[0]===S.d.today.slice(0,4)?'':a[0]+'년 ')+(+a[1])+'월'),h('button',{'class':'ic','aria-label':'다음 달',disabled:S.d.ym>=S.d.today.slice(0,7),on:move(1)},icon('right',20))));
}
function seg(){return h('div',{'class':'seg',role:'group','aria-label':'누구의 지출'},[''].concat(S.d.people).map(function(n){return h('button',{'class':S.who===n?'on':'','aria-pressed':S.who===n?'true':'false',on:function(){S.who=n;draw()}},n?nm(n):'전체')}))}
function mine(){return S.d.tx.filter(function(x){return !S.who||x.who===S.who})}

function month0(){return S.d.today.slice(0,7)}
function cur0(){return S.d.ym===month0()}
/* 가진 돈, 갚을 돈: 홈과 자산 탭이 같은 셈을 씀 */
function worth(){var f=function(b){return sum(S.d.assets.filter(function(x){return (x.kind===S.d.debt)===b}))},p=f(false),m=f(true);return {plus:p,minus:m,net:p-m}}
/* 수입: 들어온 돈과 배당. 종류는 서버가 정해 보냄 */
function isInc(x){return x.inc||x.got==='배당'}
function srcOf(x){return x.src||(x.inc?'수입':'배당')}
function earned(l){return -sum(l.filter(isInc))}
function pairs(l,c){return h('div',{'class':'who'+(c||'')},l.map(function(x){return h('div',{},h('span',{'class':'sub'},x[0]),h('b',{'class':'num'},amt(x[1])))}))}
function big(n){return h('div',{'class':'big'},(n<0?'-':'')+won(n),h('small',{},'원'))}
/* 둘을 더한 수입과 지출, 그 아래에 사람마다 */
function each(total){
  var line=function(n,l,c){return h('div',{'class':'tr'+(c||'')},h('span',{},n),h('b',{'class':'num'},amt(earned(l))),h('b',{'class':'num'},amt(sum(l.filter(spent)))))};
  return h('div',{'class':'tbl'},h('div',{'class':'tr th'},h('span',{}),h('span',{},'수입'),h('span',{},'지출')),
    total&&line('합계',S.d.tx,' all'),S.d.people.map(function(p){return line(nm(p),S.d.tx.filter(function(x){return x.who===p}))}));
}
/* 짧은 금액: 5만, 15.7만, 1.2억 */
function man(n){
  var a=Math.abs(n),t=function(x,u){return String(Math.round(x*10)/10)+u};
  return (n<0?'-':'')+(a>=1e8?t(a/1e8,'억'):a>=1e6?won(a/1e4)+'만':a>=9950?t(a/1e4,'만'):a>=1000?t(a/1e3,'천'):won(a));
}
function manw(n){var t=man(n);return t+(t==='0'?'':'')+'원'}
function dt(s){var a=s.split('-');return Date.UTC(+a[0],a[1]-1,+a[2])/864e5}
function dmy(n){return new Date(n*864e5).toISOString().slice(0,10)}
function dot(s){return (+s.slice(5,7))+'.'+(+s.slice(8))}
/* 그 달의 내역. 지금 화면의 달은 저장 중인 고침까지 들어 있음 */
function txOf(ym){return ym===S.d.ym?S.d.tx:(S.m[ym]||{tx:[]}).tx}
function has(ym){return ym===S.d.ym?!S.d.wait:!!S.m[ym]}
/* 이번 주기: 시작일이 1일이면 이번 달 1일부터 말일까지 */
function cycle(){
  var st=(S.d.budget||{}).start||1,t=S.d.today,ym=t.slice(0,7),from=+t.slice(8)>=st?ym:near(ym,-1),z=('0'+st).slice(-2);
  var a=from+'-'+z,b=dmy(dt(near(from,1)+'-'+z)-1),l=txOf(from);
  if(st>1)l=l.concat(txOf(near(from,1)));
  return {a:a,b:b,st:st,days:dt(b)-dt(a)+1,gone:dt(t)-dt(a)+1,left:dt(b)-dt(t),label:dot(a)+' – '+dot(b),ready:has(from),in_:l.filter(function(x){return x.date>=a&&x.date<=b&&isInc(x)&&!x.wait}),save:l.filter(function(x){return x.date>=a&&x.date<=b&&saved(x)}),tx:l.filter(function(x){return x.date>=a&&x.date<=b&&spent(x)&&!x.wait})};
}
/* 저축이나 투자로 옮긴 돈 */
function saved(x){return !spent(x)&&!x.wait&&!x.plan&&!x.cost&&!x.plus&&(x.type==='투자'||x.amount>0&&/적금|저축|청약|투자|증권|펀드|연금/.test(x.shop+' '+(x.memo||'')))}
function count(l){return l.filter(function(x){return x.amount>0}).length}
function pct(v,all){var n=all>0?Math.max(0,v/all*100):0;return String(n>=10||n===0?Math.round(n*10)/10:Math.max(.1,Math.round(n*10)/10))+'%'}
/* 분류에 맞는 그림. 처음 보는 분류는 꼬리표 그림 */
var PIC=[[/식비|장보기|마트/,'🛒'],[/외식|배달/,'🍚'],[/카페|간식|커피/,'☕'],[/생활용품|살림/,'🧻'],[/주거|공과|관리비/,'🏠'],[/통신/,'📱'],[/보험/,'☂️'],[/교통|차량|주유/,'🚗'],[/병원|약국|의료|건강/,'💊'],[/의류|미용/,'👕'],[/쇼핑/,'🛍️'],[/여가|취미|문화/,'🎬'],[/여행/,'✈️'],[/교육|도서|책/,'📚'],[/구독/,'🔁'],[/경조사|선물/,'🎁'],[/육아/,'🍼'],[/반려/,'🐾'],[/미분류/,'❔'],[/기타/,'📦']];
function pic(c){for(var i=0;i<PIC.length;i++)if(PIC[i][0].test(c))return PIC[i][1];return '🏷️'}
function group(l,f){var o={},k=[];l.forEach(function(x){var n=f(x);if(!o[n]){o[n]={name:n,sum:0,n:0,l:[]};k.push(o[n])}o[n].sum+=x.amount;if(x.amount>0&&x.plan!=='share')o[n].n++;o[n].l.push(x)});return k}
/* 묶음 하나의 내역을 아래에서 올라오는 창으로. 닫으면 보던 자리 그대로 */
function peek(t,l){var y=l.slice().sort(function(a,b){return a.date+a.time<b.date+b.time?1:-1});sheet(t,[h('p',{'class':'sub num',style:'margin:0 0 6px'},count(l)+'건 · '+amt(sum(l.filter(spent)))),h('div',{},y.map(function(x){return txRow(x,true)}))])}
function shares(rows,all,mark){return rows.map(function(g){return h('button',{'class':'share',on:function(){peek(g.name,g.l)}},h('div',{'class':'l'},h('span',{'class':'g','aria-hidden':'true'},mark(g.name)),h('span',{'class':'n'},g.name),h('b',{'class':'num'},amt(g.sum)),h('span',{'class':'p num'},pct(g.sum,all))),h('div',{'class':'bar'},g.sum>0&&h('i',{style:'width:'+Math.min(100,g.sum/Math.max(1,all)*100)+'%'})))})}
function payOf(x){
  var c=String(x.card||''),t=String(x.type||'');
  if(!c)return /현금/.test(t)?'현금':/이체|송금/.test(t)?'계좌 이체':'현금·이체';
  return c+(/신용/.test(t)&&!/카드$/.test(c)?'카드':/체크/.test(t)?' 체크':'');
}

/* 홈: 찾기, 이번 주기, 달력, 자산, 종류별 지출. 언제나 이번 달을 보여 줌 */
/* 첫 화면의 작은 그림: 래서판다 한 쌍. 새로 그린 것이고, 야구복에는 글자와 표시가 없음. 예산 안이면 응원, 넘으면 다독임, 예산이 없으면 인사 */
function pals(m){
  var B='#1F66C9',D='#3B2219',W='#FFFFFF',R='#C8622F',K='#4A2A1E',C='#FFF3E4',out=[],e=function(t,a){var n=document.createElementNS('http://www.w3.org/2000/svg',t);Object.keys(a).forEach(function(k){n.setAttribute(k,a[k])});out.push(n)};
  var line=function(d,c,w){e('path',{d:d,fill:'none',stroke:c||D,'stroke-width':w||1.6,'stroke-linecap':'round','stroke-linejoin':'round'})},dot=function(x,y,r,c,s){e('circle',{cx:x,cy:y,r:r,fill:c,stroke:s||'none','stroke-width':1.4})},egg=function(x,y,a,b,c){e('ellipse',{cx:x,cy:y,rx:a,ry:b,fill:c})};
  var up=m==='cheer',pat=m==='pat';
  [36,86].forEach(function(x,i){
    var o=i?1:-1,X=function(n){return x+o*n};
    // 줄무늬 꼬리
    line('M'+X(12)+' 72Q'+X(29)+' 72 '+X(27)+' 54',D,11.4);line('M'+X(12)+' 72Q'+X(29)+' 72 '+X(27)+' 54',R,8.8);line('M'+(X(27)-4)+' 63h8M'+(X(27)-4)+' 56h8','#F0B98A',2.6);
    var arm=function(s,hi){var a=x+s*11,h=hi?[a+s*7,40]:[a+s*3,67];line('M'+a+' 57L'+h[0]+' '+h[1],D,8);line('M'+a+' 57L'+h[0]+' '+h[1],B,5.6);dot(h[0],h[1],3.4,K,D)};
    arm(-o,up);arm(o,up||m==='hi');
    e('path',{d:'M'+(x-12)+' 77V58q0-7 7-7h10q7 0 7 7v19z',fill:W,stroke:D,'stroke-width':1.5});line('M'+x+' 53v24',B,1.7);line('M'+(x-5)+' 51.500l5 4.500 5-4.500',B,1.7);
    // 귀, 얼굴
    [-1,1].forEach(function(s){e('path',{d:'M'+(x+s*6)+' 19Q'+(x+s*13)+' 6 '+(x+s*18)+' 11Q'+(x+s*21)+' 19 '+(x+s*16)+' 27z',fill:W,stroke:D,'stroke-width':1.5,'stroke-linejoin':'round'});e('path',{d:'M'+(x+s*10)+' 20Q'+(x+s*14)+' 12 '+(x+s*16.4)+' 14.500Q'+(x+s*17.6)+' 19 '+(x+s*14.6)+' 23z',fill:K})});
    e('ellipse',{cx:x,cy:34,rx:19,ry:16.4,fill:R,stroke:D,'stroke-width':1.5});
    [-1,1].forEach(function(s){egg(x+s*13,38,4.6,5.4,C);egg(x+s*7,26.500,3,2,C);line('M'+(x+s*8.6)+' 38l'+(s*1.6)+' 7','#8E3F1D',2.4)});
    egg(x,41,7.6,6,C);
    // 모자
    e('path',{d:'M'+(x-11)+' 21q1-12 11-12t11 12z',fill:i?W:B,stroke:D,'stroke-width':1.5,'stroke-linejoin':'round'});e('path',{d:'M'+(x-12)+' 20.500h24q3 0 3 2.800h-30z',fill:B,stroke:D,'stroke-width':1.5,'stroke-linejoin':'round'});dot(x,9,1.7,i?B:W,D);
    [-1,1].forEach(function(s){var a=x+s*7.4;if(up)line('M'+(a-2.6)+' 34q2.600-3.400 5.200 0',D,2);else if(pat)line('M'+(a-2.6)+' 32.500q2.600 2.800 5.200 0',D,2);else{dot(a,33,2.3,D);dot(a+.8,32.2,.8,W)}});
    egg(x,38,2.3,1.6,D);
    if(up)e('path',{d:'M'+(x-3.2)+' 41h6.400q-.4 4.200-3.200 4.200t-3.200-4.200z',fill:'#D9534B',stroke:D,'stroke-width':1.1});else line('M'+(x-3)+' 41.500q1.500 1.800 3 0q1.500 1.800 3 0',D,1.3);
  });
  if(pat)e('path',{d:'M61 24c-3-5-9-1.500-6.300 3q1.800 2.700 6.300 6q4.500-3.300 6.300-6c2.700-4.500-3.300-8-6.300-3z',fill:'#E0665C'});
  var v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 122 77');v.setAttribute('width',101);v.setAttribute('height',64);v.setAttribute('role','img');v.setAttribute('class','pals');v.setAttribute('aria-label',{cheer:'래서판다 둘이 응원해요',pat:'래서판다 둘이 다독여요',hi:'래서판다 둘이 인사해요'}[m]);
  out.forEach(function(n){v.appendChild(n)});return v;
}
/* 첫 화면: 카드마다 숫자 하나와 막대. 누르면 그 자리에서 펼쳐짐. 순서를 바꾸거나 빼려면 아래 두 줄만 고치면 됨 */
var BIG=['spend','keep','asset'],MORE=['leak','cal','cards','side','tax'];
function home(){
  var n=todo(),c=cycle(),all=sum(c.tx),B=(S.d.budget||{}).amount||0,near7=(S.d.cards||[]).filter(function(x){return x.goal>x.sum&&dt(x.b)-dt(S.d.today)<=7});
  return [h('div',{'class':'top'},h('h1',{'class':'mon'},(+S.d.today.slice(5,7))+'월'),h('div',{'class':'pw'},c.ready&&pals(!B?'hi':all>B?'pat':pace(c,all,B)?'hi':'cheer')),h('button',{'class':'ic','aria-label':'내역 보기와 찾기',on:open('list')},icon('find',24)),h('button',{'class':'ic','aria-label':'설정',on:settings},icon('gear',24))),
    !WEB&&/^https:/.test(PAGE)&&apiId(API)&&h('button',{'class':'need',style:'background:var(--soft);color:var(--ink)',on:moveApp},h('span',{},'맨 위 안내가 없는 새 앱으로 옮기기'),icon('right',20)),
    n>0&&h('button',{'class':'need',on:open('check')},h('span',{},'확인할 것이 '+n+'건 있어요'),icon('right',20)),
    near7.length>0&&h('button',{'class':'need',on:function(){S.on.cards=1;draw();$('f-cards').scrollIntoView()}},h('span',{'class':'num'},'카드 실적이 아직 모자라요',h('em',{},near7.map(function(x){return nm(x.who)+' '+manw(x.goal-x.sum)}).join(', ')+' 더 · '+leftDays(near7[0]))),icon('down',20)),
    !c.ready?h('div',{'class':'card empty'},'불러오는 중이에요.'):BIG.map(function(k){return fold(k,c,1)}).concat(MORE.map(function(k){return fold(k,c)}))];
}
function leftDays(x){var n=dt(x.b)-dt(S.d.today);return n>0?n+'일 남음':'오늘까지'}
function fold(k,c,b){
  var x=SUM[k](c),on=!!S.on[k];if(!x)return null;
  return h('section',{'class':'card fold '+(b?'hero ':'')+'k-'+k+(on?' on':''),id:'f-'+k},
    h('button',{'class':'sum','aria-expanded':on?'true':'false',on:function(){
      if(on)delete S.on[k];else S.on[k]=1;draw();
      var e=$('f-'+k);if(on&&e.getBoundingClientRect().top<0)e.scrollIntoView();
    }},h('div',{'class':'t'},h('span',{},x.t),icon('down',20)),x.b),x.a,on&&h('div',{'class':'det'},DET[k](c)));
}
function num(v,cl){var t=won(v);return h('div',{'class':'nn '+(cl||'')+(t.length>10?' long':'')},(v<0?'-':'')+t,h('small',{},'원'))}
function foot(a,z,cl){return h('div',{'class':'f num'},h('span',{},a),z&&h('b',{'class':cl||''},z))}
function line(v,cl,mark){return h('div',{'class':'pace '+(cl||'')},h('i',{style:'width:'+Math.min(100,Math.max(0,v*100))+'%'}),mark!=null&&h('s',{style:'left:'+Math.min(99.5,mark*100)+'%'}))}
function spark(l){var hi=Math.max.apply(null,l),lo=Math.min.apply(null,l);return h('div',{'class':'sp','aria-hidden':'true'},l.map(function(n,i){return h('i',{'class':i===l.length-1?'on':'',style:'height:'+(hi===lo?60:20+(n-lo)/(hi-lo)*80)+'%'})}))}
function who1(l,w){return h('div',{'class':'wl'+(w?' lg':'')},l.map(function(x){return h('div',{},h('span',{},x[0]),h('div',{'class':'m1'+(x[3]||'')},h('i',{style:'width:'+Math.min(100,Math.max(0,x[1]*100))+'%'})),h('b',{'class':'num'},x[2]))}))}
function pace(c,all,b){var r=b?all/b:0,p=c.gone/c.days;return b&&all>b?'over':r>p*1.1&&r-p>.03?'fast':''}
function hist(){var w=worth(),m=month0(),H=(S.d.hist||[]).map(function(x){return x.ym===m?Object.assign({},x,{plus:w.plus,minus:w.minus}):x});return H.filter(function(x,i){return H.map(function(y){return y.ym}).lastIndexOf(x.ym)===i})}
function sideOf(k){var f=(S.d.flow||{})[k];return f?f.inn-(f.src[S.d.pay]||0):0}
var SUM={
  spend:function(c){
    var all=sum(c.tx),B=S.d.budget,b=B?B.amount:0,st=pace(c,all,b);
    return {t:'쓴 돈',b:[num(all),b?[line(all/b,st,c.gone/c.days),foot('예산 '+manw(b),all>b?manw(all-b)+' 넘었어요':manw(b-all)+' 남았어요',st)]:foot(c.label+' · '+count(c.tx)+'건')],
      a:B&&!b&&h('button',{'class':'set',on:budget},h('span',{},'한 달 예산 정하기'),icon('right',18))};
  },
  keep:function(c){
    var inc=earned(c.in_),left=inc-sum(c.tx);
    return {t:'남긴 돈',b:inc>0?[num(left,left<0?'neg':'pos'),line(left/inc),foot('들어온 돈 '+manw(inc)+'에서 쓴 돈을 뺐어요')]:[h('div',{'class':'n none'},'–'),foot('들어온 돈이 적히면 보여 드려요')]};
  },
  asset:function(){
    var w=worth(),H=hist(),g=grown(H,month0(),1);
    return {t:'총 자산',b:S.d.assets.length?[num(w.plus),h('div',{'class':'fr'},g==null?foot('갚을 돈을 빼면 '+manw(w.net)):foot('지난달보다',(g<0?'-':'+')+manw(Math.abs(g))),H.length>1&&spark(H.slice(-6).map(function(x){return x.plus})))]:foot('눌러서 자산을 등록해 주세요')};
  },
  leak:function(c){
    var x=leaks(c),u=x.up.filter(function(y){return y.b})[0]||x.up[0],s=sum(x.small),p=sum(x.pity),mx=u&&Math.max(u.b,u.g.sum);
    if(!u&&!x.small.length&&!x.pity.length)return {t:'새는 돈',b:foot('아직 보여 드릴 것이 없어요')};
    return {t:'새는 돈',b:[u?[h('div',{'class':'nn'},u.g.name,h('small',{'class':'up'},' +'+manw(u.d))),who1([['지난달 이맘때',u.b/mx,manw(u.b),' low'],['이번 달',u.g.sum/mx,manw(u.g.sum)]],1)]:[num(s),foot('만원 이하 작은 결제 '+count(x.small)+'건')],
      (u&&s>0||p>0)&&foot([u&&s>0?'작은 결제 '+manw(s):'',p>0?'아까운 돈 '+manw(p):''].filter(Boolean).join(' · '))]};
  },
  cal:function(){
    var t=dt(S.d.today),by={},l=[],i,mx;txOf(near(month0(),-1)).concat(txOf(month0())).forEach(function(x){if(spent(x)&&!x.wait)by[x.date]=(by[x.date]||0)+x.amount});
    for(i=6;i>=0;i--)l.push({d:dmy(t-i),n:by[dmy(t-i)]||0});mx=Math.max.apply(null,[1].concat(l.map(function(x){return x.n})));
    return {t:'달력',b:[h('div',{'class':'wk','aria-hidden':'true'},l.map(function(x,i){return h('div',{'class':i===6?'on':''},h('em',{'class':'num'},x.n?man(x.n):''),h('i',{style:'height:'+(x.n>0?Math.max(6,x.n/mx*100):2)*.56+'px'}),h('span',{},i===6?'오늘':'일월화수목금토'[new Date(dt(x.d)*864e5).getUTCDay()]))}))]};
  },
  cards:function(){
    if(!S.d.cards)return null;var C=S.d.cards.filter(function(x){return x.goal});
    return {t:'카드 실적',b:C.length?who1(C.map(function(x){return [nm(x.who),x.sum/x.goal,x.sum>=x.goal?'채웠어요':manw(x.goal-x.sum)+' 남음',x.sum>=x.goal?'':' low']})):foot(S.d.cards.length?'눌러서 카드마다 목표를 정해 주세요':'설정에 적힌 카드가 없어요')};
  },
  side:function(){
    if(!S.d.flow)return null;var ks=months6(6),v=sideOf(month0()),f=S.d.flow[month0()]||{src:{}};
    return {t:'부수입',b:[num(v),h('div',{'class':'fr'},foot(f.src[S.d.pay]?'월급 '+manw(f.src[S.d.pay])+' 말고 들어온 돈':'월급 말고 들어온 돈'),ks.length>1&&spark(ks.map(sideOf)))]};
  },
  tax:function(){
    var T=S.d.tax;if(!T)return null;var v=S.d.people.map(function(w){var o=T.who[w]||{};return (o.credit||0)+(o.check||0)+(o.local||0)}),mx=Math.max.apply(null,[1].concat(v));
    return {t:'연말정산 참고',b:[who1(S.d.people.map(function(w,i){return [nm(w),v[i]/mx,manw(v[i])]})),foot(T.year+'년 '+(T.from&&T.from.slice(5)!=='01'?mon(T.from)+'부터 ':'')+'카드와 지역화폐로 쓴 돈')]};
  }
};
/* 펼쳤을 때의 자세한 내용 */
var DET={
  spend:function(c){
    var all=sum(c.tx),B=S.d.budget||null,b=B?B.amount:0,pv=S.d.prev.all,df=all-pv,cats=group(c.tx,function(x){return x.cat}).sort(function(a,z){return z.sum-a.sum}),few=S.wide||cats.length<7?cats:cats.slice(0,6);
    return [b>0&&h('div',{'class':'four'},[['남은 예산',manw(b-all),all>b?'over':''],['하루에 쓸 수 있는 돈',all>=b?'0원':manw((b-all)/(c.left+1))],['하루 평균 쓴 돈',manw(all/c.gone)]].map(function(x){return h('div',{},h('span',{},x[0]),h('b',{'class':'num '+(x[2]||'')},x[1]))})),
      pour(c,all,b),
      c.st===1&&before().length>0&&h('p',{'class':'sub num',style:'margin:4px 0 0'},'지난달 이맘때'+(Math.round(df)===0?'와 같아요.':'보다 '+manw(Math.abs(df))+' '+(df>0?'더 썼어요.':'덜 썼어요.'))),
      cats.length>0&&[h('h2',{},'어디에 썼나'),shares(few,all,pic),cats.length>6&&h('button',{'class':'link',style:'width:100%;text-align:center',on:function(){S.wide=!S.wide;draw()}},S.wide?'줄여 보기':'나머지 '+(cats.length-6)+'개 더 보기')],
      h('div',{'class':'pair'},h('button',{'class':'btn btn2',on:open('list')},'내역 모두 보기'),b>0&&h('button',{'class':'btn btn2',on:budget},'예산 바꾸기'))];
  },
  keep:function(c){
    var F=S.d.flow||{},ks=months6(6),sv=sum(c.save);
    return [ks.length>0&&[h('div',{'class':'key'},h('span',{'class':'c0'},'들어온 돈'),h('span',{'class':'c1'},'쓴 돈')),bars(ks.map(function(k){var l=F[k].inn-F[k].out;return {n:mon(k),v:[F[k].inn,F[k].out],t:F[k].inn?(l>0?'+':'')+man(l):'',f:function(){S.ym=k;var o=open('month');S.ym=month0();o();S.ym=k;if(!S.m[k])load();show(1)}}}))],
      sv>0&&h('button',{'class':'mini',on:function(){peek('저축과 투자로 옮긴 돈',c.save)}},h('span',{},'이 가운데 저축·투자로 옮긴 돈'),h('b',{'class':'num'},manw(sv)),icon('right',16)),
      h('div',{id:'now'},each(true)),h('button',{'class':'btn btn2',style:'margin-top:14px',on:open('month')},'이번 달 수입과 지출 자세히')];
  },
  asset:function(){return asset()},
  leak:function(c){
    var x=leaks(c),shop=group(c.tx,function(y){return y.shop.trim()}),often=shop.filter(function(g){return g.n>1}).sort(function(a,b){return b.n-a.n||b.sum-a.sum}).slice(0,5),most=shop.filter(function(g){return g.sum>0}).sort(function(a,b){return b.sum-a.sum}).slice(0,5);
    var rank=function(t,l,f,none){return h('div',{},h('div',{'class':'sub'},t),l.length?l.map(function(g,i){return h('button',{on:function(){peek(g.name,g.l)}},h('i',{},i+1),h('span',{},g.name),h('b',{'class':'num'},f(g)))}):h('p',{'class':'sub',style:'font-weight:400'},none))};
    var row=function(i,t,sub,v,l,cl){return h('button',{'class':'lk',disabled:!l.length,on:function(){peek(t,l)}},h('span',{'class':'g','aria-hidden':'true'},i),h('div',{'class':'m'},h('b',{},t),h('span',{'class':'tag num'},sub)),h('b',{'class':'num '+(cl||'')},v))};
    return [x.up.map(function(u){return row(pic(u.g.name),u.g.name,u.b?'지난달 이맘때 '+manw(u.b)+' → '+manw(u.g.sum):'지난달 이맘때는 없었어요','+'+manw(u.d),u.g.l,'up')}),
      !x.old&&h('p',{'class':'sub'},'다음 달부터 지난달보다 늘어난 종류도 보여 드려요.'),
      x.small.length>0&&row('🪙','만원 이하 작은 결제',count(x.small)+'건'+(x.many?' · '+x.many.name+' '+x.many.n+'건':''),manw(sum(x.small)),x.small),
      x.fix.length>0&&row('🔁','매달 나가는 돈',count(x.fix)+'건 · '+group(x.fix,function(y){return y.cat}).sort(function(a,b){return b.sum-a.sum}).slice(0,3).map(function(g){return g.name}).join(', '),manw(sum(x.fix)),x.fix),
      S.d.cards&&row(icon('drop',20),'아까운 돈',x.pity.length?x.pity.length+'건 표시했어요':'내역 옆 물방울을 누르면 여기에 모여요',x.pity.length?manw(sum(x.pity)):'',x.pity),
      h('h2',{},'단골 TOP 5'),h('div',{'class':'rank',id:'shops'},rank('자주 간 곳',often,function(g){return g.n+'번'},'두 번 넘게 간 곳이 아직 없어요.'),rank('많이 쓴 곳',most,function(g){return manw(g.sum)},'아직 없어요.'))];
  },
  cal:function(){return calendar()},cards:function(){return cardPage()},side:function(){return sidePage()},tax:function(){return taxPage()}
};
/* 모든 달에서 찾기. 이 휴대폰에 있는 달은 기다리지 않고 먼저 보여 줌 */
function seek(){var q=S.q;if(q)call('find',{q:q},function(r){if(S.q===q&&S.page==='list'&&r.list){S.hits=r;put('hb',listBody())}},function(){})}
function hits(){
  var w=S.q.split(/\s+/).map(norm).filter(Boolean),l=[];
  if(S.hits)l=S.hits.list;
  else Object.keys(S.m).forEach(function(k){l=l.concat(txOf(k).filter(function(x){var y=norm([x.shop,x.memo,x.cat,x.card,x.type,x.who,x.src].join('|')),a=String(Math.abs(x.amount));return w.every(function(z){return y.indexOf(z)>=0||a===z.replace('원','')})}))});
  l=l.slice().sort(function(a,b){return a.date+a.time<b.date+b.time?1:-1});
  var n=S.hits?S.hits.n:l.length,t=S.hits?S.hits.sum:sum(l.filter(spent));
  if(!l.length)return h('div',{'class':'card empty',role:'status'},S.hits?'찾은 내역이 없어요.':'찾는 중이에요.');
  return [h('div',{'class':'day',role:'status'},h('span',{},n+'건'+(n>60&&S.hits?' 중 새것 60건':'')),h('span',{'class':'num'},'지출 '+amt(t))),h('div',{'class':'list'},l.slice(0,60).map(function(x){return txRow(x,true)}))];
}
/* 날마다 쌓인 지출. 월급날에 표시하고, 월급 뒤로 얼마를 썼는지 알려 줌 */
function pour(c,all,b){
  var by=[],i,t=0,z=dt(c.a),top,pay=c.in_.filter(function(x){return srcOf(x)===S.d.pay}).map(function(x){return x.date}).sort()[0],now=c.gone-1;
  if(!c.tx.length)return null;
  for(i=0;i<c.days;i++)by[i]=0;
  c.tx.forEach(function(x){by[dt(x.date)-z]+=x.amount});
  for(i=0;i<c.days;i++){t+=by[i];by[i]=t}
  top=Math.max(1,b,Math.max.apply(null,by));
  var pi=pay?dt(pay)-z:-1,since=pay?sum(c.tx.filter(function(x){return x.date>=pay})):0,days=now-pi+1;
  return h('div',{'class':'pour'},h('div',{'class':'pb'+(b?' cap':''),'aria-hidden':'true'},by.map(function(n,k){return h('i',{'class':k>now?'f':k===pi?'p':pi>=0&&k>pi?'a':'',style:'height:'+(k>now?3:Math.max(3,n/top*100))+'%'})})),
    h('div',{'class':'px num','aria-hidden':'true'},h('span',{},dot(c.a)),pi>2&&pi<c.days-3&&h('span',{'class':'m',style:'left:'+(pi+.5)/c.days*100+'%'},'월급 '+dot(pay)),h('span',{},dot(c.b))),
    h('p',{'class':'num'},pay?'월급이 들어온 '+(+pay.slice(8))+'일부터 '+days+'일 동안 '+manw(since)+' 썼어요.':'월급이 들어오면 그날부터 쓴 돈도 보여 드려요.'));
}
/* 새는 돈: 늘어난 종류, 작은 결제, 매달 나가는 돈, 사람이 표시한 아까운 돈. 앱이 낭비라고 판단하지 않음 */
function fixed(){
  var k={},now=month0(),ms=[near(now,-2),near(now,-1),now];
  ms.forEach(function(m){txOf(m).forEach(function(x){if(!spent(x)||x.wait||x.amount<=0||x.plan)return;var n=norm(x.shop);(k[n]=k[n]||{})[m]=(k[n][m]||[]).concat(x.amount)})});
  return function(x){
    if(/보험|구독|통신|주거|공과/.test(x.cat))return true;
    var o=k[norm(x.shop)]||{},l=Object.keys(o);if(l.length<2)return false;
    return l.every(function(m){return o[m].length===1&&Math.abs(o[m][0]-x.amount)<=x.amount*.1});
  };
}
/* 지난달 같은 날까지의 지출. 몇 건 없으면 견줘도 뜻이 없어 빈 것으로 봄 */
function before(){var l=txOf(near(month0(),-1)).filter(function(x){return spent(x)&&x.date.slice(8)<=S.d.today.slice(8)});return l.length<5?[]:l}
function leaks(c){
  var fx=fixed(),old=group(before(),function(x){return x.cat}),cur=group(txOf(month0()).filter(function(x){return spent(x)&&!x.wait}),function(x){return x.cat}),was={};
  old.forEach(function(g){was[g.name]=g.sum});
  var up=old.length?cur.map(function(g){return {g:g,b:was[g.name]||0,d:g.sum-(was[g.name]||0)}}).filter(function(x){return x.d>=1e4&&x.d>x.b*.1&&x.g.name!==S.d.none}).sort(function(a,b){return b.d-a.d}).slice(0,3):[];
  var small=c.tx.filter(function(x){return x.amount>0&&x.amount<=1e4&&!fx(x)}),fix=c.tx.filter(function(x){return x.amount>0&&fx(x)}),pity=c.tx.filter(function(x){return x.pity}),many=group(small,function(x){return x.cat}).sort(function(a,b){return b.n-a.n})[0];
  return {up:up,small:small,fix:fix,pity:pity,many:many,old:old.length>0};
}
/* 순자산이 지난달보다 자란 만큼. 새로 등록한 자산은 자란 돈이 아니라 뺌 */
function grown(H,ym,all){var a=H.filter(function(x){return x.ym===ym})[0],b=H.filter(function(x){return x.ym===near(ym,-1)})[0];return !a||!b?null:all?a.plus-b.plus-a.add:a.plus-a.minus-(b.plus-b.minus)-a.add+a.debt}
function bars(l,cl){var btn=l.some(function(x){return x.f});var mx=Math.max.apply(null,[1].concat(l.map(function(x){return Math.max.apply(null,x.v.map(Math.abs))})));return h('div',{'class':'mb '+(cl||'')},l.map(function(x){return h(btn?'button':'div',btn?{'class':'mm',on:x.f}:{'class':'mm'},h('em',{'class':'num'},x.t||''),h('div',{'class':'mk'},x.v.map(function(n,i){return h('i',{'class':'c'+i+(n<0?' neg':''),style:'height:'+Math.max(n?2:0,Math.abs(n)/mx*100)+'%'})})),h('span',{},x.n))}))}
function months6(n){var o=[],m=month0();for(var i=(n||6)-1;i>=0;i--)o.push(near(m,-i));return o.filter(function(k){return (S.d.flow||{})[k]})}
function mon(k){return (+k.slice(5))+'월'}
function kv(l,c){return h('div',{'class':'kv'+(c||'')},l.map(function(x){return x&&h('div',{},h('span',{},x[0]),h('b',{'class':'num '+(x[2]||'')},x[1]))}))}
/* 부수입: 급여와 급여 말고 들어온 돈 */
function sidePage(){
  var F=S.d.flow||{},P=S.d.pay,ks=months6(6),y=S.d.today.slice(0,4),by={},tot=0,pay=0;
  Object.keys(F).forEach(function(k){if(k.slice(0,4)!==y)return;Object.keys(F[k].src).forEach(function(n){if(n===P){pay+=F[k].src[n];return}by[n]=(by[n]||0)+F[k].src[n];tot+=F[k].src[n]})});
  var ns=Object.keys(by).sort(function(a,b){return by[b]-by[a]}),mx=Math.max(1,by[ns[0]]||1),now=(F[month0()]||{src:{}}).src,cur=Object.keys(now).filter(function(n){return n!==P}).reduce(function(a,n){return a+now[n]},0);
  var NM=Object.keys(now).filter(function(n){return n!==P&&now[n]}).sort(function(a,b){return now[b]-now[a]});
  return [kv([['월급',amt(now[P]||0)]].concat(NM.map(function(n){return [n,amt(now[n])]}))),
    ks.length>1&&h('h2',{},'달마다 부수입'),ks.length>1&&bars(ks.map(function(k){var v=F[k].inn-(F[k].src[P]||0);return {n:mon(k),v:[v],t:v?man(v):''}}),'one'),
    ns.length>0&&h('div',{'class':'kinds in-'},h('h2',{},y+'년 어디서 들어왔나',h('b',{'class':'num'},manw(tot))),ns.map(function(n){return h('div',{'class':'cat'},h('div',{'class':'l'},h('span',{},n),h('span',{'class':'num'},amt(by[n]))),h('div',{'class':'bar'},h('i',{style:'width:'+by[n]/mx*100+'%'})))})),
    h('p',{'class':'sub'},'가계부에 적힌 달만 보여요.')];
}
/* 카드 실적 */
function cardPage(){
  var C=(S.d.cards||[]).slice().sort(function(a,b){return (b.goal>0)-(a.goal>0)}),on=C.filter(function(x){return x.goal}),off=C.filter(function(x){return !x.goal}),name=function(x){return x.issuer+(x.type==='체크'?' 체크':'카드')};
  var c=cycle(),all=sum(c.tx),pays=group(c.tx,payOf).sort(function(a,b){return b.sum-a.sum});
  return [on.map(function(x){var r=Math.max(0,x.sum/x.goal),left=x.goal-x.sum;
      return h('div',{'class':'cd'},h('div',{'class':'hd'},h('b',{style:'flex:1'},name(x)+' · '+nm(x.who)),h('button',{'class':'pill',on:function(){goal(x)}},'바꾸기')),
        h('div',{'class':'duo flat'},h('div',{},h('span',{},'채운 금액'),h('div',{'class':'two1'},won(x.sum),h('small',{},'원')),h('em',{'class':'num'},'목표 '+manw(x.goal))),h('div',{},h('span',{},left>0?'남은 금액':'실적'),left>0?h('div',{'class':'two1'},won(left),h('small',{},'원')):h('div',{'class':'pos'},h('div',{'class':'two1'},'채웠어요')),h('em',{'class':'num'},leftDays(x)))),
        line(r),
        h('p',{'class':'sub num',style:'margin:0'},dot(x.a)+' – '+dot(x.b)+' · '+(x.skip.length?x.skip.join(', ')+' '+(x.out?manw(x.out):'')+' 뺌':'실적에서 빼는 결제를 아직 안 정했어요')))}),
    off.length>0&&h('h2',{},'목표를 정하지 않은 카드'),off.length>0&&h('div',{'class':'list'},off.map(function(x){return h('button',{'class':'row',on:function(){goal(x)}},h('div',{'class':'m'},h('b',{},name(x)),h('span',{'class':'tag num'},nm(x.who)+' · 이번 달 '+amt(x.sum))),h('span',{'class':'link',style:'line-height:44px'},'정하기'))})),
    h('p',{'class':'sub'},'가계부에 적힌 결제로 센 금액이라 카드사 집계와 다를 수 있어요. 할부는 산 달에 전체 금액으로 세어요.'),
    plans(1),
    pays.length>0&&h('div',{id:'pays'},h('h2',{},'결제수단마다 쓴 돈'),shares(pays,all,function(t){return t.charAt(0)}))];
}
function goal(x){
  var i=h('input',{'class':'in',id:'gl',inputmode:'numeric',placeholder:'예: 30만',value:x.goal?won(x.goal):''}),d=sel('gs',Array.from({length:28},function(_,k){return String(k+1)}),String(x.start),function(o){return '매달 '+o+'일'}),er=h('div',{'class':'err',role:'alert'}),sk=x.skip.slice(),box=h('div',{});
  (function paint(){put(box,h('div',{'class':'chips'},(S.d.skips||[]).map(function(n){var on=sk.indexOf(n)>=0;return h('button',{'class':on?'on':'','aria-pressed':on?'true':'false',on:function(){if(on)sk.splice(sk.indexOf(n),1);else sk.push(n);paint()}},n)})))})();
  sheet(x.issuer+(x.type==='체크'?' 체크':'카드')+' 실적',[h('p',{'class':'sub'},nm(x.who)+' 카드예요. 빼는 결제는 카드마다 달라서 카드 안내에서 보고 골라 주세요.'),h('label',{'for':'gl'},'한 달 목표 (원)'),i,h('label',{'for':'gs'},'실적을 세는 첫날'),d,h('label',{},'실적에서 빼는 결제'),box,er,
    h('button',{'class':'btn',on:function(){
      var v=i.value.replace(/[,\s원]/g,''),k=/^(\d+(?:\.\d+)?)만$/.exec(v),n=k?Math.round(k[1]*1e4):v===''?0:/^\d+$/.test(v)?+v:-1;
      if(n<0){er.textContent='목표를 숫자로 적어 주세요. 예: 30만';return}
      save('goal',{row:x.row,issuer:x.issuer,who:x.who,amount:n,start:+d.value,skip:sk},function(q){q.cards.forEach(function(y){if(y.row===x.row)Object.assign(y,{goal:n,start:+d.value,skip:sk})})},function(){toast('카드 실적을 정했어요.')},toast);
    }},'저장')]);
}
/* 연말정산 참고: 합계만. 세액은 셈하지 않음 */
function taxPage(){
  var T=S.d.tax,o0={credit:0,check:0,local:0,off:0,med:0,ins:0,give:0,rent:0};
  return [
    S.d.people.map(function(w){var o=T.who[w]||o0;return h('div',{'class':'cd'},h('b',{},nm(w)),
      kv([['신용카드',amt(o.credit)],['체크카드',amt(o.check)],['지역화폐',amt(o.local)],['합계',amt(o.credit+o.check+o.local),'tot']]),
      kv([['병원·약국',amt(o.med)],['보험료',amt(o.ins)],['기부금',amt(o.give)],['월세·연세',amt(o.rent)]],' io'),
      o.off>0&&h('p',{'class':'sub',style:'margin:8px 0 0'},'세금, 보험료, 통신비처럼 카드 공제에서 빠지는 결제 '+amt(o.off)+'은 위 합계에서 뺐어요.'))}),
    h('p',{'class':'sub'},'가계부에 적힌 결제를 더한 참고용 숫자예요. 실제 공제는 홈택스 자료로 확인해 주세요. 대중교통, 전통시장, 현금영수증은 가계부로 나눌 수 없어 넣지 않았어요. 병원비와 기부금은 카드 합계와 겹칠 수 있어요. 할부는 산 달에 전체 금액으로 세어요.')];
}
function budget(){
  var B=S.d.budget,i=h('input',{'class':'in',id:'bg',inputmode:'numeric',placeholder:'예: 250만',value:B.amount?won(B.amount):''}),d=sel('bs',Array.from({length:28},function(_,k){return String(k+1)}),String(B.start),function(o){return '매달 '+o+'일'}),er=h('div',{'class':'err',role:'alert'});
  var put1=function(n){save('budget',{amount:n,start:+d.value},function(x){x.budget={amount:n,start:+d.value}},function(){toast(n?'예산을 정했어요.':'저장했어요.')},toast)};
  sheet('한 달 예산',[h('p',{'class':'sub'},'두 분이 함께 쓰는 생활비 예산이에요. 언제든 바꿀 수 있어요.'),h('label',{'for':'bg'},'예산 (원)'),i,h('label',{'for':'bs'},'한 달을 세는 첫날'),d,er,
    h('button',{'class':'btn',on:function(){
      var v=i.value.replace(/[,\s원]/g,''),k=/^(\d+(?:\.\d+)?)만$/.exec(v),n=k?Math.round(k[1]*1e4):v===''?0:/^\d+$/.test(v)?+v:-1;
      if(n<0||n>=1e10){er.textContent='예산을 숫자로 적어 주세요. 예: 250만';return}
      put1(n);
    }},'저장'),B.amount>0&&h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){put1(0)}},'예산 쓰지 않기')]);
}
/* 달력: 날마다 쓴 돈. 많이 쓴 날일수록 진함. 누르면 그날 내역이 아래에 나옴 */
function calendar(){
  var now=month0(),ym=S.cal||now,l=txOf(ym),ok=has(ym),by={},a=ym.split('-'),z=dt(ym+'-01'),wd=new Date(z*864e5).getUTCDay(),end=dt(near(ym,1)+'-01')-z,out=[];
  l.filter(spent).forEach(function(x){if(!x.wait)by[x.date]=(by[x.date]||0)+x.amount});
  var v=Object.keys(by).map(function(k){return by[k]}).filter(function(n){return n>0}).sort(function(p,q){return p-q}),rankOf=function(n){return v.length<2?2:1+Math.min(3,Math.floor(v.indexOf(n)/v.length*4))};
  var turn=function(k){return function(){S.cal=near(ym,k);S.day='';want(S.cal);draw()}};
  '일월화수목금토'.split('').forEach(function(w,i){out.push(h('div',{'class':'w'+(i===0?' sun':i===6?' sat':'')},w))});
  for(var i=-wd;i<Math.ceil((wd+end)/7)*7-wd;i++)(function(i){
    var d=dmy(z+i),k=(i+wd)%7,n=by[d],c=' '+(k===0?'sun':k===6?'sat':'');
    if(i<0||i>=end){out.push(h('div',{'class':'d off','aria-hidden':'true'},h('span',{},+d.slice(8),h('em',{}))));return}
    out.push(h('button',{'class':'d'+c+(n>0?' h'+rankOf(n):'')+(d===S.d.today?' today':'')+(d===S.day?' pick':''),'aria-label':md(d)+(n?' '+amt(n):''),'aria-pressed':d===S.day?'true':'false',on:function(){S.day=S.day===d?'':d;draw()}},h('span',{},+d.slice(8),h('em',{},n?man(n):''))));
  })(i);
  var y=S.day&&l.filter(function(x){return x.date===S.day}),t=l.filter(function(x){return spent(x)&&!x.wait});
  return h('div',{'class':'cal',id:'cal'},h('div',{'class':'nav'},h('button',{'class':'ic','aria-label':'달력 이전 달',on:turn(-1)},icon('left',20)),h('div',{'class':'t'},h('b',{},a[0]+'년 '+(+a[1])+'월'),h('span',{'class':'sub num'},ok?amt(sum(t))+' · '+count(t)+'건':'불러오는 중이에요.')),h('button',{'class':'ic','aria-label':'달력 다음 달',disabled:ym>=now,on:turn(1)},icon('right',20))),
    h('div',{'class':'grid'},out),
    S.day&&h('div',{'class':'days'},h('div',{'class':'day',style:'padding:10px 0 2px'},h('span',{},(+S.day.slice(8))+'일 '+'일월화수목금토'[new Date(dt(S.day)*864e5).getUTCDay()]),h('span',{'class':'num'},amt(sum(y.filter(spent))))),y.length?y.map(function(x){return txRow(x)}):h('p',{'class':'sub'},'적힌 내역이 없어요.')));
}
/* 달력에서 넘긴 달의 내역을 받아 둠 */
function want(ym){
  if(S.m[ym]||S.want===ym)return;S.want=ym;
  call('home',{ym:ym},function(r){S.want='';store(r);show()},function(m){S.want='';toast(m)});
}

/* 이번 달: 수입과 지출을 한 장에 나란히 */
function month(){
  var l=mine().filter(spent),t=sum(l),inc=earned(mine()),pv=S.who?S.d.prev[S.who]||0:S.d.prev.all,df=t-pv,cur=cur0(),top=Math.max(1,inc,t);
  // 종류마다 더해 큰 것부터 막대로. 누르면 그 내역만 보여 줌
  var kinds=function(k,title,rows,name,mark){
    var by={};rows.forEach(function(x){by[name(x)]=(by[name(x)]||0)+Math.abs(x.amount)*(x.amount<0===(mark==='+')?1:-1)});
    var cs=Object.keys(by).filter(function(c){return by[c]!==0}).sort(function(a,b){return by[b]-by[a]}),mx=cs.length?Math.max(1,by[cs[0]]):1;
    return cs.length>0&&h('section',{'class':'card kinds '+k},h('div',{'class':'sub'},title),cs.map(function(c){return h('button',{'class':'cat',on:function(){var y=S.ym,w=S.who;open('list',mark+c)();S.ym=y;S.who=w;show(1)}},
      h('div',{'class':'l'},h('span',{},c),h('span',{'class':'num'},amt(by[c]))),h('div',{'class':'bar'},h('i',{style:'width:'+Math.max(0,by[c]/mx*100)+'%'})))}));
  };
  var got=-sum(mine().filter(function(x){return x.got&&!isInc(x)})),cost=sum(mine().filter(function(x){return x.cost}));
  var flow=function(k,name,v){return h('div',{'class':'flow '+k},h('div',{'class':'l'},h('span',{},name),h('b',{'class':'num'},amt(v))),h('div',{'class':'bar','aria-hidden':'true'},v>0&&h('i',{style:'width:'+v/top*100+'%'})))};
  if(S.d.wait)return [head(),seg(),h('div',{'class':'card empty'},'이 달을 불러오는 중이에요.')];
  return [head(),seg(),
    h('section',{'class':'card',id:'sum'},flow('in-','수입',inc),flow('ex','지출',t),
      inc>0&&h('div',{'class':'left'},h('span',{},'남은 돈'),h('b',{'class':'num'},amt(inc-t)))),
    (!S.who||pv>0)&&h('section',{'class':'card'},
      !S.who&&each(),
      pv>0&&h('div',{'class':'sub'+(S.who?'':' cmp')},'지출이 '+(cur?'지난달 이맘때':'그 전달')+(df===0?'와 같아요':'보다 '+won(df)+'원 '+(df>0?'많아요':'적어요')))),
    kinds('in-','수입 종류',mine().filter(isInc),srcOf,'+'),
    kinds('ex','지출 분류',l,function(x){return x.cat},'')||h('div',{'class':'card empty'},'아직 적힌 지출이 없어요. 카드 알림을 연결하거나 오른쪽 아래 + 버튼으로 적어 보세요.'),
    cur&&plans(),
    got>0&&h('section',{'class':'card',style:'display:flex;padding:16px 20px'},h('div',{style:'flex:1'},h('div',{},'지역화폐 캐시백과 정책수당'),h('div',{'class':'tag'},'수입에 넣지 않아요')),h('b',{'class':'num'},amt(got))),
    cost>0&&h('section',{'class':'card',style:'display:flex;padding:16px 20px'},h('div',{style:'flex:1'},h('div',{},'투자 비용'),h('div',{'class':'tag'},'지출에 넣지 않아요')),h('b',{'class':'num'},amt(cost)))];
}
function md(d){return (+d.slice(5,7))+'월 '+(+d.slice(8))+'일'}
/* 남은 할부: 카드 결제일마다 한 회분씩 지출로 적힘 */
function plans(all){
  var l=(S.d.plans||[]).filter(function(x){return all||!S.who||x.who===S.who}).sort(function(a,b){return (a.next||'9')<(b.next||'9')?-1:1});
  return l.length>0&&h('div',{id:'plans'},h('div',{'class':'day'},h('span',{},'남은 할부'),h('span',{'class':'num'},amt(l.reduce(function(a,x){return a+x.left},0)))),h('div',{'class':'list'},l.map(function(x){
    return h('button',{'class':'row',on:function(){planEdit(x)}},h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},[nm(x.who),x.card,x.next?md(x.next)+'에 '+(x.done+1)+'/'+x.months:x.months+'개월'].filter(Boolean).join(' · '))),
      h('div',{'class':'r'},h('b',{'class':'num'},amt(x.share)),h('span',{'class':'tag'+(x.next?'':' warn')},x.next?'남은 '+amt(x.left):'결제일 필요')))})),h('p',{'class':'sub',style:'padding:0 4px'},'할부는 산 날이 아니라 카드 결제일마다 한 회분씩 지출로 적어요.'));
}
function planEdit(x){
  var er=h('div',{'class':'err',role:'alert'}),day=!x.next&&x.card,i=day?h('input',{'class':'in',id:'pd',inputmode:'numeric',placeholder:'25'}):h('input',{'class':'in',id:'pd',type:'date',value:x.next||''});
  sheet(x.shop,[h('p',{'class':'sub num',style:'margin:0 0 14px'},[nm(x.who),x.card,x.months+'개월 할부',x.done?x.done+'회까지 적음':'','남은 '+amt(x.left)].filter(Boolean).join(' · ')),
    h('label',{'for':'pd'},day?x.card+'카드 결제일은 매달 며칠이에요?':'다음 카드 결제일'),i,er,
    h('p',{'class':'sub',style:'margin-top:0'},day?'한 번 정하면 다음 할부부터 저절로 써요.':'이날 '+(x.done+1)+'회차 '+amt(x.share)+'을 지출로 적고, 다음부터 한 달씩 넘어가요.'),
    h('button',{'class':'btn',on:function(){
      var v=i.value.trim();
      if(day){v=+v.replace(/\D/g,'');if(!(v>=1&&v<=31)){er.textContent='1에서 31 사이의 날짜를 적어 주세요.';return}
        save('bill',{card:x.card,who:x.who,day:v},function(){},function(){toast('결제일을 정했어요.')},toast)}
      else{if(!/^20\d\d-\d\d-\d\d$/.test(v)){er.textContent='날짜를 골라 주세요.';return}
        save('plan',Object.assign({next:v},same(x)),function(d){here(d.plans,x).next=v},function(){toast('바꿨어요.')})}
    }},'저장')]);
}
function txRow(x,day){
  var out=!spent(x)&&!isInc(x),tag=isInc(x)?srcOf(x):x.plan==='buy'?x.memo:x.moved?'옮긴 돈':x.cat||S.d.none;
  if(x.wait)return h('div',{'class':'row out'},h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},nm(x.who))),h('div',{'class':'r'},x.amount?h('b',{'class':'num'},x.plus?'+'+amt(-x.amount):amt(x.amount)):null,h('span',{'class':'tag'},'적는 중')));
  var can=spent(x)&&x.amount>0&&S.d.cards;
  var b=[h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},[day?(x.date.slice(0,4)===S.d.today.slice(0,4)?'':x.date.slice(2,4)+'/')+x.date.slice(5).replace('-','/'):'',nm(x.who),x.card?x.card+(x.type&&x.type!=='확인'?' '+x.type:''):x.type==='확인'?'':x.type,x.plan==='share'?x.memo:'',x.time].filter(Boolean).join(' · '))),
    h('div',{'class':'r'},h('b',{'class':'num'+(x.amount<0?' minus':'')},x.plus?'+'+amt(-x.amount):amt(x.amount)),h('span',{'class':'tag'+(x.cat===S.d.none?' warn':'')},tag))];
  if(!can)return h('button',{'class':'row'+(out?' out':''),on:function(){edit(x)}},b);
  return h('div',{'class':'row rw'},h('button',{'class':'rb',on:function(){edit(x)}},b),h('button',{'class':'pt'+(x.pity?' on':''),'aria-label':x.shop+' 아까운 돈으로 표시','aria-pressed':x.pity?'true':'false',on:function(){pity(x,this)}},icon('drop',20)));
}
/* 아까운 돈 표시: 열린 창을 닫지 않고 바로 저장함 */
function pity(x,b){
  var on=!x.pity;x.pity=on;b.className='pt'+(on?' on':'');b.setAttribute('aria-pressed',on?'true':'false');
  S.ops.push({a:'pity',d:Object.assign({o:Date.now().toString(36)+Math.random().toString(36).slice(2,12),on:on?1:0},same(x)),fn:function(d){d.tx.concat(d.misc).forEach(function(y){if(y.key===x.key&&y.row===x.row)y.pity=on})},ok:function(){toast(on?'아까운 돈에 모았어요.':'표시를 지웠어요.')}});
  show();pump();
}
function list(){
  var q=h('input',{type:'search',id:'q',placeholder:'어디에 썼는지 찾기',autocomplete:'off',enterkeyhint:'search','aria-label':'내역 찾기'}),x=h('button',{'class':'ic','aria-label':'찾기 지우기',on:function(){q.value='';ask();q.focus()}},icon('x',20));
  q.value=S.q;x.style.visibility=S.q?'':'hidden';
  function ask(){S.q=q.value.trim();S.hits=null;x.style.visibility=q.value?'':'hidden';put('hb',listBody());clearTimeout(S.qt);if(S.q)S.qt=setTimeout(seek,350)}
  q.addEventListener('input',ask);q.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)q.blur()});
  return [head(),h('div',{'class':'find'},icon('find',20),q,x),h('div',{id:'hb'},listBody())];
}
function listBody(){
  if(S.q)return hits();
  var up=S.cat.charAt(0)==='+',l=mine().filter(function(x){return !S.cat||(up?isInc(x)&&'+'+srcOf(x)===S.cat:x.cat===S.cat)}),out=[],days={};
  l.forEach(function(x){(days[x.date]=days[x.date]||[]).push(x)});
  Object.keys(days).sort().reverse().forEach(function(d){
    var w='일월화수목금토'[new Date(d.replace(/-/g,'/')).getDay()];
    out.push(h('div',{'class':'day'},h('span',{},(+d.slice(8))+'일 '+w),h('span',{'class':'num'},up?'+'+amt(earned(days[d])):amt(sum(days[d].filter(spent))))),h('div',{'class':'list'},days[d].map(function(x){return txRow(x)})));
  });
  return [seg(),S.cat&&h('button',{'class':'need',style:'background:var(--soft);color:var(--ink)',on:function(){S.cat='';show()}},h('span',{},(up?S.cat.slice(1):S.cat)+' '+amt(up?earned(l):sum(l))),'모두 보기')].concat(out.length?out:[h('div',{'class':'card empty'},S.d.wait?'이 달을 불러오는 중이에요.':'이 달에 적힌 내역이 없어요.')]);
}
function chips(l,now,fn){return h('div',{'class':'chips'},l.map(function(c){return h('button',{'class':c===now?'on':'',on:function(){fn(c)}},c)}))}
function cats(now,fn,more){return chips((more||[]).concat(S.d.cats),now,fn)}
function edit(x){
  var plain=!isInc(x)&&!x.moved;
  sheet(x.shop,[h('p',{'class':'sub num',style:'margin:0 0 14px'},(x.plus?'+'+amt(-x.amount):amt(x.amount))+' · '+x.date+(x.time?' '+x.time:'')+' · '+nm(x.who)+(x.memo?' · '+x.memo:'')),
    x.inc&&(S.d.srcs||[]).length>0&&[h('label',{},'수입 종류'),chips(S.d.srcs,x.src,function(c){setSrc(x,c)})],
    x.got==='배당'&&h('p',{'class':'sub'},'배당이라 수입에 더했어요.'),
    (x.inc||x.moved)&&h('p',{'class':'sub'},x.inc?'옮긴 돈이나 빌려준 돈을 받은 것이면 아래를 누르세요. 그러면 수입에 더하지 않아요.':'옮긴 돈이라 수입에 더하지 않았어요.'),
    (x.inc||x.moved)&&h('button',{'class':'btn btn2',style:'margin-bottom:8px',on:function(){setInc(x,!x.inc)}},x.inc?'옮긴 돈이에요':'수입이에요'),
    x.plan==='buy'&&h('p',{'class':'sub'},'할부라서 산 날에는 지출에 넣지 않고, 카드 결제일마다 한 회분씩 적어요. 여기서 고른 분류로 적혀요.'),
    plain&&h('label',{},'분류'),plain&&cats(x.plan==='buy'?'':x.cat,function(c){setCat(x,c)}),
    plain&&h('p',{'class':'sub'},'고르면 같은 사용처는 다음부터 이 분류로 적혀요. 내 계좌끼리 옮긴 돈과 카드값은 '+S.d.notSpent+'을 고르세요.'),
    x.hand&&h('button',{'class':'btn btn2',on:function(){del(x)}},'이 줄 지우기')]);
}
function same(x){return {row:x.row,key:x.key}}
function setCat(x,c){
  save('cat',Object.assign({cat:c},same(x)),function(d){d.misc=without(d.misc,x);if(x.plan!=='buy')here(d.tx,x).cat=c},function(){toast(ro(c)+' 바꿨어요.')});
}
function setSrc(x,c){save('src',Object.assign({cat:c},same(x)),function(d){here(d.tx,x).src=c},function(){toast(c.replace(/\s?수입$/,'')+' 수입으로 바꿨어요.')})}
function setInc(x,on){save('inc',Object.assign({on:on?1:0},same(x)),function(d){var y=here(d.tx,x);y.inc=on;y.moved=!on},function(){toast(on?'수입으로 바꿨어요.':'옮긴 돈으로 바꿨어요.')})}
function del(x){save('del',same(x),function(d){d.tx=without(d.tx,x);d.misc=without(d.misc,x)},function(){toast('지웠어요.')})}

/* 적기: 보던 화면 위에 창으로 열고, 적으면 그 자리로 돌아감 */
function add(text,msg){
  var who=S.addWho||S.d.me,i=h('input',{'class':'in',id:'line',placeholder:'관리비 12만원 이체',autocomplete:'off',enterkeyhint:'done'}),er=h('div',{'class':'err',role:'alert'},msg||'');
  i.value=text||'';
  function send(){
    if(!i.value.trim()){er.textContent='무엇에 얼마를 썼는지 적어 주세요.';return}
    var v=i.value,w=who;
    save('line',{line:v,who:w},function(d){if(d.ym===d.today.slice(0,7))d.tx=[{row:0,key:'',date:d.today,time:'',who:w,shop:v,amount:0,cat:d.notSpent,wait:true}].concat(d.tx)},
      function(r){toast(r.text,'되돌리기',function(){del(r)})},function(m){if($('over').firstChild)toast(v+': '+m);else add(v,m)});
    toast('적는 중이에요.');
  }
  i.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)send()});
  var pickW=h('div',{'class':'seg',role:'group','aria-label':'누가 썼는지',style:'margin-top:12px'});
  (function paint(){put(pickW,S.d.people.map(function(n){return h('button',{'class':who===n?'on':'','aria-pressed':who===n?'true':'false',on:function(){who=S.addWho=n;paint();i.focus()}},nm(n))}))})();
  sheet('송금·현금 적기',[pickW,h('label',{'for':'line'},'한 줄로 적기'),i,er,h('button',{'class':'btn',on:send},'적기'),
    h('div',{'class':'sub',style:'margin:16px 0 4px'},'이렇게 적어도 알아들어요'),h('div',{'class':'chips'},['어제 엄마 용돈 10만원 이체','12/24 붕어빵 5천원 현금','월급 300만원 들어옴','엄마 용돈 10만원 받음','카드값 50만원 이체'].map(function(t){return h('button',{on:function(){i.value=t;i.focus()}},t)})),
    h('p',{'class':'sub',style:'margin-bottom:0'},'수입 종류는 적은 말로 고르고, 내역에서 눌러 바꿀 수 있어요. 카드로 낸 것은 알림으로 적히니 여기에 적지 않아도 돼요.')]);
  i.focus();
}
function check(){
  var m=S.d.misc,r=S.d.review;
  var q=ask0(),b=ask1();
  if(!m.length&&!r.length&&!q.length&&!b.length)return [head('확인'),h('div',{'class':'card empty'},'확인할 것이 없어요.')];
  return [head('확인'),b.length>0&&h('div',{'class':'day'},h('span',{},'잔액이 맞는지 알려 주세요')),b.map(function(x){
      var w=x.w&&(S.d.wals||[])[x.w[0]],g=w&&w.parts?bundle([x])[0]:x,fix=function(){wallets(x.who)};
      if(w)return h('section',{'class':'card'},h('b',{style:'font-size:17px'},w.name),h('div',{'class':'sub',style:'margin-top:3px'},nm(x.who)+' · '+(x.ask?md(x.ask.at.slice(0,10))+' '+x.ask.at.slice(11)+' 알림의 잔액은 '+amt(x.ask.amount)+'인데, 자산에는 '+amt(g.amount)+'으로 적혀 있어요.':x.q+'.'),!x.ask&&g.note&&h('div',{},'지금은 '+amt(g.amount)+' ('+g.note+')')),
        h('div',{'class':'pair'},x.ask?[h('button',{'class':'btn btn2',on:function(){bankIs(x,0)}},'그대로 둘게요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'알림대로 바꾸기')]:[h('button',{'class':'btn btn2',on:fix},'고칠래요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'맞아요')]));
      return h('section',{'class':'card'},h('b',{style:'font-size:17px'},x.name),
      h('div',{'class':'sub',style:'margin-top:3px'},nm(x.who)+' · '+md(x.ask.at.slice(0,10))+' '+x.ask.at.slice(11)+' 알림의 잔액은 '+amt(x.ask.amount)+'인데, 자산에는 '+amt(x.amount)+'으로 적혀 있어요. 같은 통장이면 알림의 잔액으로 바꾸고, 다음부터는 묻지 않고 고쳐요.'),
      h('div',{'class':'pair'},h('button',{'class':'btn btn2',on:function(){bankIs(x,0)}},'다른 통장이에요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'같은 통장이에요')))}),q.length>0&&h('div',{'class':'day'},h('span',{},'카드 결제일을 알려 주세요')),q.length>0&&h('div',{'class':'list'},q.map(function(x){
      return h('button',{'class':'row',on:function(){planEdit(x)}},h('div',{'class':'m'},h('b',{},(x.card||'할부')+(x.card?'카드 결제일':' 결제일')),h('span',{'class':'tag'},nm(x.who)+' · '+x.shop+' 할부를 나눠 적으려면 필요해요')),h('div',{'class':'r'},h('span',{'class':'tag warn'},'정하기')))})),r.length>0&&h('div',{'class':'day'},h('span',{},'어떤 돈인지 골라 주세요')),
    r.map(function(x){return h('section',{'class':'card'},h('div',{'class':'l',style:'display:flex'},h('b',{style:'flex:1;font-size:17px'},x.shop||'내용 확인'),h('b',{'class':'num',style:'font-size:17px'},x.amount===''?'금액 확인':amt(x.amount))),
      h('div',{'class':'sub',style:'margin-top:3px'},(x.who?nm(x.who)+' · ':'')+x.date.slice(5).replace('-','/')+' · '+x.why),
      h('div',{'class':'pair'},h('button',{'class':'btn btn2',on:function(){save('drop',same(x),function(d){d.review=without(d.review,x)},function(){toast('목록에서 뺐어요.')})}},'아니에요'),h('button',{'class':'btn',on:function(){register(x)}},inv(x)?'적을래요':came(x)?'적을래요':'생활비예요')),
      x.pay>0&&S.d.wals&&h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){charge(x)}},S.d.wals[x.pay].name+'에 충전했어요'))}),
    m.length>0&&h('div',{'class':'day'},h('span',{},'분류를 골라 주세요')),m.length>0&&h('div',{'class':'list'},m.map(function(x){return txRow(x,true)}))];
}
function bankIs(x,on){
  var c=x.w&&wal(x.who,x.w[0])[1];
  save('bank',Object.assign({on:on},same(x)),function(d){
    var y=here(d.assets,x);
    if(!y.ask){y.q='';return}
    if(on){var z=c?here(d.assets,c):null,m=z?Math.min(z.amount||0,y.ask.amount):0;y.amount=y.ask.amount-m;if(z)z.amount=m;y.date=y.ask.at.slice(0,10);y.at=y.ask.at}
    y.ask=null;
  },function(){toast(!x.ask?'그대로 둘게요.':on?'잔액을 맞췄어요. 이제 알림이 오면 저절로 고쳐요.':x.w?'적어 둔 금액을 그대로 둘게요.':'이 통장의 알림은 넣지 않을게요.')});
}
/* 통장에서 페이로 나간 돈이 충전이면: 지출이 아니고, 등록한 지갑이 있으면 늘어남 */
function charge(x){
  var n=Number(x.amount),to=wal(x.who||S.d.me,x.pay)[0];
  if(!n){register(x);return}
  save('reg',Object.assign({pay:1,shop:x.shop,amount:n,cat:''},same(x)),function(d){d.review=without(d.review,x);if(to)here(d.assets,to).amount+=n},function(){toast(to?'충전한 만큼 늘렸어요.':'지출에 넣지 않았어요.')});
}
function inv(x){return /투자/.test(x.why)}
function came(x){return /^(들어온 돈|외화로 들어온)/.test(x.why)}
function register(x){
  var s=h('input',{'class':'in',id:'rs',value:x.shop}),a=h('input',{'class':'in',id:'ra',inputmode:'numeric',value:x.amount===''?'':String(x.amount)}),er=h('div',{'class':'err',role:'alert'}),L=came(x)?S.d.srcs||['수입']:[];
  var put1=function(c,src){
    var n=Number(a.value.replace(/[^\d-]/g,''));if(!n){er.textContent='금액을 적어 주세요.';return}
    var v=s.value,inv0=c==='배당'?'배당 ':c==='투자 세금'?'투자 세금 ':'';
    save('reg',Object.assign({shop:v,amount:n,cat:c,src:src||''},same(x)),function(d){
      d.review=without(d.review,x);
      var g=c==='수입',b=c==='배당'||came(x);
      if(x.date.slice(0,7)===d.ym)d.tx=[{row:0,key:'',date:x.date,time:'',who:x.who||d.me,shop:inv0+v,amount:b?-Math.abs(n):n,cat:inv0||g?d.notSpent:c,plus:c==='배당'||g,inc:g,src:src||'',got:c==='배당'?c:'',cost:c==='투자 세금',wait:true}].concat(d.tx);
    },function(){toast('적었어요.')});
  };
  var pick=came(x)?[h('label',{},'번 돈이면 수입 종류를 고르세요'),chips(L,'',function(c){put1('수입',c)}),h('label',{style:'margin-top:16px'},'돌려받은 돈이면 쓴 분류를 고르세요'),h('p',{'class':'sub',style:'margin-top:0'},'나눠 낸 밥값처럼 돌려받은 만큼 지출에서 빠져요. 내 계좌끼리 옮긴 돈은 '+S.d.notSpent+'을 고르세요.'),cats('',put1)]
    :[h('label',{},'분류를 고르면 바로 적혀요'),cats('',put1,inv(x)?['배당','투자 세금']:null)];
  sheet(inv(x)?'어떤 돈인지 고르기':came(x)?'들어온 돈 적기':'생활비로 적기',[h('p',{'class':'sub'},x.raw),h('label',{'for':'rs'},came(x)?'보낸 곳':'사용처'),s,h('label',{'for':'ra'},'금액'),a,er,pick]);
}
function growBars(){
  var H=hist().slice(-6),me=H.filter(function(x){return x.ym===month0()})[0];if(!S.d.hist||!H.length)return null;
  if(H.length<2)return h('p',{'class':'sub',style:'margin:12px 0 0'},'이번 달부터 달마다 기록해요. 다음 달부터 지난달보다 얼마나 자랐는지 그래프로 보여 드려요.');
  return h('div',{style:'margin-top:16px'},h('h2',{},'달마다 총 자산'),bars(H.map(function(x){return {n:mon(x.ym),v:[x.plus],t:man(x.plus)}}),'one'),me&&me.add?h('p',{'class':'sub num',style:'margin:8px 0 0'},'이번 달에 새로 등록한 자산 '+amt(me.add)+'은 자란 금액에서 뺐어요.'):null);
}
function asset(){
  var A=S.d.assets,w=worth(),ks={};
  A.forEach(function(x){(ks[x.kind]=ks[x.kind]||[]).push(x)});
  return [A.length>0&&pairs([['갚을 돈',w.minus],['갚을 돈을 뺀 순자산',w.net]],' io'),A.length>0&&growBars()]
    .concat((S.d.invest.got||S.d.invest.cost)?[h('div',{},h('h2',{},S.d.invest.year+'년 투자'),h('div',{'class':'who'},h('div',{},h('span',{'class':'sub'},'받은 배당'),h('b',{'class':'num minus'},amt(S.d.invest.got))),h('div',{},h('span',{'class':'sub'},'세금과 비용'),h('b',{'class':'num'},amt(S.d.invest.cost)))))]:[])
    .concat(S.d.kinds.filter(function(k){return ks[k]}).map(function(k){return h('div',{},h('div',{'class':'day'},h('span',{},k),h('span',{'class':'num'},amt(sum(ks[k])))),h('div',{'class':'list'},bundle(ks[k]).map(function(x){
      return h('button',{'class':'row',disabled:!!x.wait,on:function(){if(x.w&&S.d.people.indexOf(x.who)>=0)wallets(x.who);else assetEdit(x.of||x)}},h('div',{'class':'m'},h('b',{},x.name),x.note&&h('span',{'class':'tag num',style:'display:block'},x.note),h('span',{'class':'tag'},nm(x.who)+(x.at?' · '+x.at.slice(5).replace('-','/')+' 알림으로 맞춤':x.date?' · '+x.date.slice(5).replace('-','/')+' 기준':''))),h('div',{'class':'r'},h('b',{'class':'num'},amt(x.amount))))})))}))
    .concat([h('button',{'class':'btn btn2',style:'margin-top:12px',on:function(){assetEdit(null)}},'자산 추가'),h('p',{'class':'sub',style:'padding:0 4px'},S.d.auto?'예금은 그 은행의 알림이 오면 저절로 바뀌어요. 이름에 은행 이름이 있어야 해요. 주식과 적금은 가끔 고쳐 주세요.':'금액은 적은 날의 값이에요. 결제가 적혀도 저절로 줄지 않으니 가끔 고쳐 주세요.')]);
}
/* 그림을 칸으로 나눔. 가로로 이어진 빈 곳으로 글줄을 찾고, 줄 사이가 좁은 것끼리 한 칸으로 묶음.
   돌려주는 것: 칸마다 위에서 아래로, 한 줄은 왼쪽에서 오른쪽으로 놓은 조각 {x,y,w,h}. 나누기 어려우면 null */
function cells(d,W,H){
  var g=new Uint8Array(W*H),x,y,i,T=28;
  for(i=0;i<W*H;i++)g[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;
  // 글자가 있는 점: 옆 점과 밝기가 크게 다름. 카드 테두리처럼 세로로 길게 이어진 선은 셈하지 않음
  var e=new Uint8Array(W*H),col=new Uint16Array(W);
  for(y=0;y<H;y++)for(x=1;x<W;x++)if(Math.abs(g[y*W+x]-g[y*W+x-1])>T){e[y*W+x]=1;col[x]++}
  for(x=0;x<W;x++)if(col[x]>H*.45)for(y=0;y<H;y++)e[y*W+x]=0;
  function runs(n,ink,gap,min){  // 빈 곳이 gap보다 넓으면 나눔
    var o=[],a=-1,b=-1;
    for(var k=0;k<n;k++)if(ink(k)){if(a<0)a=k;else if(k-b>gap){o.push([a,b+1]);a=k}b=k}
    if(a>=0)o.push([a,b+1]);
    return o.filter(function(z){return z[1]-z[0]>=min});
  }
  function rows(x0,x1,y0,y1,gap,min){return runs(y1-y0,function(k){var c=0,q=(y0+k)*W;for(var z=x0;z<x1;z++)if(e[q+z]&&++c>2)return true;return false},gap,min).map(function(z){return [z[0]+y0,z[1]+y0]})}
  function cols(x0,x1,y0,y1,gap){return runs(x1-x0,function(k){for(var q=y0;q<y1;q++)if(e[q*W+x0+k])return true;return false},gap,2).map(function(z){return [z[0]+x0,z[1]+x0]})}
  var small=Math.max(8,Math.round(W*.012)),B=rows(0,W,0,H,2,small);
  if(B.length<2||B.length>90)return null;
  // 띠 하나를 조각으로: 넓은 빈칸으로 나눈 뒤, 나눈 것마다 글줄로 다시 나눔
  function parts(b){
    var o=[];
    cols(0,W,b[0],b[1],W*.028).forEach(function(c,n){
      var l=rows(c[0],c[1],b[0],b[1],2,small),w=c[1]-c[0],h=b[1]-b[0];
      if(!n&&w<h*1.35&&h>W*.055&&(l.length<2||w>h*.7&&w<W*.15))return;  // 맨 왼쪽의 은행 그림
      l.forEach(function(r){var k=cols(c[0],c[1],r[0],r[1],1e9)[0];if(k)o.push({x:k[0],y:r[0],w:k[1]-k[0],h:r[1]-r[0]})});
    });
    return o;
  }
  var P=B.map(parts),many=P.filter(function(p){return p.some(function(q,i){return p.some(function(z,j){return j>i&&z.y>=q.y+q.h&&z.x<q.x+q.w&&q.x<z.x+z.w})})}).length;
  var gaps=B.slice(1).map(function(b,i){return b[0]-B[i][1]}),sorted=gaps.filter(function(a){return a>=W*.01}).sort(function(a,b){return a-b}),cut=-1,hs=B.map(function(b){return b[1]-b[0]}).sort(function(a,b){return a-b}),mid=hs[hs.length>>1];
  for(i=1;i<sorted.length;i++)if(sorted[i]>=sorted[i-1]*1.45&&sorted[i]-sorted[i-1]>=Math.min(mid,W*.045)*.3){cut=(sorted[i]+sorted[i-1])/2;break}
  if(cut>mid*1.5)cut=mid*1.5;  // 이보다 넓으면 한 통장의 줄이 아님
  // 줄 사이가 모두 비슷함: 띠마다 이미 여러 줄이거나(그림이 줄을 이어 줌) 옆으로 짝이면 띠가 곧 칸
  var wide=P.filter(function(p){return p.length>1}).length;
  if(cut<0){if(many+wide<B.length*.4)return null;cut=0}
  else if(many>=2&&many>=P.filter(function(p){return p.length}).length*.4)cut=Math.min(cut,sorted[0]-1);
  var o=[];
  P.forEach(function(p,i){if(!i||gaps[i-1]>cut)o.push([]);[].push.apply(o[o.length-1],p)});
  o=o.filter(function(c){return c.length});
  return o.length<2||o.length>60?null:o;
}
/* 칸 사이에 번호 줄을 넣어 한 줄로 길게 다시 그림. 글자를 읽을 때 옆 칸과 섞이지 않게 함 */
function compose(c,x,l){
  var pad=18,bar=50,w=360,H=pad;
  l.forEach(function(p){H+=bar+pad;p.forEach(function(q){w=Math.max(w,q.w+pad*4);H+=q.h+pad*2})});
  if(H>9000)return null;
  var o=document.createElement('canvas'),k=o.getContext('2d'),y=pad;o.width=w;o.height=H;
  k.fillStyle='#fff';k.fillRect(0,0,w,H);
  l.forEach(function(p,i){
    k.fillStyle='#000';k.font='600 32px -apple-system,"Apple SD Gothic Neo",Pretendard,sans-serif';k.textBaseline='middle';k.fillText('구분선 '+(i+1),pad*2,y+bar/2);y+=bar+pad;
    p.forEach(function(q){
      // 조각 둘레의 바탕까지 함께 옮겨 글자 모양을 그대로 둠
      var m=5,a=Math.max(0,q.x-m),b=Math.max(0,q.y-m),z=Math.min(c.width-a,q.w+m*2),h=Math.min(c.height-b,q.h+m*2);
      k.drawImage(c,a,b,z,h,pad*2-m,y+pad-m,z,h);y+=q.h+pad*2;
    });
  });
  return o;
}
/* 캡처를 줄여 JPEG로 바꿈. 사진에 붙은 위치 같은 정보도 이때 빠짐. 칸으로 나눈 그림과 원래 그림을 줌 */
function shrink(g,ok,bad){
  try{createImageBitmap(g).then(function(b){
    var draw=function(most){
      var r=Math.min(1,1000/Math.min(b.width,b.height),most/Math.max(b.width,b.height)),c=document.createElement('canvas');
      c.width=Math.round(b.width*r);c.height=Math.round(b.height*r);
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);return c;
    },j=function(z){return z.toDataURL('image/jpeg',.88).split(',')[1]},o=null;
    // 길게 이어 붙인 캡처도 글자가 작아지지 않게, 나눌 때는 크게 둠
    try{var c=draw(8000),l=cells(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height);o=l&&compose(c,c.getContext('2d'),l)}catch(e){o=null}
    var f=j(draw(2600));ok(o?j(o):f,o?f:'');
  }).catch(bad)}catch(e){bad()}
}
/* 나눈 그림을 읽고, 아무것도 못 찾으면 원래 그림으로 한 번 더 */
function readShot(g,ok,bad){
  shrink(g,function(a,b){call('ocr',{img:a},ok,function(m){if(b&&/못했/.test(m))call('ocr',{img:b},ok,bad);else bad(m)})},function(){bad('그림을 열지 못했어요. 다른 캡처를 골라 주세요.')});
}
function sel(id,l,v,f){return h('select',{'class':'in',id:id},l.map(function(o){return h('option',{value:o,selected:o===v},f?f(o):o)}))}
/* 지갑 적기: 한 사람의 지갑을 한 화면에서 금액만 적음. 빈 칸은 자산에 넣지 않음 */
function wallets(who){
  var W=S.d.wals||[],box=h('div',{}),er=h('div',{'class':'err',role:'alert'});
  function paint(){
    var was=W.map(function(w,i){return wal(who,i).slice(0,w.parts?2:1).map(function(x){return x?x.amount:null})}),inp=[];
    var num=function(i){var v=i.value.replace(/[^\d]/g,'');return v===''?null:Number(v)};
    er.textContent='';
    put(box,[h('div',{'class':'seg',role:'group','aria-label':'누구의 지갑인지',style:'margin-top:4px'},S.d.people.map(function(p){return h('button',{'class':p===who?'on':'','aria-pressed':p===who?'true':'false',on:function(){who=p;paint()}},nm(p))})),
      W.map(function(w,i){
        var a=h('input',{'class':'in',id:'w'+i,inputmode:'numeric',placeholder:'0원',value:was[i][0]==null?'':won(was[i][0])}),c=w.parts&&h('input',{'class':'in',id:'c'+i,inputmode:'numeric',placeholder:'모르면 비워 두세요',value:was[i][1]==null?'':won(was[i][1])});
        var s=w.seen&&w.seen[who],from=was[i][0]==null&&s?s.v:null,say=h('p',{'class':'sub',role:'status'});
        inp[i]=[a,c];
        if(from!=null)a.value=won(from);
        function tell(){
          var x=num(a),y=c?num(c):null;
          say.textContent=!c?'':from!=null?md(s.at.slice(0,10))+' '+s.at.slice(11)+' 알림의 잔액 '+amt(from)+'에는 '+w.parts[1]+'이 들어 있어요.'+(y?' 그래서 '+w.parts[1]+'을 뺀 금액을 '+w.parts[0]+'으로 적어요.':' '+w.parts[1]+'을 적으면 저절로 나눠요.')
            :x!=null&&y!=null?'총 자산에는 둘을 더한 '+amt(x+y)+'이 들어가요.':x!=null?w.parts[1]+'을 모르면 '+w.parts[0]+'에 합친 금액을 적어 주세요.':'';
        }
        a.addEventListener('input',function(){from=null;er.textContent='';tell()});
        if(c)c.addEventListener('input',function(){er.textContent='';if(from!=null){var y=num(c)||0;a.value=won(Math.max(0,from-y))}tell()});
        tell();
        return h('div',{},w.parts?[h('h3',{'class':'wn'},w.name),h('div',{'class':'two'},h('div',{},h('label',{'for':'w'+i},w.parts[0]),a),h('div',{},h('label',{'for':'c'+i},w.parts[1]),c)),say]:[h('label',{'for':'w'+i},w.name),a]);
      }),
      er,h('p',{'class':'sub'},'빈 칸은 자산에 넣지 않아요. 포인트는 적지 마세요.'),
      h('button',{'class':'btn',id:'wsave',on:function(){
        var vals=inp.map(function(p){return p.filter(Boolean).map(num)}),bad=W.filter(function(w,i){return w.parts&&vals[i][0]==null&&vals[i][1]!=null})[0];
        if(bad){er.textContent=bad.name+' '+bad.parts[0]+'도 적어 주세요. 없으면 0을 적어요.';return}
        if(JSON.stringify(vals)===JSON.stringify(was)){if(vals.some(function(v){return v[0]!=null}))close();else er.textContent='금액을 하나 이상 적어 주세요.';return}
        var p0=who;
        save('wallets',{who:p0,vals:vals,was:was},function(d){
          vals.forEach(function(v,i){v.forEach(function(n,p){
            var o=d.assets.filter(function(x){return x.w&&x.w[0]===i&&x.w[1]===p&&x.who===p0})[0];
            if(String(v)===String(was[i]))return;
            if(n==null){d.assets=d.assets.filter(function(x){return x!==o});return}
            if(o)Object.assign(o,{amount:n,date:d.today,at:'',ask:null,q:''});
            else d.assets.push({row:0,key:'',name:W[i].name+(W[i].parts?' '+W[i].parts[p]:''),who:p0,kind:d.cash||d.kinds[0],amount:n,date:d.today,w:[i,p],wait:true});
          })});
        },function(){toast('저장했어요.')});
      }},'저장')]);
  }
  paint();
  sheet('지갑 잔액 적기',box);
}
function assetEdit(x){
  var n=h('input',{'class':'in',id:'an',value:x?x.name:'',placeholder:'생활비 통장'}),a=h('input',{'class':'in',id:'aa',inputmode:'numeric',value:x?String(x.amount):''}),
      k=sel('ak',S.d.kinds,x&&x.kind),w=sel('aw',S.d.people.concat('함께'),x?x.who:S.d.me,nm),er=h('div',{'class':'err',role:'alert'}),cap=h('div',{});
  /* 고치는 자산의 금액을 캡처에서 읽음 */
  function fill(y){a.value=String(y.amount);er.textContent='';put(cap,h('p',{'class':'sub'},'금액이 맞는지 보고 저장을 눌러 주세요.'))}
  function got(r){
    var hit=r.list.filter(function(y){return y.row===x.row||norm(y.name)===norm(x.name)});
    var one=hit.length===1?hit[0]:r.list.length===1?r.list[0]:null;
    if(one&&!one.opts){fill(one);return}
    if(one)r={list:one.opts.map(function(a,i){return {name:(one.tips||[])[i]||one.name,amount:a}})};
    else r={list:[].concat.apply([],r.list.map(function(y){return y.opts?y.opts.map(function(a){return {name:y.name,amount:a}}):[y]}))};
    put(cap,[h('p',{'class':'sub'},'어느 것을 적을까요?'),h('div',{'class':'chips'},r.list.map(function(y){return h('button',{on:function(){fill(y)}},(y.name||'이름 없음')+' '+amt(y.amount))}))]);
  }
  var f=S.d.ocr&&h('input',{type:'file',accept:'image/*',multiple:!x,id:'cap',style:'position:absolute;opacity:0;width:1px;height:1px'});
  if(f)put(cap,h('p',{'class':'sub'},'은행 앱의 잔액 화면을 '+(x?'':'여러 장 골라 한 번에 ')+'올릴 수 있어요. 글자만 읽고 그림은 바로 지워요.'));
  if(f)f.addEventListener('change',function(){
    var g=[].slice.call(f.files||[]);f.value='';if(!g.length)return;
    if(!x){capture(g);return}
    g=g[0];
    put(cap,h('p',{'class':'sub',role:'status'},'캡처를 읽는 중이에요. 몇 초 걸려요.'));
    var bad=function(m){put(cap,h('p',{'class':'err',role:'alert'},m))};
    readShot(g,got,bad);
  });
  sheet(x?'자산 고치기':'자산 추가',[!x&&S.d.wals&&h('button',{'class':'btn btn2 pay',on:function(){wallets(S.d.me)}},S.d.wals.map(function(w){return w.name.replace(/\s?머니$/,'')}).join(', ')),!x&&S.d.wals&&h('p',{'class':'sub'},'이름을 적지 않고 금액만 적어요.'),f&&h('label',{'class':'btn btn2 file','for':'cap'},'잔액 캡처로 채우기'),f,cap,h('p',{'class':'sub'},'계좌번호는 적지 마세요. 갚을 돈은 종류를 '+ro(S.d.debt)+' 골라요.'),h('label',{'for':'an'},'이름'),n,h('label',{'for':'ak'},'종류'),k,h('label',{'for':'aw'},'누구'),w,h('label',{'for':'aa'},'금액(원)'),a,er,
    h('button',{'class':'btn',on:function(){
      var v=Number(a.value.replace(/[^\d]/g,''));if(!n.value.trim()||a.value===''){er.textContent='이름과 금액을 적어 주세요.';return}
      var y={name:n.value.trim(),kind:k.value,who:w.value,amount:v};
      save('asset',Object.assign({},y,x?same(x):{}),function(d){if(x)Object.assign(here(d.assets,x),y,{date:d.today,at:'',wait:true});else d.assets.push(Object.assign({row:0,key:'',date:d.today,wait:true},y))},function(){toast('저장했어요.')});
    }},'저장'),x&&h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){save('assetDel',same(x),function(d){d.assets=without(d.assets,x)},function(){toast('지웠어요.')})}},'지우기')]);
}

/* 캡처 여러 장으로 자산 채우기: 차례로 읽어 한 화면에 모두 보이고, 한 번에 저장함 */
function norm(t){return String(t).toUpperCase().replace(/[\s()\[\]_\-.,*·…]/g,'')}
function core(b){return String(b||'').replace(/[A-Za-z]/g,'')||String(b||'')}
function capture(files){
  var raw=[],fails=[],n=files.length,box=h('div',{});
  sheet('캡처로 자산 채우기',box);
  (function next(i){
    if(!document.contains(box))return;  // 읽는 사이에 창을 닫음
    if(i===n){review(box,raw,fails,n);return}
    put(box,[h('p',{'class':'sub',role:'status'},n>1?n+'장 중 '+(i+1)+'장 읽는 중이에요.':'캡처를 읽는 중이에요.'),h('div',{'class':'bar',style:'margin:12px 0'},h('i',{style:'width:'+(i/n*100)+'%'})),h('p',{'class':'sub'},'한 장에 몇 초 걸려요. 창을 닫지 말고 기다려 주세요.')]);
    var bad=function(m){fails.push({i:i+1,m:m});next(i+1)};
    readShot(files[i],function(r){r.list.forEach(function(y){y.shot=i;raw.push(y)});next(i+1)},bad);
  })(0);
}
function review(box,raw,fails,n){
  var rows=[],er=h('div',{'class':'err',role:'alert'}),list=h('div',{}),whose=h('div',{}),btn=h('button',{'class':'btn',id:'saveall',on:saveAll});
  // 여러 장에 나온 같은 통장은 한 줄로. 금액이 다르면 고르게 함
  var id=function(y){return y.bank+'|'+norm(y.name).replace(norm(y.bank),'').replace(core(y.bank),'').replace(/^(은행|뱅크)/,'')};
  raw.forEach(function(y){
    var o=y.name&&rows.filter(function(z){return z.name&&id(z)===id(y)})[0];
    if(!o){rows.push({name:y.name,read:y.name,bank:y.bank,amount:y.amount,opts:y.opts||[y.amount],side:y.side||[],tips:y.tips||[],note:y.note||'',ask:!!y.opts,weak:!!y.weak,sec:y.sec,shot:y.shot,row:y.row,key:y.key,who:S.d.me,on:!y.weak,open:!y.name&&!y.opts});return}
    if(!o.row&&y.row){o.row=y.row;o.key=y.key}
    // 한 사진에서 확실히 읽었으면 다른 사진의 헷갈리는 후보는 묻지 않음
    if(y.opts){if(o.ask)y.opts.forEach(function(a){if(o.opts.indexOf(a)<0){o.opts.push(a);o.side=[]}});return}
    if(o.ask||o.weak){o.ask=o.weak=false;o.on=true;o.opts=[y.amount];o.amount=y.amount;return}
    if(o.opts.indexOf(y.amount)<0){o.opts.push(y.amount);o.amount=''}
  });
  rows.forEach(aim);
  /* 적을 곳: 이름이 같은 자산, 없으면 그 은행의 통장이 하나뿐일 때 그 자산, 아니면 새 자산 */
  function aim(y){
    var mine=S.d.assets.filter(function(a){return a.who===y.who}),same=mine.filter(function(a){return norm(a.name)===norm(y.name)});
    var alone=!y.split&&rows.filter(function(z){return z.bank===y.bank}).length===1;
    var sug=y.who===S.d.me&&y.row?S.d.assets.filter(function(a){return a.row===y.row&&a.key===y.key}):[];
    y.to=same.length===1?same[0]:sug.length===1&&(alone||norm(sug[0].name)===norm(y.name))?sug[0]:null;
    var near=y.to||!y.bank?[]:mine.filter(function(a){return a.name.indexOf(core(y.bank))>=0&&a.kind===S.d.kinds[0]});
    y.hint=near.length?near[0].name:'';
    y.kind=y.to?y.to.kind:y.kind||(y.sec==='대출'&&S.d.debt)||(y.sec==='투자'&&S.d.kinds.filter(function(k){return /주식|투자|증권/.test(k)})[0])||((/적금|청약/.test(y.name)||y.sec==='저축')&&S.d.kinds.filter(function(k){return k.indexOf('적금')>=0})[0])||S.d.kinds[0];
  }
  function field(tag,y,k,a,f){var e=h(tag,Object.assign({'class':'in'},a));e.addEventListener('input',function(){y[k]=f?f(e.value):e.value;er.textContent=''});return e}
  function pickOf(l,v,label,f){var e=sel('',l.map(function(o){return o[0]}),v,function(o){return l.filter(function(z){return z[0]===o})[0][1]});e.removeAttribute('id');e.setAttribute('aria-label',label);e.addEventListener('change',function(){f(e.value);er.textContent='';paint()});return e}
  function line(y){
    var spots=[['new','새로 추가']].concat(S.d.assets.filter(function(a){return a.who===y.who||a===y.to}).map(function(a){return [String(a.row),a.name+' 고치기']}));
    var choose=y.on&&y.amount===''&&(y.ask||y.opts.length>1),open=y.on&&y.open;
    return h('div',{'class':'got'+(y.on?'':' off')},h('div',{'class':'h'},
        h('button',{'class':'m','aria-expanded':open?'true':'false',on:function(){if(y.on){y.open=!y.open;paint()}}},h('b',{},y.to?y.to.name:y.name||'이름 없는 통장'),
          !y.on&&y.weak&&h('span',{'class':'tag'},(y.note||'통장인지 몰라 빼 두었어요')+' · '+y.opts.map(amt).join(' 또는 ')),
          y.on&&h('span',{'class':'tag'},h('span',{'class':y.to?'':'new'},y.to?'금액 고침':'새로 추가'),y.to?' · 지금 '+amt(y.to.amount):' · '+nm(y.who)+' · '+y.kind)),
        !choose&&!open&&h('b',{'class':'num r'},y.amount===''?'':amt(y.amount)),h('button',{'class':'link',on:function(){y.on=!y.on;if(y.on&&y.weak&&y.amount===''&&y.opts.length===1)y.amount=y.opts[0];er.textContent='';paint()}},y.on?'빼기':'넣기')),
      choose&&h('p',{'class':'sub',style:y.ask?'color:var(--warnInk)':''},y.ask?'확인해 주세요. 이 통장의 금액을 눌러 주세요.':'사진마다 금액이 달라요. 맞는 금액을 골라 주세요.'),
      choose&&h('div',{'class':'chips',style:'margin-bottom:6px'},y.opts.map(function(a,i){return h('button',{on:function(){pick(y,i)}},amt(a)+(y.tips[i]?' · '+y.tips[i]:''))}).concat(y.ask?h('button',{on:function(){y.ask=false;y.opts=[''];y.open=true;paint()}},'직접 적기'):h('button',{on:function(){part(y)}},'서로 다른 통장이에요'))),
      y.on&&y.hint&&h('p',{'class':'sub',style:'color:var(--warnInk)'},'이미 적힌 자산이 있어요: '+y.hint+'. 같은 통장이면 눌러서 골라 주세요.'),
      y.on&&y.to&&y.read&&norm(y.to.name)!==norm(y.read)&&h('p',{'class':'sub'},'캡처의 이름: '+y.read),
      open&&!choose&&field('input',y,'amount',{inputmode:'numeric',value:y.amount===''?'':won(y.amount),'aria-label':'금액'},function(v){v=v.replace(/[^\d]/g,'');return v===''?'':Number(v)}),
      open&&!y.to&&field('input',y,'name',{value:y.name,'aria-label':'이름',placeholder:'통장 이름'}),
      open&&spots.length>1&&pickOf(spots,y.to?String(y.to.row):'new','적을 곳',function(v){y.to=v==='new'?null:S.d.assets.filter(function(a){return String(a.row)===v})[0];y.hint='';if(y.to)y.kind=y.to.kind}),
      open&&h('div',{'class':'two'},pickOf(S.d.people.concat('함께').map(function(p){return [p,nm(p)]}),y.who,'누구',function(v){y.who=v;aim(y)}),!y.to&&pickOf(S.d.kinds.map(function(k){return [k,k]}),y.kind,'종류',function(v){y.kind=v})));
  }
  function pick(y,i){  // 하나를 고르면 같은 사진의 나머지도 같은 쪽 금액으로
    y.amount=y.opts[i];er.textContent='';
    if(y.ask&&y.side[i])rows.forEach(function(z){var k=z.side.indexOf(y.side[i]);if(z.ask&&z.shot===y.shot&&z.amount===''&&k>=0)z.amount=z.opts[k]});
    paint();
  }
  function part(y){  // 이름이 같은 다른 통장
    var at=rows.indexOf(y),l=y.opts.map(function(a,i){return Object.assign({},y,{name:y.read+(i?' '+(i+1):''),read:y.read,amount:a,opts:[a],split:true})});
    [].splice.apply(rows,[at,1].concat(l));l.forEach(aim);paint();
  }
  function paint(){
    var on=rows.filter(function(y){return y.on}).length;
    // 모두 한 사람의 통장이면 한 번에 바꿈
    put(whose,rows.length>1&&h('div',{'class':'seg',role:'group','aria-label':'모두 누구의 통장인지'},S.d.people.concat('함께').map(function(p){var all=rows.every(function(y){return !y.on||y.who===p});return h('button',{'class':all?'on':'','aria-pressed':all?'true':'false',on:function(){rows.forEach(function(y){y.who=p;aim(y)});er.textContent='';paint()}},nm(p))})));
    put(list,rows.map(line));btn.textContent=on?(on>1?on+'개 ':'')+'모두 저장':'저장할 것이 없어요';btn.disabled=!on;
  }
  function saveAll(){
    var l=rows.filter(function(y){return y.on}),stop=function(m){er.textContent=m};
    for(var i=0;i<l.length;i++){
      var y=l[i],nme=y.to?y.to.name:y.name.trim();
      if(y.amount==='')return stop('금액을 '+(y.opts.length>1?'골라':'적어')+' 주세요: '+(nme||(i+1)+'번째 통장'));
      if(!nme)return stop('이름이 빈 통장이 있어요. 이름을 적거나 빼 주세요.');
      if(l.some(function(z,j){return j<i&&(y.to?z.to===y.to:!z.to&&z.who===y.who&&norm(z.name)===norm(y.name))}))return stop('두 줄에 같은 통장이 있어요: '+nme+'. 하나를 빼거나 이름을 바꿔 주세요.');
      if(!y.to&&S.d.assets.some(function(a){return a.who===y.who&&norm(a.name)===norm(y.name)}))return stop('이미 있는 자산이에요: '+nme+'. 적을 곳에서 고르거나 이름을 바꿔 주세요.');
    }
    var left=l.length,lost=[],end=function(){if(--left)return;toast(lost.length?'저장하지 못한 통장이 있어요: '+lost.join(', ')+'. 자산에서 고쳐 주세요.':l.length+'개를 저장했어요.')};
    l.forEach(function(y){
      var x=y.to,v={name:x?x.name:y.name.trim(),kind:x?x.kind:y.kind,who:x?x.who:y.who,amount:y.amount};
      save('asset',Object.assign({},v,x?same(x):{}),function(d){if(x)Object.assign(here(d.assets,x),v,{date:d.today,at:'',wait:true});else d.assets.push(Object.assign({row:0,key:'',date:d.today,wait:true},v))},end,function(){lost.push(v.name);end()});
    });
    if(l.length>1)toast('저장하는 중이에요. 잠시 앱을 닫지 마세요.');
  }
  paint();
  put(box,[h('p',{'class':'sub'},rows.length?'맞는지 보고 저장해 주세요. 줄을 누르면 고칠 수 있어요.':'읽은 통장이 없어요.'),
    fails.length>0&&h('p',{'class':'sub',style:'color:var(--warnInk)'},n>1?fails.map(function(f){return f.i+'번째 사진: '+f.m.replace(/\. .*$/,'.')}).join(' '):fails[0].m),whose,list,er,rows.length>0&&btn,
    h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){assetEdit(null)}},'다시 고르기')]);
}

/* 설정 */
function settings(){
  var L=S.d.last;
  sheet('설정',[h('p',{'class':'sub num'},'이 휴대폰은 '+nm(S.d.me)+' 이름으로 쓰고 있어요.'+(L?' 마지막으로 받은 알림: '+md(L.when.slice(0,10))+' '+L.when.slice(11)+' '+L.shop:'')),
    h('button',{'class':'btn btn2',style:'margin-bottom:8px',on:function(){close();load(function(){toast('새로 불러왔어요.')})}},'새로고침'),
    S.d.budget&&h('button',{'class':'btn btn2',style:'margin-bottom:8px',on:budget},'한 달 예산과 시작일'),
    h('button',{'class':'btn',on:function(){call('push',{},push)}},'카드 알림 연결하기'),
    h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){
      if(S.ops.length){toast('저장하는 중이에요. 잠시 뒤 다시 눌러 주세요.');return}
      var t=S.token;forget();login('');call('out',{t:t},function(){},function(){});
    }},'이 휴대폰에서 로그아웃')]);
}
function copy(v){
  var i=h('input',{readonly:true,value:v}),b=h('button',{on:function(){
    function ok(){b.textContent='복사됨';setTimeout(function(){b.textContent='복사'},2000)}
    function old(){i.focus();i.setSelectionRange(0,v.length);try{document.execCommand('copy')&&ok()}catch(e){}}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(ok,old);else old();
  }},'복사');
  return h('div',{'class':'copy'},i,b);
}
function push(r){
  var k=S.src||'app',L=h('div',{});
  function body(){
    var kakao=k==='kakao',st=[
      ['단축어 앱에서 + 를 누르고 이름을 '+(kakao?'가계부 카톡':'가계부')+'으로 바꿔요.'],
      ['자동화에서 알림을 고르고, 파란 앱을 눌러 '+(kakao?'카카오톡을 골라요.':'결제 알림이 오는 앱을 골라요. 처음엔 하나만 골라 시험하고, 잘 적히면 같은 단축어에 나머지 카드사, 은행, 지역화폐 앱을 더해요. 토스는 배당이나 투자 세금을 적고 싶을 때 마지막에 더해요. 같은 결제를 또 알려도 한 번만 적혀요.')],
      kakao&&['필터 추가를 눌러 제목에 카드사 이름이 포함될 때로 정해요. 카톡 대화방 맨 위에 보이는 이름 그대로 적어요. 이 필터가 있어야 다른 대화가 휴대폰 밖으로 나가지 않아요.'],
      ['URL 콘텐츠 가져오기를 추가하고 이 주소를 붙여 넣어요.',r.url],
      ['펼침 화살표를 눌러 메소드는 POST, 본문 요청은 JSON으로 바꿔요.'],
      ['새로운 필드 추가에서 텍스트를 고르고, 이름은 key, 값은 이걸 붙여 넣어요.',(kakao?'k.':'')+r.key],
      ['텍스트 필드를 네 개 더 만들어요. 이름은 title, subtitle, body, app이고, 값에는 알림을 넣은 뒤 눌러서 제목, 부제, 본문, 앱을 차례로 골라요.'],
      ['재생 버튼을 눌러 연결을 허용해요. 결제 알림이 아니라서 적지 않았어요, 라고 나오면 성공이에요.'],
      ['첫 카드에서 자동화는 켜고 알리기는 꺼요. 그다음 ⓘ를 눌러 개인정보 보호에서 잠겨 있을 때 실행 허용을 켜요.']].filter(Boolean);
    L.textContent='';
    L.appendChild(h('div',{'class':'seg',style:'margin-top:14px'},[['app','앱 알림'],['kakao','카카오톡 알림']].map(function(t){return h('button',{'class':k===t[0]?'on':'',on:function(){k=t[0];body()}},t[1])})));
    L.appendChild(h('ol',{'class':'steps'},st.map(function(s,i){return h('li',{},(i+1)+'. '+s[0],s[1]&&copy(s[1]))})));
  }
  body();
  sheet('카드 알림 연결하기',[h('p',{'class':'sub'},'아이폰 iOS 27의 단축어 앱에서 해요. 카드가 여러 장이어도 단축어 하나로 돼요. 카카오톡으로 오는 카드만 하나 더 만들어요. 메뉴 이름이 조금 다르면 비슷한 것을 고르세요.'),L,
    h('p',{'class':'sub'},'이 열쇠로는 새 결제를 보내기만 할 수 있고, 가계부를 볼 수는 없어요.'),h('button',{'class':'btn',on:close},'닫기')]);
}
function sheet(t,x){put('over',[h('div',{'class':'shade',on:close}),h('section',{'class':'sheet',role:'dialog','aria-modal':'true','aria-label':t},h('h2',{},t),x)])}
function close(){put('over',null)}

/* 앱으로 돌아오거나 켜 둔 동안 새 알림을 저절로 불러옴. 무언가 적거나 고르는 중에는 하지 않음 */
function fresh(ms){if(!document.hidden&&S.d&&S.token&&!S.busy&&!S.ops.length&&Date.now()-S.last>ms&&!$('over').firstChild)load()}
document.addEventListener('visibilitychange',function(){fresh(3000)});
window.addEventListener('focus',function(){fresh(3000)});
window.addEventListener('pageshow',function(){fresh(3000)});
setInterval(function(){fresh(60000)},20000);
boot();
})();
