import seed from '../lib/seed.js';
import * as E from '../lib/engine.js';
const db = E.buildDb(seed, []);
const S = E.snapshot(db, '2025-04-11');
const ov = E.overview(S); console.log(ov);
console.table(E.campaignKpis(S).map(c=>({c:c.campaign,touch:c.touches,brands:c.brands_reached,pos:c.brands_positive,meet:c.brands_meeting,qual:c.qualified_brands,opps:c.opportunities,conf:c.confirmed,val:c.confirmed_value_inr})));
console.table(E.funnel(S));
const b=E.bottlenecks(S); console.log('qualNoOpp',b.qualified_without_opportunity.length,'stale',b.stale_negotiations.length,'unqualOpen',b.open_opportunities_on_unqualified_brands.length,'unqualAll',b.opportunities_on_unqualified_brands_total, b.stage_conversion);
for (const d of ['2025-02-07','2025-02-14','2025-02-21','2025-02-28','2025-03-15']) { const s=E.snapshot(db,d); console.log(d, E.alerts(s, Date.parse('2026-11-25')).map(a=>a.verdict+' | '+a.title).join('\n   ')); }
