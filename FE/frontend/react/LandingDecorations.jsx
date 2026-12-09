import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const PAL = { k:'#0d1017', h:'#6b3f22', s:'#f2c79a', e:'#0d1017', c:'#e88d30', l:'#f7b45e', p:'#283a42', b:'#1c282e', g:'#4a6b46', w:'#eef1f5', m:'#d92bb4', n:'#ff6fdc', d:'#3a2a1e', y:'#f0d264', t:'#31454e' };
const CHAR = ['....kkkk....','...khhhhk...','...khsshk...','...kseesk...','...ksssk....','..kcccck....','.ksccccsk...','.ksccccsk...','..kcccck....','..kppppk....','..kppppk....','..kpp..ppk..','..kpp..ppk..','..kbb..bbk..','..kkk..kkk..'];
const CHAR2 = ['............',...CHAR.slice(0,14)];
const COIN = ['..kkkk..','.kyyyyk.','kylllyk.','kyllwyk.','kyllwyk.','kylllyk.','.kyyyyk.','..kkkk..'];
const GEM = ['..knnk..','.knmmnk.','knmmmmnk','kmmmmmmk','.kmmmmk.','..kmmk..','...kk...','........'];
const LANT = ['..kkk...','.kbbbk..','kblllbk.','kblylbk.','kblylbk.','kblllbk.','.kbbbk..','..kkk...'];
const SHIP = ['......kk......','.....kwwk.....','....kwllwk....','...kwlmmlwk...','..kwllmmllwk..','.kwwllmmllwwk.','kwwlwwmmwwlwwk','kkwwlwwwwlwwkk','..kkwwllwwkk..','....kkllkk....','.....kllk.....','......kk......'];
const HOUSE = ['.......kk.......','......kddk......','.....kdddk......','....kddddddk....','...kdddddddddk..','..kddddddddddddk','..ktttttttttttk.','..ktylytttylytk.','..ktylytttylytk.','..kttttttdttttk.','..kttttttdttttk.','..kgggggggggggk.','..kkkkkkkkkkkkk.','................'];
const CLOUD = ['....kkkkk.....','..kkwwwwwkk...','.kwwwwwwwwwk..','kwwwwwwwwwwwk.','.kkkkkkkkkkkk.'];
const HEART = ['................','...kkk....kkk...','..kmmmk..kmmmk..','.kmnnnmkkmnnnmk.','.kmnnnnmmnnnnmk.','.kmnnnnnnnnnnmk.','..kmnnnnnnnnmk..','...kmnnnnnnmk...','....kmnnnnmk....','.....kmnnmk.....','......kmmk......','.......kk.......','................','....k...........','................'];
const IDS = ['logoSprite','footSprite','heroChar','ctaChar','heroLantern','sprCoin','ghost1','ghost2','ghost3','stars','clouds','motes','treeline','miniCanvas','refFine','refCoarse','filmstrip','hotbar','strip','wall','ruler','tracks','footTerrain','social'];

function Sprite({ rows, px = 4, className = 'pix', style, width, height, preserveAspectRatio }) {
  return <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} width={width ?? rows[0].length * px} height={height ?? rows.length * px}
    preserveAspectRatio={preserveAspectRatio} className={className} style={style}>
    {rows.flatMap((row, y) => [...row].map((color, x) => PAL[color]
      ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PAL[color]} /> : null))}
  </svg>;
}
function sceneRows(w,h,coarse) {
  return Array.from({ length:h }, (_,y) => Array.from({ length:w }, (_,x) => {
    const hill = Math.round(h*.62 + Math.sin(x/(coarse?2.2:6))*h*.08 + Math.sin(x/(coarse?4:11))*h*.12);
    if (y > hill+2) return 'g';
    if (y > hill) return 't';
    const sun = Math.hypot((x-w*.72)/w,(y-h*.28)/h);
    return sun < .13 ? 'l' : y < h*.35 ? 'p' : 'b';
  }).join(''));
}
function random(seed = 7) { let value=seed; return () => (value=(value*1103515245+12345)&0x7fffffff)/0x7fffffff; }
const rand = random();
const stars = Array.from({ length:22 }, (_,i) => {
  const size=rand()<.3?3:2;
  return { left:`${(rand()*100).toFixed(2)}%`,top:`${(rand()*52).toFixed(2)}%`,width:size,height:size,animationDelay:`${(rand()*2.4).toFixed(2)}s` };
});
const motes = Array.from({ length:10 }, () => ({ left:`${(5+rand()*90).toFixed(1)}%`,bottom:`${(rand()*60).toFixed(0)}px`,width:rand()<.5?3:4,height:rand()<.5?3:4,background:rand()<.5?'#f7b45e':'#eef1f5',animationDelay:`-${(rand()*6).toFixed(1)}s` }));
const pines = []; for(let x=0;x<340;){const s=1+Math.floor(rand()*2.2),h=14+s*4;pines.push({x,s,h});x+=5+rand()*8}
const terrain=[]; for(let x=0;x<320;){terrain.push([x,4+Math.floor(rand()*9)]);x+=6+Math.floor(rand()*10)}
const terrainPath=`M0 20 ${terrain.map(([x,h],i)=>`L${x} ${20-h} L${i+1<terrain.length?terrain[i+1][0]:320} ${20-h}`).join(' ')} L320 20 Z`;
const wallNames=['pixel_otter','bytebard','moss_knight','sunnybit','oreo.px','lowres_lily','vector_hare','tinyforge','glitchgoat','cobaltcub','dither_dan','emberfox','nokia_nel','quartzqueen','runeroot','sprite_sam','umberowl','vividvole','wispwren','zenzebra','8bitbee','crayoncrow','pxl_pilot','mossmimic'];
const wallColors=['#e88d30','#4a6b46','#d92bb4','#f7b45e','#31454e','#eef1f5'];
const wall = wallNames.map((name,i)=>{
  const body=wallColors[i%wallColors.length],trim=wallColors[(i*3+2)%wallColors.length];
  const grid=Array.from({length:8},(_,y)=>{const half=Array.from({length:4},(_,x)=>y>0&&y<7&&!(x===0&&(y<2||y>5))&&rand()<.62?(rand()<.28?trim:body):null);return [...half,...half.slice().reverse()]});
  grid[2][2]='#0d1017';grid[2][5]='#0d1017';
  return {name,grid,accent:[3,11,18].includes(i),tall:i%5===0,likes:Math.floor(rand()*90)+10,token:rand()<.5?COIN:GEM};
});

function Filmstrip(){
  const [active,setActive]=useState(0);
  useEffect(()=>{const id=setInterval(()=>setActive(i=>(i+1)%4),320);return()=>clearInterval(id)},[]);
  return [CHAR,CHAR2,CHAR,CHAR2].map((rows,i)=><div key={i} className="fframe relative border-2 bg-[#150a1b] p-2" data-i={i}
    style={{borderColor:active===i?'#ff6fdc':'#2a1030',background:active===i?'#26112e':'#150a1b'}}>
    <Sprite rows={rows} px={4}/><span className="pv-hud absolute bottom-0.5 right-1 text-[7px] text-[#6d5a75]">{i+1}</span>
  </div>);
}
function WallSprite({grid}){return <svg viewBox="0 0 8 8" className="pix h-full w-full">{grid.flatMap((row,y)=>row.map((color,x)=>color?<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color}/>:null))}</svg>}

export default function LandingDecorations(){
  const [targets,setTargets]=useState(null);
  useLayoutEffect(()=>setTargets(Object.fromEntries(IDS.map(id=>[id,document.getElementById(id)]))),[]);
  if(!targets)return null;
  const into=(id,children)=>targets[id]?createPortal(children,targets[id],id):null;
  const slotData=[['CREATE',COIN,'Open a blank canvas and place your first pixels.'],['EDIT',GEM,'Refine shapes, shading and palettes pixel by pixel.'],['ANIMATE',SHIP,'Chain frames together until the sprite moves.'],['SHARE',HOUSE,'Publish your work into the PixelVerse square.']];
  const artData=[
    {rows:sceneRows(40,26,false),px:6,cap:'dusk at ridge camp',by:'moss_knight'},
    {rows:SHIP,px:11,cap:'built this ship in 2h',by:'vector_hare'},
    {rows:HOUSE,px:11,cap:'my little pixel bakery',by:'sunnybit'},
    {rows:CHAR,px:12,cap:'idle cycle, take 14',by:'frame_by_frame'},
    {rows:GEM,px:18,cap:'loot drop study',by:'oreo.px'},
    {rows:sceneRows(34,22,true),px:8,cap:'coarse ref test',by:'lowres_lily'},
  ];
  return <>
    {into('logoSprite',<Sprite rows={GEM} px={3}/>)}{into('footSprite',<Sprite rows={GEM} px={3}/>)}
    {into('heroChar',<Sprite rows={CHAR} px={6}/>)}{into('ctaChar',<Sprite rows={CHAR} px={5}/>)}
    {into('heroLantern',<Sprite rows={LANT} px={5}/>)}{into('sprCoin',<Sprite rows={COIN} px={5}/>)}
    {['ghost1','ghost2','ghost3'].map((id,i)=>into(id,<Sprite rows={i%2?CHAR2:CHAR} px={3}/>))}
    {into('stars',stars.map((style,i)=><span key={i} className="star absolute bg-white" style={style}/>))}
    {into('clouds',[0,1,2].map(i=><div key={i} className={`absolute opacity-${[70,50,85][i]}`}
      style={{top:i*46,animation:`pv-drift ${[70,95,120][i]}s steps(60,end) infinite`,animationDelay:`-${i*22}s`}}><Sprite rows={CLOUD} px={[6,4,5][i]}/></div>))}
    {into('motes',motes.map((style,i)=><span key={i} className="mote absolute" style={style}/>))}
    {into('treeline',<svg viewBox="0 0 340 60" preserveAspectRatio="none" className="pix h-[220px] w-full"><rect x="0" y="56" width="340" height="4" fill="#20301f"/>{pines.map(({x,s,h},i)=><g key={i}><path fill="#2e4531" d={`M${x+3*s} 60L${x+3*s} ${60-h}L${x+6*s} 60z`}/><rect fill="#20301f" x={x+2.6*s} y="57" width={.9*s} height="3"/></g>)}</svg>)}
    {into('miniCanvas',<Sprite rows={HEART} px={9} style={{position:'relative'}}/>)}
    {into('refFine',<div style={{width:'100%',height:'100%'}}><Sprite rows={sceneRows(56,28,false)} width="100%" height="100%" preserveAspectRatio="none"/></div>)}
    {into('refCoarse',<div style={{width:'100%',height:'100%'}}><Sprite rows={sceneRows(18,9,true)} width="100%" height="100%" preserveAspectRatio="none"/></div>)}
    {into('filmstrip',<Filmstrip/>)}
    {into('hotbar',slotData.map(([name,rows,description],i)=><div key={name} className="slot relative border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] p-5 shadow-[6px_6px_0_var(--pv-ink)]" style={{boxShadow:'inset 0 0 0 2px #35434b, 6px 6px 0 var(--pv-ink)'}}>
      <div className="slotFill pointer-events-none absolute inset-x-0 bottom-0 bg-[var(--pv-sun)]/18" style={{height:'0%'}}/>
      <div className="relative"><div className="flex items-center justify-between"><span className="pv-hud text-[8px] text-[var(--pv-muted)]">SLOT {i+1}</span><span className="pv-hud slotBadge text-[8px] text-[var(--pv-muted)]">·</span></div>
        <div className="mt-4 grid h-[68px] place-items-center"><Sprite rows={rows} px={rows===HOUSE||rows===SHIP?4:7}/></div><h3 className="pv-h mt-4 text-[22px] font-bold">{name}</h3><p className="mt-2 text-[14px] leading-relaxed text-[var(--pv-muted)]">{description}</p></div>
    </div>))}
    {into('strip',artData.flatMap((art,i)=>[<figure key={i} className="shrink-0 bg-[#e8e4dc] p-3 pb-14 border-2 border-[var(--pv-ink)] shadow-[8px_8px_0_var(--pv-ink)]" style={{transform:`rotate(${[-3,2,-1.5,3,-2.5,1.5][i]}deg)`}}>
      <div className="relative border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] grid place-items-center" style={{width:270,height:250}}><Sprite rows={art.rows} px={art.px}/></div>
      <figcaption className="mt-3 w-[270px]"><p className="pv-h text-[17px] italic text-[#20242c]">"{art.cap}"</p><span className="mt-2 inline-flex items-center gap-2 border-2 border-[var(--pv-ink)] bg-[#d6d1c6] px-2 py-1"><Sprite rows={GEM} px={2}/><span className="pv-hud text-[7px] text-[#20242c]">{art.by}</span></span></figcaption>
    </figure>,i===2?<div key="showcase-copy" className="shrink-0 px-6" style={{width:520}}><p className="pv-h text-[54px] font-bold leading-[1.02] text-[var(--pv-text)]" style={{textShadow:'5px 5px 0 #0d1017'}}>Your canvas.<br/>Your pixels.<br/>Your world.</p><a className="btn pv-hud mt-6 inline-block bg-[var(--pv-sun)] px-5 py-3 text-[11px] tracking-widest text-[var(--pv-ink)]" href="gallery.html">GALLERY</a></div>:null].filter(Boolean)))}
    {into('wall',wall.map(({name,grid,accent,tall,likes,token},i)=><div key={name} className={`cmc break-inside-avoid border-2 border-[var(--pv-ink)] ${accent?'bg-[var(--pv-sun)]':'bg-[var(--pv-stone)]'} p-2.5 shadow-[4px_4px_0_var(--pv-ink)]`}>
      <div className="flex items-center gap-2"><span className="shrink-0"><Sprite rows={token} px={2}/></span><span className={`pv-hud truncate text-[7px] ${accent?'text-[var(--pv-ink)]':'text-[var(--pv-text)]'}`}>{name}</span></div>
      <div className="mt-2 aspect-square border-2 border-[var(--pv-ink)] bg-[var(--pv-sky)] p-1.5"><WallSprite grid={grid}/></div>
      {tall&&<p className={`pv-hud mt-2 text-[7px] ${accent?'text-[var(--pv-ink)]':'text-[var(--pv-muted)]'}`}>{likes} LIKES</p>}
    </div>))}
    {into('ruler',Array.from({length:32},(_,i)=><div key={i} className="flex-1 border-l border-[#2a1030]" style={{height:i%4===0?'100%':'45%'}}>{i%4===0&&<span className="pv-hud ml-1 text-[6px] text-[#6d5a75]">{i}</span>}</div>))}
    {into('tracks',[[1,5,9,13,21],[2,8,16],[4,12,20,28],[0,16]].map((row,i)=><div key={i} className={`relative h-[42px] border-b border-[#1c0f22] ${i===0?'bg-[#160a1c]':''}`}>{row.map(frame=><span key={frame} className="absolute top-1/2 h-3 w-3 -translate-y-1/2 -translate-x-1/2" style={{background:i===0?'#ff6fdc':'#7c3d7a',left:`${(frame/32*100).toFixed(2)}%`,clipPath:'polygon(50% 0,100% 50%,50% 100%,0 50%)'}}/>)}</div>))}
    {into('footTerrain',<svg viewBox="0 0 320 20" preserveAspectRatio="none" className="pix h-full w-full"><path fill="var(--pv-stone-dk)" d={terrainPath}/></svg>)}
    {into('social',['ti-brand-x','ti-brand-discord','ti-brand-github','ti-brand-instagram'].map(icon=><a key={icon} href="#" className="grid h-10 w-10 place-items-center border-2 border-[var(--pv-ink)] bg-[var(--pv-stone)] text-[18px] text-[var(--pv-text)] shadow-[3px_3px_0_var(--pv-ink)] hover:bg-[var(--pv-sun)] hover:text-[var(--pv-ink)]"><i className={`ti ${icon}`}/></a>))}
  </>;
}
