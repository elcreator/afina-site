const paths={
 arrow:'M4 12h16m-6-6 6 6-6 6',
 out:'M6 18 18 6M7 6h11v11',
 down:'m6 9 6 6 6-6',
 menu:'M3 6h18M3 12h18M3 18h18',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
 light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 dark:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
 system:'M2 4h20v13H2zM12 17v4M7 21h10',
 play:'M8 5v14l11-7z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
 copy:'M9 9h12v12H9zM15 5V3H3v12h2',
 plus:'M4 12h16M12 4v16',
 cart:'M3 7h18l1 14H2L3 7ZM8 10V6a4 4 0 0 1 8 0v4',
 receipt:'M4 22V2l3 2 2-2 3 2 3-2 2 2 3-2v20l-3-2-2 2-3-2-3 2-2-2zM8 9h8m-8 5h5',
 document:'M5 2h10l5 5v15H5zM14 2v6h6M9 12h7m-7 5h5',
 gift:'M3 12v10h18V12M2 8h20v4H2zM12 8v14M12 8C1 8 4 0 8 2q2 1 4 6c11 0 8-8 4-6q-2 1-4 6',
 lock:'M4 10h16v12H4zM7 10V7a5 5 0 0 1 10 0v3M12 15v2',
 cycle:'M3 11a9 9 0 0 1 16-5l2 2m0-6v6h-6M21 13a9 9 0 0 1-16 5l-2-2m0 6v-6h6',
 cup:'M5 7l2 15h10l2-15M3 7h18L18 2H6zM6 12h12m-11 5h10',
 coffee:'M3 7h15v7q0 6-6 6H9q-6 0-6-6zM18 8q9 3 0 7M7 2v1m5-1v1',
 video:'M2 5h13v14H2zM15 10l7-4v12l-7-4z',
 users:'M14 7A4 4 0 1 1 6 7a4 4 0 0 1 8 0M2 21q0-7 8-7t8 7M18 4q6 4 0 7m1 4q4 1 4 6'
}
export function icon(name,size=20){
 const shape=name==='github'?'<path fill="currentColor" stroke="none" d="M12 .5a11.8 11.8 0 0 0-3.7 23c.6.1.8-.2.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.2-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0C17.5 4.7 18.5 5 18.5 5c.7 1.7.3 2.9.2 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.4c0 .4.2.7.8.6A11.8 11.8 0 0 0 12 .5Z"/>':'<path d="'+paths[name]+'"/>'
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`
}
const colors={cart:'#216cf1',cycle:'#009e80',gift:'#e84272',receipt:'#f38216',document:'#087da8',lock:'#9439ce',cup:'#b97500',coffee:'#c9394f'}
export function badge(name,asset=path=>'/'+path){
 const custom={
 stack:`<img src="${asset('mark.svg')}" width="38" height="38" alt="">`,
 stripe:'<b class="stripe">s</b>',
 dolibarr:'<b class="doli">D</b>',
 zoho:'<b class="zoho"><i>Z</i><i>O</i><i>H</i><i>O</i></b>'
 }
 return custom[name]??`<span class="glyph" style="color:${colors[name]||'var(--blue)'}">${icon(name,29)}</span>`
}
export function board(t){
 const tiles=[
 [157,84,'stripe','aFinaStripe','Stripe'],[431,83,'zoho','aZoho','Zoho Books'],
 [69,210,'cart','evo-shop-demo',t.shop[0]],[522,210,'receipt','aFinaFakturoid','Fakturoid'],
 [156,347,'cycle','aFinaSubscriptions',t.caps.recurring],[433,346,'gift','aVoucher',t.groups.commerce]
 ]
 const tracks=['M157 85v34l94 55','M431 83v36l-94 55','M69 210h132','M522 210H394','M156 347v-38l106-62','M433 346v-37l-106-62']
 return `<div class="board" role="group" aria-label="${t.graphic}">
 <svg viewBox="0 0 590 430" aria-hidden="true" width="100%" height="100%">
 <g fill="none" stroke="var(--trace)" stroke-width="1.25">
 <path stroke-dasharray="4 5" d="M12 154 218 35l77 44 77-44 206 119M12 269l206 119 77-44 77 44 206-119M295 18v395M22 116l532 307M568 116 36 423"/>
 <path d="M69 210v-56l88-50M431 104l91 52v54M69 210v59l87 50M433 319l89-50v-59"/>
 </g>
 ${tracks.map(path=>`<path fill="none" stroke="var(--wire)" stroke-width="2" d="${path}"/>`).join('')}
 ${[[201,145],[388,144],[151,210],[441,210],[195,286],[400,290]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#326aff" stroke="var(--bg)" stroke-width="2"/>`).join('')}
 </svg>
 ${tiles.map(([x,y,name,id,label])=>`<a class="tile" href="#${id}" style="left:${x/5.9}%;top:${y/4.3}%" aria-label="${label}"><span>${badge(name)}</span></a>`).join('')}
 <a class="hub" href="#aFina" aria-label="aFina"><i></i><i></i><i></i><strong>aFina</strong></a></div>`
}
