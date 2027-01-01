(function(){
'use strict';
var API='',PAGE='';
/* 화면만 따로 있는 앱(WEB)은 가계부 주소를 코드에 두지 않고 휴대폰마다 한 번 받음 */
var WEB=true;
/* c: 달과 상관없는 내용, m: 달마다의 내역, ops: 아직 저장 중인 고침, d: 지금 화면에 그리는 내용 */
var S={tab:'month',top:'',line:'',lineErr:'',now:'',who:'',cat:'',token:'',c:null,m:{},at:{},ops:[],d:null,ym:'',busy:'',last:0,seq:0,gen:0,q:'',hits:null,cal:'',day:'',page:'',nav:[],on:{}};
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
  card:'M3 6h18v12H3zM3 10.5h18M6.5 14.5h4',trend:'M4 4v16h16M8 16v-4M12.5 16V8M17 16v-6',pie:'M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12zM15.5 3.8a8.5 8.5 0 0 1 4.7 4.7h-4.7z',pen:'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
  month:'M4 5.5h16V20H4zM4 10h16M8.5 3v4M15.5 3v4',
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
/* 사람마다의 색: 설정에 적힌 차례로 첫 사람은 p0(파랑), 둘째 사람은 pc(분홍). '함께'와 모르는 이름은 색 없음 */
function slot(n){return S.d?S.d.people.slice(0,2).indexOf(n):-1}
function pc(n,c){var i=slot(n);return (c||'')+(i<0?'':(c?' ':'')+'p'+i)}
function wh(n,t){t=nm(n)+(t||'');return slot(n)<0?document.createTextNode(t):h('span',{'class':pc(n)},t)}
/* 글과 요소를 사이에 글을 넣어 이음. 빈 것은 건너뜀 */
function join(l,by){var o=[];l.filter(Boolean).forEach(function(x){if(o.length)o.push(document.createTextNode(by||' · '));o.push(typeof x==='object'?x:document.createTextNode(x))});return o}
function wn(n){return (Math.round(n)<0?'-':'')+won(Math.abs(n))}
function won(n){return String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+$)/g,',')}
function ro(w){var c=(w.charCodeAt(w.length-1)-0xAC00)%28;return w+(c>0&&c!==8?'으로':'로')}
function amt(n){return (n<0?'-':'')+won(n)+'원'}
function put(id,x){var e=typeof id==='string'?$(id):id;e.textContent='';[x].flat(9).forEach(function(n){if(n)e.appendChild(n)})}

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
  S.gen++;S.sending=false;S.token='';S.c=S.d=null;S.m={};S.at={};S.ops=[];S.ym='';S.busy='';S.last=0;S.tab='month';S.page=S.top=S.line=S.lineErr=S.now='';S.nav=[];S.on={};S.who=S.cat=S.addWho=S.q=S.cal=S.day='';S.hits=null;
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
  newer();
  var t='',id='',m=/[#&]a=([\w-]{20,200})(?:&|$)/.exec(location.hash);
  try{t=localStorage.getItem('ledger')||'';id=localStorage.getItem('ledger-api')||''}catch(e){}
  if(!/^[\w-]{20,}$/.test(t)||!/^[\w-]{20,200}$/.test(id))t='';
  if(!t&&m)id=m[1];
  if(!/^[\w-]{20,200}$/.test(id)){address('');return}
  setApi(id);
  if(t){
    var p='';try{p=sessionStorage.getItem('ledger-top')||'';sessionStorage.removeItem('ledger-top')}catch(e){}
    if(MENU.some(function(m){return m[0]===p})){S.top=p;at(p)}  // 새로 불러온 뒤에도 보던 메뉴
    put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));S.token=t;recall();load();return;
  }
  if(inSafari())install();else knock();
}
/* 새 화면이 올라왔는지 열 때마다 보고, 있으면 한 번만 새로 불러옴. 적거나 저장하는 중이면 기다리고, 인터넷이 없으면 그대로 둠 */
var NEW={t:0,b:0,on:0};
function ids(t){return (t.match(/app\.(?:js|css)\?[0-9a-f]{8}/g)||[]).sort().join(' ')}
function busy(){return !!(S.ops.length||S.sending||G||AN||$('over').firstChild||[].some.call(document.querySelectorAll('input,textarea'),function(i){return i===document.activeElement||i.type!=='file'&&i.value}))}
function newer(){
  if(!WEB||document.hidden||NEW.b||NEW.on||Date.now()-NEW.t<5000)return;
  NEW.t=Date.now();NEW.b=1;
  fetch(location.pathname+location.search,{cache:'reload',credentials:'omit'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
    NEW.b=0;var id=ids(t),me=ids([].map.call(document.querySelectorAll('link[rel=stylesheet],script[src]'),function(e){return e.getAttribute('href')||e.getAttribute('src')}).join(' '));
    if(id===me||id.split(' ').length!==2||me.split(' ').length!==2)return;
    try{if(sessionStorage.getItem('ledger-new')===id)return}catch(e){return}  // 이미 해 본 것이면 되풀이하지 않음
    NEW.on=1;swap(id,Date.now()+20000);
  }).catch(function(){NEW.b=0});
}
function swap(id,till){
  if(document.hidden||Date.now()>till){NEW.on=0;return}   // 다음에 열 때 다시 봄
  if(busy()){setTimeout(function(){swap(id,till)},700);return}
  try{sessionStorage.setItem('ledger-new',id);sessionStorage.setItem('ledger-top',S.d?S.top:'')}catch(e){NEW.on=0;return}
  location.reload();
}
function inSafari(){return 'standalone' in navigator&&!navigator.standalone||/KAKAOTALK/i.test(navigator.userAgent)}
/* 주소가 맞는지 보고 암호를 물음 */
function knock(){
  put('main',h('div',{'class':'empty'},'가계부를 여는 중이에요'));
  call('status',{},function(r){if(r.ready)login('');else address('아직 암호를 정하지 않은 가계부예요. 주소를 다시 확인해 주세요.')},function(){address('가계부를 찾지 못했어요. 인터넷 연결을 보고, 주소를 다시 붙여 넣어 주세요.')});
}
function address(msg){
  bar(1);put('over',null);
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
  bar(1);put('over',null);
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
    r.people.map(function(n,i){return h('button',{'class':'btn'+(i<2?' p'+i:''),style:'margin-top:12px',on:function(){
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
  var now=S.c.today.slice(0,7);if((S.tab==='home'||S.ym===S.now)&&S.ym!==now){S.ym=now;if(!S.m[now])load()}S.now=now; // 달을 넘기지 않는 화면은 언제나 이번 달. 달이 바뀌면 새 달로
  var m=S.m[S.ym],d=Object.assign({},S.c,{ym:S.ym,tx:m?m.tx:[],prev:m?m.prev:{all:0},wait:!m});
  if(S.ops.length){d=JSON.parse(JSON.stringify(d));S.ops.forEach(function(o){o.fn(d)})}
  S.d=d;
  if(!all&&(S.page==='list'||S.page==='write')&&$('hb')){put('hb',listBody());if($('chk'))put('chk',check());bar()}else draw(); // 적는 중인 글은 그대로 둠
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
/* 특별한 소비: 나간 돈에는 들어가지만 생활비에는 넣지 않는 분류. 서버가 설정에서 보내고, 없으면 여행만 */
function aparts(){return S.d.apart||['여행']}
function apart(x){return spent(x)&&aparts().indexOf(x.cat)>=0}
function living(x){return spent(x)&&!apart(x)}
/* 그 소비의 이름: 한 가지면 분류 이름 그대로 */
function apName(l){var g=group(l,function(x){return x.cat});return g.length===1?g[0].name:'특별한 소비'}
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
/* 맨 위에 늘 보이는 메뉴 다섯 개. 누르면 그 화면으로 바로 바뀌고, 각 화면은 아래로 내려 봄 */
var MENU=[['','month','이번 달'],['cards','card','카드 실적'],['trend','trend','월별 추이'],['asset','pie','자산·목표'],['write','pen','적기']],HOLD={'':1,list:1};
function at(p){S.page=p;S.tab=HOLD[p]?'month':'home'}
function go(p,ym){return function(){S.nav=[];S.top=p;S.cat=S.q=S.day=S.who='';S.hits=null;S.wide=S.taxWas=0;if(ym||HOLD[p])S.ym=ym||month0();at(p);if(!S.m[S.ym])load();show(1);window.scrollTo(0,0)}}
function open(p,cat){return function(){
  S.nav.push({p:S.page,y:window.pageYOffset||0,ym:S.ym,cat:S.cat,q:S.q,hits:S.hits,day:S.day,who:S.who});
  S.cat=cat||'';S.q='';S.hits=null;S.day=S.who='';at(p);show(1);window.scrollTo(0,0);
}}
function back(){var o=S.nav.pop()||{p:S.top,y:0,ym:S.ym};S.cat=o.cat||'';S.q=o.q||'';S.hits=o.hits||null;S.day=o.day||'';S.who=o.who||'';S.ym=o.ym;at(o.p);show(1);window.scrollTo(0,o.y)}
function draw(){bar();put('main',({'':monthly,cards:cardPage,trend:trend,asset:wealth,write:write,list:list}[S.page])())}
function bar(off){
  put('hd',off?null:[h('h1',{},'부부 가계부'),h('button',{'class':'ic','aria-label':'설정',on:settings},icon('gear',24))]);
  if(off){put('tabs',null);return}
  var n=todo();
  put('tabs',h('nav',{'aria-label':'메뉴'},MENU.map(function(m){var on=S.top===m[0];return h('button',{'class':on?'on':'','aria-current':on?'page':'false','aria-label':m[2]+(m[0]==='write'&&n?' 확인할 것 '+n+'건':''),on:go(m[0])},icon(m[1],20),h('span',{},m[2]),m[0]==='write'&&n>0&&h('i',{'class':'badge'},n))})));
}
/* 화면을 옆으로 밀어 메뉴 넘기기. 메뉴의 첫 화면에서만 되고, 화면 양 끝에서 시작한 밀기는 휴대폰의 뒤로 가기에 맡김 */
var G=null,AN=null,SW=0;
function calm(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}
function shift(x,ms,fn){
  var m=$('main'),t=0,end=function(){clearTimeout(t);AN=null;m.style.transition=x?'none':'';if(!x)m.style.transform='';fn&&fn()};
  m.style.transition='transform '+ms+'ms ease-out';m.style.transform='translate3d('+x+'px,0,0)';AN=end;t=setTimeout(end,ms);
}
function side(k){var i=MENU.map(function(m){return m[0]}).indexOf(S.top)+k;return MENU[i]?MENU[i][0]:null}
function rolls(e){for(;e&&e.nodeType===1&&e!==document.body;e=e.parentNode)if(e.scrollWidth>e.clientWidth+1&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true;return false}
function hold(e){
  while(AN)AN();
  G=null;SW=0;var t=e.touches[0],w=window.innerWidth,z=window.visualViewport,o=e.target,sel=window.getSelection&&String(getSelection());
  if(!S.d||S.page!==S.top||S.nav.length||e.touches.length>1||!$('tabs').firstChild||$('over').firstChild||t.clientX<30||t.clientX>w-30||z&&z.scale>1.05||sel)return;
  if(o.closest&&o.closest('input,select,textarea,#over,#toast')||rolls(o))return;
  G={x:t.clientX,y:t.clientY,w:w,dx:0,on:0,lx:t.clientX,lt:e.timeStamp,v:0};
  o.addEventListener('touchmove',drag,{passive:false});o.addEventListener('touchend',drop);o.addEventListener('touchcancel',drop); // 미는 사이에 화면이 새로 그려져 그 자리가 없어져도 손가락을 따라감
}
function drag(e){
  if(!G||G.e===e)return;
  G.e=e;
  if(e.touches.length>1){G.v=G.dx=0;drop(e);return}
  var t=e.touches[0],dx=t.clientX-G.x,dy=Math.abs(t.clientY-G.y),ax=Math.abs(dx);
  G.dy=dy;
  if(!G.on){
    if(ax<10||ax<dy*1.3){
      if(dy>=10)G=null;   // 위아래로 보는 중
      else if(ax>=3&&ax>dy*1.5&&e.cancelable!==false)e.preventDefault(); // 아이폰은 첫 움직임에서 막지 않으면 위아래 움직임으로 정해 버림
      return;
    }
    G.on=1;G.x+=dx>0?10:-10;dx=t.clientX-G.x;
  }
  if(e.cancelable!==false)e.preventDefault();
  var d=e.timeStamp-G.lt;if(d>0){G.v=.6*(t.clientX-G.lx)/d+.4*G.v;G.lx=t.clientX;G.lt=e.timeStamp}
  G.dx=dx;
  if(!calm()){var m=$('main');m.style.transition='none';m.style.transform='translate3d('+(side(dx<0?1:-1)===null?dx/5:dx)+'px,0,0)'}
}
function drop(e){
  var g=G,o=e.target;o.removeEventListener('touchmove',drag,{passive:false});o.removeEventListener('touchend',drop);o.removeEventListener('touchcancel',drop);
  if(!g)return;G=null;if(!g.on)return;
  SW=Date.now();
  var k=g.dx<0?1:-1,to=side(k),v=e.timeStamp-g.lt>90?0:-g.v*k,ok=e.type==='touchend'&&to!==null&&Math.abs(g.dx)+10>g.dy&&!$('over').firstChild&&(Math.abs(g.dx)>g.w*.2-10&&v>-.2||Math.abs(g.dx)>25&&v>.3);
  if(!ok){if(!calm())shift(0,160);return}
  if(calm()){go(to)();return}
  shift(-k*g.w,110,function(){go(to)();$('main').style.transform='translate3d('+k*g.w*.4+'px,0,0)';$('main').getBoundingClientRect();shift(0,150)});
}
document.addEventListener('touchstart',hold,{passive:true});
document.addEventListener('touchmove',drag,{passive:false});
document.addEventListener('touchend',drop);document.addEventListener('touchcancel',drop);
document.addEventListener('click',function(e){if(Date.now()-SW<350){SW=0;e.preventDefault();e.stopPropagation()}},true); // 밀고 난 손가락 아래의 단추가 눌리지 않게
function near(ym,k){var a=ym.split('-'),n=+a[0]*12+(+a[1])-1+k;return Math.floor(n/12)+'-'+('0'+(n%12+1)).slice(-2)}
function move(k){return function(){
  S.ym=near(S.ym,k);S.day='';show();
  // 옆 달까지 미리 받아 두어 다음에 넘길 때도 바로 보이게 함
  var n=near(S.ym,1);
  if(!S.m[near(S.ym,-1)]||(n<=S.c.today.slice(0,7)&&!S.m[n])||Date.now()-(S.at[S.ym]||0)>60000)load();
}}
function head(title){
  var a=S.d.ym.split('-');
  return h('div',{'class':'top'},h('button',{'class':'ic',style:'margin-left:-12px','aria-label':'뒤로 가기',on:back},icon('left',24)),title?h('h1',{},title):h('div',{'class':'month',style:'margin-left:auto;margin-right:auto;padding-right:32px'},h('button',{'class':'ic','aria-label':'이전 달',on:move(-1)},icon('left',20)),
      h('b',{},(a[0]===S.d.today.slice(0,4)?'':a[0]+'년 ')+(+a[1])+'월'),h('button',{'class':'ic','aria-label':'다음 달',disabled:S.d.ym>=S.d.today.slice(0,7),on:move(1)},icon('right',20))));
}
function seg(){return h('div',{'class':'seg',role:'group','aria-label':'누구의 지출'},[''].concat(S.d.people).map(function(n){return h('button',{'class':pc(n,S.who===n?'on':''),'aria-pressed':S.who===n?'true':'false',on:function(){S.who=n;draw()}},n?nm(n):'전체')}))}
function mine(){return S.d.tx.filter(function(x){return !S.who||x.who===S.who})}

function month0(){return S.d.today.slice(0,7)}
function cur0(){return S.d.ym===month0()}
/* 가진 돈, 갚을 돈: 홈과 자산 탭이 같은 셈을 씀 */
function worth(){var f=function(b){return sum(S.d.assets.filter(function(x){return (x.kind===S.d.debt)===b}))},p=f(false),m=f(true);return {plus:p,minus:m,net:p-m}}
/* 수입: 들어온 돈과 배당. 종류는 서버가 정해 보냄 */
function isInc(x){return x.inc||x.got==='배당'}
function srcOf(x){return x.src||(x.inc?'수입':'배당')}
function earned(l){return -sum(l.filter(isInc))}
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
  return {a:a,b:b,st:st,days:dt(b)-dt(a)+1,gone:dt(t)-dt(a)+1,left:dt(b)-dt(t),label:dot(a)+' – '+dot(b),ready:has(from),in_:l.filter(function(x){return x.date>=a&&x.date<=b&&isInc(x)&&!x.wait}),save:l.filter(function(x){return x.date>=a&&x.date<=b&&saved(x)}),tx:l.filter(function(x){return x.date>=a&&x.date<=b&&living(x)&&!x.wait}),ap:l.filter(function(x){return x.date>=a&&x.date<=b&&apart(x)&&!x.wait})};
}
/* 저축이나 투자로 옮긴 돈. 서버가 가려 보낸 답(sv)을 쓰고, 없으면 여기서 가림. 주식을 판 돈은 음수라 더하면 산 돈에서 빠짐 */
function saved(x){return !spent(x)&&!x.wait&&(x.sv!=null?x.sv:!x.plan&&!x.cost&&!x.moved&&!x.inc&&!x.got&&(x.type==='투자'||x.amount>0&&/적금|저축|청약|투자|증권|펀드|연금/.test(x.shop+' '+(x.memo||''))))}
function count(l){return l.filter(function(x){return x.amount>0}).length}
function pct(v,all){var n=all>0?Math.max(0,v/all*100):0;return String(n>=10||n===0?Math.round(n*10)/10:Math.max(.1,Math.round(n*10)/10))+'%'}
function group(l,f){var o={},k=[];l.forEach(function(x){var n=f(x);if(!o[n]){o[n]={name:n,sum:0,n:0,l:[]};k.push(o[n])}o[n].sum+=x.amount;if(x.amount>0&&x.plan!=='share')o[n].n++;o[n].l.push(x)});return k}
/* 묶음 하나의 내역을 아래에서 올라오는 창으로. 닫으면 보던 자리 그대로 */
function peek(t,l,who,sub){if(!sub&&l.length&&l.every(isInc))sub=l.length+'건 · '+amt(earned(l));var y=l.slice().sort(function(a,b){return a.date+a.time<b.date+b.time?1:-1});sheet(t,[h('p',{'class':'sub num',style:'margin:0 0 6px'},sub||count(l)+'건 · '+amt(sum(l.filter(spent)))),h('div',{},y.map(function(x){return txRow(x,true)}))],who)}
function payOf(x){
  var c=String(x.card||''),t=String(x.type||'');
  if(!c)return /현금/.test(t)?'현금':/이체|송금/.test(t)?'계좌 이체':'현금·이체';
  return c+(/신용/.test(t)&&!/카드$/.test(c)?'카드':/체크/.test(t)?' 체크':'');
}

/* 이번 달. 화면에 놓는 순서는 아래 한 줄 */
var MONTH=['total','warn','whos','where','income','limit','days','leak'];
function monthly(){
  var a=S.ym.split('-'),sw=h('div',{'class':'sw'},h('button',{'aria-label':'이전 달',on:move(-1)},icon('left',20)),h('b',{'class':'num'},a[0]+'년 '+(+a[1])+'월'),h('button',{'aria-label':'다음 달',disabled:S.ym>=month0(),on:move(1)},icon('right',20)));
  if(S.d.wait)return [sw,h('div',{'class':'card empty'},'이 달을 불러오는 중이에요.')];
  var T=S.d.tx.filter(function(x){return !x.wait}),m={cur:cur0(),T:T,out:T.filter(spent),liv:T.filter(living),ap:T.filter(apart),sv:T.filter(saved),inn:T.filter(isInc)};
  if(!T.length&&!m.cur)return [sw,h('div',{'class':'card empty'},'이 달에 적힌 내역이 없어요.')];
  return [sw,!WEB&&/^https:/.test(PAGE)&&apiId(API)&&h('button',{'class':'need',on:moveApp},h('span',{},'맨 위 안내가 없는 새 앱으로 옮기기'),icon('right',20)),MONTH.map(function(k){return CARD[k](m)}),
    h('button',{'class':'btn btn2 all1',on:function(){var y=S.ym;open('list')();S.ym=y;show(1)}},(+a[1])+'월 내역 모두 보기')];
}
function box(t,cap,x,id){return h('section',{'class':'card',id:id||''},h('div',{'class':'hd'},h('h2',{},t),cap&&(typeof cap==='string'?h('span',{'class':'cap num'},cap):cap)),x)}
function tri(l){return h('div',{'class':'tri'},l.map(function(x){return h('div',{},h('span',{},x[0]),h('b',{'class':'num '+(x[3]||'')},x[1]),x[2]&&h('em',{},x[2]))}))}
/* 사람 이름과 '함께'처럼 적힌 이름까지, 내역이 있는 순서대로 */
function names(l){var o=S.d.people.slice();l.forEach(function(x){if(o.indexOf(x.who)<0)o.push(x.who)});return o}
function pw(i){return h('i',{'class':'dt w'+Math.min(i,2)})}
/* 월급에서 저축·투자로 옮긴 돈의 비율. 월급이 안 적힌 달은 비워 둠 */
function rate(sv,pay){return pay>0&&sv>=0?pct(sv,pay):'–'}
var CARD={
  total:function(m){  // 판 돈이 더 많은 달은 나간 돈에 저축·투자를 0으로 넣음
    var o=sum(m.out),v=sum(m.sv),w=Math.max(0,v),less=v<0&&'판 돈이 더 많아요',pay=earned(m.inn.filter(function(x){return srcOf(x)===S.d.pay})),z=near(S.ym,1),all=earned(m.inn),rest=all-o-v;
    /* 두 칸을 나란히. 누르면 그 내역이 열리고, 아직 없어도 자리는 그대로 */
    var side2=function(t,n,l,c,sub){return h('button',{'class':'s2'+c,disabled:!l.length,'aria-label':t+' '+amt(n)+(l.length?' 내역 보기':''),on:function(){peek(t+' · '+mon(S.ym),l,'',sub)}},h('span',{},t,l.length>0&&icon('right',15)),h('b',{'class':'num'},wn(n),h('small',{},'원')))};
    return h('section',{'class':'card',id:'total'},h('div',{'class':'hd'},h('span',{'class':'cap num',style:'flex:1;text-align:left'},(+S.ym.slice(5))+'.1 – '+dot(dmy(dt(z+'-01')-1))),h('span',{'class':'chip num'},'지출 '+count(m.out)+'건')),
      h('div',{'class':'io2'+(Math.max(wn(all).length,wn(o+w).length)>9?' long':'')},side2('들어온 돈',all,m.inn,' sin',m.inn.length+'건 · '+amt(all)),side2('나간 돈',o+w,m.out.concat(m.sv),'',count(m.out)+'건 · '+amt(o+w))),
      h('div',{'class':'left2'},h('span',{},'남은 돈',v<0&&m.inn.length>0&&h('small',{},'주식을 판 돈을 더함')),m.inn.length?h('b',{'class':'num '+(rest<0?'neg':'pos')},amt(rest)):h('em',{},'수입이 적히면 보여요')),
      tri(m.ap.length?[['생활비',wn(sum(m.liv))],[apName(m.ap),wn(sum(m.ap)),'생활비에 안 넣음'],['저축·투자',wn(v),less||(pay>0?'저축률 '+rate(v,pay):''),v<0?'':'pos']]:[['생활비',wn(o)],['저축·투자',wn(v),less,v<0?'':'pos'],['저축률',rate(v,pay),pay>0?'월급 대비':'월급이 적히면 보여요']]));
  },
  /* 실적을 세는 날이 이레 안쪽으로 남았는데 모자랄 때만 */
  warn:function(m){
    var l=m.cur?lack():[];
    return l.length>0&&h('button',{'class':'need',on:go('cards')},h('span',{'class':'num'},'카드 실적이 모자라요',h('em',{},join(l.map(function(x){return wh(x.who,' '+wn(x.goal-x.sum)+'원')}),', '),' 더 · '+leftDays(l[0]))),icon('right',20));
  },
  whos:function(m){
    var l=names(m.out.concat(m.sv)).map(function(n){var f=function(x){return x.who===n},o=m.out.filter(f),v=m.sv.filter(f);var ap=o.filter(apart);var sv=sum(v);return {n:n,o:sum(o),ap:ap,s:sv,v:Math.max(0,sv),c:count(o),l:o.concat(v)}}),all=l.reduce(function(a,x){return a+Math.max(0,x.o+x.v)},0);
    return box('누가 얼마 썼나','',[l.map(function(x,i){return h('button',{'class':'pr',disabled:!x.l.length,on:function(){peek(nm(x.n)+' · '+mon(S.ym),x.l,x.n)}},h('div',{},pw(i),h('span',{'class':pc(x.n)},nm(x.n)||'이름 없음',h('small',{'class':'num'},x.c+'건')),h('b',{'class':pc(x.n,'num')},wn(x.o+x.v))),h('em',{'class':'num'},'생활비 '+wn(x.o-sum(x.ap))+(x.ap.length?' + '+apName(x.ap)+' '+wn(sum(x.ap)):'')+(x.s<0?' · 저축·투자 ':' + 저축·투자 ')+wn(x.s)))}),
      all>0&&h('div',{'class':'split','aria-hidden':'true'},l.map(function(x,i){return x.o+x.v>0&&h('i',{'class':'w'+Math.min(i,2),style:'width:'+(x.o+x.v)/all*100+'%'})})),
      all>0&&h('div',{'class':'ends2 num'},l.map(function(x){return h('span',{'class':pc(x.n)},nm(x.n)+' '+pct(x.o+x.v,all))}))],'who');
  },
  where:function(m){
    var all=sum(m.liv),g=group(m.liv,function(x){return x.cat}).sort(function(a,b){return b.sum-a.sum}),up=g.filter(function(x){return x.sum>0}),few=S.wide||g.length<8?g:g.slice(0,6),top=up.length>7?up.slice(0,6):up.slice(0,7),rest=up.slice(top.length),pos=up.reduce(function(a,x){return a+x.sum},0);
    var ap=m.ap.length>0&&h('div',{'class':'apt'},h('div',{'class':'sub'},'생활비에 넣지 않은 소비'),group(m.ap,function(x){return x.cat}).map(function(x){return h('button',{'class':'lk',on:function(){peek(x.name,x.l)}},h('div',{'class':'m'},h('b',{},x.name),h('span',{'class':'tag num'},count(x.l)+'건')),h('b',{'class':'num'},wn(x.sum)),icon('right',16))}));
    if(!g.length)return box('어디에 썼나','',[h('p',{'class':'sub'},ap?'아직 적힌 생활비가 없어요.':'아직 적힌 지출이 없어요. 카드 알림이 오면 저절로 적혀요.'),ap],'where');
    var seg=top.map(function(x,i){return [x.name,x.sum,DN[i]]});if(rest.length)seg.push(['그 외 '+rest.length+'개',rest.reduce(function(a,x){return a+x.sum},0),DN[7]]);
    return box('어디에 썼나','누르면 내역이 보여요',[donut(seg,pos,'생활비',wn(all)),
      h('div',{'class':'lg'},seg.map(function(x){return h('div',{},h('i',{style:'background:'+x[2]}),h('span',{},x[0]),h('b',{'class':'num'},wn(x[1])),h('em',{'class':'num'},pct(x[1],pos)))})),
      h('div',{'class':'rows'},few.map(function(x){var sh=group(x.l,function(y){return y.shop.trim()}).sort(function(a,b){return b.sum-a.sum}).slice(0,3).map(function(y){return y.name}).join(' · ');
        return wide(x.name,pct(x.sum,pos),sh,wn(x.sum),x.sum/g[0].sum,function(){peek(x.name,x.l)})})),
      g.length>few.length&&h('button',{'class':'link mid',on:function(){S.wide=1;draw()}},'나머지 '+(g.length-few.length)+'개 더 보기'),S.wide&&g.length>7&&h('button',{'class':'link mid',on:function(){S.wide=0;draw()}},'줄여 보기'),ap],'where');
  },
  income:function(m){
    var all=earned(m.inn),g=group(m.inn,srcOf).sort(function(a,b){return a.sum-b.sum}),got=-sum(m.T.filter(function(x){return x.got&&!isInc(x)})),cost=sum(m.T.filter(function(x){return x.cost}));
    return box('들어온 돈',g.length?'누르면 내역이 보여요':'',[g.length?h('div',{'class':'rows'},g.map(function(x){var who=join(names([]).filter(function(n){return x.l.some(function(y){return y.who===n})}).map(function(n){return wh(n,' '+wn(earned(x.l.filter(function(y){return y.who===n}))))}));
        return wide(x.name,pct(-x.sum,all),who,wn(-x.sum),x.sum/g[0].sum,function(){peek(x.name,x.l)},' sk')})):h('p',{'class':'sub'},'아직 적힌 수입이 없어요.'),
      (got>0||cost>0)&&kv([got>0&&['캐시백·정책수당 (수입에 안 넣음)',wn(got)],cost>0&&['투자 비용 (생활비에 안 넣음)',wn(cost)]],' io')],'income');
  },
  /* 예산은 이번 주기만. 지난달의 예산은 남겨 두지 않아 보여 주지 않음 */
  limit:function(m){
    var B=S.d.budget;if(!m.cur||!B)return null;
    if(!B.amount)return box('예산','',[h('p',{'class':'sub',style:'margin:0 0 12px'},'한 달에 쓸 돈을 정하면 남은 돈과 하루에 쓸 수 있는 돈을 보여 드려요.'),h('button',{'class':'btn',on:budget},'예산 정하기')],'limit');
    var c=cycle(),b=B.amount,all=sum(c.tx),st=pace(c,all,b),df=all-sum(before(S.ym)),pay=c.in_.filter(function(x){return srcOf(x)===S.d.pay}).map(function(x){return x.date}).sort()[0];
    if(!c.ready)return null;
    return box('예산',h('button',{'class':'pill',on:budget},'바꾸기'),[h('div',{'class':'lb'},all>b?'넘은 돈':'남은 예산'),h('div',{'class':'big2 num'+(all>b?' neg':'')},wn(Math.abs(b-all)),h('small',{},'원')),
      line(all/b,st,c.gone/c.days),h('div',{'class':'ends2 num'},h('span',{},'쓴 돈 '+wn(all)),h('span',{},'예산 '+wn(b))),
      tri([['하루에 쓸 수 있는 돈',all>=b?'0':wn(Math.floor((b-all)/(c.left+1)/100)*100)],['하루 평균 쓴 돈',wn(Math.round(all/c.gone/100)*100)],['남은 날',(c.left+1)+'일',c.st>1?c.label:'']]),
      (pay||c.st===1&&before(S.ym).length>0)&&h('p',{'class':'say num'},pay&&'월급이 들어온 '+(+pay.slice(8))+'일부터 '+manw(sum(c.tx.filter(function(x){return x.date>=pay})))+' 썼어요. ',c.st===1&&before(S.ym).length>0&&'지난달 이맘때'+(Math.round(df)===0?'와 같아요.':'보다 '+manw(Math.abs(df))+' '+(df>0?'많아요.':'적어요.'))),
      c.ap.length>0&&h('p',{'class':'say num'},apName(c.ap)+' '+wn(sum(c.ap))+'원은 예산에서 빼고 셌어요.')],'limit');
  },
  days:function(){return box('달력','날짜를 누르면 내역이 보여요',calendar(),'days')},
  leak:function(m){
    var x=leaks(S.ym),was=m.cur?'지난달 이맘때':'그 전달',shop=group(m.out,function(y){return y.shop.trim()}),often=shop.filter(function(g){return g.n>1}).sort(function(a,b){return b.n-a.n||b.sum-a.sum}).slice(0,5),most=shop.filter(function(g){return g.sum>0}).sort(function(a,b){return b.sum-a.sum}).slice(0,5);
    var rank=function(t,l,f,none){return h('div',{},h('div',{'class':'sub'},t),l.length?l.map(function(g,i){return h('button',{on:function(){peek(g.name,g.l)}},h('i',{},i+1),h('span',{},g.name),h('b',{'class':'num'},f(g)))}):h('p',{'class':'sub',style:'font-weight:400'},none))};
    var row=function(t,sub,v,l,cl){return h('button',{'class':'lk',disabled:!l.length,on:function(){peek(t,l)}},h('div',{'class':'m'},h('b',{},t),h('span',{'class':'tag num'},sub)),h('b',{'class':'num '+(cl||'')},v),l.length>0&&icon('right',16))};
    if(!m.out.length)return null;
    return [box('새는 돈','',[x.up.map(function(u){return row(u.g.name,u.b?was+' '+wn(u.b)+' → '+wn(u.g.sum):was+'에는 없었어요','+'+wn(u.d),u.g.l,'up')}),
      !x.old&&h('p',{'class':'sub',style:'margin:0 0 6px'},'지난달 내역이 모이면 늘어난 종류도 보여 드려요.'),
      x.small.length>0&&row('만원 이하 작은 결제',count(x.small)+'건'+(x.many?' · '+x.many.name+' '+x.many.n+'건':''),wn(sum(x.small)),x.small),
      x.fix.length>0&&row('매달 나가는 돈',count(x.fix)+'건 · '+group(x.fix,function(y){return y.cat}).sort(function(a,b){return b.sum-a.sum}).slice(0,3).map(function(g){return g.name}).join(', '),wn(sum(x.fix)),x.fix),
      S.d.cards&&row('아까운 돈',x.pity.length?x.pity.length+'건 표시했어요':'내역 옆 물방울을 누르면 여기에 모여요',x.pity.length?wn(sum(x.pity)):'',x.pity)],'leak'),
      box('단골 TOP 5','',h('div',{'class':'rank',id:'shops'},rank('자주 간 곳',often,function(g){return g.n+'번'},'두 번 넘게 간 곳이 아직 없어요.'),rank('많이 쓴 곳',most,function(g){return manw(g.sum)},'아직 없어요.')))];
  }
};
/* 막대가 줄 너비만큼인 종류 한 줄 */
function wide(n,p,sub,v,r,fn,cl){return h('button',{'class':'wd'+(cl||''),on:fn},h('div',{'class':'l'},h('span',{},n,h('small',{'class':'num'},p)),h('b',{'class':'num'},v),icon('right',16)),sub&&h('em',{},sub),h('div',{'class':'bar'},r>0&&h('i',{style:'width:'+Math.min(100,r*100)+'%'})))}
/* 도넛: 큰 것부터 시계 방향. 색은 눈으로 구별되는지 셈해 본 여섯 가지와 그 외 회색 */
var DN=window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches?['#4C8FE6','#D9822B','#23A398','#9A74D6','#D9605B','#3AA0E0','#8A97AB','#5A6A82']:['#0B4EA2','#E08A1E','#189A8C','#8A63D2','#D65A5A','#4A9BE8','#7C8AA0','#C3CEDD'];
function donut(l,all,a,b){
  var N='http://www.w3.org/2000/svg',v=document.createElementNS(N,'svg'),t=0,R=76,G=l.length>1?.011:0;v.setAttribute('viewBox','0 0 200 200');v.setAttribute('width','200');v.setAttribute('height','200');v.setAttribute('role','img');v.setAttribute('aria-label',l.map(function(x){return x[0]+' '+pct(x[1],all)}).join(', '));
  l.forEach(function(x){
    var r=x[1]/all,p=document.createElementNS(N,'path'),at=function(q){var w=q*2*Math.PI;return (100+R*Math.sin(w)).toFixed(2)+' '+(100-R*Math.cos(w)).toFixed(2)},e=t+Math.max(.002,Math.min(.9999,r)-G);
    p.setAttribute('d','M'+at(t)+'A'+R+' '+R+' 0 '+(e-t>.5?1:0)+' 1 '+at(e));p.setAttribute('fill','none');p.setAttribute('stroke',x[2]);p.setAttribute('stroke-width','26');v.appendChild(p);t+=r;
  });
  return h('div',{'class':'dn'},v,h('div',{},h('span',{},a),h('b',{'class':'num'},b)));
}
/* 실적을 세는 마지막 날이 이레 안쪽인데 아직 모자란 카드 */
function lack(){return (S.d.cards||[]).filter(function(x){return x.goal>x.sum&&dt(x.b)-dt(S.d.today)<=7})}
function leftDays(x){var n=dt(x.b)-dt(S.d.today);return n>0?n+'일 남음':'오늘까지'}
function line(v,cl,mark){return h('div',{'class':'pace '+(cl||'')},h('i',{style:'width:'+Math.min(100,Math.max(0,v*100))+'%'}),mark!=null&&h('s',{style:'left:'+Math.min(99.5,mark*100)+'%'}))}
function pace(c,all,b){var r=b?all/b:0,p=c.gone/c.days;return b&&all>b?'over':r>p*1.1&&r-p>.03?'fast':''}
function hist(){var w=worth(),m=month0(),H=(S.d.hist||[]).map(function(x){return x.ym===m?Object.assign({},x,{plus:w.plus,minus:w.minus}):x});return H.filter(function(x,i){return H.map(function(y){return y.ym}).lastIndexOf(x.ym)===i})}
/* 그 달의 특별한 소비. 예전 서버는 따로 보내지 않아 이 휴대폰에 있는 달의 내역으로 셈 */
function apOf(k){var f=(S.d.flow||{})[k]||{};return f.apart!=null?f.apart:sum(txOf(k).filter(function(x){return !x.wait&&apart(x)}))}
function sideOf(k){var f=(S.d.flow||{})[k];return f?f.inn-(f.src[S.d.pay]||0):0}
/* 월별 추이: 달마다 쓴 돈, 들어온 돈, 저축, 부수입. 막대나 줄을 누르면 그 달로 감 */
function trend(){
  var F=S.d.flow||{},P=S.d.pay,ks=months6(6),now=month0(),all=months6(12).reverse(),y=now.slice(0,4),by={},tot=0;
  if(!ks.length)return h('div',{'class':'card empty'},'내역이 적히면 달마다 보여 드려요.');
  var one=function(t,f,cl){
    var old=ks.filter(function(k){return k!==now}),av=old.length?old.reduce(function(a,k){return a+f(k)},0)/old.length:0;
    return box(t,old.length>1?'평균 '+manw(av):'',bars(ks.map(function(k){return {n:mon(k),v:[f(k)],t:f(k)?man(f(k)):'',on:k===now,f:go('',k)}}),'one'+(cl||'')));
  };
  Object.keys(F).forEach(function(k){if(k.slice(0,4)===y)Object.keys(F[k].src).forEach(function(n){if(n!==P){by[n]=(by[n]||0)+F[k].src[n];tot+=F[k].src[n]}})});
  var ns=Object.keys(by).filter(function(n){return by[n]}).sort(function(a,b){return by[b]-by[a]});
  var apt=all.some(apOf)&&(aparts().length===1?aparts()[0]:'특별한 소비');
  return [one('달마다 생활비',function(k){return F[k].out-apOf(k)}),one('달마다 들어온 돈',function(k){return F[k].inn}),one('달마다 저축·투자',function(k){return F[k].save}),
    one('달마다 부수입',sideOf),
    ns.length>0&&box(y+'년 부수입은 어디서',wn(tot)+'원',h('div',{'class':'rows'},ns.map(function(n){return h('div',{'class':'wd sk'},h('div',{'class':'l'},h('span',{},n,h('small',{'class':'num'},pct(by[n],tot))),h('b',{'class':'num'},wn(by[n]))),h('div',{'class':'bar'},h('i',{style:'width:'+Math.max(0,by[n]/by[ns[0]]*100)+'%'})))}))),
    box('한눈에 보기','단위: 만원',h('div',{'class':'tb num'+(apt?' six':'')},h('div',{'class':'th'},['달','들어온 돈','생활비'].concat(apt?[apt.length>4?'특별':apt]:[],['저축','저축률']).map(function(t){return h('span',{},t)})),all.map(function(k){var f=F[k],m=function(n){return n?wn(n/1e4):'–'};return h('button',{'aria-label':mon(k)+' 보기',on:go('',k)},[(k.slice(0,4)===y?'':k.slice(2,4)+'년 ')+mon(k),m(f.inn),m(f.out-apOf(k))].concat(apt?[m(apOf(k))]:[],[m(f.save),rate(f.save,f.src[P]||0)]).map(function(t){return h('span',{},t)}))}))),
    h('p',{'class':'sub note'},(apt?'생활비에는 '+aparts().join(', ')+'을 넣지 않았어요. ':'')+'저축·투자로 옮긴 돈은 따로 세고, 평균은 지난달까지예요. 가계부에 적힌 달만 보여요.')];
}
/* 모든 달에서 찾기. 이 휴대폰에 있는 달은 기다리지 않고 먼저 보여 줌 */
function seek(){var q=S.q;if(q)call('find',{q:q},function(r){if(S.q===q&&$('hb')&&r.list){S.hits=r;put('hb',listBody())}},function(){})}
function hits(){
  var w=S.q.split(/\s+/).map(norm).filter(Boolean),l=[];
  if(S.hits)l=S.hits.list;
  else Object.keys(S.m).forEach(function(k){l=l.concat(txOf(k).filter(function(x){var y=norm([x.shop,x.was||'',x.memo,x.cat,x.card,x.type,x.who,x.src].join('|')),a=String(Math.abs(x.amount));return w.every(function(z){return y.indexOf(z)>=0||a===z.replace('원','')})}))});
  l=l.slice().sort(function(a,b){return a.date+a.time<b.date+b.time?1:-1});
  var n=S.hits?S.hits.n:l.length,t=S.hits?S.hits.sum:sum(l.filter(spent));
  if(!l.length)return h('div',{'class':'card empty',role:'status'},S.hits?'찾은 내역이 없어요.':'찾는 중이에요.');
  return [h('div',{'class':'day',role:'status'},h('span',{},n+'건'+(n>60&&S.hits?' 중 새것 60건':'')),h('span',{'class':'num'},'지출 '+amt(t))),h('div',{'class':'list'},l.slice(0,60).map(function(x){return txRow(x,true)}))];
}
/* 새는 돈: 늘어난 종류, 작은 결제, 매달 나가는 돈, 사람이 표시한 아까운 돈. 앱이 낭비라고 판단하지 않음 */
function fixed(now){
  var k={},ms=[near(now,-2),near(now,-1),now];
  ms.forEach(function(m){txOf(m).forEach(function(x){if(!spent(x)||x.wait||x.amount<=0||x.plan)return;var n=norm(x.was||x.shop);(k[n]=k[n]||{})[m]=(k[n][m]||[]).concat(x.amount)})});
  return function(x){
    if(/보험|구독|통신|주거|공과/.test(x.cat))return true;
    var o=k[norm(x.was||x.shop)]||{},l=Object.keys(o);if(l.length<2)return false;
    return l.every(function(m){return o[m].length===1&&Math.abs(o[m][0]-x.amount)<=x.amount*.1});
  };
}
/* 그 전달의 지출. 이번 달을 볼 때는 같은 날까지만. 몇 건 없으면 견줘도 뜻이 없어 빈 것으로 봄 */
function before(ym){var l=txOf(near(ym,-1)).filter(function(x){return living(x)&&!x.wait&&(ym!==month0()||x.date.slice(8)<=S.d.today.slice(8))});return l.length<5?[]:l}
function leaks(ym){
  var fx=fixed(ym),all=txOf(ym).filter(function(x){return spent(x)&&!x.wait}),tx=all.filter(living),old=group(before(ym),function(x){return x.cat}),cur=group(tx,function(x){return x.cat}),was={};
  old.forEach(function(g){was[g.name]=g.sum});
  var up=old.length?cur.map(function(g){return {g:g,b:was[g.name]||0,d:g.sum-(was[g.name]||0)}}).filter(function(x){return x.d>=1e4&&x.d>x.b*.1&&x.g.name!==S.d.none}).sort(function(a,b){return b.d-a.d}).slice(0,3):[];
  var small=tx.filter(function(x){return x.amount>0&&x.amount<=1e4&&!fx(x)}),fix=tx.filter(function(x){return x.amount>0&&fx(x)}),pity=all.filter(function(x){return x.pity}),many=group(small,function(x){return x.cat}).sort(function(a,b){return b.n-a.n})[0];
  return {up:up,small:small,fix:fix,pity:pity,many:many,old:old.length>0};
}
/* 순자산이 지난달보다 자란 만큼. 새로 등록한 자산은 자란 돈이 아니라 뺌 */
function grown(H,ym,all){var a=H.filter(function(x){return x.ym===ym})[0],b=H.filter(function(x){return x.ym===near(ym,-1)})[0];return !a||!b?null:all?a.plus-b.plus-a.add:a.plus-a.minus-(b.plus-b.minus)-a.add+a.debt}
/* 음수 막대는 붉게 */
function bars(l,cl){var btn=l.some(function(x){return x.f});var mx=Math.max.apply(null,[1].concat(l.map(function(x){return Math.max.apply(null,x.v.map(Math.abs))})));return h('div',{'class':'mb '+(cl||'')},l.map(function(x){return h(btn?'button':'div',btn?{'class':'mm'+(x.on?' now':''),'aria-label':x.n+' '+(x.t||'0'),on:x.f}:{'class':'mm'+(x.on?' now':'')},h('em',{'class':'num'},x.t||''),h('div',{'class':'mk'},x.v.map(function(n,i){return h('i',{'class':'c'+i+(n<0?' neg':''),style:'height:'+Math.max(n?2:0,Math.abs(n)/mx*100)+'%'})})),h('span',{},x.n))}))}
function months6(n){var o=[],m=month0();for(var i=(n||6)-1;i>=0;i--)o.push(near(m,-i));return o.filter(function(k){return (S.d.flow||{})[k]})}
function mon(k){return (+k.slice(5))+'월'}
function kv(l,c){return h('div',{'class':'kv'+(c||'')},l.map(function(x){return x&&h('div',{},h('span',{},x[0]),h('b',{'class':'num '+(x[2]||'')},x[1]))}))}
var NONE='뺄 것 없음';
/* 카드 실적: 사람마다 한 장, 그 아래 연말정산 참고 */
function cardName(x){return x.issuer+(x.type==='체크'?' 체크':'카드')}
function cardPage(){
  var C=S.d.cards||[],T=S.d.tax,c=S.d.tx.filter(function(x){return spent(x)&&!x.wait}),all=sum(c),pays=group(c,payOf).filter(function(g){return g.sum>0}).sort(function(a,b){return b.sum-a.sum}),pl=plans(1);
  return [names(C).map(function(w,i){
      var l=C.filter(function(x){return x.who===w}).sort(function(a,b){return (b.goal>0)-(a.goal>0)}),g=l.filter(function(x){return x.goal}),ok=g.filter(function(x){return x.sum>=x.goal}).length,un=g.some(function(x){return x.sum>=x.goal&&!x.skip.length});
      return h('section',{'class':'card'+(slot(w)<0?'':' q'+slot(w))},h('div',{'class':'hd'},pw(i),h('h2',{'class':pc(w)},nm(w)),g.length>0&&h('span',{'class':'chip'+(ok<g.length||un?' wait':'')},ok<g.length?'채우는 중':un?'뺄 것 확인 전':'다 채웠어요')),
        l.length?l.map(function(x){var left=x.goal-x.sum,no=x.skip.filter(function(k){return k!==NONE});
          return x.goal?h('button',{'class':'cr','aria-label':cardName(x)+' 실적 바꾸기',on:function(){goal(x)}},h('div',{'class':'l'},h('span',{},cardName(x)),h('b',{'class':'num '+(left>0?'':'pos')},left>0?wn(left)+'원 남음':x.skip.length?'채웠어요':'목표 금액은 넘음')),line(Math.max(0,x.sum/x.goal)),
              h('div',{'class':'ends2 num'},h('span',{},wn(x.sum)+' / '+wn(x.goal)),h('span',{},pct(x.sum,x.goal)+' · '+leftDays(x))),no.length>0&&h('em',{},no.join(', ')+(x.out?' '+wn(x.out):'')+' 뺌'),x.buy>0&&h('em',{},'할부로 산 '+wn(x.buy)+'은 산 금액 전체로 셈'),!x.skip.length&&x.sum>0&&h('p',{},'실적에서 빠지는 결제를 아직 안 정해서, 실제 실적은 이보다 적을 수 있어요.'))
            :h('button',{'class':'cr no','aria-label':cardName(x)+' 목표 정하기',on:function(){goal(x)}},h('div',{'class':'l'},h('span',{},cardName(x),h('small',{'class':'num'},'이번 달 '+wn(x.sum))),h('b',{'class':'pos'},'목표 정하기')))}):h('p',{'class':'sub'},'설정에 적힌 카드가 없어요.'))}),
    h('p',{'class':'sub note'},'가계부에 적힌 결제로 센 금액이라 카드사 집계와 다를 수 있어요. 실적은 할부를 산 달에 전체 금액으로 세고, 쓴 돈과 예산은 카드 대금이 나가는 달마다 나눠 세어요.'),
    pays.length>0&&box('무엇으로 냈나','이번 달 쓴 돈',h('div',{'class':'rows',id:'pays'},pays.map(function(g){return wide(g.name,pct(g.sum,all),'',wn(g.sum),g.sum/pays[0].sum,function(){peek(g.name,g.l)})}))),
    pl&&h('section',{'class':'card'},pl),
    T&&taxPage()];
}
function goal(x){
  var i=h('input',{'class':'in',id:'gl',inputmode:'numeric',placeholder:'예: 30만',value:x.goal?won(x.goal):''}),d=sel('gs',Array.from({length:28},function(_,k){return String(k+1)}),String(x.start),function(o){return '매달 '+o+'일'}),er=h('div',{'class':'err',role:'alert'}),sk=x.skip.slice(),box=h('div',{});
  (function paint(){put(box,h('div',{'class':'chips'},(S.d.skips||[]).map(function(n){var on=sk.indexOf(n)>=0;return h('button',{'class':on?'on':'','aria-pressed':on?'true':'false',on:function(){if(on)sk.splice(sk.indexOf(n),1);else sk=n===NONE?[n]:sk.filter(function(k){return k!==NONE}).concat(n);paint()}},n)})))})();
  sheet(x.issuer+(x.type==='체크'?' 체크':'카드')+' 실적',[h('p',{'class':'sub'},wh(x.who),' 카드예요. 빼는 결제는 카드마다 달라서 카드 안내에서 보고 골라 주세요.'),h('label',{'for':'gl'},'한 달 목표 (원)'),i,h('label',{'for':'gs'},'실적을 세는 첫날'),d,h('label',{},'실적에서 빼는 결제'),box,er,
    h('button',{'class':'btn',on:function(){
      var v=i.value.replace(/[,\s원]/g,''),k=/^(\d+(?:\.\d+)?)만$/.exec(v),n=k?Math.round(k[1]*1e4):v===''?0:/^\d+$/.test(v)?+v:-1;
      if(n<0){er.textContent='목표를 숫자로 적어 주세요. 예: 30만';return}
      save('goal',{row:x.row,issuer:x.issuer,who:x.who,amount:n,start:+d.value,skip:sk},function(q){q.cards.forEach(function(y){if(y.row===x.row)Object.assign(y,{goal:n,start:+d.value,skip:sk})})},function(){toast('카드 실적을 정했어요.')},toast);
    }},'저장')]);
}
/* 연말정산 참고: 합계만. 세액은 셈하지 않음 */
function taxPage(){
  var W=S.d.taxWas,old=W&&S.taxWas,T=old?W:S.d.tax,ps=S.d.people,v=function(w,k){return (T.who[w]||{})[k]||0},row=function(t,f,c){return h('div',{'class':c||''},h('span',{},t),ps.map(function(w){return h('span',{'class':pc(w)},wn(f(w)))}))},one=function(k){return function(w){return v(w,k)}},off=ps.reduce(function(a,w){return a+v(w,'off')},0),buy=ps.reduce(function(a,w){return a+v(w,'buy')},0);
  return [box('연말정산 참고',T.year+'년 '+(T.from&&T.from.slice(5)!=='01'?mon(T.from)+'부터':'1월부터'),[!T.from&&h('p',{'class':'sub',style:'margin:0 0 8px'},T.year+'년에 적힌 결제가 아직 없어요. 결제가 적히면 여기에 더해져요.'),h('div',{'class':'tb num'},h('div',{'class':'th'},h('span',{},''),ps.map(function(w){return h('span',{'class':pc(w)},nm(w))})),
      row('신용카드',one('credit')),row('체크카드',one('check')),row('지역화폐',one('local')),row('카드 합계',function(w){return v(w,'credit')+v(w,'check')+v(w,'local')},'tot'),
      row('병원·약국',one('med')),row('보험료',one('ins')),row('기부금',one('give')),row('월세·연세',one('rent'))),
    off>0&&h('p',{'class':'sub'},'세금, 보험료, 통신비처럼 카드 공제에서 빠지는 결제 '+wn(off)+'원은 카드 합계에서 뺐어요.'),buy>0&&h('p',{'class':'sub'},'할부로 산 '+wn(buy)+'원은 산 달에 전체 금액으로 넣었어요. 쓴 돈과 예산에는 카드 대금이 나가는 달마다 나눠 들어가요.'),
    W&&h('button',{'class':'link mid',on:function(){S.taxWas=!old;draw()}},(old?S.d.tax.year:W.year)+'년 보기')],'tax'),
    h('p',{'class':'sub note'},'가계부에 적힌 결제를 더한 참고용 숫자예요. 실제 공제는 홈택스 자료로 확인해 주세요. 대중교통, 전통시장, 현금영수증은 나눌 수 없어 넣지 않았어요.')];
}
function budget(){
  var B=S.d.budget,i=h('input',{'class':'in',id:'bg',inputmode:'numeric',placeholder:'예: 250만',value:B.amount?won(B.amount):''}),d=sel('bs',Array.from({length:28},function(_,k){return String(k+1)}),String(B.start),function(o){return '매달 '+o+'일'}),er=h('div',{'class':'err',role:'alert'});
  var put1=function(n){save('budget',{amount:n,start:+d.value},function(x){x.budget={amount:n,start:+d.value}},function(){toast(n?'예산을 정했어요.':'저장했어요.')},toast)};
  sheet('한 달 예산',[h('p',{'class':'sub'},'두 분이 함께 쓰는 생활비 예산이에요. '+aparts().map(function(c){return c+', '}).join('').slice(0,-2)+(aparts().length?'처럼 생활비에 넣지 않는 소비는 빼고 세요. ':'')+'언제든 바꿀 수 있어요.'),h('label',{'for':'bg'},'예산 (원)'),i,h('label',{'for':'bs'},'한 달을 세는 첫날'),d,er,
    h('button',{'class':'btn',on:function(){
      var v=i.value.replace(/[,\s원]/g,''),k=/^(\d+(?:\.\d+)?)만$/.exec(v),n=k?Math.round(k[1]*1e4):v===''?0:/^\d+$/.test(v)?+v:-1;
      if(n<0||n>=1e10){er.textContent='예산을 숫자로 적어 주세요. 예: 250만';return}
      put1(n);
    }},'저장'),B.amount>0&&h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){put1(0)}},'예산 쓰지 않기')]);
}
/* 달력: 날마다 쓴 돈. 많이 쓴 날일수록 진함. 누르면 그날 내역이 아래에 나옴 */
function calendar(){
  var ym=S.ym,l=txOf(ym),by={},a=ym.split('-'),z=dt(ym+'-01'),wd=new Date(z*864e5).getUTCDay(),end=dt(near(ym,1)+'-01')-z,out=[];
  l.filter(spent).forEach(function(x){if(!x.wait)by[x.date]=(by[x.date]||0)+x.amount});
  var v=Object.keys(by).map(function(k){return by[k]}).filter(function(n){return n>0}).sort(function(p,q){return p-q}),rankOf=function(n){return v.length<2?2:1+Math.min(3,Math.floor(v.indexOf(n)/v.length*4))};
  '일월화수목금토'.split('').forEach(function(w,i){out.push(h('div',{'class':'w'+(i===0?' sun':i===6?' sat':'')},w))});
  for(var i=-wd;i<Math.ceil((wd+end)/7)*7-wd;i++)(function(i){
    var d=dmy(z+i),k=(i+wd)%7,n=by[d],c=' '+(k===0?'sun':k===6?'sat':'');
    if(i<0||i>=end){out.push(h('div',{'class':'d off','aria-hidden':'true'},h('span',{},+d.slice(8),h('em',{}))));return}
    out.push(h('button',{'class':'d'+c+(n>0?' h'+rankOf(n):'')+(d===S.d.today?' today':'')+(d===S.day?' pick':''),'aria-label':md(d)+(n?' '+amt(n):''),'aria-pressed':d===S.day?'true':'false',on:function(){S.day=S.day===d?'':d;draw()}},h('span',{},+d.slice(8),h('em',{},n?man(n):''))));
  })(i);
  var y=S.day&&l.filter(function(x){return x.date===S.day});
  return h('div',{'class':'cal',id:'cal'},
    h('div',{'class':'grid'},out),
    S.day&&h('div',{'class':'days'},h('div',{'class':'day',style:'padding:10px 0 2px'},h('span',{},(+S.day.slice(8))+'일 '+'일월화수목금토'[new Date(dt(S.day)*864e5).getUTCDay()]),h('span',{'class':'num'},amt(sum(y.filter(spent))))),y.length?y.map(function(x){return txRow(x)}):h('p',{'class':'sub'},'적힌 내역이 없어요.')));
}
function md(d){return (+d.slice(5,7))+'월 '+(+d.slice(8))+'일'}
/* 남은 할부: 카드 결제일마다 한 회분씩 지출로 적힘 */
function plans(all){
  var l=(S.d.plans||[]).filter(function(x){return all||!S.who||x.who===S.who}).sort(function(a,b){return (a.next||'9')<(b.next||'9')?-1:1});
  return l.length>0&&h('div',{id:'plans'},h('div',{'class':'day'},h('span',{},'남은 할부'),h('span',{'class':'num'},amt(l.reduce(function(a,x){return a+x.left},0)))),h('div',{'class':'list'},l.map(function(x){
    return h('button',{'class':'row',on:function(){planEdit(x)}},h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},join([wh(x.who),x.card,x.next?md(x.next)+'에 '+(x.done+1)+'/'+x.months:x.months+'개월']))),
      h('div',{'class':'r'},h('b',{'class':'num'},amt(x.share)),h('span',{'class':'tag'+(x.next?'':' warn')},x.next?'남은 '+amt(x.left):'결제일 필요')))})),h('p',{'class':'sub',style:'padding:0 4px'},'할부는 산 날이 아니라 카드 결제일마다 한 회분씩 지출로 적어요.'));
}
function planEdit(x){
  var er=h('div',{'class':'err',role:'alert'}),day=!x.next&&x.card,i=day?h('input',{'class':'in',id:'pd',inputmode:'numeric',placeholder:'25'}):h('input',{'class':'in',id:'pd',type:'date',value:x.next||''});
  sheet(x.shop,[h('p',{'class':'sub num',style:'margin:0 0 14px'},join([wh(x.who),x.card,x.months+'개월 할부',x.done?x.done+'회까지 적음':'','남은 '+amt(x.left)])),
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
  if(x.wait)return h('div',{'class':'row out'},h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},wh(x.who))),h('div',{'class':'r'},x.amount?h('b',{'class':'num'},x.plus?'+'+amt(-x.amount):amt(x.amount)):null,h('span',{'class':'tag'},'적는 중')));
  var can=spent(x)&&x.amount>0&&S.d.cards;
  var b=[h('div',{'class':'m'},h('b',{},x.shop),h('span',{'class':'tag'},join([day?(x.date.slice(0,4)===S.d.today.slice(0,4)?'':x.date.slice(2,4)+'/')+x.date.slice(5).replace('-','/'):'',x.who&&wh(x.who),x.card?x.card+(x.type&&!/확인|지역화폐/.test(x.type)?' '+x.type:''):x.type==='확인'?'':x.type,x.plan==='share'?x.memo:'',x.time]))),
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
function finder(){
  var q=h('input',{type:'search',id:'q',placeholder:'어디에 썼는지 찾기',autocomplete:'off',enterkeyhint:'search','aria-label':'내역 찾기'}),x=h('button',{'class':'ic','aria-label':'찾기 지우기',on:function(){q.value='';ask();q.focus()}},icon('x',20));
  q.value=S.q;x.style.visibility=S.q?'':'hidden';
  function ask(){S.q=q.value.trim();S.hits=null;x.style.visibility=q.value?'':'hidden';put('hb',listBody());clearTimeout(S.qt);if(S.q)S.qt=setTimeout(seek,350)}
  q.addEventListener('input',ask);q.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)q.blur()});
  return h('div',{'class':'find'},icon('find',20),q,x);
}
function list(){return [head(),finder(),h('div',{id:'hb'},listBody())]}
/* 적기: 직접 적기, 확인할 것, 내역 찾기 */
function write(){
  return [box('직접 적기','송금과 현금',lineForm(),'form'),h('div',{id:'chk'},check()),h('section',{'class':'card',id:'seek'},h('div',{'class':'hd'},h('h2',{},'내역 찾기')),finder(),h('div',{id:'hb'},listBody()))];
}
function recent(){
  var l=S.d.tx.slice().sort(function(a,b){return !!b.wait-!!a.wait||b.row-a.row}).slice(0,5);  // 시트에 적힌 차례

  return [l.length>0&&h('div',{'class':'day'},h('span',{},'최근에 적힌 내역')),h('div',{'class':'list'},l.map(function(x){return txRow(x,true)})),h('button',{'class':'btn btn2',style:'margin-top:10px',on:open('list')},mon(S.ym)+' 내역 모두 보기')];
}
function listBody(){
  if(S.q)return hits();
  if(S.page==='write')return recent();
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
  sheet(x.shop,[h('p',{'class':'sub num',style:'margin:0 0 14px'},(x.plus?'+'+amt(-x.amount):amt(x.amount))+' · '+x.date+(x.time?' '+x.time:'')+' · ',wh(x.who),x.memo?' · '+x.memo:''),
    namer(x),
    x.inc&&(S.d.srcs||[]).length>0&&[h('label',{},'수입 종류'),chips(S.d.srcs,x.src,function(c){setSrc(x,c)})],
    x.got==='배당'&&h('p',{'class':'sub'},'배당이라 수입에 더했어요.'),
    (x.inc||x.moved)&&h('p',{'class':'sub'},x.inc?'옮긴 돈이나 빌려준 돈을 받은 것이면 아래를 누르세요. 그러면 수입에 더하지 않아요.':'옮긴 돈이라 수입에 더하지 않았어요.'),
    (x.inc||x.moved)&&h('button',{'class':'btn btn2',style:'margin-bottom:8px',on:function(){setInc(x,!x.inc)}},x.inc?'옮긴 돈이에요':'수입이에요'),
    x.plan==='buy'&&h('p',{'class':'sub'},'할부라서 산 날에는 지출에 넣지 않고, 카드 결제일마다 한 회분씩 적어요. 여기서 고른 분류로 적혀요.'),
    plain&&h('label',{},'분류'),plain&&cats(x.plan==='buy'?'':x.cat,function(c){setCat(x,c)}),
    plain&&h('p',{'class':'sub'},'고르면 같은 사용처는 다음부터 이 분류로 적혀요. 내 계좌끼리 옮긴 돈과 카드값은 '+S.d.notSpent+'을 고르세요.'),
    x.hand&&h('button',{'class':'btn btn2',on:function(){del(x)}},'이 줄 지우기')]);
}
/* 내역의 이름 고치기: 누르면 그 자리에 적는 칸이 열림. 서버가 할 수 있을 때만 보임 */
function namer(x){
  if(!S.d.ren||x.wait||!x.row)return null;
  var w=h('div',{'class':'nam'},h('button',{'class':'link',on:function(){
    var i=h('input',{'class':'in',id:'nm',value:x.shop,maxlength:'60',autocomplete:'off',enterkeyhint:'done'}),er=h('div',{'class':'err',role:'alert'});
    function go(){var v=i.value.replace(/\s+/g,' ').trim();if(!v){er.textContent='이름을 적어 주세요.';return}if(v===x.shop){close();return}setName(x,v)}
    i.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)go()});
    put(w,[h('label',{'for':'nm'},'이름'),i,er,x.was&&h('p',{'class':'sub'},'알림에 적힌 이름: '+x.was),x.plan&&h('p',{'class':'sub'},x.plan==='buy'?'이 할부의 모든 회차가 함께 바뀌어요.':'다음 회차부터도 이 이름으로 적혀요.'),h('button',{'class':'btn',on:go},'이름 저장')]);i.focus();
  }},'이름 고치기'));
  return w;
}
/* 이름이 바뀌면 줄을 찾는 열쇠도 바뀌어, 뒤에 기다리는 고침도 새 열쇠로 보냄 */
function setName(x,v){
  var k=x.key,n=x.row;
  save('name',Object.assign({name:v},same(x)),function(d){[d.tx,d.misc].forEach(function(l){var y=here(l,x);if(y.key)y.shop=v})},function(r){
    S.ops.forEach(function(o){if(o.d.key===k&&o.d.row===n)o.d.key=r.key});x.key=r.key;toast('이름을 바꿨어요.');
  });
}
function same(x){return {row:x.row,key:x.key}}
function setCat(x,c){
  save('cat',Object.assign({cat:c},same(x)),function(d){d.misc=without(d.misc,x);if(x.plan!=='buy')here(d.tx,x).cat=c},function(){toast(ro(c)+' 바꿨어요.')});
}
function setSrc(x,c){save('src',Object.assign({cat:c},same(x)),function(d){here(d.tx,x).src=c},function(){toast(c.replace(/\s?수입$/,'')+' 수입으로 바꿨어요.')})}
function setInc(x,on){save('inc',Object.assign({on:on?1:0},same(x)),function(d){var y=here(d.tx,x);y.inc=on;y.moved=!on},function(){toast(on?'수입으로 바꿨어요.':'옮긴 돈으로 바꿨어요.')})}
function del(x){save('del',same(x),function(d){d.tx=without(d.tx,x);d.misc=without(d.misc,x)},function(){toast('지웠어요.')})}

/* 적기: 보던 화면 위에 창으로 열고, 적으면 그 자리로 돌아감 */
function lineForm(){
  var who=S.addWho||S.d.me,i=h('input',{'class':'in',id:'line',placeholder:'관리비 12만원 이체',autocomplete:'off',enterkeyhint:'done'}),er=h('div',{'class':'err',role:'alert'},S.lineErr);
  i.value=S.line;S.lineErr='';
  function send(){
    var v=i.value.trim(),w=who;
    if(!v){er.textContent='무엇에 얼마를 썼는지 적어 주세요.';return}
    S.line=i.value=er.textContent='';i.blur();
    save('line',{line:v,who:w},function(d){if(d.ym===d.today.slice(0,7))d.tx=[{row:0,key:'',date:d.today,time:'',who:w,shop:v,amount:0,cat:d.notSpent,wait:true}].concat(d.tx)},
      function(r){toast(r.text,'되돌리기',function(){del(r)})},function(m){if($('over').firstChild||S.line){toast(v+': '+m);return}S.line=v;S.lineErr=m;S.addWho=w;go('write')()});
    toast('적는 중이에요.');
  }
  i.addEventListener('input',function(){S.line=i.value});
  i.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)send()});
  var pickW=h('div',{'class':'seg',role:'group','aria-label':'누가 썼는지'});
  (function paint(){put(pickW,S.d.people.map(function(n){return h('button',{'class':pc(n,who===n?'on':''),'aria-pressed':who===n?'true':'false',on:function(){who=S.addWho=n;paint()}},nm(n))}))})();
  return [pickW,h('label',{'for':'line'},'한 줄로 적기'),i,er,h('button',{'class':'btn',on:send},'적기'),
    h('div',{'class':'sub',style:'margin:14px 0 4px'},'이렇게 적으면 돼요'),h('div',{'class':'chips'},['어제 엄마 용돈 10만원 이체','12/24 붕어빵 5천원 현금','월급 300만원 들어옴'].map(function(t){return h('button',{on:function(){S.line=i.value=t;i.focus()}},t)}))];
}
function check(){
  var m=S.d.misc,r=S.d.review;
  var q=ask0(),b=ask1();
  if(!m.length&&!r.length&&!q.length&&!b.length)return null;
  return [h('h2',{'class':'ttl'},'확인할 것 '+todo()+'건'),b.length>0&&h('div',{'class':'day'},h('span',{},'잔액이 맞는지 알려 주세요')),b.map(function(x){
      var w=x.w&&(S.d.wals||[])[x.w[0]],g=w&&w.parts?bundle([x])[0]:x,fix=function(){wallets(x.who)};
      if(w)return h('section',{'class':'card'},h('b',{style:'font-size:17px'},w.name),h('div',{'class':'sub',style:'margin-top:3px'},wh(x.who),' · '+(x.ask?md(x.ask.at.slice(0,10))+' '+x.ask.at.slice(11)+' 알림의 잔액은 '+amt(x.ask.amount)+'인데, 자산에는 '+amt(g.amount)+'으로 적혀 있어요.':x.q+'.'),!x.ask&&g.note&&h('div',{},'지금은 '+amt(g.amount)+' ('+g.note+')')),
        h('div',{'class':'pair'},x.ask?[h('button',{'class':'btn btn2',on:function(){bankIs(x,0)}},'그대로 둘게요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'알림대로 바꾸기')]:[h('button',{'class':'btn btn2',on:fix},'고칠래요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'맞아요')]));
      return h('section',{'class':'card'},h('b',{style:'font-size:17px'},x.name),
      h('div',{'class':'sub',style:'margin-top:3px'},wh(x.who),' · '+md(x.ask.at.slice(0,10))+' '+x.ask.at.slice(11)+' 알림의 잔액은 '+amt(x.ask.amount)+'인데, 자산에는 '+amt(x.amount)+'으로 적혀 있어요. 같은 통장이면 알림의 잔액으로 바꾸고, 다음부터는 묻지 않고 고쳐요.'),
      h('div',{'class':'pair'},h('button',{'class':'btn btn2',on:function(){bankIs(x,0)}},'다른 통장이에요'),h('button',{'class':'btn',on:function(){bankIs(x,1)}},'같은 통장이에요')))}),q.length>0&&h('div',{'class':'day'},h('span',{},'카드 결제일을 알려 주세요')),q.length>0&&h('div',{'class':'list'},q.map(function(x){
      return h('button',{'class':'row',on:function(){planEdit(x)}},h('div',{'class':'m'},h('b',{},(x.card||'할부')+(x.card?'카드 결제일':' 결제일')),h('span',{'class':'tag'},wh(x.who),' · '+x.shop+' 할부를 나눠 적으려면 필요해요')),h('div',{'class':'r'},h('span',{'class':'tag warn'},'정하기')))})),r.length>0&&h('div',{'class':'day'},h('span',{},'어떤 돈인지 골라 주세요')),
    r.map(function(x){return h('section',{'class':'card'},h('div',{'class':'l',style:'display:flex'},h('b',{style:'flex:1;font-size:17px'},x.shop||'내용 확인'),h('b',{'class':'num',style:'font-size:17px'},x.amount===''?'금액 확인':amt(x.amount))),
      h('div',{'class':'sub',style:'margin-top:3px'},x.who?wh(x.who):null,(x.who?' · ':'')+x.date.slice(5).replace('-','/')+' · '+x.why),
      h('div',{'class':'pair'},h('button',{'class':'btn btn2',on:function(){save('drop',same(x),function(d){d.review=without(d.review,x)},function(){toast('내역에 적지 않고 목록에서 뺐어요.')})}},'적지 않고 빼기'),h('button',{'class':'btn',on:function(){register(x)}},inv(x)||came(x)?'내역에 적기':'생활비로 적기')),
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
var KD=['#0B4EA2','#4A9BE8','#189A8C','#E08A1E','#8A63D2','#D65A5A','#7C8AA0'];
function wealth(){
  var A=S.d.assets,w=worth(),ks={},H=hist().slice(-6),g=grown(hist(),month0(),1),me=H[H.length-1],I=S.d.invest,add=h('button',{'class':'btn btn2',style:'margin-top:12px',on:function(){assetEdit(null)}},'자산 추가');
  A.forEach(function(x){(ks[x.kind]=ks[x.kind]||[]).push(x)});
  var parts=S.d.kinds.filter(function(k){return ks[k]&&k!==S.d.debt}).map(function(k){return [k,sum(ks[k])]}).filter(function(x){return x[1]>0}).sort(function(a,b){return b[1]-a[1]});
  var seg=parts.length>7?parts.slice(0,6).concat([['그 외 '+(parts.length-6)+'개',parts.slice(6).reduce(function(a,x){return a+x[1]},0)]]):parts;
  if(!A.length)return [box('총 자산','',[h('p',{'class':'sub'},'통장, 적금, 주식을 등록하면 총 자산과 늘어난 정도를 보여 드려요.'),add]),aims()];
  return [h('section',{'class':'card',id:'sumA'},h('div',{'class':'hd'},h('div',{'class':'lb',style:'flex:1 1 auto;margin:0'},'총 자산'),h('span',{'class':'cap num'},dot(S.d.today)+' 기준')),h('div',{'class':'huge'+(wn(w.plus).length>10?' long':wn(w.plus).length>9?' mid':'')},wn(w.plus),h('small',{},'원')),
      tri([['갚을 돈',wn(w.minus)],['순자산',wn(w.net),'갚을 돈을 뺀 금액'],['지난달보다',g==null?'–':(g<0?'-':'+')+wn(Math.abs(g)),g==null?'다음 달부터 보여요':'',g==null?'':g<0?'neg':'pos']])),
    box('무엇으로 되어 있나','',[h('div',{'class':'split','aria-hidden':'true'},seg.map(function(x,i){return h('i',{style:'background:'+KD[i]+';width:'+x[1]/w.plus*100+'%'})})),h('div',{'class':'lg'},seg.map(function(x,i){return h('div',{},h('i',{style:'background:'+KD[i]}),h('span',{},x[0]),h('b',{'class':'num'},wn(x[1])),h('em',{'class':'num'},pct(x[1],w.plus)))}))]),
    H.length>0&&box('얼마나 늘었나','달마다 총 자산',H.length<2?h('p',{'class':'sub',style:'margin:0'},'이번 달부터 달마다 기록해요. 다음 달부터 그래프로 보여 드려요.'):[bars(H.map(function(x){return {n:mon(x.ym),v:[x.plus],t:man(x.plus),on:x.ym===month0()}}),'one'),me&&me.add?h('p',{'class':'sub num',style:'margin:8px 0 0'},'이번 달에 새로 등록한 자산 '+amt(me.add)+'은 늘어난 금액에서 뺐어요.'):null]),
    aims(),
    (I.got||I.cost)?box(I.year+'년 투자','',kv([['받은 배당',wn(I.got)],['세금과 비용',wn(I.cost)]])):null,
    box('자산 목록','누르면 고칠 수 있어요',[S.d.kinds.filter(function(k){return ks[k]}).map(function(k){return h('div',{},h('div',{'class':'day'},h('span',{},k),h('span',{'class':'num'},wn(sum(ks[k])))),h('div',{'class':'list'},bundle(ks[k]).map(function(x){
      return h('button',{'class':'row',disabled:!!x.wait,on:function(){if(x.w&&S.d.people.indexOf(x.who)>=0)wallets(x.who);else assetEdit(x.of||x)}},h('div',{'class':'m'},h('b',{},x.name),x.note&&h('span',{'class':'tag num',style:'display:block'},x.note),h('span',{'class':'tag'},wh(x.who),(x.at?' · '+x.at.slice(5).replace('-','/')+' 알림으로 맞춤':x.date?' · '+x.date.slice(5).replace('-','/')+' 기준':''))),h('div',{'class':'r'},h('b',{'class':'num'},wn(x.amount))))})))}),add]),
    h('p',{'class':'sub note'},S.d.auto?'예금은 그 은행의 알림이 오면 저절로 바뀌어요. 이름에 은행 이름이 있어야 해요. 주식과 적금은 가끔 고쳐 주세요.':'금액은 적은 날의 값이에요. 결제가 적혀도 저절로 줄지 않으니 가끔 고쳐 주세요.')];
}
/* 모으는 목표. 모은 돈은 고른 종류의 자산을 지금 더한 값 */
function aims(){
  var L=S.d.aims,mk=function(t,c){return h('button',{'class':c,on:function(){aim(null)}},t)};
  if(!L)return null;  // 목표를 저장하지 못하는 옛 서버
  if(!L.length)return box('모으는 목표','',[h('p',{'class':'sub',style:'margin:0 0 12px'},'무엇을 위해 얼마를 모을지 정해 보세요.'),mk('목표 정하기','btn')],'aims');
  return box('모으는 목표',L.length<5&&h('button',{'class':'pill',on:function(){aim(null)}},'더하기'),L.map(function(x){
    var now=sum(S.d.assets.filter(function(a){return x.kinds.indexOf(a.kind)>=0&&a.kind!==S.d.debt})),left=x.amount-now,m0=month0().split('-'),b=x.by.split('-'),n=x.by?(+b[0]-m0[0])*12+(+b[1]-m0[1])+1:0;
    return h('button',{'class':'cr',disabled:!!x.wait,'aria-label':x.name+' 목표 고치기',on:function(){aim(x)}},h('div',{'class':'l'},h('span',{},x.name),h('b',{'class':'num '+(left>0?'':'pos')},left>0?pct(now,x.amount):'다 모았어요')),line(now/x.amount),
      h('div',{'class':'ends2 num'},h('span',{},wn(now)+' / '+wn(x.amount)),h('span',{},left>0?wn(left)+' 남음':'')),
      left>0&&x.by&&h('p',{'class':'say num',style:'margin:8px 0 0'},n<1?'정한 때('+(+b[0])+'년 '+(+b[1])+'월)가 지났어요.':(+b[0])+'년 '+(+b[1])+'월까지 한 달에 '+manw(Math.ceil(left/n/1000)*1000)+'씩'),
      h('em',{},x.kinds.join(', ')+ul(x.kinds[x.kinds.length-1])+' 더한 금액'));
  }),'aims');
}
/* 받침에 맞는 을/를 */
function ul(t){var c=String(t).charCodeAt(String(t).length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28===0?'를':'을'}
function wonIn(t){var v=t.replace(/[,\s원]/g,''),k=/^(?:(\d+(?:\.\d+)?)억)?(?:(\d+(?:\.\d+)?)만)?$/.exec(v);return v&&k?Math.round((k[1]||0)*1e8+(k[2]||0)*1e4):/^\d+$/.test(v)?+v:-1}
function aim(x){
  var K=S.d.kinds.filter(function(k){return k!==S.d.debt}),has=K.filter(function(k){return S.d.assets.some(function(a){return a.kind===k})}),on=x?x.kinds.slice():has.length?has:K.slice(),b=x&&x.by?x.by.split('-'):['',''],y0=+S.d.today.slice(0,4),ys=[''],er=h('div',{'class':'err',role:'alert'}),bx=h('div',{});
  if(b[0]&&+b[0]<y0)ys.push(b[0]);for(var i=0;i<20;i++)ys.push(String(y0+i));
  var n=h('input',{'class':'in',id:'mn',value:x?x.name:'',maxlength:20,placeholder:'예: 여행 경비',autocomplete:'off'}),a=h('input',{'class':'in',id:'ma',value:x?won(x.amount):'',placeholder:'예: 500만',autocomplete:'off'}),
    y=sel('my',ys,b[0],function(o){return o?o+'년':'안 정함'}),m=sel('mm',Array.from({length:12},function(_,k){return ('0'+(k+1)).slice(-2)}),b[1]||'12',function(o){return +o+'월'}),dim=function(){m.disabled=!y.value;m.style.opacity=y.value?1:.4};
  y.addEventListener('change',dim);dim();
  (function paint(){put(bx,h('div',{'class':'chips'},K.map(function(k){var q=on.indexOf(k)>=0;return h('button',{'class':q?'on':'','aria-pressed':q?'true':'false',on:function(){if(q)on.splice(on.indexOf(k),1);else on.push(k);paint()}},k)})))})();
  sheet(x?'목표 고치기':'모으는 목표',[h('label',{'for':'mn'},'무엇을 위해'),n,h('label',{'for':'ma'},'모을 금액 (원)'),a,h('label',{'for':'my'},'언제까지'),h('div',{'class':'two'},y,m),h('label',{},'어떤 돈을 모은 돈으로 셀까요'),bx,h('p',{'class':'sub'},'자산에 적힌 금액을 더해 세어요. 목표가 둘이면 같은 돈이 두 번 세어질 수 있어요.'),er,
    h('button',{'class':'btn',on:function(){
      var v=wonIn(a.value),nm1=n.value.trim(),by=y.value?y.value+'-'+m.value:'';
      if(!nm1){er.textContent='무엇을 위해 모으는지 적어 주세요.';return}
      if(!(v>0&&v<1e12)){er.textContent='모을 금액을 숫자로 적어 주세요. 예: 500만';return}
      if(!on.length){er.textContent='어떤 돈으로 셀지 하나는 골라 주세요.';return}
      var o={name:nm1,amount:v,by:by,kinds:K.filter(function(k){return on.indexOf(k)>=0})};
      save('aim',Object.assign({},o,x?same(x):{}),function(d){if(x)Object.assign(here(d.aims,x),o,{wait:true});else d.aims.push(Object.assign({row:0,key:'',wait:true},o))},function(){toast('목표를 저장했어요.')},toast);
    }},'저장'),x&&h('button',{'class':'btn btn2',style:'margin-top:8px',on:function(){save('aim',Object.assign({del:1},same(x)),function(d){d.aims=without(d.aims,x)},function(){toast('목표를 지웠어요.')})}},'지우기')]);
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
/* 누구인지 고르는 칸도 고른 사람의 색으로 */
function tint(e){var c=e.className,f=function(){e.className=pc(e.value,c)};f();e.addEventListener('change',f);return e}
function sel(id,l,v,f){return h('select',{'class':'in',id:id},l.map(function(o){return h('option',{value:o,selected:o===v},f?f(o):o)}))}
/* 지갑 적기: 한 사람의 지갑을 한 화면에서 금액만 적음. 빈 칸은 자산에 넣지 않음 */
function wallets(who){
  var W=S.d.wals||[],box=h('div',{}),er=h('div',{'class':'err',role:'alert'});
  function paint(){
    var was=W.map(function(w,i){return wal(who,i).slice(0,w.parts?2:1).map(function(x){return x?x.amount:null})}),inp=[];
    var num=function(i){var v=i.value.replace(/[^\d]/g,'');return v===''?null:Number(v)};
    er.textContent='';
    put(box,[h('div',{'class':'seg',role:'group','aria-label':'누구의 지갑인지',style:'margin-top:4px'},S.d.people.map(function(p){return h('button',{'class':pc(p,p===who?'on':''),'aria-pressed':p===who?'true':'false',on:function(){who=p;paint()}},nm(p))})),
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
      k=sel('ak',S.d.kinds,x&&x.kind),w=tint(sel('aw',S.d.people.concat('함께'),x?x.who:S.d.me,nm)),er=h('div',{'class':'err',role:'alert'}),cap=h('div',{});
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
      save('asset',Object.assign({},y,x?same(x):{}),function(d){if(x)Object.assign(here(d.assets,x),y,{date:d.today,at:'',wait:true});else d.assets.push(Object.assign({row:0,key:'',date:d.today,wait:true},y))},function(r){toast(r.kept?'저장했어요. 시세로 저절로 바뀌는 금액은 그대로 두었어요.':'저장했어요.')});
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
          y.on&&h('span',{'class':'tag'},h('span',{'class':y.to?'':'new'},y.to?'금액 고침':'새로 추가'),y.to?' · 지금 '+amt(y.to.amount):' · ',y.to?null:wh(y.who),y.to?null:' · '+y.kind)),
        !choose&&!open&&h('b',{'class':'num r'},y.amount===''?'':amt(y.amount)),h('button',{'class':'link',on:function(){y.on=!y.on;if(y.on&&y.weak&&y.amount===''&&y.opts.length===1)y.amount=y.opts[0];er.textContent='';paint()}},y.on?'빼기':'넣기')),
      choose&&h('p',{'class':'sub',style:y.ask?'color:var(--warnInk)':''},y.ask?'확인해 주세요. 이 통장의 금액을 눌러 주세요.':'사진마다 금액이 달라요. 맞는 금액을 골라 주세요.'),
      choose&&h('div',{'class':'chips',style:'margin-bottom:6px'},y.opts.map(function(a,i){return h('button',{on:function(){pick(y,i)}},amt(a)+(y.tips[i]?' · '+y.tips[i]:''))}).concat(y.ask?h('button',{on:function(){y.ask=false;y.opts=[''];y.open=true;paint()}},'직접 적기'):h('button',{on:function(){part(y)}},'서로 다른 통장이에요'))),
      y.on&&y.hint&&h('p',{'class':'sub',style:'color:var(--warnInk)'},'이미 적힌 자산이 있어요: '+y.hint+'. 같은 통장이면 눌러서 골라 주세요.'),
      y.on&&y.to&&y.read&&norm(y.to.name)!==norm(y.read)&&h('p',{'class':'sub'},'캡처의 이름: '+y.read),
      open&&!choose&&field('input',y,'amount',{inputmode:'numeric',value:y.amount===''?'':won(y.amount),'aria-label':'금액'},function(v){v=v.replace(/[^\d]/g,'');return v===''?'':Number(v)}),
      open&&!y.to&&field('input',y,'name',{value:y.name,'aria-label':'이름',placeholder:'통장 이름'}),
      open&&spots.length>1&&pickOf(spots,y.to?String(y.to.row):'new','적을 곳',function(v){y.to=v==='new'?null:S.d.assets.filter(function(a){return String(a.row)===v})[0];y.hint='';if(y.to)y.kind=y.to.kind}),
      open&&h('div',{'class':'two'},tint(pickOf(S.d.people.concat('함께').map(function(p){return [p,nm(p)]}),y.who,'누구',function(v){y.who=v;aim(y)})),!y.to&&pickOf(S.d.kinds.map(function(k){return [k,k]}),y.kind,'종류',function(v){y.kind=v})));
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
    put(whose,rows.length>1&&h('div',{'class':'seg',role:'group','aria-label':'모두 누구의 통장인지'},S.d.people.concat('함께').map(function(p){var all=rows.every(function(y){return !y.on||y.who===p});return h('button',{'class':pc(p,all?'on':''),'aria-pressed':all?'true':'false',on:function(){rows.forEach(function(y){y.who=p;aim(y)});er.textContent='';paint()}},nm(p))})));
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
    var left=l.length,lost=[],kept='',end=function(r){if(r&&r.kept)kept=' 시세로 저절로 바뀌는 금액은 그대로 두었어요.';if(--left)return;toast(lost.length?'저장하지 못한 통장이 있어요: '+lost.join(', ')+'. 자산에서 고쳐 주세요.':l.length+'개를 저장했어요.'+kept)};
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
  sheet('설정',[h('p',{'class':'sub num'},'이 휴대폰은 ',wh(S.d.me),' 이름으로 쓰고 있어요.'+(L?' 마지막으로 받은 알림: '+md(L.when.slice(0,10))+' '+L.when.slice(11)+' '+L.shop:'')),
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
function sheet(t,x,who){put('over',[h('div',{'class':'shade',on:close}),h('section',{'class':'sheet',role:'dialog','aria-modal':'true','aria-label':t},h('h2',{'class':pc(who)},t),x)])}
function close(){put('over',null)}

/* 앱으로 돌아오거나 켜 둔 동안 새 알림을 저절로 불러옴. 무언가 적거나 고르는 중에는 하지 않음 */
function fresh(ms){if(!document.hidden&&S.d&&S.token&&!S.busy&&!S.ops.length&&Date.now()-S.last>ms&&!$('over').firstChild)load()}
document.addEventListener('visibilitychange',function(){fresh(3000);newer()});
window.addEventListener('focus',function(){fresh(3000)});
window.addEventListener('pageshow',function(){fresh(3000);newer()});
setInterval(function(){fresh(60000)},20000);
boot();
})();
