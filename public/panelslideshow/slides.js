(function(){
  var stage=document.getElementById('stage'),slides=[].slice.call(document.querySelectorAll('.slide')),i=0,bg=null;
  function fit(){var s=Math.min(innerWidth/1920,innerHeight/1080);stage.style.transform='translate(-50%,-50%) scale('+s+')';}
  addEventListener('resize',fit);fit();
  var q=new URLSearchParams(location.search);
  var shape=q.get('shape')||'corners';
  function startBG(){try{
    bg=window.PaperBG(document.getElementById('bg'),{
      back:'#faf9f6',
      colors:(q.get('c')||'67b8b3,0a3658,d2a54b,368981').split(',').map(function(x){return '#'+x}),
      softness:+(q.get('soft')||1),intensity:+(q.get('int')||.25),noise:.32,shape:shape,
      scale:+(q.get('scale')||1),rotation:+(q.get('rot')||90),
      speed:.55,frame:12000
    });
    if(i!==0)bg.setSpeed(0);
  }catch(e){console.warn('Shader unavailable, using flat background',e);}}
  window.PaperBGReady.then(startBG);
  function go(n){
    n=Math.max(0,Math.min(slides.length-1,n));if(n===i&&slides[i].classList.contains('on'))return;
    slides[i].classList.remove('on');i=n;slides[i].classList.add('on');
    // animated on the intro slide only; frozen (static) everywhere else
    if(bg)bg.setSpeed(i===0?.55:0);
    document.body.classList.toggle('still',i!==0);
    if(history.replaceState)history.replaceState(null,'','#'+(i+1));
  }
  var start=parseInt((location.hash||'#1').slice(1),10)-1;if(start>0)go(start);
  addEventListener('keydown',function(e){
    var k=e.key;
    if(k==='ArrowRight'||k==='PageDown'||k===' '||k==='Enter'||k==='ArrowDown')go(i+1);
    else if(k==='ArrowLeft'||k==='PageUp'||k==='ArrowUp'||k==='Backspace')go(i-1);
    else if(k==='Home')go(0);else if(k==='End')go(slides.length-1);
    else if(k==='f'||k==='F'){try{if(!document.fullscreenElement){var r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(r&&r.catch)r.catch(function(){});}else document.exitFullscreen();}catch(_){}}
    else return;e.preventDefault();
  });

  var fsb=document.getElementById('fsbtn');
  function fsOn(){try{var r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(r&&r.catch)r.catch(function(){});}catch(_){}}
  function syncFs(){document.body.classList.toggle('fs',!!document.fullscreenElement);}
  document.addEventListener('fullscreenchange',syncFs);
  fsb.addEventListener('click',function(e){e.stopPropagation();fsOn();});
  addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#fsbtn'))return;go(e.clientX<innerWidth*0.25?i-1:i+1);});
  setTimeout(function(){document.getElementById('hint').classList.add('gone')},7000);
})();