export const HOST_STYLE =
  'all:initial;position:fixed;bottom:20px;left:0;right:0;margin:auto;width:max-content;max-width:calc(100vw - 24px);z-index:2147483647'

export const PLAYER_CSS = `
.player { position:relative; display:flex; flex-direction:column; gap:8px; padding:10px 12px; border-radius:14px; background:#1d1f24; color:#f3f3f3;
  font:13px/1.2 -apple-system,system-ui,sans-serif; box-shadow:0 6px 28px #0007; white-space:nowrap }
.row { display:flex; flex-wrap:wrap; align-items:center; gap:6px }
.row:first-child { flex-wrap:nowrap }
.time { min-width:34px; text-align:center; font-variant-numeric:tabular-nums; opacity:.8 }
.bar { position:relative; flex:1; height:22px; cursor:pointer; touch-action:none; border-radius:6px }
.bar[aria-disabled=true] { opacity:.4; pointer-events:none }
.track { position:absolute; inset:8px 0; border-radius:3px; background:#555b67; overflow:hidden; transition:inset .1s }
.bar:hover .track { inset:6px 0 }
.fill { position:absolute; inset:0 auto 0 0; background:#ff9f1c }
.mark { position:absolute; top:0; bottom:0; width:3px; margin-left:-1.5px; background:#1d1f24 }
.thumb { position:absolute; top:4px; width:14px; height:14px; margin-left:-7px; border-radius:50%; background:#ff9f1c; box-shadow:0 0 0 2px #1d1f24 }
.preview { position:absolute; bottom:30px; width:max-content; max-width:300px; padding:8px 10px; border-radius:10px; background:#1d1f24;
  box-shadow:0 4px 18px #0008, 0 0 0 1px #4a4f5b; pointer-events:none; line-height:1.35 }
.preview div { overflow:hidden; text-overflow:ellipsis }
.preview .title { font-weight:600 }
.preview .text { opacity:.75 }
.preview .time { text-align:left }
button { border:0; border-radius:8px; padding:7px 10px; background:#343841; color:inherit; font:inherit; cursor:pointer }
button:hover:not(:disabled) { background:#4a4f5b }
button:disabled { opacity:.4; cursor:default }
.main { background:#ff9f1c; color:#111; font-weight:600; min-width:74px }
select { border:0; border-radius:8px; padding:6px; background:#343841; color:inherit; font:inherit; max-width:130px }
.pick { display:flex; align-items:center; align-self:stretch }
.pick[aria-pressed=true], .pick[aria-pressed=true]:hover { background:#a8d1ff; color:#111 }
.voice { display:flex; gap:6px }
.voice span { max-width:170px; overflow:hidden; text-overflow:ellipsis }
.panel { position:absolute; right:12px; bottom:calc(100% + 8px); box-sizing:border-box; width:290px; max-width:calc(100% - 24px); padding:12px; border-radius:12px; background:#1d1f24;
  box-shadow:0 4px 18px #0008, 0 0 0 1px #4a4f5b; display:grid; gap:10px }
.panel label { display:grid; gap:4px; font-size:12px; color:#c4c7cc }
.panel select { max-width:none; width:100%; font-size:13px; color:#f3f3f3 }
.panel p { margin:0; white-space:normal; line-height:1.35 }
.status:not(:empty) { min-width:104px; white-space:normal }
.status { flex:1; text-align:center; opacity:.8 }
:focus-visible { outline:2px solid #fff; outline-offset:1px }
`
