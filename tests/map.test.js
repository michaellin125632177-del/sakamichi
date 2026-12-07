// 出身地地圖：47 格都在、人數加總對得上、同一人不重複算、點格子列出成員、篩選。
const {launch,openPage,seed,suite}=require('./lib');
const S=suite('出身地地圖');

(async()=>{
  const b=await launch();
  const p=await openPage(b,{onError:S.onError});
  await seed(p);

  const M=await p.evaluate(()=>{
    openHomeMap();
    const tiles=[...document.querySelectorAll('#hm-grid .hm-tile')];
    const val=name=>{const t=tiles.find(x=>x.querySelector('.hm-name').textContent===name);
      return t?+(t.querySelector('.hm-n').textContent||0):null;};
    const sum=tiles.filter(t=>!t.classList.contains('hm-abroad'))
      .reduce((a,t)=>a+(+(t.querySelector('.hm-n').textContent||0)),0);
    // 自己算一次：全部團體、含已畢業，同名只算一次
    const seen=new Set(); let tokyo=0, known=0;
    ['nogi','hinata','sakura','aoba','keyaki'].forEach(g=>{
      const all=getAllMembers(g);
      Object.keys(all).forEach(n=>{if(seen.has(n))return;seen.add(n);
        const h=all[n].home; if(h&&PREF_SET.has(h))known++; if(h==='東京都')tokyo++;});
    });
    const coords=new Set(PREF_TILES.map(t=>t[1]+','+t[2]));
    // 山﨑天同時在欅坂與櫻坂名冊：大阪那格只能有她一次
    const osaka=homePeople('all',true).filter(x=>x.name==='山﨑天').length;
    // 點格子
    tiles.find(x=>x.querySelector('.hm-name').textContent==='東京').click();
    const list=[...document.querySelectorAll('#hm-list .bd-item .bd-name')].map(e=>e.textContent);
    const hdr=(document.querySelector('#hm-list .bd-sec')||{}).textContent;
    // 海外
    document.querySelector('#hm-grid .hm-abroad').click();
    const abroad=[...document.querySelectorAll('#hm-list .bd-item')].map(e=>e.textContent);
    // 再點同一格會收起來
    document.querySelector('#hm-grid .hm-abroad').click();
    const hidden=document.getElementById('hm-list').style.display==='none';
    // 只看現役
    document.getElementById('hm-grad').checked=false; refreshHomeMap();
    const activeSum=[...document.querySelectorAll('#hm-grid .hm-tile:not(.hm-abroad) .hm-n')]
      .reduce((a,e)=>a+(+(e.textContent||0)),0);
    const activeGrad=homePeople('all',false).some(x=>x.grad);
    // 單一團體
    document.getElementById('hm-group').value='hinata'; refreshHomeMap();
    const hin=homePeople('hinata',false).every(x=>x.g==='hinata');
    const sub=document.getElementById('hm-sub').textContent;
    document.getElementById('hm-group').value='all';
    document.getElementById('hm-grad').checked=true;
    closeModal('homeMapModal');
    return {n:tiles.length,uniq:coords.size,tokyo:val('東京'),tokyoCalc:tokyo,sum,known,osaka,
      list,hdr,abroad,hidden,activeSum,activeGrad,hin,sub};
  });
  S.chk('47 個都道府縣加海外共 48 格', M.n===48, M.n);
  S.chk('格子的位置不重疊', M.uniq===47, M.uniq);
  S.chk('東京的人數跟名冊算的一樣', M.tokyo===M.tokyoCalc&&M.tokyo>0, M.tokyo+' / '+M.tokyoCalc);
  S.chk('各格加總等於有出身地的人數', M.sum===M.known, M.sum+' / '+M.known);
  S.chk('同一人在兩團名冊只算一次', M.osaka===1, M.osaka);
  S.chk('點格子列出那裡的成員', M.list.length===M.tokyo&&M.hdr==='東京都（'+M.tokyo+' 人）', M.hdr);
  S.chk('海外列出國名', M.abroad.length===2&&M.abroad.some(t=>t.includes('ドイツ')), M.abroad.join(' / '));
  S.chk('再點一次收起來', M.hidden);
  S.chk('只看現役時人數變少、沒有已畢業的', M.activeSum<M.sum&&!M.activeGrad, M.activeSum+' < '+M.sum);
  S.chk('選單一團體只算那一團', M.hin&&M.sub.startsWith('日向坂46（現役）'), M.sub);

  await b.close();
  const r=S.report();
  process.exit(r.fail||r.errors?1:0);
})();
