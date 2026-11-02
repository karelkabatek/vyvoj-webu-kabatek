/* Design převzatý z webu Kabátek: krémová + inkoust + oranžový akcent, Bricolage Grotesque, pilulková tlačítka. */
export const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;800&display=swap');
html,body{margin:0;padding:0;min-height:100%;background:#12110e}
.nb{--bg:#f4efe6;--ink:#14130f;--mut:#6b675c;--acc:#ff5b2e;--card:#fffaf0;--ln:#14130f33;
font:16px/1.55 "Bricolage Grotesque",system-ui,sans-serif;color:var(--ink);background:var(--bg);min-height:100dvh}
@media(prefers-color-scheme:dark){.nb:not([data-theme=light]){--bg:#12110e;--ink:#f4efe6;--mut:#a29d90;--card:#1d1b16;--ln:#f4efe633}}
.nb[data-theme=dark]{--bg:#12110e;--ink:#f4efe6;--mut:#a29d90;--card:#1d1b16;--ln:#f4efe633}
.nb *{box-sizing:border-box}
.nb-top{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;overflow-x:auto;padding:14px max(20px,5vw);background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(18px);border-bottom:1px solid var(--ln)}
.nb-logo{font-weight:800;font-size:1.3rem;letter-spacing:-.04em;margin-right:6px}.nb-logo i{color:var(--acc);font-style:normal}
.nb-tabs{display:flex;gap:8px;overflow-x:auto;flex:1;min-width:0}
.nb-btn,.nb-tab{display:inline-flex;align-items:center;justify-content:center;min-height:42px;background:var(--ink);color:var(--bg);border:1.5px solid var(--ink);border-radius:99px;padding:9px 18px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap;transition:transform .2s,background .2s,border-color .2s}.nb-btn:hover,.nb-tab:hover{background:var(--acc);border-color:var(--acc);color:#fff}
.nb-btn:hover{transform:translateY(-3px) rotate(-1deg)}
.nb-tab,.nb-btn.o{background:none;color:var(--ink)}
.nb-tab[aria-current=true]{background:var(--ink);color:var(--bg)}
.nb-theme{padding:6px 11px}
.nb-btn.ai{background:var(--acc);border-color:var(--acc);color:#fff;padding:3px 12px;font-size:.8rem}
.nb-btn:focus-visible,.nb-tab:focus-visible,.nb input:focus-visible,.nb textarea:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.nb-main{padding:clamp(28px,5vw,64px) max(20px,5vw) 80px;display:grid;gap:18px;max-width:1040px;width:100%;margin:0 auto}.nb-main>*{min-width:0}
.nb-stat{display:flex;gap:8px;flex-wrap:wrap}.nb-chip{display:inline-flex;align-items:center;gap:8px;border:1.5px solid var(--ln);border-radius:99px;padding:4px 12px;font-size:.85rem;color:var(--mut)}.nb-chip::before{content:"";width:8px;height:8px;border-radius:50%;background:#28c840}
.nb-heading{font-size:clamp(2.5rem,7vw,5.4rem);line-height:.96;letter-spacing:-.055em;font-weight:800;margin:0;max-width:10ch}.nb-heading span{color:var(--acc)}
.nb-lead{color:var(--mut);max-width:46ch;margin:0 0 2px}
.nb-card{background:linear-gradient(135deg,color-mix(in srgb,var(--card) 96%,var(--acc)),var(--card));border:1px solid var(--ln);border-radius:20px;padding:18px;display:flex;justify-content:space-between;gap:16px;align-items:center;flex-wrap:wrap;box-shadow:0 12px 30px #0000000a}.nb-card:hover{border-color:color-mix(in srgb,var(--acc) 55%,var(--ln));box-shadow:0 16px 36px #00000018}
.nb-form{display:grid;gap:18px;border-radius:24px;padding:clamp(20px,4vw,34px);background:linear-gradient(145deg,color-mix(in srgb,var(--card) 98%,var(--acc)),var(--card));box-shadow:0 18px 60px #0000001c}.nb-form .nb-row:last-child{padding-top:8px;border-top:1px solid var(--ln)}
.nb-form::before{content:"";width:12px;height:12px;border-radius:50%;background:#ff5f57;box-shadow:18px 0 #febc2e,36px 0 #28c840}
.nb-f{display:grid;gap:6px}.nb-f label{color:var(--mut);display:flex;justify-content:space-between;align-items:center;font-size:.9rem}
.nb input:not([type=checkbox]),.nb textarea,.nb select{background:var(--bg);color:var(--ink);border:1.5px solid var(--ln);border-radius:12px;padding:11px 12px;font:inherit;width:100%}
.nb textarea{min-height:120px;resize:vertical}
.nb-row{display:flex;gap:8px;flex-wrap:wrap}.nb-msg{color:var(--acc);font-weight:600}
.nb-img{display:grid;gap:10px}
.nb-img img{width:100%;max-height:260px;object-fit:cover;border-radius:14px;border:1.5px solid var(--ln)}
.nb-thumb{width:52px;height:52px;object-fit:cover;border-radius:10px;border:1.5px solid var(--ln);flex:none}
.nb-tag{font-size:.75rem;font-weight:600;padding:2px 10px;border-radius:99px;border:1.5px solid var(--ln);margin-left:8px;color:var(--mut)}
.nb-tag.on{background:var(--acc);border-color:var(--acc);color:#fff}
.nb-login{max-width:380px;margin:12vh auto;display:grid;gap:14px;padding:0 5vw}
.nb-err{color:#d9381e;font-weight:600}
.nb-sm{min-height:36px;padding:6px 12px;font-size:.85rem}.nb-row{align-items:center}.nb-login{width:min(100%,520px);margin:0 auto;background:var(--card);border:1px solid var(--ln);border-radius:24px;padding:clamp(24px,5vw,42px);box-shadow:0 18px 60px #00000024}
.nb-btn:disabled{opacity:.5;cursor:default}
@media(max-width:720px){.nb:has(.nb-login) .nb-top{display:none}.nb:has(.nb-login) .nb-tabs{display:none}.nb-top{position:fixed;top:0;right:0;bottom:auto;left:0;z-index:20;min-height:72px;padding:10px 16px calc(10px + env(safe-area-inset-top,0px));gap:10px;overflow:hidden;background:color-mix(in srgb,var(--bg) 92%,transparent);box-shadow:0 12px 30px #00000022;scrollbar-width:none}.nb-tabs{position:fixed;right:0;bottom:0;left:0;z-index:21;display:flex;gap:10px;align-items:center;overflow-x:auto;overflow-y:hidden;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:color-mix(in srgb,var(--bg) 95%,transparent);border-top:1px solid var(--ln);box-shadow:0 -12px 30px #00000022;scrollbar-width:none}.nb-tabs::-webkit-scrollbar{display:none}.nb-logo{font-size:1.1rem;flex:0 0 auto}.nb-tab{flex:0 0 auto}.nb-top>.nb-row{flex:0 0 auto;margin-left:auto}.nb-main{padding:104px 16px calc(132px + env(safe-area-inset-bottom,0px));min-height:100dvh}.nb-heading{font-size:clamp(2.5rem,14vw,4rem)}.nb-card{align-items:flex-start;padding:16px}.nb-card>.nb-row:last-child{width:100%;overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px}.nb-card>.nb-row:last-child .nb-btn{flex:none}.nb-form{padding:18px}.nb-btn,.nb-tab{min-height:40px;padding-inline:14px}}@media(prefers-reduced-motion:reduce){.nb-btn,.nb-tab{transition:none}.nb-btn:hover,.nb-tab:hover{transform:none}}
`;
