// 收錄曲（c/w 曲、期別曲）：songs.json 載得進來、卡片的站位選單列得出收錄曲、
// Under 曲不重複、期別曲一覽、跨組搜尋找得到 c/w 曲名、成員的參加曲數（面板與排行榜）。
// 為了不受資料更新影響，畫面行為用注入的假資料驗；真檔只驗載得進來、格式對。
const {launch,openPage,seed,suite}=require('./lib');
const S=suite('收錄曲與期別曲');

(async()=>{
  const b=await launch();
  const p=await openPage(b,{viewport:{width:1200,height:1000},onError:S.onError});
  await seed(p);
  await p.waitForFunction(()=>songsReady,null,{timeout:8000}).catch(()=>{});

  // ── 真的 songs.json ──
  const R=await p.evaluate(()=>{
    let n=0,bad=[];
    Object.keys(SONGS).forEach(g=>Object.keys(SONGS[g]).forEach(num=>SONGS[g][num].forEach(e=>{
      n++;
      if(typeof e.t!=='string'||!e.t)bad.push(g+num+':no title');
      if(!(Array.isArray(e.r)||Array.isArray(e.m)))bad.push(g+num+e.t+':no members');
      if(e.r&&!e.r.every(r=>Array.isArray(r)&&r.length))bad.push(g+num+e.t+':empty row');
      if(!getBase(g).some(d=>d.num===+num))bad.push(g+num+':no such single');
    })));
    const tn=Object.keys(SONGS_TITLES).reduce((a,g)=>a+Object.keys(SONGS_TITLES[g]).length,0);
    Object.keys(SONGS_TITLES).forEach(g=>Object.keys(SONGS_TITLES[g]).forEach(num=>{
      if(!getBase(g).some(d=>d.num===+num))bad.push('title '+g+num+':no such single');
      if(!SONGS_TITLES[g][num].mu)bad.push('title '+g+num+':no composer');}));
    return {ready:songsReady,n,tn,groups:Object.keys(SONGS),bad:bad.slice(0,5)};
  });
  S.chk('songs.json 載入完成', R.ready);
  S.chk('songs.json 有資料', R.n>50, R.n+' 首 / '+R.groups.join(','));
  S.chk('每首都有曲名與成員、對得到單曲', R.bad.length===0, R.bad.join(' / '));
  S.chk('表題曲詞曲編有資料', R.tn>70, R.tn+' 張');

  // ── 注入固定的假資料（日向坂第17張：有 Under 曲「Empty」）──
  const F=await p.evaluate(()=>{
    const d=getData('hinata').find(x=>x.num===17);
    const alt=underEntry('hinata',d);
    const under=[].concat.apply([],alt.rows);
    const front=d.rows[d.rows.length-1];
    SONGS_EXTRA={};
    SONGS_TITLES={hinata:{17:{ly:'表題作詞',mu:'表題作曲',ar:'表題編曲'}},nogi:{43:{ly:'乃木作詞',mu:'乃木作曲'}}};
    SONGS={hinata:{17:[
      {t:'テスト曲A',tr:2,r:[under.slice(0,3),front.slice(0,2)],c:[front[0]],ly:'作詞者',mu:'作曲者',ar:'編曲者'},
      {t:'テスト期別曲',tr:3,gen:'4期生',m:under.slice(0,4)},
      {t:'Ｅｍｐｔｙ',tr:4,r:alt.rows},                 // 曲名寫法不同的 Under 曲
      {t:'寫法不同的Under',tr:5,r:[under.slice().reverse()]}, // 成員相同、曲名不同
    ]},keyaki:{2:[
      {t:'ひらがな期別',gen:'1期生',m:['佐々木久美','潮紗理菜','影山優佳']},
    ]}};
    setFmView('hinata',17,'sel');
    renderAll();
    focusSingle('hinata',17);
    return {front:front.slice(0,2),c:front[0],underN:under.length};
  });
  await p.waitForTimeout(400);
  const card=()=>p.evaluate(()=>{
    const c=[...document.querySelectorAll('#hinata-grid .card')].find(x=>x.querySelector('.badge').textContent==='第17張');
    const sel=c.querySelector('.fm-pick');
    return {opts:[...sel.options].map(o=>o.textContent),val:sel.value,
      meta:c.querySelector('.card-meta').textContent,
      song:c.querySelector('.fm-song').textContent,
      credit:(c.querySelector('.fm-credit')||{}).textContent||'',
      creditShown:c.querySelector('.fm-credit').style.display!=='none',
      rows:[...c.querySelectorAll('.fm-row')].map(r=>r.querySelector('.fm-lbl').textContent+':'+
        [...r.querySelectorAll('.tag')].map(t=>t.textContent).join(','))};
  });
  const pick=v=>p.evaluate(v=>{
    const c=[...document.querySelectorAll('#hinata-grid .card')].find(x=>x.querySelector('.badge').textContent==='第17張');
    const sel=c.querySelector('.fm-pick'); sel.value=v; sel.dispatchEvent(new Event('change'));
  },v);

  let C=await card();
  S.chk('選單列出選拔、Under 與收錄曲', C.opts.length===4, C.opts.join(' | '));
  S.chk('收錄曲標出人數', C.opts.some(o=>o==='♪ テスト曲A 5名'), C.opts.join(' | '));
  S.chk('期別曲在選單上標出期別', C.opts.some(o=>o==='♪ 〔4期〕テスト期別曲 4名'), C.opts.join(' | '));
  S.chk('曲名寫法不同的 Under 曲不重複列', !C.opts.some(o=>o.includes('Ｅｍｐｔｙ')), C.opts.join(' | '));
  S.chk('成員跟 Under 曲完全一樣的也不重複列', !C.opts.some(o=>o.includes('寫法不同的Under')), C.opts.join(' | '));
  S.chk('預設顯示選拔，詞曲列是表題曲的', C.val==='sel'&&C.creditShown&&C.credit==='作詞 表題作詞　作曲 表題作曲　編曲 表題編曲', C.credit);
  const NC=await p.evaluate(()=>{switchGroup('nogi');focusSingle('nogi',43);
    const c=[...document.querySelectorAll('#nogi-grid .card')].find(x=>x.querySelector('.badge').textContent==='第43張');
    const n=[...document.querySelectorAll('#nogi-grid .card')].find(x=>x.querySelector('.badge').textContent==='第42張');
    const r={pick:!!c.querySelector('.fm-pick'),credit:(c.querySelector('.fm-credit')||{}).textContent||'',
      other:!!(n&&n.querySelector('.fm-credit')&&n.querySelector('.fm-credit').textContent)};
    switchGroup('hinata');focusSingle('hinata',17);return r;});
  S.chk('沒有收錄曲選單的卡片也顯示表題曲詞曲', !NC.pick&&NC.credit==='作詞 乃木作詞　作曲 乃木作曲', NC.credit);
  S.chk('沒有詞曲資料的卡片不多出空白列', !NC.other);

  await pick('cw:テスト曲A'); C=await card();
  S.chk('切到收錄曲：選單顯示那首、旁邊不重複寫曲名', C.val==='cw:テスト曲A'&&C.song==='', C.song);
  S.chk('切到收錄曲：詞曲編', C.credit==='作詞 作詞者　作曲 作曲者　編曲 編曲者', C.credit);
  S.chk('切到收錄曲：人數與 center 跟著換', C.meta.endsWith('・5名　★ '+F.c), C.meta);
  S.chk('切到收錄曲：畫出兩列站位', C.rows.length===2&&C.rows[1].startsWith('前排:'), C.rows.join(' / '));
  S.chk('center 標星號', C.rows[1].includes('★ '+F.c), C.rows[1]);

  await pick('sel'); C=await card();
  S.chk('切回選拔，詞曲列換回表題曲的', C.credit==='作詞 表題作詞　作曲 表題作曲　編曲 表題編曲', C.credit);

  await pick('cw:テスト期別曲'); C=await card();
  S.chk('沒有站位的曲子列成一排「參加」', C.rows.length===1&&C.rows[0].startsWith('參加:'), C.rows.join(' / '));
  S.chk('沒有站位時有說明', C.credit.includes('沒有站位資料'), C.credit);
  S.chk('沒有 center 時不寫星號', !C.meta.includes('★'), C.meta);
  S.chk('期別曲在旁邊標出期別', C.song==='4期生曲', C.song);

  await p.evaluate(()=>renderAll()); C=await card();
  S.chk('重新整理後維持選的那首', C.val==='cw:テスト期別曲', C.val);

  // ── 跳轉 ──
  await p.evaluate(()=>{setFmView('hinata',17,'sel');renderAll();showCwSong('hinata',17,'テスト曲A');});
  await p.waitForTimeout(300); C=await card();
  S.chk('showCwSong 直接切到那首', C.val==='cw:テスト曲A', C.val);
  await p.evaluate(()=>showCwSong('hinata',17,'Ｅｍｐｔｙ'));
  await p.waitForTimeout(300); C=await card();
  S.chk('跳到重複的 Under 曲時改選 Under', C.val==='under', C.val);

  // ── 跨組搜尋 ──
  const G=await p.evaluate(()=>{
    runGlobalSearch('テスト曲a');
    const hit=[...document.querySelectorAll('#gs-results .gs-item')].map(i=>i.textContent);
    runGlobalSearch('!!');
    const junk=document.querySelectorAll('#gs-results .gs-item').length;
    return {hit,junk};
  });
  S.chk('跨組搜尋找得到 c/w 曲名', G.hit.some(t=>t.includes('第17張')&&t.includes('♪ 收錄曲：テスト曲A')), G.hit.join(' / '));
  S.chk('只打標點不會整個列出來', G.junk===0, G.junk);

  // ── 期別曲一覽 ──
  const Q=await p.evaluate(()=>{
    const read=()=>({sec:[...document.querySelectorAll('#gsg-list .bd-sec')].map(e=>e.textContent),
      items:[...document.querySelectorAll('#gsg-list .bd-item .bd-name')].map(e=>e.textContent)});
    openGenSongs();
    document.getElementById('gsg-group').value='hinata'; refreshGenSongs();
    const h=read();
    document.getElementById('gsg-group').value='sakura'; refreshGenSongs();
    const s=read();
    // 收在專輯裡的期別曲（沒有對應單曲）也要列出來
    SONGS_EXTRA={hinata:[{t:'專輯期別曲',gen:'1期生',date:'2020-09-23',work:'ひなたざか',m:['佐々木久美','加藤史帆'],c:['加藤史帆']}]};
    document.getElementById('gsg-group').value='hinata'; refreshGenSongs();
    const h2=read();
    const album=[...document.querySelectorAll('#gsg-list .gsg-item')].find(i=>i.textContent.includes('專輯期別曲'));
    const albumSub=album.querySelector('.gsg-sub').textContent;
    const albumGo=!!album.querySelector('.gsg-go');
    album.click();
    const chips=[...album.querySelectorAll('.gsg-chip')].map(c=>c.textContent);
    const opened=album.querySelector('.gsg-det').style.display!=='none';
    const item=[...document.querySelectorAll('#gsg-list .gsg-item')].find(i=>i.textContent.includes('テスト期別曲'));
    item.click();
    const stillOpen=document.getElementById('genSongModal').classList.contains('open');
    item.querySelector('.gsg-go').click();
    SONGS_EXTRA={};
    return {h,s,h2,albumSub,albumGo,chips,opened,stillOpen,
      closed:!document.getElementById('genSongModal').classList.contains('open')};
  });
  S.chk('期別曲依期別分段', Q.h.sec.join('/')==='1期生（1 首）/4期生（1 首）', Q.h.sec.join(' / '));
  S.chk('けやき坂時期的期別曲算日向坂', Q.h.items.includes('ひらがな期別'), Q.h.items.join(','));
  S.chk('けやき坂的期別曲不會跑到櫻坂', !Q.s.items.includes('ひらがな期別'), Q.s.items.join(','));
  S.chk('收在專輯裡的期別曲也列出來', Q.h2.items.includes('專輯期別曲')&&Q.h2.sec[0]==='1期生（2 首）', Q.h2.sec.join(' / '));
  S.chk('專輯曲標出專輯名', Q.albumSub.startsWith('專輯〈ひなたざか〉')&&Q.albumSub.includes('★ 加藤史帆'), Q.albumSub);
  S.chk('專輯曲沒有跳轉按鈕', !Q.albumGo);
  S.chk('點曲名展開參加成員，center 標星號', Q.opened&&Q.chips.join(',')==='佐々木久美,★ 加藤史帆', Q.chips.join(','));
  S.chk('點曲名只展開、不會關掉視窗', Q.stillOpen);
  S.chk('按「看站位」才關掉視窗跳過去', Q.closed);

  // ── A4：成員的參加曲數 ──
  const M=await p.evaluate(()=>{
    const d=getData('hinata').find(x=>x.num===17);
    const alt=underEntry('hinata',d);
    const u0=[].concat.apply([],alt.rows)[0];          // 在 Under、テスト曲A、テスト期別曲、兩首重複的 Under 裡
    const c=d.rows[d.rows.length-1][0];                 // テスト曲A 的 center
    const su=memberSongStats('hinata',u0), sc=memberSongStats('hinata',c);
    const kumi=memberSongStats('hinata','佐々木久美');
    openMemberPanel('hinata',c);
    const hdr=document.getElementById('mp-song-hdr').textContent;
    const sum=document.getElementById('mp-song-sum').textContent;
    const rows=[...document.querySelectorAll('#mp-song-list .mp-song')].map(r=>r.textContent);
    openMemberPanel('hinata','佐々木久美');
    const krows=[...document.querySelectorAll('#mp-song-list .mp-song')].map(r=>r.textContent);
    document.querySelector('#mp-song-list .mp-song').click();
    const closed=!document.getElementById('member-panel').classList.contains('open');
    // 排行榜：參加曲數
    if(!rankPanelOpen)toggleRankPanel();
    setRankSort('songs');
    const rk=[...document.querySelectorAll('#rank-panel-body .rank-row')]
      .map(r=>r.querySelector('.rank-name').textContent);
    const kumiRow=[...document.querySelectorAll('#rank-panel-body .rank-row')]
      .find(r=>r.querySelector('.rank-name').textContent==='佐々木久美');
    const head=document.getElementById('rk-h1').textContent;
    setRankSort('center'); toggleRankPanel();
    return {u0,c,su:[su.cw,su.cwCtr,su.under],sc:[sc.cw,sc.cwCtr,sc.title,sc.total],
      kumi:[kumi.cw,kumi.songs.map(x=>x.g+x.num).join(',')],hdr,sum,rows,krows,closed,
      dupNames:rk.length-new Set(rk).size,kumiTitle:kumiRow?kumiRow.title:'',
      kumiTotal:kumi.total,head};
  });
  S.chk('Under 曲已經算過的那首不重複算成收錄曲', M.su[0]===2, M.u0+' '+M.su.join(','));
  S.chk('收錄曲的 Center 次數', M.sc[1]===1, M.c+' '+M.sc.join(','));
  S.chk('參加曲數＝表題＋Under＋收錄曲', M.sc[3]===M.sc[2]+M.sc[0], M.sc.join(','));
  S.chk('けやき坂時期的收錄曲算進日向坂成員', M.kumi[0]===1&&M.kumi[1]==='keyaki2', M.kumi.join(' '));
  S.chk('面板標題寫出首數與 Center', M.hdr==='收錄曲紀錄（1首，其中Center 1次）', M.hdr);
  S.chk('面板寫出參加曲數的組成', /^參加曲數合計 \d+ 首　·　表題 \d+・ひなた坂 \d+・收錄曲 1$/.test(M.sum), M.sum);
  S.chk('面板列出那首並標 Center', M.rows.length===1&&M.rows[0].includes('テスト曲A')&&M.rows[0].includes('Center'), M.rows.join(' / '));
  S.chk('其他團單曲的收錄曲標出團名', M.krows[0]&&M.krows[0].startsWith('欅坂46 第2張'), M.krows.join(' / '));
  S.chk('點收錄曲會關面板跳過去', M.closed);
  S.chk('排行榜有參加曲數模式', M.head==='曲數', M.head);
  S.chk('排行榜同一個人只出現一次', M.dupNames===0, M.dupNames);
  S.chk('排行榜的曲數跟面板一致', M.kumiTitle.includes('參加 '+M.kumiTotal+' 首'), M.kumiTitle+' vs '+M.kumiTotal);

  await b.close();
  const r=S.report();
  process.exit(r.fail||r.errors?1:0);
})();
