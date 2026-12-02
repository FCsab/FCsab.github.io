// calculator program.
XPApp('calculator','Calculator','calculator',host=>{
        const input=document.createElement('input'); input.className='calc-display'; input.value='0'; input.readOnly=true;
        const keys=['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','C'];
        const grid=document.createElement('div'); grid.className='calc-grid'; let expr='';
        keys.forEach(k=>{const b=document.createElement('button');b.textContent=k;b.onclick=()=>{if(k==='C'){expr='';input.value='0';return} if(k==='='){try{if(!/^[\d+*/.() -]+$/.test(expr))throw 0;const value=Function(`"use strict";return (${expr})`)();if(!Number.isFinite(value))throw 0;input.value=String(value);if(value===39){XPEggs.flash('ミク');XPEggs.summon('miku')}if(value===3939)XPEggs.summon('miku');if(value===401)XPEggs.summon('teto');expr=input.value}catch{input.value='Cannot divide by zero.';expr=''}return}expr+=k;input.value=expr};grid.append(b)});host.tabIndex=0;host.addEventListener('keydown',e=>{const k=e.key==='Enter'?'=':e.key==='Escape'||e.key==='Backspace'?'C':e.key;if(/^[0-9.+*/()-]$/.test(k)||['=','C'].includes(k)){e.preventDefault();[...grid.children].find(b=>b.textContent===k)?.click()}});host.append(input,grid);
    },260,360);
