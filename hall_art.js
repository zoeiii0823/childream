/* 走廊四个视向各自绘制。热区坐标仍由 game.js 控制。 */
function hallSVG(step=1, returning=false) {
  const west = step === 1;
  const base = `<rect width="1280" height="720" fill="#60736f"/>
    <path d="M0 0L444 116v293L0 720Z" fill="url(#wall)"/>
    <path d="M1280 0L836 116v293l444 311Z" fill="#60746e"/>
    <path d="M444 116h392v293H444Z" fill="#82918a"/>
    <path d="M0 720l444-311h392l444 311Z" fill="url(#floor)"/>
    <path d="M0 0l444 116h392L1280 0Z" fill="#9ca99e"/>
    <path d="M0 584l444-214m836 214L836 370" stroke="#b8bca8" opacity=".35" stroke-width="5"/>
    <path d="M275 720l275-311m455 311L730 409" stroke="#405851" opacity=".58" stroke-width="4"/>
    <path d="M444 188h392" stroke="#d4d1b9" opacity=".35" stroke-width="5"/>
    <path d="M464 186h352v188H464Z" fill="#506b68" stroke="#364f4c" stroke-width="8"/>
    <path d="M472 194h336v173H472Z" fill="#597575"/>
    <path d="M640 194v173M472 278h336" stroke="#b2bdae" stroke-width="9"/>
    <path d="M559 80h162l-20 35H580Z" fill="#d8d2b8" stroke="#53665d" stroke-width="5"/>
    <ellipse cx="640" cy="154" rx="182" ry="118" fill="url(#lamp)" opacity=".35"/>
    <path d="M0 680l455-260m825 260L825 420" stroke="#273d39" opacity=".24" stroke-width="20"/>`;
  let details = '';
  if (!returning && west) {
    details = `<path d="M18 127l278 41v403L20 695Z" fill="#546e68" stroke="#344c48" stroke-width="9"/>
      <path d="M48 165l220 31v329L49 623Z" fill="#81978e" stroke="#b1baa6" stroke-width="3"/>
      <circle cx="246" cy="381" r="10" fill="#c8b894"/>
      <path d="M24 107l274 40" stroke="#ded9c4" stroke-width="34"/>
      <text x="54" y="135" fill="#3c504b" font-size="23" font-family="serif">精神科-巴恩</text>
      <path d="M1002 155l236-26v320l-236 50Z" fill="#879a8e" stroke="#3b554e" stroke-width="8"/>
      <path d="M1030 178l184-18v260l-184 34Z" fill="#d6d4bc" stroke="#76897d" stroke-width="4"/>
      <path d="M1050 210l132-12m-132 33 117-11m-117 33 137-14m-137 33 101-10" stroke="#77897d" stroke-width="4"/>
      <text x="1060" y="319" fill="#4e6158" font-size="22" font-family="serif">值班告示</text>
      ${doctor(735,190,.62)}`;
  } else if (!returning) {
    details = `<path d="M22 151l265 36v365L22 664Z" fill="#536b64" stroke="#344c47" stroke-width="9"/>
      <path d="M59 179l195 28v308L59 596Z" fill="#7d9288"/>
      <circle cx="238" cy="371" r="9" fill="#c7b996"/>
      <path d="M974 137l290-44v572L976 516Z" fill="#526d67" stroke="#344d49" stroke-width="9"/>
      <path d="M1010 170l222-29v447l-222-87Z" fill="#829b90"/>
      <path d="M994 119l259-36" stroke="#dedac4" stroke-width="38"/>
      <text x="1015" y="108" fill="#3d514c" font-size="24" font-family="serif">检查区域</text>
      <circle cx="1183" cy="361" r="10" fill="#c6b691"/>
      ${doctor(869,208,.69)}`;
  } else if (!west) {
    details = `<path d="M14 146l282 43v385L18 688Z" fill="#546c65" stroke="#344b47" stroke-width="9"/>
      <path d="M54 180l213 31v322L52 626Z" fill="#849a90"/>
      <circle cx="247" cy="381" r="9" fill="#c7b896"/>
      <path d="M991 161l265-37v385l-265-58Z" fill="#657a71" stroke="#354d48" stroke-width="8"/>
      <path d="M1011 183l226-30v236l-226 30Z" fill="#9baa98"/>
      <path d="M1032 215l177-22m-177 48 177-20m-177 47 142-14" stroke="#748b7e" stroke-width="4"/>
      <path d="M1019 435l165 22 28 124-208-23Z" fill="#7e9185" stroke="#3c564e" stroke-width="6"/>
      <path d="M1036 557l-10 88m166-62 28 63" stroke="#3b554d" stroke-width="10"/>
      <circle cx="1025" cy="648" r="14" fill="#374942"/><circle cx="1219" cy="648" r="14" fill="#374942"/>
      <path d="M531 320h217v52H531Z" fill="#d6d3bd" stroke="#718278" stroke-width="4"/>
      <text x="561" y="355" fill="#475e55" font-size="23" font-family="serif">病房方向 →</text>`;
  } else {
    details = `<path d="M28 146l276 28v389L28 682Z" fill="#526d65" stroke="#354c47" stroke-width="9"/>
      <path d="M60 179l211 22v315L60 617Z" fill="#849a90"/>
      <circle cx="250" cy="378" r="9" fill="#c5b590"/>
      <path d="M20 123l280 30" stroke="#dedac3" stroke-width="38"/>
      <text x="46" y="143" fill="#3e544d" font-size="24" font-family="serif">精神科-巴恩</text>
      <path d="M1004 166l234-36v368l-234-35Z" fill="#657d72" stroke="#3d554d" stroke-width="8"/>
      <path d="M1028 198l187-25v219l-187 17Z" fill="#a9b5a4"/>
      <path d="M1050 226l142-15m-142 39 137-13m-137 38 116-10" stroke="#75897d" stroke-width="4"/>
      <path d="M546 319h190v48H546Z" fill="#d8d2bd" stroke="#708278" stroke-width="4"/>
      <text x="570" y="353" fill="#465d54" font-size="23" font-family="serif">病房在前</text>`;
  }
  return svg(base + details);
}
