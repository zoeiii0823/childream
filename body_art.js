/* 第一人称手部与低头观察身体的分层图。手部不绘制病号服。 */
function hands(raised=false, pillColor=null) {
  return `<svg viewBox="0 0 520 310" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="handSkin" x2="0" y2="1"><stop stop-color="#cba995"/><stop offset="1" stop-color="#947568"/></linearGradient></defs>
    <g fill="url(#handSkin)" stroke="#775b53" stroke-width="3">
      <path d="M26 310L73 198l86 47 45 65Z"/>
      <path d="M494 310l-47-112-86 47-45 65Z"/>
      <path d="M92 243Q60 213 74 181l23-69q5-14 18-8 11 5 7 18l-9 39 21-64q5-15 19-10 10 4 8 17l-12 59 19-64q6-15 19-9 11 5 7 19l-17 65 21-52q7-12 19-6 10 7 3 20l-25 66q24-28 38-20 10 8-1 23l-53 60-24 16Z"/>
      <path d="M428 243q32-30 18-62l-23-69q-5-14-18-8-11 5-7 18l9 39-21-64q-5-15-19-10-10 4-8 17l12 59-19-64q-6-15-19-9-11 5-7 19l17 65-21-52q-7-12-19-6-10 7-3 20l25 66q-24-28-38-20-10 8 1 23l53 60 24 16Z"/>
    </g>
    <path d="M90 235q54 29 99 10m242-10q-54 29-99 10" stroke="#705b53" opacity=".55" fill="none"/>
    <path d="M96 260l54 20 16-31-57-18Z" fill="#e4ddc8" stroke="#69776d" stroke-width="3"/>
    <path d="M109 253l40 16" stroke="#8b9285" stroke-width="2"/>
    ${pillColor ? `<ellipse cx="262" cy="162" rx="23" ry="12" fill="${pillColor}" stroke="#e6dacc" stroke-width="3"/>` : ''}
  </svg>`;
}

function bodySVG() {
  return `<svg viewBox="0 0 600 320" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="wardStripe" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#e0e4df"/><path d="M4 0v22M10 0v22" stroke="#5e7d99" stroke-width="3"/><path d="M16 0v22" stroke="#9bb0bd" stroke-width="1.5"/></pattern>
      <linearGradient id="bodyShade" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".1"/><stop offset="1" stop-color="#203a49" stop-opacity=".35"/></linearGradient>
    </defs>
    <path d="M-70 330L35 140Q115 55 235 27l65 59 65-59Q485 55 565 140L670 330Z" fill="url(#wardStripe)" stroke="#536d7b" stroke-width="7"/>
    <path d="M235 27l65 107 65-107-65 59Z" fill="#edf0e8" stroke="#688498" stroke-width="5"/>
    <path d="M300 133v187" stroke="#60809a" stroke-width="5"/>
    <circle cx="305" cy="177" r="5" fill="#597b92"/><circle cx="305" cy="225" r="5" fill="#597b92"/><circle cx="305" cy="275" r="5" fill="#597b92"/>
    <path d="M58 136Q9 199-22 300M542 136q49 63 80 164" stroke="#557386" stroke-width="6" fill="none"/>
    <path d="M-70 330L35 140Q115 55 235 27l65 59 65-59Q485 55 565 140L670 330Z" fill="url(#bodyShade)"/>
  </svg>`;
}

function inspectionArt(type, title) {
  if (typeof firstStageInspection3D === 'function' && (typeof state === 'undefined' || !state.chapter || state.chapter === 1)) {
    const rendered = firstStageInspection3D(type);
    if (rendered) return rendered;
  }
  if (typeof state !== 'undefined' && state.chapter === 2 && typeof phase2Inspection3D === 'function') {
    const rendered = phase2Inspection3D(type);
    if (rendered) return rendered;
  }
  if (type === 'hands') return hands(true);
  if (type === 'gown') return bodySVG();
  if (type === 'bed') return `<svg viewBox="0 0 420 220" xmlns="http://www.w3.org/2000/svg">
    <path d="M25 152l114-74 250 40-109 76Z" fill="#516b68" stroke="#344f4a" stroke-width="5"/>
    <path d="M27 124l113-65 249 38-111 73Z" fill="#d7d7ca" stroke="#7c9388" stroke-width="6"/>
    <path d="M53 112l84-47 75 10-83 49Z" fill="#eee9d9" stroke="#aeb5a5" stroke-width="4"/>
    <path d="M150 71q119 0 207 37l-82 51q-100-22-181-25Z" fill="#dfe0d4" stroke="#a9b8ac" stroke-width="4"/>
    <path d="M110 133q88 7 165 26m-64-44q59 6 103 19" stroke="#b9c4b5" stroke-width="3" fill="none"/>
  </svg>`;
  if (type === 'band') return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><path d="M25 70q125-60 250 0v55q-125-60-250 0Z" fill="#ded9c4" stroke="#68776e" stroke-width="5"/><text x="62" y="99" font-size="18" fill="#475c54">精神科-巴恩</text></svg>`;
  if (type === 'pill') return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><ellipse cx="150" cy="82" rx="41" ry="26" fill="${title === '红色药丸' ? '#a54345' : '#537895'}" stroke="#e0d7c1" stroke-width="5"/></svg>`;
  if (type === 'key') return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><circle cx="90" cy="77" r="26" fill="none" stroke="#b49b61" stroke-width="12"/><path d="M116 77h133m-48 0v25m31-25v18" fill="none" stroke="#b49b61" stroke-width="12" stroke-linecap="round"/></svg>`;
  if (type === 'supply') return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect x="105" y="28" width="90" height="104" rx="12" fill="#d9d6c4" stroke="#70877a" stroke-width="7"/><path d="M128 60h45m-45 18h45m-45 18h31" stroke="#7f9989" stroke-width="6"/></svg>`;
  return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><path d="M45 50l220-18-10 95-214 6Z" fill="#b8c5b7" stroke="#63776c" stroke-width="5"/></svg>`;
}
