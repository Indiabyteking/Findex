(() => {
  "use strict";

  // Neo-Editorial Paper-Cut × Ink-Line 2D Vector World (strictly GPU composite-only motion)
  const ART_MOTION_CSS = `
:where(.hero-scene-svg){display:block;width:100%;max-width:420px;height:auto;overflow:visible;margin:0 auto}
:where(.hero-scene-svg .hs-orbit-outer){transform-origin:218px 70px;animation:fin-hs-orbit-spin 52s linear infinite}
:where(.hero-scene-svg .hs-orbit){transform-origin:218px 70px;animation:fin-hs-orbit-breathe 6.2s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite;transition:opacity 240ms var(--ease-paper,cubic-bezier(.22,1,.36,1)),transform 320ms var(--ease-paper,cubic-bezier(.22,1,.36,1))}
:where(.hero-scene-svg .hs-trail){animation:fin-hs-trail-flow 5.6s linear infinite}
:where(.hero-scene-svg .hs-trail-ahead){animation:fin-hs-trail-flow 4.8s linear infinite reverse}
:where(.hero-scene-svg .hs-bird){transform-origin:84px 62px;animation:fin-hs-arrive 620ms var(--ease-paper,cubic-bezier(.22,1,.36,1)) both;transition:transform 240ms var(--ease-paper,cubic-bezier(.22,1,.36,1))}
:where(.hero-scene-svg .hs-bird-body){transform-origin:84px 62px;animation:fin-hs-float 4.2s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.hero-scene-svg .hs-wing){transform-origin:76px 46px;animation:fin-hs-wing 4.2s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.hero-scene-svg .hs-tail){transform-origin:48px 58px;animation:fin-hs-tail 4.2s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.hero-scene-svg .hs-eye){transform-box:fill-box;transform-origin:center;animation:fin-eye-blink 5.4s ease-in-out infinite}
:where(.hero-scene-svg .hs-spark){transform-box:fill-box;transform-origin:center;animation:fin-spark-breathe 3.4s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.hero-scene-svg .hs-spark.s2){animation-duration:4.1s;animation-delay:1.45s}
:where(.hero-scene-svg .hs-spark.s3){animation-duration:4.7s;animation-delay:2.9s}
:where(.hero-scene-svg .hs-typing-dots){opacity:0;transition:opacity 180ms var(--ease-paper,cubic-bezier(.22,1,.36,1))}
:where(.hero-scene-svg .hs-tdot){transform-box:fill-box;transform-origin:center}
:where(.hero-scene-svg .hs-boop-sparks){transform-origin:270px 36px;opacity:0}
:where(.is-typing .hs-bird,.hero-scene-svg.is-typing .hs-bird){transform:translate(4px,-2px) rotate(3.4deg)}
:where(.is-typing .hs-orbit-outer,.hero-scene-svg.is-typing .hs-orbit-outer){animation-duration:14s}
:where(.is-typing .hs-trail,.hero-scene-svg.is-typing .hs-trail){animation-duration:2.3s}
:where(.is-typing .hs-wing,.hero-scene-svg.is-typing .hs-wing){animation-duration:2.1s}
:where(.is-typing .hs-typing-dots,.hero-scene-svg.is-typing .hs-typing-dots){opacity:1}
:where(.is-typing .hs-tdot,.hero-scene-svg.is-typing .hs-tdot){animation:fin-hs-ink-pulse 1.15s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.is-typing .hs-tdot.d2,.hero-scene-svg.is-typing .hs-tdot.d2){animation-delay:.19s}
:where(.is-typing .hs-tdot.d3,.hero-scene-svg.is-typing .hs-tdot.d3){animation-delay:.36s}
:where(.is-boop .hs-bird-body,.hero-scene-svg.is-boop .hs-bird-body){animation:fin-hs-boop 540ms var(--ease-spring,cubic-bezier(.34,1.4,.64,1))}
:where(.is-boop .hs-wing,.hero-scene-svg.is-boop .hs-wing){animation:fin-hs-wing-flutter 165ms var(--ease-paper,cubic-bezier(.22,1,.36,1)) 3}
:where(.is-boop .hs-boop-sparks,.hero-scene-svg.is-boop .hs-boop-sparks){animation:fin-hs-boop-burst 560ms var(--ease-paper,cubic-bezier(.22,1,.36,1))}
:where(.is-sending .hs-bird-body,.hero-scene-svg.is-sending .hs-bird-body){animation:fin-hs-send 380ms var(--ease-paper,cubic-bezier(.22,1,.36,1)) forwards}
:where(.is-sending .hs-wing,.hero-scene-svg.is-sending .hs-wing){animation:fin-hs-wing-flutter 135ms var(--ease-paper,cubic-bezier(.22,1,.36,1)) 2}
:where(.is-sending .hs-orbit,.hero-scene-svg.is-sending .hs-orbit){animation:none;transform:scale(1.07);opacity:.38}
:where(.is-sending .hs-boop-sparks,.hero-scene-svg.is-sending .hs-boop-sparks){animation:fin-hs-boop-burst 380ms var(--ease-paper,cubic-bezier(.22,1,.36,1)) forwards}
@media(hover:hover) and (pointer:fine){
  :where(.hero-scene-wrap:not(.is-typing):not(.is-sending):hover .hs-bird,.hero-scene-svg:not(.is-typing):not(.is-sending):hover .hs-bird){transform:translateY(-2px) rotate(-2.5deg)}
}
:where(.drop-scene-svg){display:block;width:180px;height:120px;margin:0 auto;overflow:visible}
:where(.drop-scene-svg .ds-orbit){transform-origin:90px 58px;animation:fin-hs-orbit-spin 36s linear infinite}
:where(.drop-scene-svg .ds-sheet){transform-box:fill-box;transform-origin:bottom center;animation:fin-ds-sheet 2.4s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.drop-scene-svg .ds-flap){transform-origin:90px 50px;animation:fin-ds-flap 2.4s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.drop-scene-svg .ds-bird){transform-origin:132px 28px;animation:fin-ds-bird 2.8s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.drop-scene-svg .ds-wing){transform-origin:76px 46px;animation:fin-hs-wing-flutter 900ms var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.drop-scene-svg .ds-spark){transform-box:fill-box;transform-origin:center;animation:fin-spark-breathe 2.6s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.drop-scene-svg .ds-spark.s2){animation-duration:3.2s;animation-delay:.9s}
:where(.mini-calc-svg){display:block;width:88px;height:64px;flex:none;overflow:visible}
:where(.mini-calc-svg .mc-arc){transform-origin:44px 34px;animation:fin-hs-orbit-spin 44s linear infinite}
:where(.mini-calc-svg .mc-bead){transform-box:fill-box;transform-origin:center;animation:fin-mc-glide 3.8s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.mini-calc-svg .mc-bead.b2){animation-duration:4.5s;animation-delay:.7s;animation-direction:reverse}
:where(.mini-calc-svg .mc-bead.b3){animation-duration:5.2s;animation-delay:1.4s}
:where(.mini-calc-svg .mc-spark){transform-box:fill-box;transform-origin:center;animation:fin-spark-breathe 3.8s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.work-stage-svg .st-orbit-mini){transform-origin:97px 29px;animation:fin-hs-orbit-spin 22s linear infinite}
:where(.work-stage-svg .st-arc){animation:fin-hs-trail-flow 3.4s linear infinite}
:where(.work-stage-svg .st-trend){animation:fin-hs-trail-flow 3.8s linear infinite}
:where(.work-stage-svg .st-sparkline){stroke-dasharray:66;stroke-dashoffset:0;animation:fin-st-sparkline 2.6s var(--ease-paper,cubic-bezier(.22,1,.36,1)) infinite}
:where(.empty-scene-svg){display:block;width:120px;height:88px;margin:0 auto;overflow:visible}
:where(.empty-scene-svg .es-float){transform-box:fill-box;transform-origin:center;animation:fin-es-float 4.8s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.empty-scene-svg .es-orbit){transform-box:fill-box;transform-origin:center;animation:fin-hs-orbit-spin 42s linear infinite}
:where(.empty-scene-svg .es-feather){transform-box:fill-box;transform-origin:center;animation:fin-es-feather 4.4s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.empty-scene-svg .es-seal){transform-box:fill-box;transform-origin:center;animation:fin-es-seal 4.8s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.empty-scene-svg .es-spark){transform-box:fill-box;transform-origin:center;animation:fin-spark-breathe 3.6s var(--ease-float,cubic-bezier(.45,.05,.55,.95)) infinite}
:where(.ctx-ring .ctx-ring-arc){transition:stroke-dashoffset 240ms var(--ease-paper,cubic-bezier(.22,1,.36,1))}
@keyframes fin-hs-arrive{from{opacity:0;transform:translate(-10px,6px) rotate(-3deg)}to{opacity:1;transform:none}}
@keyframes fin-hs-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4.5px) rotate(-1.6deg)}}
@keyframes fin-hs-wing{0%,100%{transform:rotate(0)}50%{transform:rotate(-5.5deg)}}
@keyframes fin-hs-tail{0%,100%{transform:rotate(0)}50%{transform:rotate(3.2deg)}}
@keyframes fin-hs-orbit-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes fin-hs-orbit-breathe{0%,100%{transform:scale(.986);opacity:.86}50%{transform:scale(1.018);opacity:1}}
@keyframes fin-hs-trail-flow{from{stroke-dashoffset:0}to{stroke-dashoffset:-38}}
@keyframes fin-hs-ink-pulse{0%,100%{opacity:.28;transform:scale(.76)}50%{opacity:1;transform:scale(1.22)}}
@keyframes fin-hs-boop{0%{transform:translateY(0) scale(1)}34%{transform:translateY(-11px) rotate(-7.5deg) scale(1.045)}70%{transform:translateY(1.5px) rotate(1.5deg) scale(.985)}100%{transform:translateY(0) scale(1)}}
@keyframes fin-hs-send{0%{transform:translate(0,0) rotate(0) scale(1);opacity:1}65%{transform:translate(22px,-15px) rotate(-10deg) scale(1.03);opacity:1}100%{transform:translate(34px,-22px) rotate(-12deg) scale(.98);opacity:.15}}
@keyframes fin-hs-wing-flutter{0%,100%{transform:rotate(0)}48%{transform:rotate(-16deg)}}
@keyframes fin-hs-boop-burst{0%{opacity:0;transform:scale(.82)}28%{opacity:1;transform:translateY(-4px) scale(1.05)}100%{opacity:0;transform:translateY(-12px) scale(1.16)}}
@keyframes fin-eye-blink{0%,91%,100%{transform:scaleY(1)}94.5%,96.5%{transform:scaleY(.12)}}
@keyframes fin-spark-breathe{0%,100%{opacity:.38;transform:scale(.84) rotate(0)}50%{opacity:.95;transform:scale(1.08) rotate(14deg)}}
@keyframes fin-ds-sheet{0%,100%{transform:translateY(0)}50%{transform:translateY(-5.5px)}}
@keyframes fin-ds-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.88)}}
@keyframes fin-ds-bird{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-3px,-4px) rotate(-3deg)}}
@keyframes fin-mc-glide{0%,100%{transform:translateX(-3.2px)}50%{transform:translateX(3.8px)}}
@keyframes fin-st-sparkline{0%{stroke-dashoffset:18;opacity:.75}50%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:.88}}
@keyframes fin-es-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5px)}}
@keyframes fin-es-feather{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(2px,-4px) rotate(-4.5deg)}}
@keyframes fin-es-seal{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
@media(prefers-reduced-motion:reduce){
  :where(.hero-scene-svg *,.drop-scene-svg *,.mini-calc-svg *,.empty-scene-svg *,.work-stage-svg *){animation:none!important;transition:none!important}
  :where(.hero-scene-svg .hs-bird){opacity:1!important;transform:none!important}
}
`;

  function ensureMotionStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("fin-art-motion")) return;
    const style = document.createElement("style");
    style.id = "fin-art-motion";
    style.textContent = ART_MOTION_CSS;
    document.head.appendChild(style);
  }
  ensureMotionStyles();

  // Shared layered paper-cut origami wren facets (harmonized for Light Archival Cotton & Dark Obsidian Cedar)
  function wrenFacets(prefix = "bird") {
    const tailCls = prefix === "hs" ? "hs-tail" : prefix === "ds" ? "ds-tail" : "bird-tail";
    const wingCls = prefix === "hs" ? "hs-wing" : prefix === "ds" ? "ds-wing" : "bird-wing";
    const foldCls = prefix === "hs" ? "hs-wing-fold" : prefix === "ds" ? "ds-wing-fold" : "bird-fold";
    const eyeCls = prefix === "hs" ? "hs-eye" : prefix === "ds" ? "ds-eye" : "bird-eye";
    const groupedWing = prefix === "hs" || prefix === "ds";
    return (
      '<g class="' + tailCls + '">' +
      '<path fill="#2B5E48" d="m9 37 53 15 23 29-38-12z"/>' +
      '<path fill="#9BB8A3" d="m9 37 58 23-20 9z"/>' +
      '<path stroke="#E3ECDB" stroke-width=".75" stroke-linecap="round" d="m13 39 45 19" opacity=".65"/>' +
      "</g>" +
      '<path fill="#D4DEC9" d="m46 49 45-12 33 33-42 29z"/>' +
      '<path fill="#628675" d="m46 49 36 50-19-29z"/>' +
      '<path fill="#EFE0BA" d="m82 99 10-51 43 13-16 21z"/>' +
      '<path fill="#FBF1D9" d="m92 48 28 25 15-12-8-21z"/>' +
      '<path fill="#D6973E" d="m121 36 15 9 7 16-23 12-13-16z"/>' +
      '<path fill="#F0C16F" d="m121 36 13 5 2 4-29 12z"/>' +
      '<path fill="#C85A32" d="m132 55-9.5 4.5 7 3z"/>' +
      '<path fill="#74462A" d="m138 52 19 3-15 8z"/>' +
      '<path fill="#F2C87A" d="m138 52 19 3-15 2z"/>' +
      (groupedWing
        ? '<g class="' + wingCls + '">' +
          '<path fill="#1B4332" d="m50 15 47 29 7 18-28 17z"/>' +
          '<path class="' + foldCls + '" fill="#4E7B66" d="m50 15 47 29 7 18z"/>' +
          '<path stroke="#DDE8D2" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round" d="m50 15 34 45 20 2" opacity=".82"/>' +
          "</g>"
        : '<path class="' + wingCls + '" fill="#1B4332" d="m50 15 47 29 7 18-28 17z"/>' +
          '<path class="' + foldCls + '" fill="#4E7B66" d="m50 15 47 29 7 18z"/>' +
          '<path stroke="#DDE8D2" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round" d="m50 15 34 45 20 2" opacity=".82"/>') +
      '<g class="' + eyeCls + '">' +
      '<circle fill="#191D1A" cx="132.6" cy="49.1" r="2.2"/>' +
      '<circle fill="#FFFDF8" cx="133.2" cy="48.4" r=".68"/>' +
      "</g>"
    );
  }

  // Preserved API: original folded-paper wren upgraded to Neo-Editorial paper-cut palette
  function bird(small = false) {
    return (
      '<svg viewBox="0 0 164 118" class="fold-bird" aria-hidden="true" fill="none">' +
      '<g class="bird-figure">' +
      wrenFacets("bird") +
      "</g>" +
      (small
        ? ""
        : '<path d="M74 105h34" stroke="var(--brass, #B68232)" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>' +
          '<circle cx="70.5" cy="105" r="1.15" fill="var(--brass, #B68232)" opacity=".55"/>') +
      "</svg>"
    );
  }

  // Preserved API: calligraphic flight trail
  function flight() {
    return (
      '<svg viewBox="0 0 360 172" class="flight-path" fill="none" aria-hidden="true">' +
      '<path d="M6 130c39 0 54-27 43-38-14-14-34 15-14 31 21 16 61-1 87-27s52-39 75-31" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3.2 6.4" stroke-linecap="round"/>' +
      '<polygon points="275,26 276.6,30.2 280.8,31.8 276.6,33.4 275,37.6 273.4,33.4 269.2,31.8 273.4,30.2" fill="var(--brass, #B68232)" opacity=".78"/>' +
      '<circle cx="138" cy="124" r="1.8" fill="var(--vermilion, #C85A32)" opacity=".55"/>' +
      "</svg>"
    );
  }

  // Reactive Neo-Editorial 2D kinetic hero centerpiece (idle / .is-typing / .is-sending / .is-boop)
  function heroScene() {
    return (
      '<svg viewBox="0 0 420 148" class="hero-scene-svg" aria-hidden="true" fill="none">' +
      // Layer 1: Static architectural print horizon & registration marks
      '<g class="hs-grid">' +
      '<path d="M26 128H394" stroke="var(--line, var(--desk-line, rgba(27,67,50,.13)))" stroke-width="1"/>' +
      '<path d="M26 124v8M210 125v6M394 124v8" stroke="var(--line-strong, var(--desk-line, rgba(27,67,50,.24)))" stroke-width="1" stroke-linecap="round"/>' +
      '<circle cx="118" cy="128" r="1.2" fill="var(--line-strong, rgba(27,67,50,.24))"/>' +
      '<circle cx="302" cy="128" r="1.2" fill="var(--line-strong, rgba(27,67,50,.24))"/>' +
      "</g>" +
      // Layer 2: Ambient breathing brass orbital sun-ring & slowly turning meridian
      '<g class="hs-orbit-outer">' +
      '<circle cx="218" cy="70" r="49" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".95" stroke-dasharray="2 6.5" stroke-opacity=".46"/>' +
      '<circle cx="218" cy="21" r="2" fill="var(--brass, var(--desk-gold, #B68232))" opacity=".68"/>' +
      '<circle cx="218" cy="119" r="1.5" fill="var(--accent, var(--desk-pine, #1B4332))" opacity=".52"/>' +
      "</g>" +
      '<g class="hs-orbit">' +
      '<circle cx="218" cy="70" r="36" fill="var(--brass, var(--desk-gold, #B68232))" fill-opacity=".09"/>' +
      '<circle cx="218" cy="70" r="36" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".9" stroke-opacity=".34"/>' +
      '<path d="M218 30v4M218 106v4M178 70h4M254 70h4" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1" stroke-opacity=".46" stroke-linecap="round"/>' +
      "</g>" +
      // Layer 3: Living calligraphic dashed flight trail & typing-reactive ink dots
      '<circle cx="28" cy="112" r="2.2" fill="var(--accent, var(--desk-pine, #1B4332))" opacity=".44"/>' +
      '<path class="hs-trail" d="M28 112c36 0 54-30 40-42-14-12-26 14-3 28 29 16 63-7 93-24" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-opacity=".38" stroke-width="1.2" stroke-dasharray="3.5 6.5" stroke-linecap="round"/>' +
      '<g class="hs-typing-dots" opacity="0">' +
      '<circle class="hs-tdot d1" cx="114" cy="94" r="2.2" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      '<circle class="hs-tdot d2" cx="133" cy="85" r="2.4" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<circle class="hs-tdot d3" cx="151" cy="76" r="2.1" fill="var(--vermilion, #C85A32)"/>' +
      "</g>" +
      '<path class="hs-trail hs-trail-ahead" d="M288 64c32-13 66-19 102-14" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-opacity=".48" stroke-width="1.15" stroke-dasharray="2.5 6" stroke-linecap="round"/>' +
      '<polygon points="390,46.8 393.2,50 390,53.2 386.8,50" fill="var(--vermilion, #C85A32)" opacity=".68"/>' +
      // Layer 4: Lead character — layered paper-cut origami wren
      '<g transform="translate(148 20) scale(.84)">' +
      '<g class="hs-bird"><g class="hs-bird-body">' +
      wrenFacets("hs") +
      "</g></g>" +
      "</g>" +
      // Layer 5: Non-uniform breathing compass sparks & interactive boop/send burst
      '<polygon class="hs-spark s1" points="316,30.5 317.6,34.4 321.5,36 317.6,37.6 316,41.5 314.4,37.6 310.5,36 314.4,34.4" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<polygon class="hs-spark s2" points="116,31.8 117.2,34.8 120.2,36 117.2,37.2 116,40.2 114.8,37.2 111.8,36 114.8,34.8" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      '<polygon class="hs-spark s3" points="342,88.8 345.2,92 342,95.2 338.8,92" fill="var(--vermilion, #C85A32)"/>' +
      '<g class="hs-boop-sparks" opacity="0">' +
      '<polygon points="266,24 267.6,27.8 271.4,29.4 267.6,31 266,34.8 264.4,31 260.6,29.4 264.4,27.8" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<circle cx="284" cy="40" r="2.3" fill="var(--vermilion, #C85A32)"/>' +
      '<circle cx="250" cy="20" r="2.1" fill="none" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.3"/>' +
      '<circle cx="293" cy="29" r="1.5" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      "</g>" +
      "</svg>"
    );
  }

  // NEW (Wave 8): Bespoke 2D origami unfolding envelope & gliding wren for global drag-and-drop overlay
  function dropScene() {
    return (
      '<svg viewBox="0 0 180 120" width="180" height="120" class="drop-scene-svg" aria-hidden="true" fill="none">' +
      // Editorial registration frame ticks & horizon
      '<path d="M18 104H162" stroke="var(--line, var(--desk-line, rgba(27,67,50,.15)))" stroke-width="1" stroke-linecap="round"/>' +
      '<path d="M18 22v-6h6M162 22v-6h-6" stroke="var(--line-strong, rgba(27,67,50,.28))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Ambient rotating brass meridian behind envelope
      '<g class="ds-orbit">' +
      '<circle cx="90" cy="58" r="41" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".95" stroke-dasharray="2.2 6" stroke-opacity=".48"/>' +
      '<circle cx="90" cy="17" r="1.8" fill="var(--brass, var(--desk-gold, #B68232))" opacity=".68"/>' +
      "</g>" +
      // Origami unfolding envelope back & top flap
      '<g class="ds-envelope">' +
      '<rect x="44" y="49" width="92" height="50" rx="5" fill="var(--surface-subtle, var(--desk-sidebar, #F3EFE6))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.2"/>' +
      '<path class="ds-flap" d="M46 50 90 25 134 50Z" fill="var(--surface-subtle, var(--desk-sidebar, #F3EFE6))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.15" stroke-linejoin="round"/>' +
      // Rising archival data sheet floating gently inside the open envelope
      '<g class="ds-sheet">' +
      '<rect x="57" y="34" width="66" height="46" rx="4" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--line-strong, rgba(27,67,50,.3))" stroke-width="1.15"/>' +
      '<rect x="64" y="41" width="52" height="6" rx="2" fill="var(--accent, var(--desk-pine, #1B4332))" fill-opacity=".15"/>' +
      '<path d="M64 53h34M64 60h46M64 67h26" stroke="var(--line-strong, rgba(27,67,50,.28))" stroke-width="1.35" stroke-linecap="round"/>' +
      '<circle cx="111" cy="53" r="1.8" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      "</g>" +
      // Crisp paper-cut geometric front pocket & vermilion seal clasp
      '<path d="M44 52 90 79 136 52v42a5 5 0 0 1-5 5H49a5 5 0 0 1-5-5Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.25" stroke-linejoin="round"/>' +
      '<path d="M46 97 78 72M134 97 102 72" stroke="var(--line-strong, rgba(27,67,50,.22))" stroke-width="1" stroke-linecap="round"/>' +
      '<circle cx="90" cy="78" r="5.4" fill="var(--vermilion, #C85A32)"/>' +
      '<path d="M90 75.5v5m-2.5-2.5h5" stroke="#FFFDF8" stroke-width="1.35" stroke-linecap="round"/>' +
      "</g>" +
      // Gliding miniature origami wren hovering above top-right corner
      '<g class="ds-bird"><g transform="translate(106 8) scale(.35)">' +
      wrenFacets("ds") +
      "</g></g>" +
      // Delicate compass sparks
      '<polygon class="ds-spark s1" points="32,33 33.4,36.6 37,38 33.4,39.4 32,43 30.6,39.4 27,38 30.6,36.6" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<polygon class="ds-spark s2" points="154,68 155.1,70.9 158,72 155.1,73.1 154,76 152.9,73.1 150,72 152.9,70.9" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      "</svg>"
    );
  }

  // NEW (Wave 8): Whisper-minimal 2D geometric compass/abacus vignette for the collapsible Quick Finance Lab
  function miniCalcScene() {
    return (
      '<svg viewBox="0 0 88 64" width="88" height="64" class="mini-calc-svg" aria-hidden="true" fill="none">' +
      '<path d="M8 54H80" stroke="var(--line, var(--desk-line, rgba(27,67,50,.15)))" stroke-width="1" stroke-linecap="round"/>' +
      '<circle class="mc-arc" cx="44" cy="33" r="21" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".9" stroke-dasharray="2 5" stroke-opacity=".46"/>' +
      // Minimalist geometric abacus rails
      '<rect x="16" y="14" width="56" height="36" rx="6" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--line-strong, rgba(27,67,50,.26))" stroke-width="1.1"/>' +
      '<path d="M22 23h44M22 32h44M22 41h44" stroke="var(--line, rgba(27,67,50,.2))" stroke-width="1.05" stroke-linecap="round"/>' +
      // Tactile gliding geometric beads
      '<g class="mc-bead b1">' +
      '<rect x="29" y="19.8" width="12" height="6.4" rx="3.2" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      '<circle cx="53" cy="23" r="2.7" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      "</g>" +
      '<g class="mc-bead b2">' +
      '<circle cx="33" cy="32" r="3" fill="var(--vermilion, #C85A32)"/>' +
      '<rect x="44" y="28.8" width="14" height="6.4" rx="3.2" fill="#628675"/>' +
      "</g>" +
      '<g class="mc-bead b3">' +
      '<rect x="27" y="37.8" width="15" height="6.4" rx="3.2" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<circle cx="55" cy="41" r="2.7" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      "</g>" +
      '<polygon class="mc-spark" points="76,10 77.1,12.7 79.8,13.8 77.1,14.9 76,17.6 74.9,14.9 72.2,13.8 74.9,12.7" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      "</svg>"
    );
  }

  // Minimalist 2D ink-line empty-state vignettes ("data" | "history" | "files")
  function emptyScene(kind = "data") {
    const safeKind = ["data", "history", "files"].includes(kind) ? kind : "data";
    let art = "";
    if (safeKind === "history") {
      art =
        '<path d="M16 74h88" stroke="var(--line, var(--desk-line, rgba(27,67,50,.14)))" stroke-width="1" stroke-linecap="round"/>' +
        '<path d="M24 67c10-3 24-3 36 2 12-5 26-5 36-2V41c-10-3-24-3-36 2-12-5-26-5-36-2Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--line-strong, var(--desk-line, rgba(27,67,50,.28)))" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<path d="M60 43v26" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.1" stroke-opacity=".55"/>' +
        '<path d="M31 48h21M31 54h17M31 60h19M68 48h20M68 54h16M68 60h18" stroke="var(--line-strong, rgba(27,67,50,.25))" stroke-width="1.15" stroke-linecap="round"/>' +
        '<path d="M40 28c11-9 24-11 38-6" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1" stroke-dasharray="2.5 4.5" stroke-linecap="round" opacity=".58"/>' +
        '<g class="es-feather">' +
        '<path d="M53 31 69 16 75 21 59 35Z" fill="#4E7B66"/>' +
        '<path d="M53 31 69 16 62 32Z" fill="#1B4332"/>' +
        '<path d="M52 33 70 17" stroke="#E3ECDB" stroke-width=".85" stroke-linecap="round" opacity=".8"/>' +
        "</g>" +
        '<polygon class="es-spark" points="89,21 90.3,24.1 93.4,25.4 90.3,26.7 89,29.8 87.7,26.7 84.6,25.4 87.7,24.1" fill="var(--brass, var(--desk-gold, #B68232))"/>';
    } else if (safeKind === "files") {
      art =
        '<path d="M18 75h84" stroke="var(--line, var(--desk-line, rgba(27,67,50,.14)))" stroke-width="1" stroke-linecap="round"/>' +
        '<rect x="38" y="18" width="48" height="52" rx="6" fill="var(--surface-subtle, var(--desk-sidebar, #F3EFE6))" stroke="var(--line, rgba(27,67,50,.16))" stroke-width="1.1"/>' +
        '<g class="es-float">' +
        '<path d="M31 27a5 5 0 0 1 5-5h31l13 13v32a5 5 0 0 1-5 5H36a5 5 0 0 1-5-5Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M67 22v10a3 3 0 0 0 3 3h10" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.1" stroke-opacity=".55" stroke-linejoin="round"/>' +
        '<path d="M40 38h22M40 46h30M40 54h18" stroke="var(--line-strong, rgba(27,67,50,.28))" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M40 38h10" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.6" stroke-linecap="round"/>' +
        "</g>" +
        '<g class="es-seal">' +
        '<circle cx="79" cy="61" r="9.5" fill="var(--vermilion, #C85A32)"/>' +
        '<circle cx="79" cy="61" r="6.8" fill="none" stroke="#FFFDF8" stroke-width=".85" stroke-dasharray="2 2.2" opacity=".75"/>' +
        '<path d="m76.2 61.1 2 2 3.8-4" stroke="#FFFDF8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        "</g>" +
        '<polygon class="es-spark" points="24,25 25.2,27.8 28,29 25.2,30.2 24,33 22.8,30.2 20,29 22.8,27.8" fill="var(--brass, var(--desk-gold, #B68232))"/>';
    } else {
      art =
        '<path d="M16 75h88" stroke="var(--line, var(--desk-line, rgba(27,67,50,.14)))" stroke-width="1" stroke-linecap="round"/>' +
        '<circle class="es-orbit" cx="84" cy="30" r="16" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".95" stroke-dasharray="2 5" stroke-opacity=".52"/>' +
        '<g class="es-float">' +
        '<path d="M29 24a5 5 0 0 1 5-5h40l12 12v34a5 5 0 0 1-5 5H34a5 5 0 0 1-5-5Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--line-strong, rgba(27,67,50,.3))" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M74 19v9a3 3 0 0 0 3 3h9" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.1" stroke-opacity=".55" stroke-linejoin="round"/>' +
        '<rect x="36" y="34" width="42" height="7" rx="2" fill="var(--accent, var(--desk-pine, #1B4332))" fill-opacity=".14"/>' +
        '<path d="M36 48h42M36 56h42M50 34v28M64 34v28" stroke="var(--line, rgba(27,67,50,.2))" stroke-width="1" stroke-linecap="round"/>' +
        '<circle cx="43" cy="37.5" r="1.6" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<circle cx="71" cy="52" r="1.7" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        "</g>" +
        '<polygon class="es-spark" points="92,18 93.3,21.2 96.5,22.5 93.3,23.8 92,27 90.7,23.8 87.5,22.5 90.7,21.2" fill="var(--brass, var(--desk-gold, #B68232))"/>';
    }
    return (
      '<svg viewBox="0 0 120 88" width="120" height="88" class="empty-scene-svg" data-empty-kind="' +
      safeKind +
      '" aria-hidden="true" fill="none">' +
      art +
      "</svg>"
    );
  }

  const shapes = {
    new: '<path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M9 15l.7-3.6L17.4 4a1.8 1.8 0 0 1 2.6 2.6l-7.5 7.7z"/>',
    search: '<circle cx="10.4" cy="10.4" r="6.4"/><path d="m15.3 15.3 5 5"/>',
    library: '<path d="M4.5 5h3v14h-3zM10 6h3v13h-3zM15 5.6l2.8-.8 3.5 13.6-2.8.8z"/>',
    market: '<path d="M3.5 17.5h17M4 14l4.5-5 4 2.7L20 5.5M16.5 5.5H20v3.4"/>',
    chat: '<path d="M19.5 13.7c0 2.2-1.7 3.8-4 3.8H10l-4.8 3 .7-3.8C4.6 15.9 4 14.8 4 13V8.5c0-2.2 1.8-4 4-4h7.5a4 4 0 0 1 4 4z"/>',
    attach: '<path d="m7.4 14.5 7-7a2.3 2.3 0 0 1 3.2 3.2l-8 8a4 4 0 0 1-5.7-5.6l8.8-8.8a4.9 4.9 0 0 1 6.9 6.9l-7.7 7.7"/>',
    send: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    settings: '<path d="M4 7h7m5 0h4M4 17h3m5 0h8"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',
    paper: '<path d="M6 3.5h8l4.5 4.7v12H6zM13 3.5v5h5M8.7 12.5h6.8m-6.8 3h5"/>',
    table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M4 9.5h16M9.5 10v9m5-9v9"/>',
    book: '<path d="M3.5 5.5C6.8 4.7 9.7 5.3 12 7c2.2-1.8 5.4-2.3 8.5-1.5v12.8c-3.2-.9-6.3-.3-8.5 1.5-2.3-1.8-5.4-2.4-8.5-1.5zM12 7v12"/>',
    calc: '<rect x="5" y="3.3" width="14" height="17.4" rx="2"/><path d="M8 7.5h8M8.5 11.7h1m4.5 0h1m-6.5 4.6h1m4.5 0h1"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    diagonal: '<path d="M6 18 18 6M7 6h11v11"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    menu: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9 5v14"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    moon: '<path d="M19.6 14A8.5 8.5 0 0 1 10 4.2a8 8 0 1 0 9.6 9.8z"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4.5 16v4h15v-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M15 8V4H4v11h4"/>',
    check: '<path d="m4.5 12 4.5 4.5L19.5 6"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    steps: '<path d="M6 5v12c0 1.1.9 2 2 2h4M6 10h6"/><circle cx="16" cy="10" r="2"/><circle cx="16" cy="19" r="2"/>',
    refresh: '<path d="M19 10a7 7 0 1 0 .1 5M19 4v6h-6"/>',
    bolt: '<path d="m13 2-8 12h6l-1 8 9-14h-6z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    plug: '<path d="M8 3v5m8-5v5M5 8h14v2a7 7 0 0 1-14 0zM12 17v4"/>',
    folder: '<path d="M3.5 6.5a2 2 0 0 1 2-2h4.2l2 2.2h6.8a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    panelRight: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M15 5v14"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.2-4.1 5.8-.8z"/>',
    save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4M9.4 5.3A9.7 9.7 0 0 1 12 5c5.5 0 9.1 5 9.5 7-.3 1.1-1.3 3-3.1 4.5M6.3 6.3C4.1 7.8 2.9 10.2 2.5 12c.4 2 4 7 9.5 7 1.4 0 2.7-.3 3.9-.9"/>',
    layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
    sparkle: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.5 3 8.1 7 9.5 4-1.4 7-5 7-9.5V6z"/>',
    trendUp: '<path d="M3.5 16.5 9.5 10.5 13.5 14.5 20.5 7.5M15.5 7.5h5v5"/>',
    trendDown: '<path d="M3.5 7.5 9.5 13.5 13.5 9.5 20.5 16.5M15.5 16.5h5v-5"/>',
    scale: '<path d="M12 4v16M7 20h10M5 8h14M6 8l-2.5 5.5a3 3 0 0 0 5 0L6 8zm12 0-2.5 5.5a3 3 0 0 0 5 0L18 8z"/>',
    checklist: '<path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10M4 6.5l1.3 1.3 2.4-2.6M4 12l1.3 1.3 2.4-2.6M4 17.5l1.3 1.3 2.4-2.6"/>',
    alert: '<path d="M12 4 3 19h18L12 4zM12 10v4M12 16.8v.2"/>',
    printer: '<path d="M6.5 9V4.5h11V9M6.5 16.5H5a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-1.5M6.5 13.5h11V20h-11z"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    type: '<path d="M3.5 18.5 8 5.5l4.5 13M5.1 14h5.8M15 11.4c.7-.9 1.8-1.3 3-1.1 1.3.2 2.2 1.2 2.2 2.6v5.6M20.2 14.4h-2.7c-1.4 0-2.4.8-2.4 2s1 2.1 2.4 2.1c1.3 0 2.3-.7 2.7-1.7"/>',
    // Wave 8 spatial chrome & derivative tool icons
    railLeft: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9 4.5v15m6-9.5-2.5 2.5L15 14.5"/>',
    railRight: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9 4.5v15m4-9.5 2.5 2.5L13 14.5"/>',
    command: '<path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/>',
    focus: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="2.2"/>',
    expand: '<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>',
    collapse: '<path d="M4 14h6v6M20 10h-6V4M10 14l-6 6M14 10l6-6"/>',
    tableSort: '<path d="m8 9 4-4 4 4M16 15l-4 4-4-4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="8.8" cy="9.5" r="1.4"/><path d="m20.5 15.5-4.8-4.5-6.2 6.2-2.2-2.2-3.8 3.5"/>',
    split: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M12 4.5v15"/>',
    slash: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m14.2 8-4.4 8"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
  };

  function icon(name, size = 18) {
    const key =
      { file: "paper", edit: "new", grid: "table", bars: "market", history: "clock", upload: "attach" }[name] || name;
    return (
      '<svg class="fi" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (shapes[key] || shapes.paper) +
      "</svg>"
    );
  }

  function ctxRing(pct = 0) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = 5.4,
      c = 2 * Math.PI * r,
      off = c * (1 - clamped / 100);
    return (
      '<svg class="ctx-ring" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">' +
      '<circle cx="7" cy="7" r="' +
      r +
      '" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="1.8"/>' +
      '<circle class="ctx-ring-arc" cx="7" cy="7" r="' +
      r +
      '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="' +
      c.toFixed(2) +
      '" stroke-dashoffset="' +
      off.toFixed(2) +
      '" transform="rotate(-90 7 7)"/></svg>'
    );
  }

  // Context-reactive 7-phase 2D mini-films starring Findex's origami wren (composite-only GPU transform/opacity)
  function workStage(phase = "think") {
    const safePhase = ["think", "data", "quant", "market", "write", "deliver", "verify"].includes(phase) ? phase : "think";
    const birdCls = safePhase === "deliver" ? "st-bird st-bird-deliver" : "st-bird";
    const miniBird =
      '<g class="' +
      birdCls +
      '"><g class="st-bird-body">' +
      '<g class="st-tail">' +
      '<path fill="#2B5E48" d="M10 34 26 39 33 48 21 44z"/>' +
      '<path fill="#9BB8A3" d="M10 34 27 41 21 44z"/>' +
      "</g>" +
      '<path fill="#D4DEC9" d="M21 38 35 34 45 44 32 53z"/>' +
      '<path fill="#628675" d="M21 38 32 53 27 44z"/>' +
      '<path fill="#EFE0BA" d="M32 53 35 37 49 41 44 48z"/>' +
      '<path fill="#FBF1D9" d="M35 37 44 45 49 41 46 35z"/>' +
      '<path fill="#D6973E" d="M44 33 50 36 52 41 45 45 41 39z"/>' +
      '<path fill="#F0C16F" d="M44 33 49 35 50 36 41 39z"/>' +
      '<path fill="#C85A32" d="M48.5 39.5 45 41 47.4 42.2z"/>' +
      '<path fill="#74462A" d="M50 38 57 39 51 42z"/>' +
      '<path fill="#F2C87A" d="M50 38 57 39 51 39.8z"/>' +
      '<g class="st-wing">' +
      '<path fill="#1B4332" d="M22 27 37 36 39 42 30 47z"/>' +
      '<path fill="#4E7B66" d="M22 27 37 36 39 42z"/>' +
      '<path stroke="#DDE8D2" stroke-width=".75" stroke-linecap="round" d="M22 27 33 41 39 42" opacity=".78"/>' +
      "</g>" +
      '<g class="st-eye">' +
      '<circle fill="#191D1A" cx="48.5" cy="37.4" r="1.35"/>' +
      '<circle fill="#FFFDF8" cx="48.9" cy="37" r=".42"/>' +
      "</g>" +
      "</g></g>";

    let props = "";
    if (safePhase === "data") {
      props =
        '<g class="st-card-l">' +
        '<rect x="65" y="13" width="25" height="33" rx="4" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.2"/>' +
        '<rect x="68" y="16" width="19" height="4.5" rx="1.5" fill="var(--accent, var(--desk-pine, #1B4332))" fill-opacity=".16"/>' +
        '<path d="M69 25h17M69 31h12M69 37h15" stroke="#628675" stroke-width="1.3" stroke-linecap="round"/>' +
        '<circle cx="85" cy="31" r="1.4" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        "</g>" +
        '<g class="st-card-r">' +
        '<rect x="102" y="13" width="25" height="33" rx="4" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1.2"/>' +
        '<rect x="105" y="16" width="19" height="4.5" rx="1.5" fill="var(--brass, var(--desk-gold, #B68232))" fill-opacity=".2"/>' +
        '<path d="M106 25h15M106 31h17M106 37h11" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1.3" stroke-linecap="round"/>' +
        '<circle cx="107" cy="31" r="1.4" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        "</g>" +
        '<rect class="st-scan" x="82" y="10" width="28" height="39" rx="4" fill="var(--accent, var(--desk-pine, #1B4332))" opacity=".12"/>';
    } else if (safePhase === "quant") {
      props =
        '<path d="M66 30h62" stroke="var(--line, var(--desk-line, rgba(27,67,50,.15)))" stroke-width=".85" stroke-dasharray="2 3"/>' +
        '<path d="M66 48h62" stroke="var(--line-strong, var(--desk-line, rgba(27,67,50,.28)))" stroke-width="1.15" stroke-linecap="round"/>' +
        '<rect class="st-bar b1" x="72" y="29" width="9" height="18" rx="2.2" fill="#628675"/>' +
        '<rect class="st-bar b2" x="86" y="19" width="9" height="28" rx="2.2" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<rect class="st-bar b3" x="100" y="23" width="9" height="24" rx="2.2" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        '<rect class="st-bar b4" x="114" y="14" width="9" height="33" rx="2.2" fill="var(--vermilion, #C85A32)"/>' +
        '<path class="st-trend" d="M74 26 90 16 105 19 120 11" stroke="var(--ink, var(--desk-ink, #191D1A))" stroke-opacity=".42" stroke-width="1.1" stroke-dasharray="3 3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle class="st-dot d1" cx="76.5" cy="24" r="2.1" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        '<circle class="st-dot d2" cx="90.5" cy="14" r="2.1" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<circle class="st-dot d3" cx="118.5" cy="10" r="2.1" fill="var(--vermilion, #C85A32)"/>';
    } else if (safePhase === "market") {
      props =
        '<path d="M65 46h62" stroke="var(--line, var(--desk-line, rgba(27,67,50,.18)))" stroke-width="1" stroke-linecap="round"/>' +
        '<circle class="st-pulse p1" cx="117" cy="21" r="7.2" fill="none" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.2"/>' +
        '<circle class="st-pulse p2" cx="117" cy="21" r="7.2" fill="none" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1.2"/>' +
        '<path class="st-sparkline" d="M65 42 76 35 86 38 97 26 107 30 117 21" fill="none" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle class="st-beacon" cx="117" cy="21" r="2.9" fill="var(--vermilion, #C85A32)"/>' +
        '<circle cx="117" cy="21" r="1.05" fill="#FFFDF8"/>';
    } else if (safePhase === "write") {
      props =
        '<path d="M68 14a4 4 0 0 1 4-4h44l10 10v26a4 4 0 0 1-4 4H72a4 4 0 0 1-4-4Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--line-strong, var(--desk-line, rgba(27,67,50,.28)))" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<path d="M116 10v7a3 3 0 0 0 3 3h7" stroke="var(--line-strong, var(--desk-line, rgba(27,67,50,.28)))" stroke-width="1.05" stroke-linejoin="round"/>' +
        '<rect class="st-line l1" x="75" y="19" width="34" height="3" rx="1.5" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<rect class="st-line l2" x="75" y="27" width="43" height="3" rx="1.5" fill="#628675"/>' +
        '<rect class="st-line l3" x="75" y="35" width="29" height="3" rx="1.5" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        '<g class="st-nib">' +
        '<path d="M112 36.5 117.5 31 120 33.5 114.5 39 110.8 40Z" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<circle cx="110.5" cy="40.2" r="1.4" fill="var(--vermilion, #C85A32)"/>' +
        "</g>";
    } else if (safePhase === "deliver") {
      props =
        '<g class="st-doc-back">' +
        '<rect x="76" y="10" width="44" height="36" rx="5" fill="var(--surface-subtle, var(--desk-sidebar, #F3EFE6))" stroke="var(--line, var(--desk-line, rgba(27,67,50,.18)))" stroke-width="1.05"/>' +
        "</g>" +
        '<g class="st-doc-front">' +
        '<path d="M70 15a4 4 0 0 1 4-4h30l11 11v23a4 4 0 0 1-4 4H74a4 4 0 0 1-4-4Z" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M104 11v8a3 3 0 0 0 3 3h8" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.15" stroke-linejoin="round" opacity=".62"/>' +
        '<rect class="st-dline dl1" x="76" y="22" width="22" height="2.8" rx="1.4" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<rect class="st-dline dl2" x="76" y="29" width="31" height="2.8" rx="1.4" fill="#628675"/>' +
        '<rect class="st-dline dl3" x="76" y="36" width="18" height="2.8" rx="1.4" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        "</g>" +
        '<circle class="st-seal-ring" cx="114" cy="40" r="9.5" fill="none" stroke="var(--vermilion, #C85A32)" stroke-width="1.25"/>' +
        '<g class="st-seal">' +
        '<circle cx="114" cy="40" r="8.2" fill="var(--vermilion, #C85A32)"/>' +
        '<path d="M110.4 40.2 112.9 42.7 117.8 37.5" stroke="#FFFDF8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>' +
        "</g>";
    } else if (safePhase === "verify") {
      props =
        '<g class="st-doc-front">' +
        '<rect x="70" y="12" width="44" height="36" rx="4.5" fill="var(--surface, var(--desk-paper, #FFFDF8))" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.25"/>' +
        '<rect x="76" y="20" width="24" height="2.4" rx="1.2" fill="var(--accent, var(--desk-pine, #1B4332))" opacity=".68"/>' +
        '<rect x="76" y="27" width="31" height="2.4" rx="1.2" fill="#628675" opacity=".56"/>' +
        '<rect x="76" y="34" width="20" height="2.4" rx="1.2" fill="var(--brass, var(--desk-gold, #B68232))" opacity=".68"/>' +
        "</g>" +
        '<g class="st-verify-lens">' +
        '<circle cx="106" cy="29" r="9.5" fill="var(--surface, #FFFDF8)" fill-opacity=".86" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="1.6"/>' +
        '<path d="M112.8 35.8 119.5 42.5" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M102.4 29.2 105 31.8 109.8 26.6" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
        "</g>";
    } else {
      props =
        '<circle class="st-orbit-mini" cx="97" cy="29" r="15" stroke="var(--brass, var(--desk-gold, #B68232))" stroke-width=".9" stroke-dasharray="2 4.5" stroke-opacity=".46"/>' +
        '<path class="st-arc" d="M64 41c13-15 25 6 41-12 8-9 16-9 22-4" fill="none" stroke="var(--accent, var(--desk-pine, #1B4332))" stroke-opacity=".42" stroke-width="1.2" stroke-dasharray="3 4.5" stroke-linecap="round"/>' +
        '<polygon class="st-star s1" points="78,17 79.8,20.8 83.6,22.2 79.8,23.8 78,27.6 76.2,23.8 72.4,22.2 76.2,20.8" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
        '<polygon class="st-star s2" points="98,26 99.5,29.1 102.6,30.2 99.5,31.5 98,34.6 96.5,31.5 93.4,30.2 96.5,29.1" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
        '<polygon class="st-star s3" points="117,15 118.4,18 121.4,19.1 118.4,20.3 117,23.3 115.6,20.3 112.6,19.1 115.6,18" fill="var(--vermilion, #C85A32)"/>';
    }

    return (
      '<svg class="work-stage-svg st-enter" data-scene="' +
      safePhase +
      '" viewBox="0 0 138 62" width="138" height="62" aria-hidden="true" fill="none">' +
      '<rect x=".75" y=".75" width="136.5" height="60.5" rx="10" fill="var(--surface, var(--desk-field, #FFFDF8))" stroke="var(--line, var(--desk-line, rgba(27,67,50,.14)))" stroke-width="1"/>' +
      '<path d="M10 53h118" stroke="var(--line, var(--desk-line, rgba(27,67,50,.16)))" stroke-dasharray="2 4" stroke-linecap="round"/>' +
      miniBird +
      props +
      '<g class="st-boop-sparks" opacity="0">' +
      '<polygon points="52,20 53.1,22.6 55.7,23.7 53.1,24.8 52,27.4 50.9,24.8 48.3,23.7 50.9,22.6" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      '<circle cx="60" cy="28" r="1.7" fill="var(--accent, var(--desk-pine, #1B4332))"/>' +
      '<circle cx="46" cy="19" r="1.5" fill="var(--vermilion, #C85A32)"/>' +
      '<circle cx="57" cy="16.5" r="1.3" fill="var(--brass, var(--desk-gold, #B68232))"/>' +
      "</g>" +
      "</svg>"
    );
  }

  globalThis.FinArt = Object.freeze({
    bird,
    flight,
    heroScene,
    dropScene,
    miniCalcScene,
    emptyScene,
    icon,
    ctxRing,
    workStage,
  });
  globalThis.FinIcon = icon;
})();
