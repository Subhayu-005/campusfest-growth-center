# Builds lib/seed.js from the original RISA sponsor dataset (read-only input).
import pandas as pd, json, sys, math
SRC = sys.argv[1]
OUT = sys.argv[2]
x = pd.ExcelFile(SRC)
def ts(v):
    if v is None or (isinstance(v,float) and math.isnan(v)) or pd.isna(v): return None
    return pd.Timestamp(v).strftime('%Y-%m-%dT%H:%M:%S+05:30')
def rows(sheet, idcol, keep):
    d = x.parse(sheet)
    n0 = len(d)
    d = d.drop_duplicates(subset=[idcol], keep='first')
    out = []
    for r in d.to_dict('records'):
        o = {}
        for k in keep:
            v = r.get(k)
            if isinstance(v, pd.Timestamp): v = ts(v)
            elif isinstance(v, float) and math.isnan(v): v = None
            elif hasattr(v, 'item'): v = v.item()
            o[k] = v
        out.append(o)
    return out, n0 - len(out)

ev = x.parse('Event').iloc[0]
event = dict(event_name=ev.event_name, history_start=ts(ev.history_start)[:10], history_end=ts(ev.history_end)[:10],
             event_starts_at=ts(ev.event_starts_at), event_ends_at=ts(ev.event_ends_at), timezone=ev.timezone, currency=ev.currency)
targets,_ = rows('Targets','target_version',['target_version','effective_at','qualified_brands_goal','confirmed_partnerships_goal'])
for t in targets: t['id'] = t['target_version']
brands,_ = rows('Brands','brand_id',['brand_id','brand_name','industry','owner_id','owner_name','created_at'])
contacts,_ = rows('Sponsor contacts','contact_id',['contact_id','contact_name','job_title','brand_id','brand_name','created_at'])
camps,_ = rows('Sponsor campaigns','sponsor_campaign_id',['sponsor_campaign_id','campaign_name','channel','objective','audience','owner_id','owner_name','planned_start_at','planned_end_at','created_at'])
GROUP = {'SC01':'cold','SC02':'warm','SC03':'cold','SC04':'inbound','SC05':'warm','SC06':'cold'}
for c in camps:
    c['channel_group'] = GROUP[c['sponsor_campaign_id']]
    c['status'] = 'completed'
    c['budget_inr'] = None   # not in source data
    c['spend_inr'] = None    # not in source data
inter, d_int = rows('Sponsor interactions','interaction_id',['interaction_id','attempt_id','origin_interaction_id','brand_id','brand_name','contact_id','contact_name','sponsor_campaign_id','campaign_name','channel','event_type','outcome','summary','occurred_at','owner_id'])
qual, d_q = rows('Brand qualification','history_id',['history_id','brand_id','brand_name','qualification_status','reason','sponsor_campaign_id','source_campaign_name','effective_at'])
opps,_ = rows('Partner opportunities','opportunity_id',['opportunity_id','opportunity_name','brand_id','brand_name','primary_contact_id','primary_contact_name','sponsor_campaign_id','originating_campaign_name','support_type','created_at'])
oh, d_oh = rows('Opportunity history','history_id',['history_id','opportunity_id','opportunity_name','brand_id','brand_name','stage','proposed_value_inr','confirmed_value_inr','owner_id','owner_name','effective_at'])
acts,_ = rows('Sponsor activations','activation_id',['activation_id','brand_id','brand_name','opportunity_id','opportunity_name','attendee_campaign_id','attendee_campaign_name','activation_note','linked_at'])

team = [
 dict(id='T01', name='Riya Kapoor', role='Lead closer — warm & renewals', weekly_hours=16, in_2025_data=True),
 dict(id='T02', name='Kabir Shah', role='Inbound, local packs & ops (ran cold email in 2025)', weekly_hours=16, in_2025_data=True),
 dict(id='T03', name='Meera Iyer', role='Closer — proposals & negotiation', weekly_hours=16, in_2025_data=True),
 dict(id='T04', name='Arjun Verma', role='Invoicing, collections & sponsor servicing', weekly_hours=16, in_2025_data=False),
 dict(id='T05', name='Nisha Rao', role='Creator & referral engine', weekly_hours=16, in_2025_data=True),
 dict(id='T06', name='Shaurya Raghaw', role='Sponsorship growth lead (owner of the plan)', weekly_hours=16, in_2025_data=False),
]

seed = dict(
  meta=dict(dataset='RISA CampusFest 2025 sponsor dataset (synthetic)', built_from='Sponsor_Dataset.xlsx',
            dedup_removed=dict(interactions=d_int, qualification_history=d_q, opportunity_history=d_oh),
            default_as_of='2025-04-11'),
  event=event, targets=targets, brands=brands, contacts=contacts, campaigns=camps, interactions=inter,
  qualification_history=qual, opportunities=opps, opportunity_history=oh, activations=acts,
  team=team, payments=[], decisions=[],
)
json.dump(seed, open(OUT,'w'), ensure_ascii=False)
print({k:(len(v) if isinstance(v,list) else '-') for k,v in seed.items()}, seed['meta'])
