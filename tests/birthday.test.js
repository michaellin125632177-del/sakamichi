// 成員讀音（假名／羅馬拼音）與生日一覽。
// 生日跟「今天」有關，所以用 Playwright 的假時鐘把日期固定住再驗。
const {launch,openPage,seed,suite}=require('./lib');
const S=suite('讀音與生日一覽');

(async()=>{
  const b=await launch();
  const p=await openPage(b,{onError:S.onError});
  await seed(p);

  // ── 讀音 ──
  const K=await p.evaluate(()=>{
    openMemberPanel('nogi','井上和');
    const kana=document.getElementById('mp-kana').textContent;
    closeMemberPanel();
    const roster=q=>{
      document.getElementById('rs-group').value='nogi';
      document.getElementById('rs-search').value=q;
      refreshRoster();
      return [...document.querySelectorAll('#rs-list .rs-name')].map(e=>e.textContent);
    };
    const gs=q=>{runGlobalSearch(q);
      return [...document.querySelectorAll('#gs-results .gs-members .tag')].map(e=>e.textContent);};
    return {kana,
      hira:roster('いのうえなぎ'), kata:roster('イノウエナギ'), roma:roster('nagi inoue'),
      romaNoSpace:roster('nagiinoue'), nick:roster('にゃぎ'), none:roster('zzzz'),
      gs:gs('いのうえなぎ')};
  });
  S.chk('面板名字底下有假名與羅馬拼音', K.kana==='いのうえなぎ　·　Nagi Inoue', K.kana);
  S.chk('名冊用平假名找得到', K.hira.includes('井上和'), K.hira.join(','));
  S.chk('名冊用片假名也找得到', K.kata.includes('井上和'), K.kata.join(','));
  S.chk('名冊用羅馬拼音找得到', K.roma.includes('井上和'), K.roma.join(','));
  S.chk('羅馬拼音不打空格也找得到', K.romaNoSpace.includes('井上和'), K.romaNoSpace.join(','));
  S.chk('名冊用暱稱找得到', K.nick.includes('井上和'), K.nick.join(','));
  S.chk('亂打的字不會全部列出來', K.none.length===0, K.none.join(','));
  S.chk('跨組搜尋用假名找得到成員所在的單曲', K.gs.includes('井上和'), K.gs.slice(0,5).join(','));

  // ── 生日：固定在 2027/2/17（井上和生日）──
  await p.clock.setFixedTime(new Date(2027,1,17,12,0,0));
  const D=await p.evaluate(()=>{
    updateBirthdayBadge();
    const dot=!!document.querySelector('#bd-btn .bd-dot');
    openBirthdays();
    const secs=[...document.querySelectorAll('#bd-list .bd-sec')].map(e=>e.textContent);
    const items=[...document.querySelectorAll('#bd-list .bd-item.today')]
      .map(e=>e.querySelector('.bd-name').textContent+'|'+e.querySelector('.bd-age').textContent);
    const month=document.getElementById('bd-month').value;
    // 9 月、含已畢業：山﨑天同時在欅坂與櫻坂的名冊，只能出現一次
    document.getElementById('bd-month').value='9';
    document.getElementById('bd-grad').checked=true;
    refreshBirthdays();
    const sep=[...document.querySelectorAll('#bd-list .bd-item .bd-name')]
      .map(e=>e.textContent).filter(n=>n==='山﨑天');
    // 只看現役時不該出現已畢業的人
    document.getElementById('bd-grad').checked=false;
    refreshBirthdays();
    const gradShown=document.querySelectorAll('#bd-list .rs-grad').length;
    // 點成員會開面板
    document.querySelector('#bd-list .bd-item[title]').click();
    const opened=document.getElementById('member-panel').classList.contains('open');
    return {dot,secs,items,month,sep:sep.length,gradShown,opened};
  });
  S.chk('今天有人生日時按鈕有小紅點', D.dot);
  S.chk('預設打開當月', D.month==='2', D.month);
  S.chk('今天生日區列出井上和，年齡是今天滿的歲數',
        D.items.some(x=>x.startsWith('井上和')&&x.endsWith('今天 22 歲')), D.items.join(' / '));
  S.chk('分成今天／接下來／指定月份三段', D.secs.length===3, D.secs.join(' / '));
  S.chk('同一人在兩團的名冊只列一次', D.sep===1, D.sep);
  S.chk('預設只列現役', D.gradShown===0, D.gradShown);
  S.chk('點成員打開個人面板', D.opened);

  // ── 跨年：12/30 時，1 月初的生日要算在「接下來 30 天」──
  await p.clock.setFixedTime(new Date(2026,11,30,12,0,0));
  const Y=await p.evaluate(()=>{
    document.getElementById('bd-grad').checked=true;
    refreshBirthdays();
    return [...document.querySelectorAll('#bd-list .bd-item')]
      .map(e=>(e.querySelector('.bd-day')||{}).textContent+'|'+((e.querySelector('.bd-name')||{}).textContent||'')
              +'|'+((e.querySelector('.bd-age')||{}).textContent||''));
  });
  const jan=Y.find(x=>x.includes('衛藤美彩'));
  S.chk('跨年也算得到「幾天後」', !!jan&&jan.startsWith('1/4|')&&jan.includes('|5 天後・'), jan||Y.slice(0,6).join(' / '));

  // 2/29 生的人在平年要算在 2/28
  const L=await p.evaluate(()=>{
    const pp={mo:2,d:29,y:2000};
    return [bdThisYear(pp,2027).getDate(),bdThisYear(pp,2028).getDate()];
  });
  S.chk('2/29 生日在平年算 2/28、閏年照舊', L[0]===28&&L[1]===29, L.join(','));

  await b.close();
  const r=S.report();
  process.exit(r.fail||r.errors?1:0);
})();
