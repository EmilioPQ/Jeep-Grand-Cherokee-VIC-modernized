import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport:{width:1320,height:760}, recordVideo:{dir:'/tmp/vid', size:{width:1320,height:760}} });
const p = await ctx.newPage();
await p.addInitScript(()=>{
  window.addEventListener('DOMContentLoaded',()=>{
    const d=document.createElement('div');
    d.style.cssText='position:fixed;z-index:99999;width:18px;height:18px;border-radius:50%;background:rgba(227,25,55,.85);border:2px solid #fff;pointer-events:none;left:0;top:0;transform:translate(-50%,-50%)';
    document.body.appendChild(d);
    window.addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'});
  });
});
await p.goto('http://127.0.0.1:5173/');
await p.waitForTimeout(1500);
const click = async (text)=>{
  const l = p.locator('#debugControls label', {hasText:text}).first();
  await l.hover(); await p.waitForTimeout(250); await l.click(); await p.waitForTimeout(1400);
};
for (const t of ['Driver door','Passenger door','Rear left door','Hood','Liftgate']) await click(t);
await click('Headlights'); await click('engine'); await click('Locked');
await p.locator('#debugControls select').nth(1).selectOption('4WD Hi'); await p.waitForTimeout(800);
await p.locator('#debugControls select').nth(0).selectOption('D'); await p.waitForTimeout(1200);
for (const t of ['Driver door','Passenger door','Rear left door','Hood','Liftgate']) await click(t);
await p.waitForTimeout(1500);
await ctx.close(); await b.close();
