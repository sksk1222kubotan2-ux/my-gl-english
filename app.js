
(() => {
const E = window.GL_ENTRIES || [];
const $ = (s,root=document)=>root.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const state = JSON.parse(localStorage.getItem('gl-state') || '{}');
const custom = JSON.parse(localStorage.getItem('gl-custom') || '[]');
let entries = [...E, ...custom];
let route = 'home', selected = null, query = '', filter='all';
let quiz=[], qi=0, score=0, locked=false;
const saveState=()=>localStorage.setItem('gl-state',JSON.stringify(state));
const app=$("#app");

function st(id){return state[id] || (state[id]={favorite:false,learned:false,wrong:0,views:0,note:''})}
function speak(text, rate=0.9){
  if(!('speechSynthesis' in window)){alert('この端末では音声再生に対応していません。');return}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;
  const voices=speechSynthesis.getVoices();
  const v=voices.find(v=>v.lang==='en-US') || voices.find(v=>v.lang.startsWith('en'));
  if(v)u.voice=v;speechSynthesis.speak(u);
}
function nav(){
 return `<nav class="bottom">
 ${[['home','🏠','ホーム'],['dictionary','📖','辞書'],['search','🔍','検索'],['review','📝','復習'],['settings','⚙️','設定']].map(x=>
 `<button class="navbtn ${route===x[0]?'active':''}" data-route="${x[0]}"><span>${x[1]}</span>${x[2]}</button>`).join('')}
 </nav>`;
}
function shell(title, body, sub='GL作品・YouTubeで出会った英語'){
 app.innerHTML=`<div class="app"><header class="topbar"><div class="brand">${esc(title)}</div><div class="sub">${esc(sub)}</div></header>
 <main class="content">${body}</main>${nav()}</div>`;
 bindCommon();
}
function bindCommon(){
 document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>go(b.dataset.route));
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDetail(Number(b.dataset.open)));
 document.querySelectorAll('[data-speak]').forEach(b=>b.onclick=e=>{e.stopPropagation();speak(decodeURIComponent(b.dataset.speak))});
 document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=e=>{e.stopPropagation();const id=Number(b.dataset.fav);st(id).favorite=!st(id).favorite;saveState();render()});
}
function go(r){route=r;selected=null;query='';render();window.scrollTo(0,0)}
function openDetail(id){selected=entries.find(x=>x.id===id);if(!selected)return;st(id).views++;saveState();route='detail';render();window.scrollTo(0,0)}
function recent(){return [...entries].sort((a,b)=>(st(b.id).views||0)-(st(a.id).views||0)).filter(x=>st(x.id).views).slice(0,4)}
function item(x){
 const s=st(x.id);return `<div class="item" data-open="${x.id}">
 <div class="row"><div><div class="word">${esc(x.term)}</div><div class="jp">${esc(x.jp)}</div></div>
 <button class="iconbtn ${s.favorite?'active':''}" data-fav="${x.id}">★</button></div>
 <div class="tags">${(x.tags||[]).slice(0,4).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
 <div class="actions"><button class="iconbtn" data-speak="${encodeURIComponent(x.term)}">🔊 US</button><span class="label">${esc(x.type==='phrase'?'フレーズ':'単語')}</span></div></div>`;
}
function renderHome(){
 const learned=entries.filter(x=>st(x.id).learned).length, fav=entries.filter(x=>st(x.id).favorite).length;
 const today=entries[(new Date().getDate()+new Date().getMonth())%entries.length];
 shell('My GL English',`
 <div class="hero"><div class="label" style="color:#eee">今日の復習</div><h2>10問だけ復習しよう</h2><p>過去に質問した英語から出題します。</p><button data-route="review">復習を始める</button></div>
 <div class="card"><div class="row"><div><div class="label">今日のおすすめ</div><div class="big">${esc(today.term)}</div><div class="jp">${esc(today.jp)}</div></div>
 <button data-speak="${encodeURIComponent(today.term)}">🔊</button></div><div class="actions"><button data-open="${today.id}">詳しく見る</button></div></div>
 <div class="grid"><div class="card"><div class="label">登録済み</div><div class="stat">${entries.length}</div></div>
 <div class="card"><div class="label">覚えた</div><div class="stat">${learned}</div></div>
 <div class="card"><div class="label">お気に入り</div><div class="stat">${fav}</div></div>
 <div class="card"><div class="label">要確認</div><div class="stat">${entries.filter(x=>(x.tags||[]).includes('要確認')).length}</div></div></div>
 <div class="card"><div class="row"><div class="section-title">最近見た英語</div><button class="ghost" data-route="dictionary">すべて</button></div>
 <div class="list">${recent().length?recent().map(item).join(''):'<div class="notice">単語を開くと、ここに履歴が表示されます。</div>'}</div></div>`);
}
function filtered(){
 const q=query.trim().toLowerCase();
 return entries.filter(x=>{
  if(filter==='favorite'&&!st(x.id).favorite)return false;
  if(filter==='learned'&&!st(x.id).learned)return false;
  if(filter==='word'&&x.type!=='word')return false;
  if(filter==='phrase'&&x.type!=='phrase')return false;
  if(!q)return true;
  return [x.term,x.jp,x.note,x.source,...(x.tags||[])].join(' ').toLowerCase().includes(q);
 });
}
function listPage(title, searchPlaceholder){
 shell(title,`
 <input id="q" class="search" value="${esc(query)}" placeholder="${esc(searchPlaceholder)}">
 <div class="tabs">${[['all','すべて'],['word','単語'],['phrase','フレーズ'],['favorite','お気に入り'],['learned','覚えた']].map(x=>
 `<button class="chip ${filter===x[0]?'active':''}" data-filter="${x[0]}">${x[1]}</button>`).join('')}</div>
 <div class="label">${filtered().length}件表示</div><div class="list">${filtered().length?filtered().map(item).join(''):'<div class="empty">見つかりませんでした</div>'}</div>`);
 $('#q').oninput=e=>{query=e.target.value;listPage(title,searchPlaceholder)};
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;listPage(title,searchPlaceholder)});
}
function renderDetail(){
 const x=selected,s=st(x.id);
 shell('単語詳細',`
 <div class="card"><div class="row"><div><div class="detail-title">${esc(x.term)}</div><div class="label">${x.type==='phrase'?'フレーズ':'単語'} ・ アメリカ英語</div></div>
 <button data-speak="${encodeURIComponent(x.term)}">🔊 発音</button></div></div>
 <div class="card"><div class="section-title">意味</div><div class="jp">${esc(x.jp)}</div></div>
 <div class="card"><div class="section-title">ニュアンス・使い方</div><div class="note">${esc(x.note)}</div></div>
 <div class="card"><div class="section-title">タグ</div><div class="tags">${(x.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
 <div class="label" style="margin-top:12px">出典：${esc(x.source)}</div></div>
 <div class="card"><div class="actions">
 <button class="${s.favorite?'':'secondary'}" id="favBtn">${s.favorite?'★ 保存済み':'☆ 保存'}</button>
 <button class="${s.learned?'':'secondary'}" id="learnBtn">${s.learned?'✓ 覚えた':'覚えたにする'}</button></div>
 <div class="section-title" style="margin-top:15px">自分のメモ</div><textarea id="memo" placeholder="この表現を見た場面など">${esc(s.note||'')}</textarea></div>
 <button class="secondary" id="backBtn">← 戻る</button>`);
 $('#favBtn').onclick=()=>{s.favorite=!s.favorite;saveState();renderDetail()};
 $('#learnBtn').onclick=()=>{s.learned=!s.learned;saveState();renderDetail()};
 $('#memo').oninput=e=>{s.note=e.target.value;saveState()};
 $('#backBtn').onclick=()=>go('dictionary');
}
function makeQuiz(){
 const pool=entries.filter(x=>!(x.tags||[]).includes('要確認')&&x.jp);
 quiz=[...pool].sort(()=>Math.random()-.5).slice(0,Math.min(10,pool.length));qi=0;score=0;showQuestion();
}
function showQuestion(){
 if(qi>=quiz.length){shell('復習結果',`<div class="card score"><div class="label">結果</div><div class="big">${score} / ${quiz.length}</div>
 <p>${score>=8?'よくできました！':'間違えた単語をもう一度見直そう。'}</p><button id="again">もう一度</button></div>`);$('#again').onclick=makeQuiz;return}
 const x=quiz[qi], others=entries.filter(y=>y.id!==x.id&&y.jp&&!(y.tags||[]).includes('要確認')).sort(()=>Math.random()-.5).slice(0,3);
 const choices=[x,...others].sort(()=>Math.random()-.5);locked=false;
 shell('今日の10問',`<div class="label">${qi+1} / ${quiz.length}</div><div class="progress"><div class="bar" style="width:${(qi/quiz.length)*100}%"></div></div>
 <div class="card"><div class="label">この英語の意味は？</div><div class="big" style="margin:15px 0">${esc(x.term)}</div>
 <button class="secondary" data-speak="${encodeURIComponent(x.term)}">🔊 アメリカ英語</button>
 <div id="choices">${choices.map(y=>`<button class="choice" data-answer="${y.id}">${esc(y.jp)}</button>`).join('')}</div>
 <div id="feedback" class="note"></div></div>`);
 document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
  if(locked)return;locked=true;const ok=Number(b.dataset.answer)===x.id;
  if(ok){score++;b.classList.add('correct');$('#feedback').innerHTML='正解！'}
  else{b.classList.add('wrong');st(x.id).wrong=(st(x.id).wrong||0)+1;saveState();$('#feedback').innerHTML=`正解：<b>${esc(x.jp)}</b><br>${esc(x.note)}`;
   document.querySelector(`[data-answer="${x.id}"]`).classList.add('correct')}
  setTimeout(()=>{qi++;showQuestion()},1300);
 });
}
function renderReview(){
 shell('復習',`<div class="hero"><h2>今日の10問</h2><p>毎回ランダムに出題します。</p><button id="start">スタート</button></div>
 <div class="card"><div class="section-title">復習対象</div><div class="grid">
 <div><div class="label">全データ</div><div class="stat">${entries.length}</div></div>
 <div><div class="label">間違えた項目</div><div class="stat">${entries.filter(x=>st(x.id).wrong).length}</div></div></div></div>
 <div class="card"><div class="section-title">出題内容</div><div class="notice">英語を見て日本語を4択で選びます。発音ボタンではアメリカ英語の音声を再生します。</div></div>`);
 $('#start').onclick=makeQuiz;
}
function renderSettings(){
 shell('設定',`<div class="card"><div class="section-title">新しい英語を追加</div>
 <input id="term" class="search" placeholder="英語・フレーズ"><input id="jp" class="search" style="margin-top:9px" placeholder="日本語訳">
 <textarea id="note" style="margin-top:9px" placeholder="ニュアンス・使い方"></textarea>
 <input id="tags" class="search" style="margin-top:9px" placeholder="タグ（カンマ区切り）"><button id="add" style="margin-top:10px">追加</button></div>
 <div class="card"><div class="section-title">データ</div><button class="secondary" id="export">学習データを書き出す</button>
 <button class="secondary" id="reset" style="margin-top:8px">学習記録をリセット</button></div>
 <div class="card notice">追加した単語と学習記録は、この端末のブラウザ内に保存されます。</div>`);
 $('#add').onclick=()=>{
  const term=$('#term').value.trim(),jp=$('#jp').value.trim();if(!term||!jp)return alert('英語と日本語訳を入力してください。');
  const x={id:Date.now(),term,jp,note:$('#note').value.trim(),tags:$('#tags').value.split(',').map(s=>s.trim()).filter(Boolean),
  type:term.includes(' ')?'phrase':'word',source:'アプリで追加',addedAt:new Date().toISOString().slice(0,10)};
  custom.push(x);localStorage.setItem('gl-custom',JSON.stringify(custom));entries=[...E,...custom];alert('追加しました。');renderSettings();
 };
 $('#export').onclick=()=>{
  const blob=new Blob([JSON.stringify({state,custom},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='my-gl-english-backup.json';a.click();URL.revokeObjectURL(a.href);
 };
 $('#reset').onclick=()=>{if(confirm('学習記録をリセットしますか？')){localStorage.removeItem('gl-state');location.reload()}};
}
function render(){
 if(route==='home')renderHome();
 else if(route==='dictionary')listPage('辞書','英語・日本語・タグで検索');
 else if(route==='search')listPage('検索','例：cringe、恋愛、字幕');
 else if(route==='detail')renderDetail();
 else if(route==='review')renderReview();
 else renderSettings();
}
window.addEventListener('hashchange',()=>{});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
})();
