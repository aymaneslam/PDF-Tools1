/* أيقونات خطية بستايل موقع Digitriex */
const ICONS={
 img:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01', p2i:'M8 3h13v13H8zM16 16v5H3V8h5M8 13l4-4 9 7',
 mrg:'M6 3v5l6 6 6-6V3M12 14v7M9 18l3 3 3-3', spl:'M6 4a3 3 0 1 0 .01 0M6 14a3 3 0 1 0 .01 0M8.5 8.5 20 18M8.5 15.5 20 6',
 ext:'M6 3h9l4 4v14H6zM12 17v-7M9 13l3-3 3 3', del:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
 rot:'M20 11a8 8 0 1 0-2.3 6.7M20 4v7h-7', num:'M9 4 7 20M17 4l-2 16M4 9h16M3 15h16',
 cmp:'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6', scan:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10',
 home:'M3 11l9-8 9 8M5 10v11h14V10', docs:'M3 6h7l2 2h9v11H3z', about:'M12 3a9 9 0 1 0 .01 0M12 11v6M12 8h.01'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;
