(async()=>{
 const view=document.querySelector('.gallery-view'),art=document.getElementById('artwork');
 let works;
 function show(){
  const key=location.hash.slice(1),work=works.find(w=>w.id===key)||works[0];
  document.getElementById('work-title').textContent=work.title;
  document.getElementById('work-description').textContent=work.desc;
  document.getElementById('work-number').textContent=`${String(works.indexOf(work)+1).padStart(2,'0')} / ORIGINAL WEBSITE COLLECTION`;
  art.innerHTML=work.html;
  document.getElementById('download').href=`texts/${work.id}.txt`;
  document.getElementById('original').href=work.source;
  document.querySelectorAll('[data-work]').forEach(a=>a.setAttribute('aria-current',String(a.dataset.work===work.id)));
  document.title=`${work.title} · ASCII art · CeeJay.dk`;
  view.setAttribute('aria-busy','false');
 }
 try{const r=await fetch('collection.json');if(!r.ok)throw Error();works=await r.json();show();addEventListener('hashchange',show)}catch{document.getElementById('work-title').textContent='The collection could not load.';document.getElementById('work-description').textContent='Please reload, or use the archived gallery linked below.';view.setAttribute('aria-busy','false')}
 const size=document.getElementById('art-size');size.addEventListener('input',()=>{art.style.fontSize=`${size.value}px`;document.getElementById('size-label').value=`${size.value} px`});
})();
