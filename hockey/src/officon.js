// 🦓 Our own referee and linesman, drawn small for the flat rink and the toolbar. Same uniform as the 3D ones
// (official3d.js): even stripes, black helmet with a clear half shield, orange armbands on the referee only.
//   bust  head and shoulders, about the size of a player's circle
//   full  the whole figure, standing on the spot where the official is placed
// Simplified from the big drawings: thicker lines, no crest, fewer folds, so they still read at 20 to 30 pixels.
const INK='#0b1220', BLK='#1a1f28', SK={ref:['#f0bf97','#5f87a5'],linesman:['#7a4e35','#2a1a12']};
export const OFF_BOX={bust:{r:3.9,tag:3.6},full:{r:0,tag:6.7,w:6.2,h:13}}; // in marker units (a player's circle has r 3)
const p=(d,f,w=0,s=INK)=>`<path d="${d}" fill="${f}"${w?` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`:''}/>`;
const mir=s=>s+`<g transform="scale(-1 1)">${s}</g>`;

function bust(ref){ const [skin,iris]=SK[ref?'ref':'linesman'], body='M-28.5 31V22C-28.5 12.500 -20 9.500 -9 6H9C20 9.500 28.500 12.500 28.500 22V31Z', dome='M-17.500 -7C-19 -24 -10 -31 0 -31C10 -31 19 -24 17.500 -7L16 4C15.500 7 11.500 7 11.500 4V-12H-11.500V4C-11.500 7 -15.500 7 -16 4Z';
  return p(body,'#fff',7,'#fff')+p(dome,'#fff',7,'#fff')+p(body,'#fff')
    +mir(p('M3.600 6H9.600V31H3.600Z',BLK)+p('M15.200 8.300C17.700 9.200 19.700 10 21.400 11.200V31H15.200Z',BLK)+(ref?p('M16.500 10.500L24 12C27.500 15 28.500 18.500 28.500 22V28.500H16.500Z','#f26a1b',1.8):''))+p(body,'none',2.6)
    +p('M-8 4H8V9C4 11.500 -4 11.500 -8 9Z',BLK)+p('M-11.500 -10V-3C-11.500 4 -6 9 0 9C6 9 11.500 4 11.500 -3V-10Z',skin,2)
    +mir(`<ellipse cx="5" cy="-5" rx="2.900" ry="2" fill="#fff"/><circle cx="4.800" cy="-5" r="1.700" fill="${iris}"/><circle cx="4.800" cy="-5" r="1" fill="${INK}"/>`+p('M2.200 -8.400L8 -8.600','none',1.500,'#231810'))
    +p('M-3.500 4.300H3.500','none',1.500,'#4a2618')
    +p(dome,BLK,2)+p('M-8 -26C-10 -22 -10.500 -18 -10.500 -14L-6 -14C-6 -19 -5.500 -23 -4 -27Z','#4b5666')
    +p('M-18 -11.500C-8 -13.500 8 -13.500 18 -11.500L18 -1C12 1 -12 1 -18 -1Z','rgba(205,230,247,.32)',1.300,'#8fa5ba')+p('M-19 -11.500C-8 -14 8 -14 19 -11.500','none',3.200); }

function full(ref,id){ const [skin]=SK[ref?'ref':'linesman'], c='ofi'+id, W=26;
  const leg='M698 1510C676 1600 668 1780 674 1880C692 2000 704 2150 714 2290L716 2396C750 2424 860 2432 895 2404L880 2280C892 2100 884 1900 899 1670L900 1510Z';
  const tor='M900 640L818 648C780 662 735 672 700 694C684 740 672 800 676 850C694 930 712 1000 716 1100C718 1220 706 1320 697 1400L692 1522H1108L1103 1400C1094 1320 1082 1220 1084 1100C1088 1000 1106 930 1124 850C1128 800 1116 740 1100 694C1065 672 1020 662 982 648Z';
  const arm=ref?'M704 694C660 706 610 716 588 736C540 770 480 890 456 946C448 966 448 984 458 1002C500 1076 556 1150 606 1222L664 1186C636 1120 592 1040 572 984C600 950 652 890 676 850C680 810 692 780 706 752Z'
    :'M704 694C664 712 630 730 616 768C600 810 604 860 600 910C586 1040 588 1200 600 1340H672C684 1240 706 1130 708 1040C706 970 694 900 696 850C700 810 706 780 720 752Z';
  const sl=ref?p('M720 730C640 740 604 756 576 810C540 876 500 926 492 974C500 1010 566 1106 636 1204','none',50,BLK):p('M724 724C670 740 640 770 632 836C622 920 604 1000 606 1080L618 1340M700 960C690 1090 668 1180 660 1340','none',36,BLK);
  const hand=ref?p('M640 1236C680 1220 730 1240 800 1282C806 1310 770 1320 760 1350C740 1384 700 1376 676 1340Z',skin,W):p('M612 1370C604 1450 620 1530 692 1538C712 1520 712 1460 666 1370Z',skin,W);
  const hel='M770 520C760 400 820 328 900 328C980 328 1040 400 1030 520L1022 600C1000 616 984 600 984 560V440H816V560C816 600 800 616 778 600Z';
  const sil=mir2=>p(leg,'#fff',90,'#fff')+p(arm,'#fff',90,'#fff'), M=s=>s+`<g transform="translate(1800 0) scale(-1 1)">${s}</g>`;
  return `<g transform="scale(.00554) translate(-900 -1450)">`+M(sil())+p(tor,'#fff',90,'#fff')+p(hel,'#fff',90,'#fff')
    +M(p('M748 2470L856 2430V2514L794 2566H760Z','#dfe6ee',W)+p('M728 2470C720 2430 742 2400 780 2396L852 2430C850 2486 760 2500 728 2470Z',BLK,W)+p(leg,'#2b313b',W))
    +`<clipPath id="${c}"><path d="${tor}"/></clipPath>`+p(tor,'#fff')+`<g clip-path="url(#${c})">${M(p('M744 600H790C770 800 782 1200 752 1540H704C736 1300 730 800 740 700Z',BLK)+p('M824 600H876C872 900 876 1200 862 1540H800C826 1300 824 900 824 600Z',BLK))}${p('M600 1486H1200V1540H600Z',BLK)}</g>`+p(tor,'none',W)
    +M(`<clipPath id="${c}a"><path d="${arm}"/></clipPath>`+p(arm,'#fff')+`<g clip-path="url(#${c}a)">${sl}</g>`+p(arm,'none',W)+hand+(ref?p('M560 768C530 804 506 848 484 890C520 920 570 940 622 944C644 916 664 880 678 846C632 834 590 806 560 768Z','#f26a1b',W)+p('M604 1216L668 1182L692 1230L636 1276Z',BLK,W):p('M592 1326H680L672 1380H600Z',BLK,W)))
    +p('M826 560H974V660H826Z',skin,W)+p('M812 616H988V672C930 690 870 690 812 672Z',BLK)+p('M816 420V520C820 580 860 626 900 626C940 626 980 580 984 520V420Z',skin,W)
    +p('M850 480H874M926 480H950','none',26)+p('M876 568H924','none',14,'#4a2618')+p(hel,BLK,W)+p('M760 432C800 416 1000 416 1040 432V524C1000 546 800 546 760 524Z','rgba(205,230,247,.3)',12,'#8fa5ba')+p('M758 430C800 412 1000 412 1042 430','none',34)+`</g>`; }

const round=s=>s.replace(/(\.\d*?[1-9])0+(?=\D)/g,'$1');
export function officialIcon(type,k,id,look){ const ref=type==='ref'; return look==='full'?`<g transform="scale(${k})"><rect x="-3.1" y="-6.4" width="6.2" height="12.8" fill="#000" fill-opacity="0"/>${full(ref,id)}</g>`
  :`<g transform="scale(${+(k*.119).toFixed(4)})">${round(bust(ref))}</g>`; }
