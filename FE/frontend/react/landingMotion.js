// GSAP animates React-rendered landing elements; the page owns its setup and cleanup.
export function initLandingMotion() {
  const { gsap, ScrollTrigger, LocomotiveScroll } = window;
  if (!gsap || !ScrollTrigger || !LocomotiveScroll) return () => {};
  gsap.registerPlugin(ScrollTrigger);
  const locomotive = new LocomotiveScroll();
  const sync = () => ScrollTrigger.update();
  gsap.ticker.add(sync);

  document.querySelectorAll('.rung').forEach(el => {
    gsap.from(el, { autoAlpha:0, xPercent:el.dataset.side === 'left' ? -14 : 14,
      duration:.6, ease:'power3.out', scrollTrigger:{ trigger:el, start:'top 82%' } });
  });
  document.querySelectorAll('#hotbar .slot').forEach((slot,i) => {
    const fill=slot.querySelector('.slotFill'),badge=slot.querySelector('.slotBadge');
    gsap.to(fill,{ height:'100%', ease:'none', scrollTrigger:{ trigger:'#hotbar', start:'top 80%', end:'bottom 40%', scrub:true,
      onUpdate:self=>{
        const on=self.progress > (i/4)*.9+.05;
        slot.style.outline=on?'3px solid #f7b45e':'none'; slot.style.outlineOffset='4px';
        if(badge){badge.textContent=on?'EQUIPPED':'·';badge.style.color=on?'#f7b45e':'#93a0ad'}
      },
    }});
  });
  const strip=document.getElementById('strip');
  gsap.to(strip,{ x:()=>-(strip.scrollWidth-window.innerWidth+60), ease:'none',
    scrollTrigger:{ trigger:'#showcase', start:'top top', end:()=>'+='+strip.scrollWidth,
      pin:true, scrub:.6, invalidateOnRefresh:true } });
  gsap.timeline({ scrollTrigger:{ trigger:'#studio', start:'top bottom', end:'center center', scrub:.5 } })
    .to('#crackTop',{ yPercent:-58, ease:'none' },0)
    .to('#crackBottom',{ yPercent:62, ease:'none' },0)
    .from('#studioUI',{ yPercent:12, autoAlpha:.2, ease:'none' },0);
  gsap.from('#studioCopy',{ autoAlpha:0, y:30, duration:.7, ease:'power2.out',
    scrollTrigger:{ trigger:'#studio', start:'top 50%' } });
  ScrollTrigger.refresh();
  return () => {
    ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    gsap.ticker.remove(sync);
    locomotive.destroy?.();
  };
}
