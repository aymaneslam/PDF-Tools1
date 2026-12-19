/* أيقونات خطية بستايل موقع Digitriex */
const ICONS={
 img:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01', p2i:'M8 3h13v13H8zM16 16v5H3V8h5M8 13l4-4 9 7',
 mrg:'M6 3v5l6 6 6-6V3M12 14v7M9 18l3 3 3-3', spl:'M6 4a3 3 0 1 0 .01 0M6 14a3 3 0 1 0 .01 0M8.5 8.5 20 18M8.5 15.5 20 6',
 ext:'M6 3h9l4 4v14H6zM12 17v-7M9 13l3-3 3 3', del:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
 rot:'M20 11a8 8 0 1 0-2.3 6.7M20 4v7h-7', num:'M9 4 7 20M17 4l-2 16M4 9h16M3 15h16',
 cmp:'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6', scan:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10',
 home:'M3 11l9-8 9 8M5 10v11h14V10', docs:'M3 6h7l2 2h9v11H3z', about:'M12 3a9 9 0 1 0 .01 0M12 11v6M12 8h.01',
 tune:'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', file:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6', more:'M12 6h.01M12 12h.01M12 18h.01', cam:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10',
 view:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0', org:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
 wm:'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z', sign:'M3 17c3-8 6-10 7-8s-3 9-1 9 4-6 6-5-1 5 1 5 3-2 5-3M3 21h18',
  p2x:'M6 3h9l4 4v14H6zM8 11h8M8 15h8M12 9v10',
 p2w:'M6 3h9l4 4v14H6zM8.5 10l1.5 6 2-5 2 5 1.5-6',
 ocr:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8M12 8v9', lock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', unlock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8-1',
 sun:'M12 8a4 4 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5', moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;
