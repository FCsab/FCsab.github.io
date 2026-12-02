// Small window wrapper shared by each built-in app module.
window.XPApp = (id, title, icon, render, width = 620, height = 420) => XP.register(id, { open: (...args) => {
    const winId = `program-${id}`;
    if (openWindows.has(winId)) { focusWindow(winId); return; }
    const content = document.createElement('div'); content.className = `app app-${id}`;
    render(content, ...args);
    openWindow({ id: winId, title, icon: XP.icons[icon] || XP.icons.exe, content, width, height, onClose: () => content.cleanup?.() });
} });
