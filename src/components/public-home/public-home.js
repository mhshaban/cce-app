// CCE public home (v4.74.0): line icons for [data-ph-ic], smooth section
// links and the phone tab bar's active state.
(function(){
  function fillIcons(root){
    if(typeof window.cceIcon!=='function')return;
    (root||document).querySelectorAll('[data-ph-ic]').forEach(function(el){
      if(!el.firstElementChild)el.innerHTML=window.cceIcon(el.getAttribute('data-ph-ic'));
    });
  }
  function setTab(id){
    document.querySelectorAll('.ph-tabbar a').forEach(function(a){
      a.classList.toggle('on',a.getAttribute('href')==='#'+id);
    });
  }
  window.phScrollTo=function(id){
    var el=document.getElementById(id);
    if(!el)return;
    if(id==='phTop')window.scrollTo({top:0,behavior:'smooth'});
    else window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY,behavior:'smooth'});
    setTab(id);
  };
  function onScroll(){
    var page=document.getElementById('page-home');
    if(!page||!page.classList.contains('active'))return;
    var id='phTop',y=window.innerHeight*0.45;
    ['guest-services','contact'].forEach(function(k){
      var el=document.getElementById(k);
      if(el&&el.getBoundingClientRect().top<y)id=k;
    });
    setTab(id);
    page.querySelector('.ph').classList.toggle('ph-scrolled',window.scrollY>8);
    var bar=document.querySelector('.ph-tabbar');
    if(bar)bar.classList.toggle('show',window.scrollY>window.innerHeight*0.6);
  }
  function start(){fillIcons();window.addEventListener('scroll',onScroll,{passive:true});onScroll();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.CCE=window.CCE||{};
  window.CCE.publicHome={fillIcons:fillIcons};
})();
