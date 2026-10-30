/* Design převzatý z webu Kabátek: krémová + inkoust + oranžový akcent, Bricolage Grotesque, pilulková tlačítka. */
export const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;800&display=swap');
.nb{--bg:#f4efe6;--ink:#14130f;--mut:#6b675c;--acc:#ff5b2e;--card:#fffaf0;--ln:#14130f33;
font:16px/1.55 "Bricolage Grotesque",system-ui,sans-serif;color:var(--ink);background:var(--bg);min-height:100vh}
@media(prefers-color-scheme:dark){.nb:not([data-theme=light]){--bg:#12110e;--ink:#f4efe6;--mut:#a29d90;--card:#1d1b16;--ln:#f4efe633}}
.nb[data-theme=dark]{--bg:#12110e;--ink:#f4efe6;--mut:#a29d90;--card:#1d1b16;--ln:#f4efe633}
.nb *{box-sizing:border-box}
.nb-top{position:sticky;top:0;z-index:5;display:flex;gap:8px;align-items:center;overflow-x:auto;padding:12px 5vw;background:color-mix(in srgb,var(--bg) 85%,transparent);backdrop-filter:blur(10px)}
.nb-logo{font-weight:800;font-size:1.3rem;letter-spacing:-.04em;margin-right:6px}.nb-logo i{color:var(--acc);font-style:normal}
.nb-tabs{display:flex;gap:8px;overflow-x:auto;flex:1;min-width:0}
.nb-btn,.nb-tab{display:inline-block;background:var(--ink);color:var(--bg);border:1.5px solid var(--ink);border-radius:99px;padding:9px 18px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap;transition:transform .2s}
.nb-btn:hover{transform:translateY(-3px) rotate(-1deg)}
.nb-tab,.nb-btn.o{background:none;color:var(--ink)}
.nb-tab[aria-current=true]{background:var(--ink);color:var(--bg)}
.nb-theme{padding:6px 11px}
.nb-btn.ai{background:var(--acc);border-color:var(--acc);color:#fff;padding:3px 12px;font-size:.8rem}
.nb-btn:focus-visible,.nb-tab:focus-visible,.nb input:focus-visible,.nb textarea:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.nb-main{padding:24px 5vw 64px;display:grid;gap:14px;max-width:780px;width:100%;margin:0 auto}
.nb-stat{display:flex;gap:8px;flex-wrap:wrap}.nb-chip{display:inline-flex;align-items:center;gap:8px;border:1.5px solid var(--ln);border-radius:99px;padding:4px 12px;font-size:.85rem;color:var(--mut)}.nb-chip::before{content:"";width:8px;height:8px;border-radius:50%;background:#28c840}
.nb-heading{font-size:clamp(2.4rem,9vw,4.2rem);line-height:1.02;letter-spacing:-.03em;font-weight:800;margin:0}.nb-heading span{color:var(--acc)}
.nb-lead{color:var(--mut);max-width:46ch;margin:0 0 2px}
.nb-card{background:var(--card);border:1.5px solid var(--ln);border-radius:14px;padding:16px;display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
.nb-form{display:grid;gap:14px;border-radius:24px;padding:20px}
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
.nb-sm{padding:6px 12px;font-size:.85rem}
.nb-btn:disabled{opacity:.5;cursor:default}
@media(prefers-reduced-motion:reduce){.nb-btn{transition:none}.nb-btn:hover{transform:none}}
`;
