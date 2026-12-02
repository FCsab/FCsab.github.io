// notepad program.
XPApp('notepad', 'Notepad', 'notepad', (host, initial) => {
        const ta = document.createElement('textarea'); ta.className = 'app-notepad'; ta.value = '';
        const bar = document.createElement('div'); bar.className = 'app-toolbar';
        const name = document.createElement('input'); name.value = 'Untitled.txt'; name.setAttribute('aria-label','File name');
        const status=document.createElement('div');status.className='notepad-status';const update=()=>{const p=ta.selectionStart,head=ta.value.slice(0,p).split('\n');status.textContent=`Ln ${head.length}, Col ${head.at(-1).length+1}`};
        const button = (label, fn) => { const b=document.createElement('button'); b.textContent=label; b.onclick=fn; bar.append(b); };
        button('New',()=>{ta.value=''; name.value='Untitled.txt';});
        const load=f=>{if(f){name.value=f;ta.value=XP.docs.read(f)||'';if(ta.value.startsWith('.LOG')){ta.value+=`\r\n${new Date().toLocaleString()}\r\n`;XP.docs.write(f,ta.value)}}};
        button('Open',async()=>load(await XP.fileDialog('open')));
        button('Save',()=>XP.docs.write(name.value || 'Untitled.txt',ta.value));
        button('Save As…',async()=>{const f=await XP.fileDialog('save',name.value); if(f){name.value=f;XP.docs.write(f,ta.value);}});
        const find=()=>{const q=prompt('Find text');if(q){const i=ta.value.toLowerCase().indexOf(q.toLowerCase(),ta.selectionEnd);const j=i<0?ta.value.toLowerCase().indexOf(q.toLowerCase()):i;if(j>=0){ta.focus();ta.setSelectionRange(j,j+q.length)}}};
        button('Find',find);
        ta.onkeydown=e=>{if(e.key==='F5'){e.preventDefault();const p=ta.selectionStart;ta.setRangeText(new Date().toLocaleString(),p,p,'end')}};
        ta.addEventListener('keyup',update);ta.addEventListener('click',update);
        const wrap=()=>{ta.wrap=ta.wrap==='off'?'soft':'off';ta.style.whiteSpace=ta.wrap==='off'?'pre':'pre-wrap'};
        const menus=XP.menuBar([{label:'File',items:[{label:'New',shortcut:'Ctrl+N',action:()=>{ta.value='';name.value='Untitled.txt'}},{label:'Open…',shortcut:'Ctrl+O',action:async()=>load(await XP.fileDialog('open'))},{label:'Save',shortcut:'Ctrl+S',action:()=>XP.docs.write(name.value,ta.value)},{label:'Save As…',action:async()=>{const f=await XP.fileDialog('save',name.value);if(f){name.value=f;XP.docs.write(f,ta.value)}}},{label:'Download as .txt',action:()=>XP.download(name.value,ta.value)}]},{label:'Edit',items:[{label:'Find…',shortcut:'Ctrl+F',action:find},{label:'Select All',shortcut:'Ctrl+A',action:()=>ta.select()}]},{label:'Format',items:[{label:'Word Wrap',action:wrap}]},{label:'View',items:[{label:'Status Bar',action:()=>status.hidden=!status.hidden}]}]);
        ta.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();XP.docs.write(name.value,ta.value)}if(e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();find()}});
        button('Download',()=>XP.download(name.value || 'Untitled.txt',ta.value)); host.append(menus,bar,name,ta,status); if(initial) load(initial);update();
    }, 700, 500);
