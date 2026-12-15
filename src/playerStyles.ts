export const HOST_STYLE =
  'all:initial;position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483647'

export const PLAYER_CSS = `
.player { display:flex; flex-direction:column; gap:8px; padding:10px 12px; border-radius:14px; background:#1d1f24; color:#f3f3f3;
  font:13px/1.2 -apple-system,system-ui,sans-serif; box-shadow:0 6px 28px #0007; white-space:nowrap }
.row { display:flex; align-items:center; gap:6px }
button { border:0; border-radius:8px; padding:7px 10px; background:#343841; color:inherit; font:inherit; cursor:pointer }
button:hover:not(:disabled) { background:#4a4f5b }
button:disabled { opacity:.4; cursor:default }
.main { background:#ff9f1c; color:#111; font-weight:600; min-width:74px }
select { border:0; border-radius:8px; padding:6px; background:#343841; color:inherit; font:inherit; max-width:130px }
.sections { max-width:220px }
input { flex:1; min-width:0; margin:0 4px; accent-color:#ff9f1c; cursor:pointer }
.pick { display:flex; align-items:center; align-self:stretch }
.pick[aria-pressed=true], .pick[aria-pressed=true]:hover { background:#a8d1ff; color:#111 }
.status { min-width:92px; text-align:center; opacity:.8 }
:focus-visible { outline:2px solid #fff; outline-offset:1px }
`
