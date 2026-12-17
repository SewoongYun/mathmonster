/* 책 개념 지도 — 라우팅: #/ (서재) · #/book/<책id> (목차 지도) · #/book/<책id>/<프로그램id> (프로그램 보기) */
(function(){
  var BOOKS = window.BOOKS || [];
  var app = document.getElementById('app');
  var $ = function(id){ return document.getElementById(id); };
  var shown = null;      // 지금 화면에 그려진 책 id ('' = 서재)
  var concept = null;    // 개념 찾기에서 고른 개념

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function url(path){ return path.split('/').map(encodeURIComponent).join('/'); }
  function bookById(id){ for(var i=0;i<BOOKS.length;i++) if(BOOKS[i].id===id) return BOOKS[i]; return null; }
  function programsOf(book){
    var out=[];
    book.chapters.forEach(function(ch){ (ch.programs||[]).forEach(function(p){ out.push({p:p, ch:ch}); }); });
    return out;
  }
  function conceptsOf(book){
    var seen={}, out=[];
    programsOf(book).forEach(function(x){ (x.p.concepts||[]).forEach(function(c){ if(!seen[c]){ seen[c]=1; out.push(c); } }); });
    return out;
  }
  // 표지 뒤의 자료: guides 배열(여러 개면 표지를 넘겨 고른다) 또는 예전 방식의 guide 하나
  function guidesOf(book){
    if(book.guides) return book.guides;
    return book.guide ? [{id:'guide', file:book.guide, title:book.guideTitle||'한눈에 정리', label:book.guideLabel||'한눈에'}] : [];
  }
  function typeClass(t){ return t==='카드뉴스'?'t-card':(t==='단계 활동'||t==='읽기 자료')?'t-step':'t-lab'; }

  /* ---------- 서재 ---------- */
  function renderLibrary(){
    shown=''; concept=null;
    document.title='책 개념 지도';
    // 책꽂이: 책등이 보이게 꽂는다. 두께는 프로그램 수, 높이는 제목 길이에 따라
    var total=0;
    var spines=BOOKS.map(function(b,i){
      var n=programsOf(b).length; total+=n;
      var w=Math.round(54+Math.min(n,30)*.5), h=Math.max(270,Math.min(370,b.title.length*15+138));
      return '<a class="spine" href="#/book/'+esc(b.id)+'" data-i="'+i+'" style="--w:'+w+'px;--h:'+h+'px;--c:'+SPINE_FALLBACK[i%SPINE_FALLBACK.length]+'"'+
        ' aria-label="『'+esc(b.title)+'』 열기, 프로그램 '+n+'개">'+
        '<span class="sp-title" aria-hidden="true">'+esc(b.title)+'</span><span class="sp-n" aria-hidden="true">'+n+'</span></a>';
    }).join('');
    app.innerHTML=
      '<header class="lib-head"><p class="kicker">독서 × 수학 수업</p><h1>책으로 여는 개념 지도</h1>'+
      '<p>책꽂이에서 책을 꺼내면 목차를 따라 장마다 연결된 개념 프로그램을 바로 열어 볼 수 있다.</p>'+
      '<div class="lib-stat"><span class="pill">책 '+BOOKS.length+'권</span><span class="pill red">프로그램 '+total+'개</span></div></header>'+
      '<section class="library">'+
        '<div class="bookcase" role="group" aria-label="책꽂이">'+
          '<div class="books">'+spines+
            '<div class="spine ghost" title="새 책 추가: books/ 폴더에 책 폴더를 만들고 data/books.js에 목차와 프로그램을 적는다 (README.md)"><span class="sp-title">새 책 자리</span><span class="sp-n">+</span></div>'+
            '<p class="shelf-note" aria-hidden="true">← 다음 책은 여기에</p>'+
          '</div>'+
          '<div class="plank" aria-hidden="true"></div>'+
        '</div>'+
        '<aside class="preview" id="preview" aria-live="polite"></aside>'+
      '</section>'+
      '<p class="lib-add">새 책 추가: <code>books/</code> 폴더에 책 폴더를 만들고, <code>data/books.js</code>에 목차와 프로그램을 적는다. 자세한 방법은 README.md</p>';
    var list=app.querySelectorAll('.spine[data-i]');
    list.forEach(function(s){
      var i=+s.getAttribute('data-i');
      s.addEventListener('mouseenter',function(){ preview(i); });
      s.addEventListener('focus',function(){ preview(i); });
      paintSpine(s, BOOKS[i]);
    });
    preview(0);
    window.scrollTo(0,0);
  }
  // 책을 꺼내면 옆 카드에 표지와 정보가 나온다
  function preview(i){
    var b=BOOKS[i], pv=$('preview'); if(!b||!pv) return;
    app.querySelectorAll('.spine.on').forEach(function(s){ s.classList.remove('on'); });
    var sp=app.querySelector('.spine[data-i="'+i+'"]'); if(sp) sp.classList.add('on');
    if(pv.getAttribute('data-i')===String(i)) return;
    pv.setAttribute('data-i',i);
    var n=programsOf(b).length, chs=b.chapters.filter(function(c){return (c.programs||[]).length}).length;
    pv.innerHTML=
      '<a class="pv-cover" href="#/book/'+esc(b.id)+'" tabindex="-1" aria-hidden="true"><img src="'+url(b.dir+'/'+b.cover)+'" alt=""></a>'+
      '<div class="pv-body"><div class="t">'+esc(b.title)+'</div>'+
        '<div class="a">'+esc(b.author)+(b.translator?' 지음 · '+esc(b.translator)+' 옮김':'')+'</div>'+
        '<div class="c"><span class="pill red">프로그램 '+n+'개</span><span class="pill">'+b.chapters.length+'장 중 '+chs+'장 연결</span></div>'+
        (b.intro?'<p class="pv-intro">'+esc(b.intro)+'</p>':'')+
        '<a class="btn go" href="#/book/'+esc(b.id)+'">책 지도 열기 →</a></div>';
    if(!still()){ pv.classList.remove('swap'); void pv.offsetWidth; pv.classList.add('swap'); }
  }
  // 책등 색: 표지에서 가장 또렷한 색을 뽑아 조금 어둡게 (실패하면 기본 색)
  var SPINE_FALLBACK=['#8E2A33','#23457C','#3E5E46','#6B4E8A'], spineCache={};
  function paintSpine(el, b){
    if(b.spine){ el.style.setProperty('--c',b.spine); return; }
    if(spineCache[b.id]){ el.style.setProperty('--c',spineCache[b.id]); return; }
    var im=new Image();
    im.onload=function(){
      try{
        var W=24,H=34,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
        var cx=cv.getContext('2d'); cx.drawImage(im,0,0,W,H);
        var d=cx.getImageData(0,0,W,H).data, r=0,g=0,bl=0,ws=0;
        for(var k=0;k<d.length;k+=4){
          var mx=Math.max(d[k],d[k+1],d[k+2]), mn=Math.min(d[k],d[k+1],d[k+2]), s=(mx-mn)/255, wt=s*s+.02;
          r+=d[k]*wt; g+=d[k+1]*wt; bl+=d[k+2]*wt; ws+=wt;
        }
        var hsl=toHsl(r/ws,g/ws,bl/ws);
        var c='hsl('+Math.round(hsl[0])+','+Math.round(Math.max(.28,Math.min(.62,hsl[1]))*100)+'%,'+Math.round(Math.max(.24,Math.min(.38,hsl[2]))*100)+'%)';
        spineCache[b.id]=c; el.style.setProperty('--c',c);
      }catch(e){}
    };
    im.src=url(b.dir+'/'+b.cover);
  }
  function toHsl(r,g,b){
    r/=255; g/=255; b/=255;
    var mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, h=0, s=0, d=mx-mn;
    if(d){ s=l>.5?d/(2-mx-mn):d/(mx+mn);
      h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; }
    return [h,s,l];
  }

  /* ---------- 책 지도 ---------- */
  function renderBook(book){
    shown=book.id; concept=null;
    document.title=book.title+' · 책 개념 지도';
    // 오른쪽 열부터 장을 차례로 채우고, 높이가 절반을 넘으면 나머지는 왼쪽 열로
    var w=book.chapters.map(function(c){ return 1+1.2*(c.programs||[]).length+0.03*(c.sections||[]).join('').length; });
    var total=w.reduce(function(a,b){return a+b},0), acc=0, right=[], left=[];
    book.chapters.forEach(function(c,i){ if(acc<total/2){ right.push(c); acc+=w[i]; } else left.push(c); });

    var all=programsOf(book), concepts=conceptsOf(book), guides=guidesOf(book);
    var linked=book.chapters.filter(function(c){return (c.programs||[]).length}).length;

    app.innerHTML=
      '<nav class="topbar"><a class="btn" href="#/">← 서재</a><span class="crumb">목차를 따라 프로그램을 골라 보자</span></nav>'+
      (concepts.length?'<div class="finder" role="group" aria-label="개념으로 찾기"><span class="k">개념으로 찾기</span>'+
        concepts.map(function(c){ return '<button class="chip" data-c="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>'; }).join('')+'</div>':'')+
      '<section class="map" id="map">'+
        '<svg class="links" id="links" aria-hidden="true"></svg>'+
        '<div class="col left">'+left.map(bubble).join('')+'</div>'+
        '<div class="center">'+
          (guides.length>1
            // 여러 자료: 표지를 넘기면 안쪽 쪽에서 고른다
            ? '<div class="cover-link choose">'+
                '<span class="book3d"><span class="page choices"><small>무엇을 펼쳐 볼까?</small>'+
                  guides.map(function(g){ return '<a class="pick" href="#/book/'+esc(book.id)+'/'+esc(g.id)+'" aria-label="'+esc(g.label+' '+g.title)+'"><em>'+esc(g.label)+'</em><b>'+esc(g.title)+'</b></a>'; }).join('')+
                '</span>'+
                '<img class="cover" id="cover" data-flip role="button" tabindex="0" aria-expanded="false" src="'+url(book.dir+'/'+book.cover)+'" alt="『'+esc(book.title)+'』 표지 · 누르면 '+esc(guides.map(function(g){return g.label;}).join('·'))+' 자료를 고른다"></span>'+
                '<button class="cover-hint" type="button" data-flip data-closed="표지를 넘기면 '+esc(guides.map(function(g){return g.label;}).join('·'))+' 자료">표지를 넘기면 '+esc(guides.map(function(g){return g.label;}).join('·'))+' 자료</button></div>'
            : guides.length
            ? '<a class="cover-link" href="#/book/'+esc(book.id)+'/'+esc(guides[0].id)+'" title="'+esc(guides[0].title)+' 보기">'+
                '<span class="book3d"><span class="page" aria-hidden="true"><b>'+esc(guides[0].title)+'</b><i></i><i></i><i></i><i></i><i></i></span>'+
                '<img class="cover" id="cover" src="'+url(book.dir+'/'+book.cover)+'" alt="『'+esc(book.title)+'』 표지 · 누르면 '+esc(guides[0].title)+'"></span>'+
                '<span class="cover-hint">표지를 누르면 '+esc(guides[0].title)+'</span></a>'
            : '<img class="cover" id="cover" src="'+url(book.dir+'/'+book.cover)+'" alt="『'+esc(book.title)+'』 표지">')+
          '<div><h1>'+esc(book.title)+'</h1><p class="who">'+esc(book.author)+(book.translator?' 지음 · '+esc(book.translator)+' 옮김':'')+'</p></div>'+
          (book.intro?'<p class="intro">'+esc(book.intro)+'</p>':'')+
          '<div class="stat"><span class="pill red">프로그램 '+all.length+'개</span><span class="pill">'+book.chapters.length+'장 중 '+linked+'장</span></div>'+
        '</div>'+
        '<div class="col right">'+right.map(bubble).join('')+'</div>'+
      '</section>';

    app.querySelectorAll('.prog').forEach(function(b){
      b.addEventListener('click',function(){ location.hash='#/book/'+book.id+'/'+b.getAttribute('data-p'); });
    });
    app.querySelectorAll('.chip').forEach(function(b){
      b.addEventListener('click',function(){
        concept = concept===b.getAttribute('data-c') ? null : b.getAttribute('data-c');
        applyConcept(book);
      });
    });
    // 표지를 누르면 책이 열리는 모습을 보여 준 뒤 정리로 간다
    // 자료가 여럿이면 표지만 넘기고, 안쪽 쪽에서 고르게 한다
    app.querySelectorAll('[data-flip]').forEach(function(b){
      b.addEventListener('click',function(e){ e.stopPropagation(); flipCover(undefined, e.detail===0); });
      b.addEventListener('keydown',function(e){ if(b.tagName==='IMG' && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); flipCover(undefined, true); } });
    });
    var cl=app.querySelector('a.cover-link');
    if(cl) cl.addEventListener('click',function(e){
      if(still()) return;
      e.preventDefault();
      cl.classList.add('opening');
      setTimeout(function(){ location.hash=cl.getAttribute('href'); },620);
    });
    var img=$('cover'); if(img && !img.complete) img.addEventListener('load',drawLinks);
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(drawLinks);
    // 장 말풍선이 표지 쪽에서 차례로 펼쳐진다. 움직이는 동안은 점선 위치가 맞지 않아 끝난 뒤에 긋는다
    var map=$('map');
    clearTimeout(unfoldT);
    if(map && !still()){
      map.classList.add('unfold');
      unfoldT=setTimeout(function(){ map.classList.remove('unfold'); drawLinks(); },620+Math.max(left.length,right.length)*70);
    }
    drawLinks();
    window.scrollTo(0,0);
  }
  var unfoldT=0;
  // 표지 넘기기/덮기 (open 생략 시 뒤집기)
  function flipCover(open, byKey){
    var box=app.querySelector('.cover-link.choose'); if(!box) return;
    if(open===undefined) open=!box.classList.contains('open');
    if(open===box.classList.contains('open')) return;
    box.classList.toggle('open',open);
    var img=box.querySelector('img[data-flip]'), hint=box.querySelector('button[data-flip]');
    img.setAttribute('aria-expanded',open);
    hint.textContent=open?'표지 덮기':hint.getAttribute('data-closed');
    if(open && byKey){ var p=box.querySelector('.pick'); if(p) setTimeout(function(){ p.focus({preventScroll:true}); },still()?0:500); }
  }
  // 책 밖을 누르거나 Esc를 누르면 표지를 다시 덮는다
  document.addEventListener('click',function(e){ var box=app.querySelector('.cover-link.choose.open'); if(box && !box.contains(e.target)) flipCover(false); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && viewer.hidden) flipCover(false); });
  function still(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  // 소제목 한 줄: 시작 쪽 + 소제목들
  function secs(ch){
    var s=ch.sections||[];
    if(!s.length && !ch.page) return '';
    return '<p class="secs">'+(ch.page?'<span class="num">p.'+ch.page+'</span>':'')+s.map(esc).join('<i> · </i>')+'</p>';
  }
  function bubble(ch, i){
    var ps=ch.programs||[], st=' style="--i:'+(i||0)+'"';
    if(!ps.length){
      return '<div class="bubble empty" data-ch="'+ch.no+'"'+st+'><div class="bhead"><span class="bno">'+ch.no+'장</span><h2 class="btitle">'+esc(ch.title)+'</h2><span class="soon">준비 중</span></div>'+secs(ch)+'</div>';
    }
    return '<div class="bubble" data-ch="'+ch.no+'"'+st+'><div class="bhead"><span class="bno">'+ch.no+'장</span><h2 class="btitle">'+esc(ch.title)+'</h2></div>'+secs(ch)+
      '<ul class="plist">'+ps.map(function(p){
        var meta=[p.session,p.pages].filter(Boolean).join(' · ');
        return '<li><button class="prog" data-p="'+esc(p.id)+'" data-cs="'+esc((p.concepts||[]).join('|'))+'">'+
          '<span class="pt">'+esc(p.title)+(p.type?'<span class="type '+typeClass(p.type)+'">'+esc(p.type)+'</span>':'')+'</span>'+
          (p.summary?'<span class="ps">'+esc(p.summary)+'</span>':'')+
          (meta?'<span class="pm">'+esc(meta)+'</span>':'')+
          '<span class="go" aria-hidden="true">→</span></button></li>';
      }).join('')+'</ul></div>';
  }
  function applyConcept(){
    app.querySelectorAll('.chip').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-c')===concept?'true':'false'); });
    app.querySelectorAll('.bubble').forEach(function(bu){
      var any=false;
      bu.querySelectorAll('.prog').forEach(function(p){
        var hit=!!concept && p.getAttribute('data-cs').split('|').indexOf(concept)>-1;
        p.classList.toggle('hit',hit);
        p.classList.toggle('dim',!!concept && !hit);
        if(hit) any=true;
      });
      bu.classList.toggle('dim',!!concept && !any);
    });
    drawLinks();
  }

  // 표지 가장자리에서 각 장 말풍선까지 점선 잇기 (넓은 화면에서만)
  function drawLinks(){
    var map=$('map'), svg=$('links'), cover=$('cover');
    if(!map||!svg||!cover) return;
    if(getComputedStyle(svg).display==='none'){ svg.innerHTML=''; return; }
    var mr=map.getBoundingClientRect(), cr=cover.getBoundingClientRect(), s='';
    ['right','left'].forEach(function(side){
      var bs=Array.prototype.slice.call(map.querySelectorAll('.col.'+side+' .bubble'));
      bs.forEach(function(b,i){
        var br=b.getBoundingClientRect();
        var t=bs.length===1?0.5:i/(bs.length-1);
        var x1=(side==='right'?cr.right:cr.left)-mr.left;
        var y1=cr.top-mr.top+cr.height*(0.15+0.7*t);
        var x2=(side==='right'?br.left:br.right)-mr.left;
        var y2=br.top-mr.top+Math.min(br.height/2,30);
        var dx=(x2-x1)*0.55;
        var cls=(b.classList.contains('empty')?'':' on')+(b.classList.contains('dim')?' dim':'');
        s+='<path class="link'+cls+'" d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+' C'+(x1+dx).toFixed(1)+' '+y1.toFixed(1)+' '+(x2-dx).toFixed(1)+' '+y2.toFixed(1)+' '+x2.toFixed(1)+' '+y2.toFixed(1)+'"/>';
        s+='<circle class="knot'+cls+'" cx="'+x1.toFixed(1)+'" cy="'+y1.toFixed(1)+'" r="3"/>';
      });
    });
    svg.innerHTML=s;
  }
  var raf=0;
  window.addEventListener('resize',function(){ cancelAnimationFrame(raf); raf=requestAnimationFrame(drawLinks); });

  /* ---------- 프로그램 보기 ---------- */
  var viewer=$('viewer'), frame=$('vFrame'), current=null;
  function openProgram(book, pid){
    var gs=guidesOf(book);
    for(var j=0;j<gs.length;j++) if(gs[j].id===pid){ openGuide(book, j); return; }
    var all=programsOf(book), k=-1;
    for(var i=0;i<all.length;i++) if(all[i].p.id===pid) k=i;
    if(k<0){ closeViewer(); return; }
    var x=all[k], src=url(book.dir+'/'+x.p.file);
    $('vCh').textContent=x.ch.no+'장';
    $('vTitle').textContent=x.p.title;
    $('vOpen').href=src;
    if(frame.getAttribute('src')!==src) frame.setAttribute('src',src);
    var prev=all[k-1], next=all[k+1];
    $('vPrev').disabled=!prev; $('vNext').disabled=!next;
    $('vPrev').onclick=function(){ if(prev) location.hash='#/book/'+book.id+'/'+prev.p.id; };
    $('vNext').onclick=function(){ if(next) location.hash='#/book/'+book.id+'/'+next.p.id; };
    $('vPrev').title=prev?'이전: '+prev.p.title:''; $('vNext').title=next?'다음: '+next.p.title:'';
    document.title=x.p.title+' · '+book.title;
    showViewer(false);
    current=book;
  }
  // 표지 뒤의 자료: 같은 뷰어를 쓰고, ‹ ›는 자료끼리 오가다 마지막 자료 다음은 첫 프로그램으로
  function openGuide(book, k){
    var gs=guidesOf(book), g=gs[k], src=url(book.dir+'/'+g.file), name=g.title;
    var prev=gs[k-1], next=gs[k+1], first=programsOf(book)[0];
    $('vCh').textContent=g.label||'한눈에';
    $('vTitle').textContent=name;
    $('vOpen').href=src;
    if(frame.getAttribute('src')!==src) frame.setAttribute('src',src);
    $('vPrev').disabled=!prev;
    $('vPrev').onclick=function(){ if(prev) location.hash='#/book/'+book.id+'/'+prev.id; };
    $('vPrev').title=prev?'이전: '+prev.title:'';
    $('vNext').disabled=!(next||first);
    $('vNext').onclick=function(){ if(next) location.hash='#/book/'+book.id+'/'+next.id; else if(first) location.hash='#/book/'+book.id+'/'+first.p.id; };
    $('vNext').title=next?'다음: '+next.title:first?'다음: '+first.p.title:'';
    document.title=name+' · '+book.title;
    showViewer(true);
    current=book;
  }
  // 뷰어 열기: 정리는 종이가 펼쳐지듯, 프로그램은 살짝 나타나듯
  function showViewer(sheet){
    var was=viewer.hidden;
    viewer.classList.remove('sheet-in','enter');
    if(was){ viewer.hidden=false; document.body.classList.add('locked'); $('vClose').focus(); }
    if(still()) return;
    void viewer.offsetWidth;
    if(sheet) viewer.classList.add('sheet-in');
    else if(was) viewer.classList.add('enter');
  }
  function closeViewer(){
    if(viewer.hidden) return;
    viewer.hidden=true; frame.removeAttribute('src'); document.body.classList.remove('locked');
    viewer.classList.remove('sheet-in','enter');
    var cl=app.querySelector('.cover-link.opening'); if(cl) cl.classList.remove('opening');   // 돌아오면 표지가 다시 닫힌다
    flipCover(false);
    if(current) document.title=current.title+' · 책 개념 지도';
    current=null;
    drawLinks();
  }
  $('vClose').addEventListener('click',function(){ location.hash = shown ? '#/book/'+shown : '#/'; });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !viewer.hidden) $('vClose').click(); });

  /* ---------- 라우터 ---------- */
  function route(){
    var parts=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
    var book = parts[0]==='book' ? bookById(parts[1]) : null;
    // 책이 하나뿐이어도 서재를 거치게 둔다 (나중에 책이 늘어날 것을 대비)
    if(!book){ if(shown!=='') renderLibrary(); closeViewer(); return; }
    if(shown!==book.id) renderBook(book);
    if(parts[2]) openProgram(book, parts[2]); else closeViewer();
  }
  window.addEventListener('hashchange',route);
  route();
})();
