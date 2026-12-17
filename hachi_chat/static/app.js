const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog')
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9">'+icons[k].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([a,b])=>a+'="'+b+'"').join(' ')+'/>').join('')+'</svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
let calls=[],posts=[],nick='',view='home',active=-1
try{({calls,posts,nick}=JSON.parse(sessionStorage.hachiFlask))}catch{}
function save(){try{sessionStorage.hachiFlask=JSON.stringify({calls,posts,nick})}catch{}}
const cats=[['ごみ・資源','Trash2','#ddf5e7','#19815a',[0,1,2,3,6,8,10,4,5,7,9]],['転入手続き','ClipboardList','#e3efff','#3d74be',[11,12]],['町会・自治会','UsersRound','#fff0d9','#c67320',[13]],['防災・避難','ShieldCheck','#ffe6e1','#d55f4b',[14]],['その他の相談','MessagesSquare','#eee9fd','#8062b5',[-1]]]

const list=ids=>'<div class="group">'+ids.map(i=>'<button class="item" onclick="ask(qs['+i+'])"><span class="q">Q</span>'+qs[i]+icon('ChevronRight')+'</button>').join('')+'</div>'
const form=()=>'<form class="compose" onsubmit="event.preventDefault();ask(this.q.value)">'+icon('MessageCircle')+'<input name="q" maxlength="500" required aria-label="相談内容" placeholder="例：ごみ袋はどこで買える？"><button aria-label="質問を送信" class="send">'+icon('Send')+'</button></form>'
function header(){
 $('nav').innerHTML=[['home','MessageCircle','AIに相談'],['search','Search','地域情報'],['board','UsersRound','掲示板']].map(([v,k,l])=>'<button class="'+(view===v?'on':'')+'" onclick="go(&quot;'+v+'&quot;)">'+icon(k)+l+'</button>').join('')
 $('#user').innerHTML=icon('UserRound')+esc(nick||'ログイン');$('#past').innerHTML=icon('History')
}
function go(v){dlg.close();view=v;header();scrollTo(0,0)
 if(v==='home'){active=-1;main.innerHTML='<section class="hero"><canvas class="land"></canvas><h1>八王子で、何にお困りですか？</h1><p>'+notice+'</p>'+form()+'</section><section class="wrap"><h2>カテゴリーから相談する</h2><div class="cats">'+cats.map(([t,k,b,c],i)=>'<button class="cat" onclick="category('+i+')"><span class="symbol" style="background:'+b+';color:'+c+'">'+icon(k)+'</span>'+t+'</button>').join('')+'</div><h2>よくある質問</h2>'+list([15,0,11,13,16])+'</section>';paint($('.land'));return}
 if(v==='search'){main.innerHTML='<section class="wrap discussion"><h2>地域情報を探す</h2><input type="search" aria-label="資料の検索" oninput="search(this.value)" placeholder="キーワードを入力（例：粗大ごみ）"><div id="results"></div></section>';search('');return}
 board()
}
function pop(title,body){$('#dialogBody').innerHTML='<div class="between"><h2>'+title+'</h2><button aria-label="閉じる" onclick="dlg.close()">'+icon('X')+'</button></div>'+body;if(!dlg.open)dlg.showModal()}
function category(i){pop(cats[i][0],i===4?'<p>公式資料にないことは、住民にも相談できます。</p>'+list([16])+'<br><button class="outline" onclick="draft()">掲示板で質問する</button>':list(i===0?[15,...cats[i][4]]:cats[i][4]))}
function sources(d){return d.sources.map(s=>'<div class="source"><a href="'+s.url+'" target="_blank" rel="noopener">八王子市「'+s.label+'」 '+icon('ExternalLink')+'</a><small>更新日　'+s.date+'</small></div>').join('')}
function answer(i){
 if(i===15)return '八王子市の指定収集袋は、スーパーやコンビニなどの取扱店で購入できます。<div class="source"><small>出典　八王子市「八王子市のごみ・資源物の出し方について」<br>資料発行　2025年3月</small></div>'
 if(i<0)return '手元の市の資料では確認できませんでした。地域の人に聞いてみませんか？'
 let d=docs[i];return '<b>'+d.title+'</b>'+esc(d.lines.join('\n'))+sources(d)
}
const pending=new Set()
async function ask(q){
 q=q.trim()
 if(!q)return
 dlg.close()
 if(active<0){calls.unshift([]);active=0}
 const thread=calls[active]
 if(pending.has(thread))return
 const token=thread.at(-1)?.token
 const row={q,i:-1,mode:'loading',token}
 thread.push(row)
 pending.add(thread)
 showChat(active)
 try{
   const r=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q,token})})
   const data=await r.json()
   if(!r.ok) Object.assign(row,{mode:'error',error:data.error||'送信できませんでした。'})
   else Object.assign(row,data)
 }catch{
   Object.assign(row,{mode:'error',error:'通信できません。Flaskが起動しているか確認してください。'})
 }finally{
   pending.delete(thread)
   save()
   if(view==='home' && calls[active]===thread && !dlg.open)showChat(active)
 }
}
function reply(row,n){
 if(row.mode==='loading')return '<span role="status">回答を準備しています…</span>'
 if(row.mode==='error')return esc(row.error)+'<br><button class="outline" onclick="ask(calls[active]['+n+'].q)">再送信</button>'
 if(row.mode!=='dify')return '<small>資料検索デモ</small><br>'+answer(row.i)
 let ref=row.i===15?'<small>参考資料　八王子市「八王子市のごみ・資源物の出し方について」2025年3月発行</small>':
 row.i>=0?'<small>質問に関連する資料</small>'+sources(docs[row.i]):''
 return '<small>Dify · AI回答</small><br>'+esc(row.answer)+(ref?'<br>'+ref:'')
}
function showChat(i){dlg.close();active=i;view='home';header();let thread=calls[i],last=thread.at(-1).i
 main.innerHTML='<section class="wrap discussion"><div class="between"><h2>くらし相談</h2><button class="outline" onclick="go(&quot;home&quot;)">'+icon('Plus')+'新しい相談</button></div><small>'+notice+'</small>'+thread.map(({q,i},n)=>'<div class="question">'+esc(q)+'</div><div class="bot"><canvas></canvas><div class="answer">'+reply(thread[n],n)+'<div><button class="outline" onclick="draft(calls[active]['+n+'].q)">'+icon('UsersRound')+'掲示板で住民に聞く</button></div></div></div>').join('')+'<div class="askmore"><div class="chips">'+([11,12].includes(last)?[11,12,13]:[15,2,0,16]).map(i=>'<button class="outline" onclick="ask(qs['+i+'])">'+qs[i]+'</button>').join('')+'</div>'+form()+'</div></section>'
 if(pending.has(thread))document.querySelectorAll('.compose input,.compose button,.chips button').forEach(el=>el.disabled=true)
 document.querySelectorAll('.bot canvas').forEach(c=>paint(c,true));$('.askmore').scrollIntoView({block:'end'})
}
function historyView(){pop('相談履歴',calls.length?'<div class="group">'+calls.map((t,i)=>'<button class="item" onclick="showChat('+i+')">'+icon('MessageCircle')+esc(t[0].q.slice(0,40))+icon('ChevronRight')+'</button>').join('')+'</div><br><button onclick="clearHistory()">'+icon('Trash2')+'履歴を消す</button>':'このタブで相談した内容がここに表示されます。')}
function clearHistory(){if(confirm('このタブの相談履歴を消しますか？')){calls=[];save();go('home')}}
function search(q){let ids=docs.map((d,i)=>[d,i]).filter(([d])=>JSON.stringify(d).includes(q.trim().replaceAll('ゴミ','ごみ')));$('#results').innerHTML=ids.length?'<div class="group">'+ids.map(([d,i])=>'<button class="item" onclick="detail('+i+')">'+icon('FileText')+d.title+icon('ChevronRight')+'</button>').join('')+'</div>':'資料が見つかりませんでした。<br><button class="outline" onclick="draft(document.querySelector(&quot;input&quot;).value)">住民に聞く</button>'}
function detail(i){pop(docs[i].title,'<p>'+docs[i].lines.join('<br>')+'</p>'+sources(docs[i])+'<br><button class="primary" onclick="ask(qs['+i+'])">チャットで相談</button>')}
function account(){pop('ログイン体験','<p>このプレビューでは、ニックネームだけで投稿画面を試せます。Google認証は行いません。</p><form id="account"><label>ニックネーム<input name="nickname" maxlength="15" required value="'+esc(nick)+'"></label><button class="primary">この名前で試す</button></form>'+(nick?'<br><button onclick="nick=String();save();header();dlg.close()">ログアウト</button>':''));$('#account').onsubmit=e=>{e.preventDefault();nick=e.target.nickname.value.trim();save();header();dlg.close()}}
function draft(q=''){pop('住民に質問する','<form id="draft"><label>ニックネーム<input name="nickname" required maxlength="15" value="'+esc(nick)+'" placeholder="例：はち"></label><label>質問内容<textarea name="body" required maxlength="500">'+esc(q)+'</textarea></label><p class="muted">このタブだけの投稿体験です。外部には公開されません。</p><button class="primary">試しに投稿する</button></form>');$('#draft').onsubmit=e=>{e.preventDefault();let f=e.target;if(!f.nickname.value.trim()||!f.body.value.trim())return;nick=f.nickname.value.trim();posts.unshift({nick,q:f.body.value});save();go('board')}}
function board(){main.innerHTML='<section class="wrap discussion"><div class="between"><h2>地域の掲示板</h2><button class="primary" onclick="draft()">'+icon('PencilLine')+'質問する</button></div><small>投稿はこのタブ限定です。実際の住民には届きません。</small>'+posts.map(p=>'<article class="panel"><small>'+esc(p.nick)+' · 回答待ち</small><p>'+esc(p.q)+'</p></article>').join('')+'<article class="panel"><span class="tag">投稿例</span><h3>引っ越したばかりでも、地域の清掃に参加できますか？</h3><details><summary>回答を見る（1件）</summary><p>私の町会では、初めての方も当日参加できました。掲示板にある主催者の連絡先に聞いてみると安心ですよ。</p></details></article></section>'}
calls.flat().forEach(row=>{if(row.mode==='loading')Object.assign(row,{mode:'error',error:'通信が中断されました。'})})
dlg.addEventListener('close',()=>{if(!dlg.open && view==='home' && active>=0 && $('.answer [role=status]') && !pending.has(calls[active]))showChat(active)})
paint($('#face'),true);go('home')
