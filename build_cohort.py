"""Fixed integer-femtosecond fixtures; oracle labels originate from generated instants."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json
S=10**15
OFFSETS=[0,0,0,330,-240,840,-720]
NAMES=['Z','+00:00','-00:00','+05:30','-04:00','+14:00','-12:00']
BASES=['2024-02-29T23:30:00Z','2025-03-09T06:30:00Z','2025-11-02T05:30:00Z','2025-12-31T23:30:00Z']
UNITS={'ps':10**3,'ns':10**6,'us':10**9,'ms':10**12,'sec':S,'min':60*S,'h':3600*S,'d':86400*S,'wk':604800*S,'Mo':None,'yr':None}

def stamp(fs,oi):
 sec,fraction=divmod(fs+OFFSETS[oi]*60*S,S);dt=datetime(1970,1,1,tzinfo=timezone.utc)+timedelta(seconds=sec);f=('.'+f'{fraction:015d}'.rstrip('0')) if fraction else ''
 return dt.strftime('%Y-%m-%dT%H:%M:%S')+f+NAMES[oi]

def main():
 rows=[]
 def add(kind,doc,state,start=None,end=None):
  rows.append({'id':f'T{len(rows)+1:04d}','kind':kind,'document':doc,'reference':{'state':state,'start_fs':str(start) if start is not None else None,'end_fs':str(end) if end is not None else None,'duration_fs':str(end-start) if start is not None and end is not None else None}})
 for base in BASES:
  anchor=int(datetime.fromisoformat(base).timestamp())*S
  for a in range(7):
   for b in range(7):
    for width in [-3600*S,-1000,0,1000,60*S,86400*S]:
     add('endpoints',{'start_date_time':stamp(anchor,a),'end_date_time':stamp(anchor+width,b)},'temporal_order_rejected' if width<0 else 'resolved',anchor,anchor+width)
   for end_anchor in [False,True]:
    for unit,factor in UNITS.items():
     for milli in [-1000,0,1,1000,1500]:
      value=milli/1000;doc={('end_date_time' if end_anchor else 'start_date_time'):stamp(anchor,a),'duration':{'value':value,'unit':unit}}
      if milli<0:add('duration',doc,'temporal_order_rejected');continue
      if factor is None:add('duration',doc,'needs_policy');continue
      width=milli*factor//1000;start=anchor-width if end_anchor else anchor;end=anchor if end_anchor else anchor+width;add('duration',doc,'resolved',start,end)
 for part in ['morning','afternoon','evening','night']:add('imprecise',{'date':'2024-02-29','part_of_day':part},'needs_policy')
 controls=[{}, {'start_date_time':'2025-01-01T00:00:00Z'}, {'start_date_time':'bad','end_date_time':'2025-01-01T00:00:00Z'}, {'start_date_time':'2025-02-30T00:00:00Z','end_date_time':'2025-03-01T00:00:00Z'}, {'start_date_time':'2025-01-01T00:00:00Z','duration':{'value':1,'unit':'fortnight'}}, {'start_date_time':'2025-01-01T00:00:00Z','duration':{'value':'1','unit':'sec'}}, {'start_date_time':'2025-01-01T00:00:00','end_date_time':'2025-01-01T01:00:00Z'}]
 for doc in controls:add('structural_control',doc,'schema_rejected')
 Path('cohort.json').write_text(json.dumps({'scale':'integer_femtoseconds','rows':rows},separators=(',',':'))+'\n');print(len(rows),'authoredcases')
if __name__=='__main__':main()
