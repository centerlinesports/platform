// Prints the list to the public PDF. Needs Playwright and the Inter font.
const [,,from,to]=process.argv;
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+from);await p.evaluate(()=>document.fonts.ready);
await p.pdf({path:to,preferCSSPageSize:true,tagged:true,outline:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font:8px Inter,sans-serif;color:#64748b;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>Center Line Sports · centerlinesports.app</span><span><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>'});await b.close();
