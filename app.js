/* All processing is local. No analytics, requests, or external dependencies. */
(() => {
  'use strict';
  const d = window.YEAR_DATA;
  const $ = id => document.getElementById(id);
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let effectsEnabled = !motionQuery.matches;
  function updateMotion(){
    document.body.classList.toggle('motion-off',!effectsEnabled);
    $('motion-toggle').setAttribute('aria-pressed',String(!effectsEnabled));
    $('motion-toggle').setAttribute('aria-label',effectsEnabled?'Отключить декоративные эффекты':'Включить декоративные эффекты');
    $('motion-toggle').querySelector('span').textContent=effectsEnabled?'Эффекты вкл.':'Эффекты выкл.';
    if(!effectsEnabled)document.body.classList.remove('scroll-blur');
  }
  $('motion-toggle').addEventListener('click',()=>{effectsEnabled=!effectsEnabled;updateMotion();});
  motionQuery.addEventListener('change',e=>{effectsEnabled=!e.matches;updateMotion();});
  updateMotion();
  const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
  const names = Object.keys(d.senders);
  const martin = names.find(n => n.includes('Мартин'));
  const partner = names.find(n => n !== martin);
  const sumPhrase = p => Object.values(d.phrases[p]).reduce((a, b) => a + b, 0);
  const date = iso => new Date(iso).toLocaleDateString('ru-RU', {day:'numeric',month:'long'});
  const monthNames = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
  const el = (tag, cls, text) => {const e = document.createElement(tag); if(cls)e.className=cls; if(text!==undefined)e.textContent=text; return e;};
  $('calendar-days').textContent = fmt(d.calendarDays);
  $('martin-total').textContent = fmt(d.senders[martin].count);
  $('partner-total').textContent = fmt(d.senders[partner].count);
  const share = d.senders[martin].count/d.total*100;
  $('martin-share').style.width = share+'%';
  $('duet-description').textContent = `${share.toFixed(1).replace('.',',')}% сообщений — Мартин. ${(100-share).toFixed(1).replace('.',',')}% — Жинька. Почти идеальный стереобаланс.`;
  $('love-total').textContent = fmt(sumPhrase('люблю'));
  $('love-split').append(el('span', '', `Мартин · ${fmt(d.phrases['люблю'][martin])}`),el('span','',`Жинька · ${fmt(d.phrases['люблю'][partner])}`));
  $('photos').textContent = fmt(d.media.media_photo || 0);
  $('videos').textContent = fmt(d.media.media_video || 0);
  $('voices').textContent = fmt(d.media.media_voice_message || 0);
  document.querySelector('.day-dots').append(...Array.from({length:54},()=>el('i')));

  // A decorative multilingual interlude, separate from the chat statistics.
  const loveLanguages=[
    ['ru','Русский','Я люблю тебя'],
    ['en','Английский','I love you'],
    ['fr','Французский','Je t’aime'],
    ['de','Немецкий','Ich liebe dich'],
    ['es','Испанский','Te amo'],
    ['it','Итальянский','Ti amo'],
    ['pt','Португальский','Eu te amo'],
    ['tr','Турецкий','Seni seviyorum'],
    ['hy','Армянский','Ես քեզ սիրում եմ'],
    ['uk','Украинский','Я тебе кохаю'],
    ['ja','Японский','愛してる'],
    ['ko','Корейский','사랑해']
  ];
  let treeSelection=0;
  function chooseTreeLanguage(index){
    treeSelection=index;
    const [lang,name,phrase]=loveLanguages[index];
    $('tree-language').textContent=`${name.toLocaleUpperCase('ru-RU')} · ${String(index+1).padStart(2,'0')} / ${loveLanguages.length}`;
    $('tree-phrase').textContent=phrase;
    $('tree-phrase').lang=lang;
    $('tree-branches').querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  loveLanguages.forEach(([lang,name,phrase],i)=>{
    const branch=el('button','tree-branch');
    branch.type='button';
    branch.style.setProperty('--branch-width',`${27+i*73/(loveLanguages.length-1)}%`);
    branch.style.setProperty('--branch-delay',`${i*.8}s`);
    branch.style.setProperty('--branch-hue',`${(285+i*37)%360}`);
    branch.setAttribute('aria-label',`${name}: ${phrase}. Я люблю тебя.`);
    branch.setAttribute('aria-pressed',String(i===0));
    const words=el('span','branch-words');
    for(let repeat=0;repeat<8;repeat++){
      phrase.split(/\s+/u).forEach((word,wordIndex)=>{
        const light=el('span','tree-word',word);
        light.style.setProperty('--word-hue',`${(285+i*37+wordIndex*53)%360}`);
        words.append(light,document.createTextNode(' '));
      });
      words.append(el('span','tree-word-dot',' · '));
    }
    words.lang=lang;words.setAttribute('aria-hidden','true');
    branch.append(words);
    branch.addEventListener('click',()=>chooseTreeLanguage(i));
    $('tree-branches').append(branch);
  });
  $('tree-next').addEventListener('click',()=>chooseTreeLanguage((treeSelection+1)%loveLanguages.length));
  if('IntersectionObserver' in window){
    const treeObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>$('love-tree').classList.toggle('tree-in-view',entry.isIntersecting));
    },{threshold:.1});
    treeObserver.observe($('love-tree'));
  }else $('love-tree').classList.add('tree-in-view');

  let chartView = 'hours';
  function renderChart(view) {
    chartView = view;
    const values = view === 'hours' ? d.hours : Object.values(d.months);
    const labels = view === 'hours' ? values.map((_,i)=>String(i).padStart(2,'0')) : Object.keys(d.months).map(k=>monthNames[Number(k.slice(-2))-1]);
    const max = Math.max(...values), peak = values.indexOf(max);
    const chart = $('chart');
    chart.replaceChildren();
    chart.setAttribute('aria-label',view==='hours'?'Сообщения по часам, GMT+03:00':'Сообщения по месяцам');
    values.forEach((n,i) => {
      const slot = el('div','bar-slot');
      const b = el('button','bar'+(i===peak?' peak':''));
      b.style.setProperty('--height',Math.max(2,n/max*100)+'%');
      const label = view==='hours' ? `${labels[i]}:00–${labels[i]}:59` : `${labels[i]} 2026`;
      b.setAttribute('aria-label',`${label}: ${fmt(n)} сообщений`);
      b.setAttribute('aria-pressed','false');
      b.addEventListener('click',()=>{
        chart.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed','false'));
        b.setAttribute('aria-pressed','true');
        $('chart-detail').textContent = `${label} · ${fmt(n)} сообщений · ${(n/d.total*100).toFixed(1).replace('.',',')}% всего диалога`;
      });
      const tick = el('span','bar-label',view==='hours'&&i%3!==0&&i!==23?'':labels[i]);
      slot.append(b,tick);chart.append(slot);
    });
    $('chart-big').textContent=view==='hours'?'23:00':'Апрель';
    $('chart-sub').textContent=view==='hours'?`${fmt(max)} сообщений за год в этот час`:`${fmt(max)} сообщений за месяц`;
    $('chart-joke').textContent=view==='hours'?'Пока мир ставил телефон на зарядку, вы ставили отношения на репит.':'Весной вы общались так, будто у Telegram был безлимит. Хотя, погодите…';
    $('chart-detail').textContent=view==='hours'?`Время из экспорта: GMT+03:00. С 00:00 до 05:59 — ${fmt(d.night)} сообщений.`:'Март начинается 31-го, декабрь заканчивается 30-го. Неполные месяцы — не забывчивость.';
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  }
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>renderChart(b.dataset.view)));
  renderChart('hours');

  function renderTracks(key) {
    const person = key==='martin'?martin:partner, info = d.senders[person];
    $('tracks').replaceChildren();
    const symbols=['♥','?','✳','↗','✦'];
    const captions = key==='martin'?['Главный трек без вариантов','Любопытство не выключалось','Личный язык нежности','Режим: договорились','Честно о желаниях']:['Ответный хит на репите','Желания выходят в эфир','Здесь и сейчас','Всё будет хорошо','Уверенный бэк-вокал'];
    info.topWords.slice(0,5).forEach(([word,n],i)=>{
      const row=el('div','track-row'),txt=el('div','track-info');
      txt.append(el('b','',word),el('span','',captions[i]));
      row.append(el('span','track-rank',String(i+1).padStart(2,'0')),el('span','track-cover',symbols[i]),txt,el('span','track-count',fmt(n)));
      $('tracks').append(row);
    });
    $('emoji-list').replaceChildren(...info.emoji.slice(0,4).map(([emoji,n])=>{
      const stat=el('div','emoji-stat');
      stat.append(el('span','',emoji),el('b','',fmt(n)));return stat;
    }));
    document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.person===key)));
  }
  renderTracks('martin');
  document.querySelectorAll('[data-person]').forEach(b=>b.addEventListener('click',()=>renderTracks(b.dataset.person)));

  // Native dialogs preserve focus, support Escape and prevent background interaction.
  let story=0;
  const stories = [
    ['✳','Ваш год на связи',fmt(d.total),'сообщений. Один диалог. Два человека, которым явно было что сказать.'],
    ['↗','Чат без выходных',String(d.streak.days),'дней подряд — с 31 марта по 26 июня. Стабильнее некоторых привычек.'],
    ['☾','Ночной эфир','23:00','Самый активный час. «Ну всё, я спать» явно требовало продолжения.'],
    ['♥','Любовь на репите',fmt(sumPhrase('люблю')),'раз вы написали «люблю». Главное слово у вас обоих — без конкурса.'],
    ['😂','Мартин в этом году',fmt(d.senders[martin].emoji[0][1]),'раз использовал 😂. Судя по сообщениям, было над чем посмеяться.'],
    ['✦','Не последний трек',fmt(d.activeDays),'дня с сообщениями. За пределами чата — жизнь, которую не посчитать.']
  ];
  function renderStory(){
    const [icon,title,value,copy]=stories[story];
    const content=$('story-content');content.replaceChildren(el('span','story-icon',icon),el('h2','',title),el('strong','',value),el('p','',copy));
    $('story-progress').replaceChildren(...stories.map((_,i)=>el('i',i<=story?'active':'')));
    $('story-number').textContent=`${story+1} / ${stories.length}`;
    $('story-prev').disabled=story===0;
    $('story-next').textContent=story===stories.length-1?'✓':'→';
    $('story-next').setAttribute('aria-label',story===stories.length-1?'Завершить истории':'Следующая история');
  }
  function openStory(){story=0;renderStory();$('story-dialog').showModal();}
  $('story-open').addEventListener('click',openStory);
  $('start').addEventListener('click',openStory);
  $('replay').addEventListener('click',openStory);
  $('story-prev').addEventListener('click',()=>{if(story>0){story--;renderStory();}});
  $('story-next').addEventListener('click',()=>{if(story<stories.length-1){story++;renderStory();}else $('story-dialog').close();});
  $('story-dialog').addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'){e.preventDefault();$('story-next').click();}
    if(e.key==='ArrowLeft'){e.preventDefault();$('story-prev').click();}
  });
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}}));
  const methodology = [
    `${d.sourceFiles} HTML-файлов одного Telegram-диалога. Период: ${date(d.start)} — ${date(d.end)} ${d.year}. Это итоги доступной переписки, а не всей жизни и не всех ваших чатов.`,
    `Посчитаны ${fmt(d.total)} обычных сообщений с уникальными ID. Сервисные события и реакции не включены. Отправки через ботов (${fmt(d.botMessages)}) учтены в общем количестве и объединены с отправителем.`,
    `Активный день — календарный день хотя бы с одним сообщением любого из вас. Серия — непрерывная последовательность таких дней. Время — GMT+03:00, как в экспорте. «Первое привет» — первое в этом экспорте, не обязательно первое в жизни.`,
    `Слова приведены к нижнему регистру без лемматизации. Частотный список исключает короткие и распространённые служебные слова; «люблю» и другие фразы считаются точными совпадениями. Бот-сообщения исключены из слов и эмодзи. Эмодзи считаются в тексте, не в реакциях; составные символы могут разделяться.`,
    `Фото, видео и голосовые — по меткам вложений Telegram, без просмотра и прослушивания. Шутки — редакционные подписи, а не психологические выводы. Из частоты сообщений нельзя судить о качестве отношений.`,
    `Всё работает локально: без аналитики, внешних шрифтов, сетевых запросов и отправки переписки на сторонние сервисы. На сайте только агрегаты и две начальные цитаты; полный экспорт не встроен. При публикации сайта статистика и цитаты станут доступны посетителям.`
  ];
  $('method-body').append(...methodology.map(p=>el('p','',p)));
  $('save-card').addEventListener('click',()=>{
    const c=document.createElement('canvas');c.width=1080;c.height=1350;
    const ctx=c.getContext('2d');
    if(!ctx){$('save-status').textContent='Браузер не поддерживает сохранение. Можно сделать скриншот страницы.';return;}
    const gradient=ctx.createLinearGradient(0,0,1080,1350);gradient.addColorStop(0,'#c1a5ff');gradient.addColorStop(1,'#84bcff');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);
    ctx.fillStyle='#231d45';ctx.font='30px Arial';ctx.fillText('НА ОДНОЙ ВОЛНЕ / 2026',75,100);
    ctx.font='bold 100px Arial';ctx.fillText('Не просто чат.',75,260);ctx.fillText('Наша история.',75,370);
    ctx.font='140px Arial';ctx.fillText(fmt(d.total),75,590);
    ctx.font='35px Arial';ctx.fillText('сообщений друг другу',80,650);
    ctx.fillStyle='#514393';ctx.fillRect(75,720,930,2);
    ctx.font='80px Arial';ctx.fillText(String(d.activeDays),75,850);ctx.fillText(String(d.streak.days),580,850);
    ctx.font='28px Arial';ctx.fillText('дня на связи',75,910);ctx.fillText('дней без пропуска',580,910);
    ctx.font='76px Arial';ctx.fillText('«Люблю» × '+fmt(sumPhrase('люблю')),75,1080);
    ctx.font='25px Arial';ctx.fillText('31 марта — 30 декабря 2026 · по переписке в Telegram',75,1220);
    c.toBlob(blob=>{
      if(!blob){$('save-status').textContent='Не удалось создать карточку. Попробуйте ещё раз.';return;}
      const a=el('a');a.href=URL.createObjectURL(blob);a.download='our-year-2026.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      $('save-status').textContent='Карточка PNG готова к скачиванию — без имён и личных цитат.';
    },'image/png');
  });
  const reduced=motionQuery.matches;
  if('IntersectionObserver' in window && !reduced){
    const obs=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;entry.target.classList.add('visible');obs.unobserve(entry.target);
      entry.target.querySelectorAll('[data-count]').forEach(counter=>{
        const end=counter.dataset.count.split('.').reduce((v,k)=>v[k],d);
        const t=performance.now();
        function step(now){const p=Math.min(1,(now-t)/1100);counter.textContent=fmt(Math.round(end*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(step);}
        requestAnimationFrame(step);
      });
    }),{threshold:.1});
    document.querySelectorAll('.stats-grid,.section-heading,.duet,.chart-panel,.hits-grid,.memory-card,.emoji-strip').forEach(node=>{node.classList.add('reveal');obs.observe(node);});
  }
  // Short-lived downward swipe blur; never leave stationary content blurred.
  let lastScrollY=scrollY, blurTimer;
  if(!reduced) addEventListener('scroll',()=>{
    const delta=scrollY-lastScrollY;lastScrollY=scrollY;
    clearTimeout(blurTimer);
    if(delta>0 && effectsEnabled){
      document.body.classList.add('scroll-blur');
      document.body.style.setProperty('--swipe-blur',Math.min(2.4,delta/24).toFixed(2)+'px');
    }else document.body.classList.remove('scroll-blur');
    blurTimer=setTimeout(()=>document.body.classList.remove('scroll-blur'),110);
  },{passive:true});

  // A finite, silent particle show when the finale enters the viewport.
  if('IntersectionObserver' in window){
    const finale=$('finale'), canvas=el('canvas','fireworks');
    canvas.setAttribute('aria-hidden','true');finale.prepend(canvas);
    const context=canvas.getContext('2d');
    let fireworksRunning=false, hasPlayed=false;
    function celebrate(){
      if(!context||fireworksRunning||document.hidden||!effectsEnabled)return;
      fireworksRunning=true;
      const w=finale.clientWidth,h=finale.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=w*dpr;canvas.height=h*dpr;context.setTransform(dpr,0,0,dpr,0,0);
      const colors=['#c5a1ff','#82adff','#bd85ef','#f5eeff','#83d4f1'];
      const particles=[];let previous=0,started=0,nextBurst=0,burst=0;
      function frame(now){
        if(document.hidden||!effectsEnabled){context.clearRect(0,0,w,h);fireworksRunning=false;return;}
        if(!started)started=now;
        const elapsed=now-started,dt=previous?Math.min(32,now-previous)/16.67:1;previous=now;
        if(elapsed>=nextBurst && burst<7){
          const x=w*(.12+Math.random()*.76),y=h*(.12+Math.random()*.44);
          for(let i=0;i<48;i++){
            const a=Math.PI*2*i/48,speed=1.5+Math.random()*2.5;
            particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:1,color:colors[burst%colors.length],r:1+Math.random()*1.5});
          }
          burst++;nextBurst+=650;
        }
        context.clearRect(0,0,w,h);
        for(let i=particles.length-1;i>=0;i--){
          const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.025*dt;p.life-=.012*dt;
          if(p.life<=0){particles.splice(i,1);continue;}
          context.globalAlpha=p.life*.85;context.fillStyle=p.color;
          context.beginPath();context.arc(p.x,p.y,p.r,0,Math.PI*2);context.fill();
        }
        context.globalAlpha=1;
        if(burst<7||particles.length)requestAnimationFrame(frame);
        else{fireworksRunning=false;context.clearRect(0,0,w,h);}
      }
      requestAnimationFrame(frame);
    }
    const finaleObserver=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)&&!hasPlayed&&!document.hidden&&effectsEnabled){hasPlayed=true;celebrate();}
    },{threshold:.35});
    finaleObserver.observe(finale);
    $('fireworks-replay').addEventListener('click',celebrate);
  }
  // Gentle pointer depth on the cover, never on touch devices.
  if(matchMedia('(hover: hover) and (pointer: fine)').matches){
    const hero=$('home'),art=hero.querySelector('.hero-art');
    hero.addEventListener('pointermove',event=>{
      if(!effectsEnabled)return;
      const rect=hero.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
      hero.style.setProperty('--mx',`${Math.round(x*100)}%`);
      hero.style.setProperty('--my',`${Math.round(y*100)}%`);
      art.style.setProperty('--art-x',`${(x-.5)*14}px`);
      art.style.setProperty('--art-y',`${(y-.5)*12}px`);
    },{passive:true});
    hero.addEventListener('pointerleave',()=>{
      art.style.setProperty('--art-x','0px');art.style.setProperty('--art-y','0px');
    });
  }
  if('IntersectionObserver' in window){
    const links=[...document.querySelectorAll('.header nav a')];
    const navigationObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting)links.forEach(link=>{
          const current=link.getAttribute('href')==='#'+entry.target.id;
          link.classList.toggle('active',current);
          if(current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
        });
      });
    },{rootMargin:'-15% 0px -55% 0px',threshold:0});
    links.forEach(link=>{const target=document.querySelector(link.getAttribute('href'));if(target)navigationObserver.observe(target);});
  }
  let scheduled=false;
  function scrollProgress(){const height=document.documentElement.scrollHeight-innerHeight;document.documentElement.style.setProperty('--scroll',height>0?(scrollY/height*100)+'%':'0%');scheduled=false;}
  addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(scrollProgress);}},{passive:true});
  scrollProgress();
})();
