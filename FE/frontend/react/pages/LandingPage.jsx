// Converted from the original PixelVerse page. Keep element IDs used by the drawing modules.
import React, { useEffect } from 'react';
import LandingDecorations from '../LandingDecorations.jsx';

function loadLibrary(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.body.append(script);
  });
}

export default function LandingPage() {
  useEffect(() => {
    let active = true, cleanup;
    async function startMotion() {
      try {
        await loadLibrary('https://cdn.jsdelivr.net/npm/locomotive-scroll@5/bundled/locomotive-scroll.min.js');
        await loadLibrary('https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js');
        await loadLibrary('https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js');
        if (active) cleanup = (await import('../landingMotion.js')).initLandingMotion();
      } catch (error) { console.warn('[PixelVerse] Landing motion unavailable:', error); }
    }
    void startMotion();
    return () => { active = false; cleanup?.(); };
  }, []);
  return <>
    {"\n"}
    <div className="w-full overflow-x-clip" data-kid="1" data-name="main page container" id="pv">
      {"\n"}
      {"\n"}
      <header className="sticky top-0 z-50 border-b-2 border-[var(--pv-ink)] bg-[var(--pv-stone-dk)]/95 backdrop-blur-0" data-kid="1-1" data-name="main header navigation bar">
        {"\n"}
        <div className="mx-auto flex max-w-[1360px] items-center gap-6 px-6 py-2.5" data-kid="1-1-1" data-name="navigation content wrapper">
          {"\n"}
          <a href="#" className="flex items-center gap-3 cursor-pointer" data-kid="1-1-1-1" data-name="logo and brand container">
            {"\n"}
            <span className="block" data-dynamic="true" data-kid="1-1-1-1-1" data-name="logo sprite" data-reason="rendered by script at load" id="logoSprite">
              {"\n"}
            </span>
            {"\n"}
            <span className="pv-hud text-[13px] tracking-[0.14em] text-[var(--pv-text)]" data-kid="1-1-1-1-2" data-name="brand name text">
              {"\n                    PIXELVERSE\n                "}
            </span>
            {"\n"}
          </a>
          {"\n"}
          <span className="hidden h-6 w-0.5 bg-[var(--pv-ink)] md:block" data-kid="1-1-1-2" data-name="vertical separator line">
            {"\n"}
          </span>
          {"\n"}
          <nav className="hidden items-center gap-1 md:flex" data-kid="1-1-1-3" data-name="navigation menu links">
            {"\n"}
            <a className="pv-hud px-3 py-2 text-[9px] tracking-widest text-[var(--pv-muted)] hover:bg-[var(--pv-stone)] hover:text-[var(--pv-sun-lit)]" data-kid="1-1-1-3-1" data-name="navigation menu link create" href="#features">
              {"\n                    CREATE\n                "}
            </a>
            {"\n"}
            <a className="pv-hud px-3 py-2 text-[9px] tracking-widest text-[var(--pv-muted)] hover:bg-[var(--pv-stone)] hover:text-[var(--pv-sun-lit)]" data-kid="1-1-1-3-2" data-name="navigation menu link gallery" href="gallery.html">
              {"\n                    GALLERY\n                "}
            </a>
            {"\n"}
            <a className="pv-hud px-3 py-2 text-[9px] tracking-widest text-[var(--pv-muted)] hover:bg-[var(--pv-stone)] hover:text-[var(--pv-sun-lit)]" data-kid="1-1-1-3-3" data-name="navigation menu link community" href="town-square.html">
              {"\n                    COMMUNITY\n                "}
            </a>
            {"\n"}
            <a className="pv-hud px-3 py-2 text-[9px] tracking-widest text-[var(--pv-muted)] hover:bg-[var(--pv-stone)] hover:text-[var(--pv-magenta-lit)]" data-kid="1-1-1-3-4" data-name="navigation menu link studio" href="#studio">
              {"\n                    STUDIO\n                "}
            </a>
            {"\n"}
          </nav>
          {"\n"}
          <div className="ml-auto flex items-center gap-4" data-kid="1-1-1-4" data-name="header utilities container">
            {"\n"}
            <div className="hidden items-center gap-2 border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] px-2.5 py-1.5 lg:flex" data-kid="1-1-1-4-1" data-name="health points display widget">
              {"\n"}
              <span className="h-2 w-2 bg-[var(--pv-moss)] blink" data-kid="1-1-1-4-1-1" data-name="health indicator blinking dot">
                {"\n"}
              </span>
              {"\n"}
              <span className="pv-hud text-[8px] text-[var(--pv-muted)]" data-kid="1-1-1-4-1-2" data-name="health points text">
                {"\n                        HP 20/20\n                    "}
              </span>
              {"\n"}
            </div>
            {"\n"}
            <a className="btn pv-hud bg-[var(--pv-sun)] px-4 py-2.5 text-[9px] tracking-widest text-[var(--pv-ink)]" data-kid="1-1-1-4-2" data-name="call-to-action button" href="blank.html">
              {"\n                    START CREATING\n                "}
            </a>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </header>
      {"\n"}
      {"\n"}
      <section className="relative h-[92vh] min-h-[680px] w-full overflow-hidden border-b-2 border-[var(--pv-ink)]" data-kid="1-2" data-name="hero section">
        {"\n"}
        {"\n"}
        <div className="absolute inset-0" data-kid="1-2-1" data-name="far sky background layer" data-scroll="" data-scroll-speed="-1.4" style={{"background": "linear-gradient(180deg,#0c1020 0%,var(--pv-sky) 42%,var(--pv-sky-2) 74%,#2b2f42 100%)"}}>
          {"\n"}
        </div>
        {"\n"}
        <div className="absolute inset-0" data-dynamic="true" data-kid="1-2-2" data-name="stars background container" data-reason="stars list injected by script at load" data-scroll="" data-scroll-speed="-1.2" id="stars">
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute bottom-[52%] left-[64%] w-[150px]" data-kid="1-2-3" data-name="sun disc icon" data-scroll="" data-scroll-speed="-1.1">
          {"\n"}
          <svg className="pix w-full opacity-90" data-kid="1-2-3-1" data-name="sun disc svg" viewBox="0 0 16 16">
            {"\n"}
            <g fill="#f7b45e">
              {"\n"}
              <rect height="1" width="6" x="5" y="0">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="2" width="10" x="3" y="1">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="4" width="12" x="2" y="3">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="4" width="14" x="1" y="7">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="3" width="12" x="2" y="11">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="2" width="8" x="4" y="14">
                {"\n"}
              </rect>
              {"\n"}
            </g>
            {"\n"}
            <g fill="#e88d30" opacity=".55">
              {"\n"}
              <rect height="1" width="14" x="1" y="9">
                {"\n"}
              </rect>
              {"\n"}
              <rect height="1" width="12" x="2" y="12">
                {"\n"}
              </rect>
              {"\n"}
            </g>
            {"\n"}
          </svg>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 top-[12%] h-40" data-dynamic="true" data-kid="1-2-4" data-name="clouds background container" data-reason="clouds injected and animated by script" data-scroll="" data-scroll-speed="-0.9" id="clouds">
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 bottom-[22%]" data-kid="1-2-5" data-name="distant ridge background" data-scroll="" data-scroll-speed="-0.8">
          {"\n"}
          <svg className="pix h-[260px] w-full" data-kid="1-2-5-1" data-name="distant ridge mountain path" preserveAspectRatio="none" viewBox="0 0 320 60">
            {"\n"}
            <path d="M0 60V38l16-8 12 8 18-16 14 10 20-18 22 20 16-8 18 12 20-22 18 18 16-10 22 16 14-8 20 12 14-6 16 10v22z" fill="#232b40">
              {"\n"}
            </path>
            {"\n"}
          </svg>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 bottom-[16%]" data-kid="1-2-6" data-name="mid ridge background" data-scroll="" data-scroll-speed="-0.55">
          {"\n"}
          <svg className="pix h-[250px] w-full" data-kid="1-2-6-1" data-name="mid ridge mountain path" preserveAspectRatio="none" viewBox="0 0 320 60">
            {"\n"}
            <path d="M0 60V44l22-14 18 12 26-22 20 16 24-24 26 22 18-10 24 18 22-20 24 20-12 22 16 14-8 20 12v34z" fill="var(--pv-stone)">
              {"\n"}
            </path>
            {"\n"}
            <path d="M0 60V52l30-10 26 10 30-8 28 10 34-10 30 12 30-10 28 10 30-8 24 8v4z" fill="#31454e">
              {"\n"}
            </path>
            {"\n"}
          </svg>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 bottom-[12.5%]" data-dynamic="true" data-kid="1-2-7" data-name="treeline background container" data-reason="trees injected by script at load" data-scroll="" data-scroll-speed="-0.28" id="treeline">
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 bottom-0 h-[15%] min-h-[110px]" data-kid="1-2-8" data-name="foreground ledge container" data-scroll="" data-scroll-speed="-0.06">
          {"\n"}
          <div className="relative h-full" data-kid="1-2-8-1" data-name="ledge visual composition">
            {"\n"}
            <div className="absolute inset-x-0 -top-[26px] h-[26px]" data-kid="1-2-8-1-1" data-name="ledge mossy pattern" style={{"background": "repeating-linear-gradient(90deg,var(--pv-moss) 0 16px,#3f5d3c 16px 32px)"}}>
              {"\n"}
            </div>
            {"\n"}
            <div className="absolute inset-x-0 -top-[30px] h-1 bg-[#5c8154]" data-kid="1-2-8-1-2" data-name="ledge edge highlight">
              {"\n"}
            </div>
            {"\n"}
            <div className="dirt h-full w-full border-t-2 border-[var(--pv-ink)]" data-kid="1-2-8-1-3" data-name="ledge soil pattern">
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute bottom-[15%] left-[58%] z-20 flex items-end gap-10" data-kid="1-2-9" data-name="character and lantern container">
          {"\n"}
          <span className="bob block" data-dynamic="true" data-kid="1-2-9-1" data-name="hero character sprite" data-reason="rendered by script at load" id="heroChar">
            {"\n"}
          </span>
          {"\n"}
          <span className="flick block" data-dynamic="true" data-kid="1-2-9-2" data-name="lantern sprite" data-reason="rendered by script at load" id="heroLantern">
            {"\n"}
          </span>
          {"\n"}
        </div>
        {"\n"}
        <div className="pointer-events-none absolute inset-x-0 bottom-[14%] h-72 z-10" data-dynamic="true" data-kid="1-2-10" data-name="mote particles container" data-reason="motes injected and animated by script" id="motes">
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="relative z-30 mx-auto flex h-full max-w-[1360px] items-center px-6" data-kid="1-2-11" data-name="hero copy layout container">
          {"\n"}
          <div className="max-w-[720px]" data-kid="1-2-11-1" data-name="hero text content">
            {"\n"}
            <div className="mb-6 inline-flex items-center gap-2 border-2 border-[var(--pv-ink)] bg-[var(--pv-stone-dk)] px-3 py-2 shadow-[4px_4px_0_var(--pv-ink)]" data-kid="1-2-11-1-1" data-name="hero badge container">
              {"\n"}
              <span className="h-2 w-2 bg-[var(--pv-sun)]" data-kid="1-2-11-1-1-1" data-name="hero badge indicator">
                {"\n"}
              </span>
              {"\n"}
              <span className="pv-hud text-[9px] tracking-[0.2em] text-[var(--pv-sun-lit)]" data-kid="1-2-11-1-1-2" data-name="hero badge label">
                {"\n                        PIXELVERSE\n                    "}
              </span>
              {"\n"}
              <span className="pv-hud text-[9px] tracking-[0.15em] text-[var(--pv-muted)]" data-kid="1-2-11-1-1-3" data-name="hero badge meta text">
                {"\n                        / WORLD 01\n                    "}
              </span>
              {"\n"}
            </div>
            {"\n"}
            <h1 className="pv-h text-[68px] font-bold leading-[0.95] tracking-tight text-[var(--pv-text)] md:text-[84px]" data-kid="1-2-11-1-2" data-name="hero headline text" id="heroH1" style={{"textShadow": "6px 6px 0 #0d1017"}}>
              {"\n                    Turn Every\n                    "}
              <br data-kid="1-2-11-1-2-1" data-name="headline line break" />
              {"\n                    Pixel Into Art.\n                "}
            </h1>
            {"\n"}
            <p className="mt-7 max-w-[520px] text-[19px] leading-relaxed text-[var(--pv-muted)]" data-kid="1-2-11-1-3" data-name="hero subheadline text">
              {"\n                    Draw. Create. Animate. Share. Your pixel universe starts here.\n                "}
            </p>
            {"\n"}
            <div className="mt-10 flex flex-wrap items-center gap-6" data-kid="1-2-11-1-4" data-name="hero buttons container">
              {"\n"}
              <a className="btn pv-hud bg-[var(--pv-sun)] px-7 py-4 text-[11px] tracking-widest text-[var(--pv-ink)]" data-kid="1-2-11-1-4-1" data-name="hero start creating button" href="blank.html">
                {"\n                        START CREATING\n                    "}
              </a>
              {"\n"}
              <a className="btn pv-hud bg-[var(--pv-stone)] px-7 py-4 text-[11px] tracking-widest text-[var(--pv-sun-lit)] hover:bg-[var(--pv-sky)]" data-kid="1-2-11-1-4-image" data-name="hero create from image button" href="image.html">
                {"\n                        CREATE FROM IMAGE\n                    "}
              </a>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      <section className="pv-video-section" aria-labelledby="pv-video-title">
        {"\n"}
        <div className="pv-video-section__inner">
          {"\n"}
          <div className="pv-video-section__copy">
            {"\n"}
            <p className="pv-video-section__eyebrow" data-eval2-text="PLAYER INTRO / EVALUATION 2">
              {"PLAYER INTRO / 03:30"}
            </p>
            {"\n"}
            <h2 id="pv-video-title">
              {"Watch PixelVerse in action."}
            </h2>
            {"\n"}
            <p data-eval2-text="See the canvas, animation, image references, accounts, cloud saves, publishing, Gallery, and artist profiles in one guided walkthrough.">
              {"See the canvas, animation, image conversion and downloads, cloud saves, Gallery, Town Square, live Rooms, and Challenges in one guided walkthrough."}
            </p>
            {"\n"}
            <a className="pv-video-section__link" href="guides.html">
              {"Explore step-by-step guides →"}
            </a>
            {"\n"}
          </div>
          {"\n"}
          <div className="pv-video-section__screen">
            {"\n"}
            <video data-pixelverse-tour="" controls preload="metadata" playsInline="" poster="/tutorial/pixelverse-tour-poster.png" aria-label="PixelVerse guided walkthrough video">
              {"\n"}
              <source src="/tutorial/pixelverse-tour-ava-motion.mp4?v=20261124-image-export" type="video/mp4" />
              {"\n"}
              <track kind="captions" src="/tutorial/pixelverse-tour.vtt?v=20261124-image-export" srcLang="en" label="English" />
              {"\n                    Your browser does not support video.\n                "}
            </video>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="relative bg-[var(--pv-sky-2)] py-24" data-kid="1-3" data-name="features section" id="features">
        {"\n"}
        <div className="mx-auto max-w-[1360px] px-6" data-kid="1-3-1" data-name="features header container">
          {"\n"}
          <div className="mb-4 flex items-center gap-3" data-kid="1-3-1-1" data-name="features title badge">
            {"\n"}
            <span className="h-3 w-3 bg-[var(--pv-sun)]" data-kid="1-3-1-1-1" data-name="features badge indicator">
              {"\n"}
            </span>
            {"\n"}
            <span className="pv-hud text-[10px] tracking-[0.2em] text-[var(--pv-sun-lit)]" data-kid="1-3-1-1-2" data-name="features title label">
              {"\n                    SKILL TREE\n                "}
            </span>
            {"\n"}
          </div>
          {"\n"}
          <h2 className="pv-h max-w-[640px] text-[46px] font-bold leading-[1.02] text-[var(--pv-text)]" data-kid="1-3-1-2" data-name="features section heading">
            {"\n                Three tools. One pixel workshop.\n            "}
          </h2>
          {"\n"}
        </div>
        {"\n"}
        <div className="relative mx-auto mt-16 max-w-[1160px] px-6" data-kid="1-3-2" data-name="features grid container">
          {"\n"}
          {"\n"}
          <div className="absolute left-1/2 top-0 hidden h-full w-3 -translate-x-1/2 vine md:block" data-kid="1-3-2-1" data-name="vine decoration spine">
            {"\n"}
          </div>
          {"\n"}
          {"\n"}
          <div className="relative grid gap-8 md:grid-cols-2 md:gap-16" data-kid="1-3-2-2" data-name="rung 1 grid">
            {"\n"}
            <div className="rung" data-kid="1-3-2-2-1" data-name="rung 1 left card" data-side="left">
              {"\n"}
              <div className="stk bg-[var(--pv-stone)] p-7" data-kid="1-3-2-2-1-1" data-name="card content">
                {"\n"}
                <div className="flex items-start justify-between gap-4" data-kid="1-3-2-2-1-1-1" data-name="card header">
                  {"\n"}
                  <div data-kid="1-3-2-2-1-1-1-1" data-name="card label text">
                    {"\n"}
                    <span className="pv-hud text-[9px] tracking-widest text-[var(--pv-sun-lit)]" data-kid="1-3-2-2-1-1-1-1-1" data-name="card category label">
                      {"\n                                    01 / TOOL\n                                "}
                    </span>
                    {"\n"}
                    <h3 className="pv-h mt-3 text-[34px] font-bold leading-none" data-kid="1-3-2-2-1-1-1-1-2" data-name="card title">
                      {"\n                                    CREATE\n                                "}
                    </h3>
                    {"\n"}
                  </div>
                  {"\n"}
                  <span data-dynamic="true" data-kid="1-3-2-2-1-1-1-2" data-name="card coin icon" data-reason="rendered by script at load" id="sprCoin">
                    {"\n"}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
                <p className="mt-4 max-w-[360px] text-[16px] leading-relaxed text-[#c3ccd6]" data-kid="1-3-2-2-1-1-2" data-name="card description text">
                  {"\n                            Create pixel art from a blank canvas using your own creativity.\n                        "}
                </p>
                {"\n"}
                <div className="mt-6 flex items-stretch gap-4 border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] p-3" data-kid="1-3-2-2-1-1-3" data-name="card interaction preview container">
                  {"\n"}
                  <div className="flex w-9 flex-col gap-1.5 text-[15px] text-[var(--pv-muted)]" data-kid="1-3-2-2-1-1-3-1" data-name="tool icon column">
                    {"\n"}
                    <span className="grid h-8 place-items-center bg-[var(--pv-sun)] text-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-1-1" data-name="pencil tool icon">
                      {"\n"}
                      <i className="ti ti-pencil" data-kid="1-3-2-2-1-1-3-1-1-1" data-name="pencil icon graphic">
                        {"\n"}
                      </i>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="grid h-8 place-items-center bg-[var(--pv-stone-dk)]" data-kid="1-3-2-2-1-1-3-1-2" data-name="eraser tool icon">
                      {"\n"}
                      <i className="ti ti-eraser" data-kid="1-3-2-2-1-1-3-1-2-1" data-name="eraser icon graphic">
                        {"\n"}
                      </i>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="grid h-8 place-items-center bg-[var(--pv-stone-dk)]" data-kid="1-3-2-2-1-1-3-1-3" data-name="picker tool icon">
                      {"\n"}
                      <i className="ti ti-color-picker" data-kid="1-3-2-2-1-1-3-1-3-1" data-name="picker icon graphic">
                        {"\n"}
                      </i>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="grid h-8 place-items-center bg-[var(--pv-stone-dk)]" data-kid="1-3-2-2-1-1-3-1-4" data-name="bucket tool icon">
                      {"\n"}
                      <i className="ti ti-bucket-droplet" data-kid="1-3-2-2-1-1-3-1-4-1" data-name="bucket icon graphic">
                        {"\n"}
                      </i>
                      {"\n"}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="border-2 border-[var(--pv-ink)]" data-dynamic="true" data-kid="1-3-2-2-1-1-3-2" data-name="mini canvas area" data-reason="content rendered and styled by script" id="miniCanvas" style={{background:'repeating-conic-gradient(#1a2136 0 25%, #222b45 0 50%) 0 0/16px 16px'}}>
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="grid grid-cols-2 content-start gap-1.5" data-kid="1-3-2-2-1-1-3-3" data-name="palette color grid">
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-1" data-name="color swatch 1" style={{"background": "#e88d30"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-2" data-name="color swatch 2" style={{"background": "#f7b45e"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-3" data-name="color swatch 3" style={{"background": "#4a6b46"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-4" data-name="color swatch 4" style={{"background": "#283a42"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-5" data-name="color swatch 5" style={{"background": "#d92bb4"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-5 w-5 border border-[var(--pv-ink)]" data-kid="1-3-2-2-1-1-3-3-6" data-name="color swatch 6" style={{"background": "#eef1f5"}}>
                      {"\n"}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                </div>
                {"\n"}
                <div className="mt-4">
                  {"\n"}
                  <a href="blank.html" className="btn pv-hud inline-block bg-[var(--pv-sun)] px-4 py-2 text-[9px] tracking-widest text-[var(--pv-ink)]">
                    {"\n                                OPEN BLANK CANVAS →\n                            "}
                  </a>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className="hidden md:block" data-kid="1-3-2-2-2" data-name="rung 1 right card placeholder">
              {"\n"}
            </div>
            {"\n"}
            <span className="absolute left-1/2 top-16 hidden h-6 w-6 -translate-x-1/2 border-2 border-[var(--pv-ink)] bg-[var(--pv-sun)] md:block" data-kid="1-3-2-2-3" data-name="rung 1 indicator">
              {"\n"}
            </span>
            {"\n"}
          </div>
          {"\n"}
          {"\n"}
          <div className="relative mt-20 grid gap-8 md:grid-cols-2 md:gap-16" data-kid="1-3-2-3" data-name="rung 2 grid">
            {"\n"}
            <div className="hidden md:block" data-kid="1-3-2-3-1" data-name="rung 2 left card placeholder">
              {"\n"}
            </div>
            {"\n"}
            <div className="rung" data-kid="1-3-2-3-2" data-name="rung 2 right card" data-side="right">
              {"\n"}
              <div className="stk bg-[var(--pv-stone)] p-7" data-kid="1-3-2-3-2-1" data-name="rung 2 card content">
                {"\n"}
                <span className="pv-hud text-[9px] tracking-widest text-[var(--pv-sun-lit)]" data-kid="1-3-2-3-2-1-1" data-name="rung 2 category label">
                  {"\n                            02 / TOOL\n                        "}
                </span>
                {"\n"}
                <h3 className="pv-h mt-3 text-[34px] font-bold leading-none" data-kid="1-3-2-3-2-1-2" data-name="rung 2 title">
                  {"\n                            REFERENCE\n                        "}
                </h3>
                {"\n"}
                <p className="mt-4 max-w-[380px] text-[16px] leading-relaxed text-[#c3ccd6]" data-kid="1-3-2-3-2-1-3" data-name="rung 2 description text">
                  {"\n                            Upload an image and transform it into a pixel-art reference that helps you recreate the artwork.\n                        "}
                </p>
                {"\n"}
                <div className="relative mt-6 select-none border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)]" data-kid="1-3-2-3-2-1-4" data-name="rung 2 reference preview area">
                  {"\n"}
                  <div className="absolute inset-0" data-dynamic="true" data-kid="1-3-2-3-2-1-4-1" data-name="preview fine layer" data-reason="content rendered by script" id="refFine">
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="absolute inset-0" data-dynamic="true" data-kid="1-3-2-3-2-1-4-2" data-name="preview coarse layer" data-reason="content rendered by script" id="refCoarse" style={{"clipPath": "inset(0 0 0 50%)"}}>
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="relative h-[168px]" data-kid="1-3-2-3-2-1-4-3" data-name="spacer div">
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-[var(--pv-ink)]" data-kid="1-3-2-3-2-1-4-4" data-name="preview slider divider">
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="absolute left-1/2 top-1/2 flex h-12 w-7 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 border-2 border-[var(--pv-ink)] bg-[var(--pv-sun)]" data-kid="1-3-2-3-2-1-4-5" data-name="slider handle">
                    {"\n"}
                    <span className="h-0.5 w-3 bg-[var(--pv-ink)]" data-kid="1-3-2-3-2-1-4-5-1" data-name="slider handle tick 1">
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-0.5 w-3 bg-[var(--pv-ink)]" data-kid="1-3-2-3-2-1-4-5-2" data-name="slider handle tick 2">
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="h-0.5 w-3 bg-[var(--pv-ink)]" data-kid="1-3-2-3-2-1-4-5-3" data-name="slider handle tick 3">
                      {"\n"}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                  <span className="pv-hud absolute left-2 top-2 bg-[var(--pv-ink)] px-1.5 py-1 text-[8px] text-[var(--pv-muted)]" data-kid="1-3-2-3-2-1-4-6" data-name="source label">
                    {"\n                                SOURCE\n                            "}
                  </span>
                  {"\n"}
                  <span className="pv-hud absolute right-2 top-2 bg-[var(--pv-ink)] px-1.5 py-1 text-[8px] text-[var(--pv-sun-lit)]" data-kid="1-3-2-3-2-1-4-7" data-name="pixelized label">
                    {"\n                                PIXELIZED\n                            "}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
                <div className="mt-4">
                  {"\n"}
                  <a href="image.html" className="btn pv-hud inline-block bg-[var(--pv-sun)] px-4 py-2 text-[9px] tracking-widest text-[var(--pv-ink)]">
                    {"\n                                CREATE FROM IMAGE →\n                            "}
                  </a>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <span className="absolute left-1/2 top-16 hidden h-6 w-6 -translate-x-1/2 border-2 border-[var(--pv-ink)] bg-[var(--pv-sun)] md:block" data-kid="1-3-2-3-3" data-name="rung 2 indicator">
              {"\n"}
            </span>
            {"\n"}
          </div>
          {"\n"}
          {"\n"}
          <div className="relative mt-20 grid gap-8 md:grid-cols-2 md:gap-16" data-kid="1-3-2-4" data-name="rung 3 grid">
            {"\n"}
            <div className="rung" data-kid="1-3-2-4-1" data-name="rung 3 left card" data-side="left">
              {"\n"}
              <div className="border-2 border-[var(--pv-ink)] bg-[var(--pv-void)] p-7 shadow-[6px_6px_0_var(--pv-ink)]" data-kid="1-3-2-4-1-1" data-name="rung 3 card content" style={{"outline": "2px solid rgba(217,43,180,.35)", "outlineOffset": "6px"}}>
                {"\n"}
                <div className="flex items-start justify-between gap-4" data-kid="1-3-2-4-1-1-1" data-name="rung 3 header">
                  {"\n"}
                  <div data-kid="1-3-2-4-1-1-1-1" data-name="rung 3 header title block">
                    {"\n"}
                    <span className="pv-hud text-[9px] tracking-widest text-[var(--pv-magenta-lit)]" data-kid="1-3-2-4-1-1-1-1-1" data-name="rung 3 category label">
                      {"\n                                    03 / TOOL\n                                "}
                    </span>
                    {"\n"}
                    <h3 className="pv-h mt-3 text-[34px] font-bold leading-none text-[var(--pv-text)]" data-kid="1-3-2-4-1-1-1-1-2" data-name="rung 3 title">
                      {"\n                                    ANIMATE\n                                "}
                    </h3>
                    {"\n"}
                  </div>
                  {"\n"}
                  {"\n"}
                  <div className="relative" data-kid="1-3-2-4-1-1-1-2" data-name="achievement plaque">
                    {"\n"}
                    <svg className="pix h-16 w-16" data-kid="1-3-2-4-1-1-1-2-1" data-name="achievement icon" viewBox="0 0 24 24">
                      {"\n"}
                      <path d="M2 2h20v14H2z" fill="#d92bb4">
                        {"\n"}
                      </path>
                      {"\n"}
                      <path d="M4 4h16v10H4z" fill="#ff6fdc">
                        {"\n"}
                      </path>
                      {"\n"}
                      <path d="M6 6h12v6H6z" fill="#050508">
                        {"\n"}
                      </path>
                      {"\n"}
                      <path d="M8 16h3v6l-1.5-2L8 22z" fill="#d92bb4">
                        {"\n"}
                      </path>
                      {"\n"}
                      <path d="M13 16h3v6l-1.5-2L13 22z" fill="#d92bb4">
                        {"\n"}
                      </path>
                      {"\n"}
                    </svg>
                    {"\n"}
                    <span className="pv-hud absolute left-1/2 top-[26px] -translate-x-1/2 text-[8px] text-[var(--pv-magenta-lit)]" data-kid="1-3-2-4-1-1-1-2-2" data-name="pro badge label">
                      {"\n                                    PRO\n                                "}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                </div>
                {"\n"}
                <p className="mt-4 max-w-[360px] text-[16px] leading-relaxed text-[#b8a6bd]" data-kid="1-3-2-4-1-1-2" data-name="rung 3 description">
                  {"\n                            Bring your pixel creations to life with frame-by-frame animation.\n                        "}
                </p>
                {"\n"}
                <div className="mt-6 flex gap-2 border-2 border-[var(--pv-ink)] bg-[#0b0910] p-3" data-dynamic="true" data-kid="1-3-2-4-1-1-3" data-name="filmstrip container" data-reason="frames injected and cycled by script" id="filmstrip">
                  {"\n"}
                </div>
                {"\n"}
                <div className="mt-3 flex items-center justify-between" data-kid="1-3-2-4-1-1-4" data-name="animation settings container">
                  {"\n"}
                  <span className="pv-hud text-[8px] text-[#7c6b85]" data-kid="1-3-2-4-1-1-4-1" data-name="animation frame info">
                    {"\n                                4 FRAMES · 8 FPS\n                            "}
                  </span>
                  {"\n"}
                  <span className="pv-hud text-[8px] text-[var(--pv-magenta-lit)]" data-kid="1-3-2-4-1-1-4-2" data-name="pro experience label">
                    {"\n                                PRO EXPERIENCE\n                            "}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className="hidden md:block" data-kid="1-3-2-4-2" data-name="rung 3 right card placeholder">
              {"\n"}
            </div>
            {"\n"}
            <span className="absolute left-1/2 top-16 hidden h-6 w-6 -translate-x-1/2 border-2 border-[var(--pv-ink)] bg-[var(--pv-magenta)] md:block" data-kid="1-3-2-4-3" data-name="rung 3 indicator">
              {"\n"}
            </span>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="border-y-2 border-[var(--pv-ink)] bg-[var(--pv-stone-dk)] py-24" data-kid="1-4" data-name="how it works section" id="how">
        {"\n"}
        <div className="mx-auto max-w-[1360px] px-6" data-kid="1-4-1" data-name="how it works content">
          {"\n"}
          <div className="flex flex-wrap items-end justify-between gap-6" data-kid="1-4-1-1" data-name="how it works header">
            {"\n"}
            <div data-kid="1-4-1-1-1" data-name="how it works header title">
              {"\n"}
              <span className="pv-hud text-[10px] tracking-[0.2em] text-[var(--pv-sun-lit)]" data-kid="1-4-1-1-1-1" data-name="quest log label">
                {"\n                        HOW IT WORKS\n                    "}
              </span>
              {"\n"}
              <h2 className="pv-h mt-4 text-[46px] font-bold leading-none" data-kid="1-4-1-1-1-2" data-name="section main title">
                {"\n                        CREATE → EDIT → ANIMATE → SHARE\n                    "}
              </h2>
              {"\n"}
            </div>
            {"\n"}
            <p className="max-w-[330px] text-[15px] leading-relaxed text-[var(--pv-muted)]" data-kid="1-4-1-1-2" data-name="section description text">
              {"\n                    Four slots in your creative hotbar. Scroll to equip them one by one.\n                "}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" data-dynamic="true" data-kid="1-4-1-2" data-name="hotbar slots container" data-reason="slots injected by script at load" id="hotbar">
            {"\n"}
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="relative h-screen overflow-hidden bg-[var(--pv-sky)]" data-kid="1-5" data-name="showcase section" id="showcase">
        {"\n"}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 dirt border-t-2 border-[var(--pv-ink)]" data-kid="1-5-1" data-name="showcase floor dirt background">
          {"\n"}
        </div>
        {"\n"}
        <div className="absolute left-0 top-0 z-20 w-full px-6 pt-10" data-kid="1-5-2" data-name="showcase gallery header">
          {"\n"}
          <div className="mx-auto flex max-w-[1360px] items-center gap-4" data-kid="1-5-2-1" data-name="gallery header line">
            {"\n"}
            <span className="pv-hud text-[10px] tracking-[0.2em] text-[var(--pv-sun-lit)]" data-kid="1-5-2-1-1" data-name="gallery biome label">
              {"\n                    GALLERY BIOME\n                "}
            </span>
            {"\n"}
            <span className="h-0.5 grow bg-[var(--pv-stone)]" data-kid="1-5-2-1-2" data-name="separator line">
              {"\n"}
            </span>
            {"\n"}
            <span className="pv-hud text-[9px] text-[var(--pv-muted)]" data-kid="1-5-2-1-3" data-name="scroll indicator text">
              {"\n                    SCROLL →\n                "}
            </span>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        <div className="flex h-full items-center" data-kid="1-5-3" data-name="showcase track container">
          {"\n"}
          <div className="flex items-center gap-14 pl-[8vw] pr-[10vw] will-change-transform" data-dynamic="true" data-kid="1-5-3-1" data-name="showcase art strip" data-reason="art items injected by script at load" id="strip">
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="relative border-y-2 border-[var(--pv-ink)] bg-[var(--pv-sky-2)] py-24" data-kid="1-6" data-name="community section" id="community">
        {"\n"}
        <div className="mx-auto max-w-[1360px] px-6" data-kid="1-6-1" data-name="community content wrapper">
          {"\n"}
          <div className="grid gap-10 lg:grid-cols-[380px_1fr] lg:gap-14" data-kid="1-6-1-1" data-name="community grid">
            {"\n"}
            <div data-kid="1-6-1-1-1" data-name="community info column">
              {"\n"}
              <div className="inline-flex items-center gap-2 border-2 border-[var(--pv-ink)] bg-[var(--pv-stone-dk)] px-3 py-2 shadow-[4px_4px_0_var(--pv-ink)]" data-kid="1-6-1-1-1-1" data-name="online badge">
                {"\n"}
                <span className="h-2 w-2 bg-[var(--pv-moss)] blink" data-kid="1-6-1-1-1-1-1" data-name="online status dot">
                  {"\n"}
                </span>
                {"\n"}
                <span className="pv-hud text-[9px] tracking-widest text-[var(--pv-text)]" data-kid="1-6-1-1-1-1-2" data-name="online players count text">
                  {"\n                            PIXELVERSE COMMUNITY\n                        "}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <h2 className="pv-h mt-6 text-[44px] font-bold leading-[1.02]" data-kid="1-6-1-1-1-2" data-name="section headline">
                {"\n                        A town square\n                        "}
                <br data-kid="1-6-1-1-1-2-1" data-name="headline line break" />
                {"\n                        made of pixels.\n                    "}
              </h2>
              {"\n"}
              <p className="mt-5 text-[16px] leading-relaxed text-[var(--pv-muted)]" data-kid="1-6-1-1-1-3" data-name="section description text">
                {"\n                        Publish your artwork, discover creations from other artists, and join timed pixel-art challenges.\n                    "}
              </p>
              {"\n"}
              <div className="mt-7 flex flex-wrap gap-3" data-kid="1-6-1-1-1-4" data-name="community interaction buttons">
                {"\n"}
                <span className="pv-hud stk-sm bg-[var(--pv-stone)] px-3 py-2 text-[8px] tracking-widest" data-kid="1-6-1-1-1-4-1" data-name="profiles button">
                  {"\n"}
                  <i className="ti ti-users mr-1.5" data-kid="1-6-1-1-1-4-1-1" data-name="profiles icon">
                    {"\n"}
                  </i>
                  {"\n                            PROFILES\n                        "}
                </span>
                {"\n"}
                <span className="pv-hud stk-sm bg-[var(--pv-stone)] px-3 py-2 text-[8px] tracking-widest" data-kid="1-6-1-1-1-4-2" data-name="reactions button">
                  {"\n"}
                  <i className="ti ti-heart mr-1.5" data-kid="1-6-1-1-1-4-2-1" data-name="reactions icon">
                    {"\n"}
                  </i>
                  {"\n                            REACTIONS\n                        "}
                </span>
                {"\n"}
                <span className="pv-hud stk-sm bg-[var(--pv-stone)] px-3 py-2 text-[8px] tracking-widest" data-kid="1-6-1-1-1-4-3" data-name="comments button">
                  {"\n"}
                  <i className="ti ti-messages mr-1.5" data-kid="1-6-1-1-1-4-3-1" data-name="comments icon">
                    {"\n"}
                  </i>
                  {"\n                            COMMENTS\n                        "}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <div className="mt-8 border-l-4 border-[var(--pv-sun)] bg-[var(--pv-stone-dk)] p-4" data-kid="1-6-1-1-1-5" data-name="status box">
                {"\n"}
                <p className="pv-hud text-[9px] leading-loose text-[var(--pv-muted)]" data-kid="1-6-1-1-1-5-1" data-name="social layer status text">
                  {"\n                            COMMUNITY QUESTS\n                            "}
                  <br data-kid="1-6-1-1-1-5-1-1" data-name="text break" />
                  {"\n                            DRAW · VOTE · RANK\n                        "}
                </p>
                {"\n"}
              </div>
              {"\n"}
              <div className="mt-6 flex flex-wrap gap-3">
                {"\n"}
                <a className="btn pv-hud bg-[var(--pv-stone)] px-5 py-3 text-[10px] tracking-widest text-[var(--pv-text)]" href="town-square.html">
                  {"VISIT TOWN SQUARE"}
                </a>
                {"\n"}
                <a className="btn pv-hud bg-[var(--pv-sun)] px-5 py-3 text-[10px] tracking-widest text-[var(--pv-ink)]" href="challenges.html">
                  {"EXPLORE CHALLENGES"}
                </a>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>*]:mb-3" data-dynamic="true" data-kid="1-6-1-1-2" data-name="community wall gallery" data-reason="gallery items injected by script at load" id="wall">
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="relative h-[112vh] overflow-hidden bg-[var(--pv-void)]" data-kid="1-7" data-name="studio section" id="studio">
        {"\n"}
        {"\n"}
        <div className="absolute inset-0 grid place-items-center" data-kid="1-7-1" data-name="void workspace container">
          {"\n"}
          <div className="w-full max-w-[1080px] px-6" data-kid="1-7-1-1" data-name="studio interface container">
            {"\n"}
            <div className="mt-[18vh] border-2 border-[#3a1642] bg-[#0d0712] shadow-[6px_6px_0_#000]" data-kid="1-7-1-1-1" data-name="studio UI box" id="studioUI" style={{"maskImage": "linear-gradient(180deg,#000 0%,#000 72%,transparent 100%)", "WebkitMaskImage": "linear-gradient(180deg,#000 0%,#000 72%,transparent 100%)"}}>
              {"\n"}
              <div className="flex items-center gap-3 border-b-2 border-[#2a1030] bg-[#120717] px-4 py-2.5" data-kid="1-7-1-1-1-1" data-name="ui header">
                {"\n"}
                <span className="h-2.5 w-2.5 bg-[var(--pv-magenta)]" data-kid="1-7-1-1-1-1-1" data-name="ui status indicator">
                  {"\n"}
                </span>
                {"\n"}
                <span className="pv-hud text-[8px] tracking-widest text-[var(--pv-magenta-lit)]" data-kid="1-7-1-1-1-1-2" data-name="ui project title">
                  {"\n                            PIXELVERSE STUDIO · TIMELINE\n                        "}
                </span>
                {"\n"}
                <span className="pv-hud ml-auto text-[8px] text-[#6d5a75]" data-kid="1-7-1-1-1-1-3" data-name="ui setting status">
                  {"\n                            ONION SKIN: ON\n                        "}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <div className="grid grid-cols-[150px_1fr]" data-kid="1-7-1-1-1-2" data-name="ui content area">
                {"\n"}
                <div className="border-r-2 border-[#2a1030]" data-kid="1-7-1-1-1-2-1" data-name="layers sidebar">
                  {"\n"}
                  <div className="pv-hud px-3 py-3 text-[8px] text-[#6d5a75]" data-kid="1-7-1-1-1-2-1-1" data-name="layers header">
                    {"\n                                LAYERS\n                            "}
                  </div>
                  {"\n"}
                  <div className="pv-hud space-y-px text-[8px]" data-kid="1-7-1-1-1-2-1-2" data-name="layer list">
                    {"\n"}
                    <div className="flex items-center gap-2 bg-[#1a0a20] px-3 py-2.5 text-[var(--pv-magenta-lit)]" data-kid="1-7-1-1-1-2-1-2-1" data-name="layer hero active">
                      {"\n"}
                      <i className="ti ti-eye text-[11px]" data-kid="1-7-1-1-1-2-1-2-1-1" data-name="eye icon">
                        {"\n"}
                      </i>
                      {"\n                                    HERO_IDLE\n                                "}
                    </div>
                    {"\n"}
                    <div className="flex items-center gap-2 px-3 py-2.5 text-[#6d5a75]" data-kid="1-7-1-1-1-2-1-2-2" data-name="layer cape item">
                      {"\n"}
                      <i className="ti ti-eye text-[11px]" data-kid="1-7-1-1-1-2-1-2-2-1" data-name="eye icon">
                        {"\n"}
                      </i>
                      {"\n                                    CAPE_FLAP\n                                "}
                    </div>
                    {"\n"}
                    <div className="flex items-center gap-2 px-3 py-2.5 text-[#6d5a75]" data-kid="1-7-1-1-1-2-1-2-3" data-name="layer fx item">
                      {"\n"}
                      <i className="ti ti-eye text-[11px]" data-kid="1-7-1-1-1-2-1-2-3-1" data-name="eye icon">
                        {"\n"}
                      </i>
                      {"\n                                    FX_DUST\n                                "}
                    </div>
                    {"\n"}
                    <div className="flex items-center gap-2 px-3 py-2.5 text-[#6d5a75]" data-kid="1-7-1-1-1-2-1-2-4" data-name="layer bg item">
                      {"\n"}
                      <i className="ti ti-eye text-[11px]" data-kid="1-7-1-1-1-2-1-2-4-1" data-name="eye icon">
                        {"\n"}
                      </i>
                      {"\n                                    BG_PLATE\n                                "}
                    </div>
                    {"\n"}
                  </div>
                  {"\n"}
                </div>
                {"\n"}
                <div className="relative" data-kid="1-7-1-1-1-2-2" data-name="timeline area">
                  {"\n"}
                  <div className="flex h-9 items-end border-b-2 border-[#2a1030] bg-[#100615]" data-dynamic="true" data-kid="1-7-1-1-1-2-2-1" data-name="timeline ruler" data-reason="ruler divisions injected by script" id="ruler">
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="relative" data-dynamic="true" data-kid="1-7-1-1-1-2-2-2" data-name="timeline tracks" data-reason="timeline tracks injected by script" id="tracks">
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="absolute left-[22%] top-0 h-full w-0.5 bg-[var(--pv-magenta-lit)]" data-kid="1-7-1-1-1-2-2-3" data-name="timeline playhead">
                    {"\n"}
                    <span className="absolute -left-1.5 top-0 h-3 w-3.5 bg-[var(--pv-magenta-lit)]" data-kid="1-7-1-1-1-2-2-3-1" data-name="playhead handle">
                      {"\n"}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                  <div className="absolute bottom-4 left-6 flex items-end gap-6 opacity-90" data-kid="1-7-1-1-1-2-2-4" data-name="ghost layer container">
                    {"\n"}
                    <span className="opacity-25" data-dynamic="true" data-kid="1-7-1-1-1-2-2-4-1" data-name="ghost layer 1" data-reason="rendered by script" id="ghost1">
                      {"\n"}
                    </span>
                    {"\n"}
                    <span className="opacity-50" data-dynamic="true" data-kid="1-7-1-1-1-2-2-4-2" data-name="ghost layer 2" data-reason="rendered by script" id="ghost2">
                      {"\n"}
                    </span>
                    {"\n"}
                    <span data-dynamic="true" data-kid="1-7-1-1-1-2-2-4-3" data-name="ghost layer 3" data-reason="rendered by script" id="ghost3">
                      {"\n"}
                    </span>
                    {"\n"}
                  </div>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 top-0 h-[62%] border-b-0" data-kid="1-7-2" data-name="upper terrain layer" id="crackTop" style={{"background": "linear-gradient(180deg,var(--pv-sky) 0%,var(--pv-sky-2) 100%)", "clipPath": "polygon(0 0,100% 0,100% 74%,92% 82%,86% 70%,78% 86%,70% 72%,62% 90%,54% 76%,46% 92%,38% 74%,30% 88%,22% 72%,14% 84%,6% 70%,0 80%)"}}>
          {"\n"}
        </div>
        {"\n"}
        <div className="absolute inset-x-0 bottom-0 h-[46%]" data-kid="1-7-3" data-name="lower terrain layer" id="crackBottom" style={{"background": "linear-gradient(0deg,#20180f 0%,var(--pv-stone-dk) 100%)", "clipPath": "polygon(0 30%,7% 20%,15% 34%,23% 18%,31% 32%,39% 16%,47% 30%,55% 14%,63% 30%,71% 18%,79% 32%,87% 20%,95% 34%,100% 24%,100% 100%,0 100%)"}}>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="absolute inset-x-0 top-[8%] z-20" data-kid="1-7-4" data-name="studio copy container" id="studioCopy">
          {"\n"}
          <div className="mx-auto max-w-[1360px] px-6" data-kid="1-7-4-1" data-name="studio copy content">
            {"\n"}
            <div className="max-w-[800px]" data-kid="1-7-4-1-1" data-name="studio headline container">
              {"\n"}
              <span className="pv-hud text-[10px] tracking-[0.2em] text-[var(--pv-magenta-lit)]" data-kid="1-7-4-1-1-1" data-name="studio subheadline">
                {"\n                        // SOMETHING BENEATH THE WORLD\n                    "}
              </span>
              {"\n"}
              <h2 className="pv-h mt-5 text-[52px] font-bold leading-[0.98]" data-kid="1-7-4-1-1-2" data-name="studio headline" style={{"textShadow": "5px 5px 0 #0d1017"}}>
                {"\n                        Bring Your Pixels to Life.\n                    "}
              </h2>
              {"\n"}
              <p className="mt-5 max-w-[420px] text-[17px] leading-relaxed text-[#b9a7bf]" data-kid="1-7-4-1-1-3" data-name="studio description">
                {"\n                        A professional animation workspace designed for pixel artists.\n                    "}
              </p>
              {"\n"}
              <div className="mt-9 flex flex-wrap items-center gap-5" data-kid="1-7-4-1-1-4" data-name="studio buttons container">
                {"\n"}
                <a className="btn pv-hud bg-[var(--pv-magenta)] px-6 py-4 text-[10px] tracking-widest text-[#fff]" data-kid="1-7-4-1-1-4-1" data-name="studio cta button" href="blank.html?view=studio">
                  {"\n                            EXPLORE PIXELVERSE STUDIO\n                        "}
                </a>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className="relative overflow-hidden bg-[var(--pv-void)] py-28" data-kid="1-8" data-name="cta section" id="cta">
        {"\n"}
        <div className="pointer-events-none absolute inset-0 opacity-[0.35]" data-kid="1-8-1" data-name="cta background effect" style={{"background": "radial-gradient(circle at 50% 55%,rgba(232,141,48,.28),transparent 55%)"}}>
          {"\n"}
        </div>
        {"\n"}
        <div className="relative mx-auto flex max-w-[1360px] flex-col items-center px-6" data-kid="1-8-2" data-name="cta content container">
          {"\n"}
          {"\n"}
          <div className="relative" data-kid="1-8-2-1" data-name="portal visual container">
            {"\n"}
            <div className="relative h-[300px] w-[220px] border-2 border-[var(--pv-ink)] bg-[#0b0b12]" data-kid="1-8-2-1-1" data-name="portal frame" style={{"clipPath": "polygon(0 22%,10% 22%,10% 12%,25% 12%,25% 5%,75% 5%,75% 12%,90% 12%,90% 22%,100% 22%,100% 100%,0 100%)"}}>
              {"\n"}
              <div className="absolute inset-[18px] overflow-hidden border-2 border-[var(--pv-ink)]" data-kid="1-8-2-1-1-1" data-name="portal border" style={{"clipPath": "polygon(0 20%,12% 20%,12% 10%,28% 10%,28% 3%,72% 3%,72% 10%,88% 10%,88% 20%,100% 20%,100% 100%,0 100%)"}}>
                {"\n"}
                <div className="shimmer h-[calc(100%+64px)] w-full" data-kid="1-8-2-1-1-1-1" data-name="portal shimmer" style={{"background": "repeating-linear-gradient(0deg,#f7b45e 0 8px,#e88d30 8px 16px,#b85f1c 16px 24px,#e88d30 24px 32px)"}}>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <span className="absolute -left-8 bottom-0 h-4 w-4 bg-[var(--pv-sun)] flick" data-kid="1-8-2-1-2" data-name="portal flame left">
              {"\n"}
            </span>
            {"\n"}
            <span className="absolute -right-8 bottom-6 h-3 w-3 bg-[var(--pv-sun-lit)] flick" data-kid="1-8-2-1-3" data-name="portal flame right">
              {"\n"}
            </span>
            {"\n"}
            <span className="bob absolute -left-24 bottom-0" data-dynamic="true" data-kid="1-8-2-1-4" data-name="cta character sprite" data-reason="rendered by script at load" id="ctaChar">
              {"\n"}
            </span>
            {"\n"}
          </div>
          {"\n"}
          <h2 className="pv-h mt-14 text-center text-[62px] font-bold leading-none" data-kid="1-8-2-2" data-name="cta headline text" style={{"textShadow": "6px 6px 0 #0d1017"}}>
            {"\n                Your world is waiting.\n            "}
          </h2>
          {"\n"}
          <p className="mt-6 text-[18px] text-[var(--pv-muted)]" data-kid="1-8-2-3" data-name="cta subheadline text">
            {"\n                Start creating your first pixel.\n            "}
          </p>
          {"\n"}
          <a className="btn pv-hud mt-10 bg-[var(--pv-sun)] px-10 py-5 text-[13px] tracking-[0.15em] text-[var(--pv-ink)]" data-kid="1-8-2-4" data-name="cta enter button" href="blank.html">
            {"\n                ENTER PIXELVERSE\n            "}
          </a>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <footer className="relative bg-[var(--pv-stone-dk)] pt-24" data-kid="1-9" data-name="footer area">
        {"\n"}
        <div className="absolute -top-px left-0 h-16 w-full" data-dynamic="true" data-kid="1-9-1" data-name="footer terrain path" data-reason="path generated by script" id="footTerrain" style={{"transform": "translateY(-100%)"}}>
          {"\n"}
        </div>
        {"\n"}
        <div className="mx-auto max-w-[1360px] px-6 pb-8" data-kid="1-9-2" data-name="footer content wrapper">
          {"\n"}
          <div className="grid gap-10 border-b-2 border-[var(--pv-ink)] pb-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]" data-kid="1-9-2-1" data-name="footer grid">
            {"\n"}
            <div data-kid="1-9-2-1-1" data-name="footer brand column">
              {"\n"}
              <div className="flex items-center gap-3" data-kid="1-9-2-1-1-1" data-name="footer logo container">
                {"\n"}
                <span data-dynamic="true" data-kid="1-9-2-1-1-1-1" data-name="footer sprite" data-reason="rendered by script at load" id="footSprite">
                  {"\n"}
                </span>
                {"\n"}
                <span className="pv-hud text-[12px] tracking-[0.14em]" data-kid="1-9-2-1-1-1-2" data-name="footer brand text">
                  {"\n                            PIXELVERSE\n                        "}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <p className="mt-4 max-w-[280px] text-[15px] leading-relaxed text-[var(--pv-muted)]" data-kid="1-9-2-1-1-2" data-name="footer description">
                {"\n                        A pixel-art creation platform for people who build worlds one square at a time.\n                    "}
              </p>
              {"\n"}
              <div className="mt-6 flex gap-2" data-dynamic="true" data-kid="1-9-2-1-1-3" data-name="social links container" data-reason="social icons injected by script" id="social">
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div data-kid="1-9-2-1-2" data-name="footer tools list">
              {"\n"}
              <p className="pv-hud mb-4 text-[9px] tracking-widest text-[var(--pv-sun-lit)]" data-kid="1-9-2-1-2-1" data-name="tools label">
                {"\n                        TOOLS\n                    "}
              </p>
              {"\n"}
              <ul className="space-y-2.5 text-[15px] text-[var(--pv-muted)]" data-kid="1-9-2-1-2-2" data-name="tools links">
                {"\n"}
                <li data-kid="1-9-2-1-2-2-1" data-name="canvas link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-2-2-1-1" data-name="canvas link" href="blank.html">
                    {"\n                                Canvas\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-2-2-2" data-name="reference link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-2-2-2-1" data-name="reference link" href="image.html">
                    {"\n                                Reference\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-2-2-3" data-name="studio link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-2-2-3-1" data-name="studio link" href="blank.html?view=studio">
                    {"\n                                Studio (Pro)\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
              </ul>
              {"\n"}
            </div>
            {"\n"}
            <div data-kid="1-9-2-1-3" data-name="footer world list">
              {"\n"}
              <p className="pv-hud mb-4 text-[9px] tracking-widest text-[var(--pv-sun-lit)]" data-kid="1-9-2-1-3-1" data-name="world label">
                {"\n                        WORLD\n                    "}
              </p>
              {"\n"}
              <ul className="space-y-2.5 text-[15px] text-[var(--pv-muted)]" data-kid="1-9-2-1-3-2" data-name="world links">
                {"\n"}
                <li data-kid="1-9-2-1-3-2-1" data-name="showcase link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-3-2-1-1" data-name="gallery link" href="gallery.html">
                    {"\n                                Gallery\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-3-2-2" data-name="town square link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-3-2-2-1" data-name="town square link" href="town-square.html">
                    {"\n                                Town Square\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-3-2-3" data-name="quest log link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-3-2-3-1" data-name="challenges link" href="challenges.html">
                    {"\n                                Challenges\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
              </ul>
              {"\n"}
            </div>
            {"\n"}
            <div data-kid="1-9-2-1-4" data-name="footer support list">
              {"\n"}
              <p className="pv-hud mb-4 text-[9px] tracking-widest text-[var(--pv-sun-lit)]" data-kid="1-9-2-1-4-1" data-name="support label">
                {"\n                        SUPPORT\n                    "}
              </p>
              {"\n"}
              <ul className="space-y-2.5 text-[15px] text-[var(--pv-muted)]" data-kid="1-9-2-1-4-2" data-name="support links">
                {"\n"}
                <li data-kid="1-9-2-1-4-2-1" data-name="guides link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-4-2-1-1" data-name="guides link" href="guides.html">
                    {"\n                                Guides\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-4-2-2" data-name="changelog link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-4-2-2-1" data-name="changelog link" href="changelog.html">
                    {"\n                                Changelog\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
                <li data-kid="1-9-2-1-4-2-3" data-name="contact link item">
                  {"\n"}
                  <a className="hover:text-[var(--pv-text)]" data-kid="1-9-2-1-4-2-3-1" data-name="contact link" href="contact.html">
                    {"\n                                Contact\n                            "}
                  </a>
                  {"\n"}
                </li>
                {"\n"}
              </ul>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-6" data-kid="1-9-2-2" data-name="footer metadata row">
            {"\n"}
            <p className="pv-hud text-[8px] tracking-widest text-[var(--pv-muted)]" data-kid="1-9-2-2-1" data-name="copyright notice">
              {"\n                    © 2025 PIXELVERSE. ALL PIXELS RESERVED.\n                "}
            </p>
            {"\n"}
            <div className="flex items-center gap-2 border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] px-3 py-2" data-kid="1-9-2-2-2" data-name="version indicator widget">
              {"\n"}
              <span className="h-2 w-2 bg-[var(--pv-sun)] blink" data-kid="1-9-2-2-2-1" data-name="version indicator dot">
                {"\n"}
              </span>
              {"\n"}
              <span className="pv-hud text-[8px] text-[var(--pv-muted)]" data-kid="1-9-2-2-2-2" data-name="version and render count text">
                {"\n                        PIXELVERSE · LIVE\n                    "}
              </span>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </footer>
      {"\n"}
    </div>
    {"\n"}
    {"\n"}
    {"\n"}
    {"\n"}
    {"\n"}
    <LandingDecorations />
    {"\n"}
    {"\n"}
  </>;
}
