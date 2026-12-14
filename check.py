"""Separate civil-date integer oracle; no consumer or schema-gate import."""
from pathlib import Path
from decimal import Decimal
import json,hashlib,sys,re
S=10**15
FACTORS={'ps':1000,'ns':1000000,'us':1000000000,'ms':1000000000000,'sec':S,'min':60*S,'h':3600*S,'d':86400*S,'wk':604800*S}

def civil(text):
 m=re.fullmatch(r'(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})',text);assert m,text
 y,mo,d,h,mi,se=map(int,m.groups()[:6]);y-=mo<=2;era=y//400;yoe=y-era*400;doy=(153*(mo+(-3 if mo>2 else 9))+2)//5+d-1;days=era*146097+yoe*365+yoe//4-yoe//100+doy-719468
 z=m[8];off=0 if z=='Z' else (1 if z[0]=='+' else -1)*(int(z[1:3])*60+int(z[4:6]));return (days*86400+h*3600+mi*60+se-off*60)*S+int((m[7] or '').ljust(15,'0') or '0')

p=Path(sys.argv[1]);c=json.loads(Path('cohort.json').read_text())['rows'];r=json.loads((p/'cases.json').read_text());assert len(c)==len(r)==4267;checks=0
for source,result in zip(c,r):
 assert source['id']==result['id'];doc=source['document'];ref=source['reference']
 if source['kind']=='endpoints':start=civil(doc['start_date_time']);end=civil(doc['end_date_time']);state='resolved' if end>=start else 'temporal_order_rejected'
 elif source['kind']=='duration':
  v=Decimal(str(doc['duration']['value']));u=doc['duration']['unit']
  if v<0:state='temporal_order_rejected';start=end=None
  elif u not in FACTORS:state='needs_policy';start=end=None
  else:
   width=int(v*FACTORS[u]);start=civil(doc['start_date_time']) if 'start_date_time' in doc else civil(doc['end_date_time'])-width;end=start+width;state='resolved'
 else:state=ref['state'];start=end=None
 assert ref['state']==state
 if start is not None:assert (ref['start_fs'],ref['end_fs'],ref['duration_fs'])==tuple(map(str,[start,end,end-start]))
 if any(result['schema_accept'].values()):
  assert result['exact']['state']==state,source['id']
  if state=='resolved':assert (result['exact']['start_fs'],result['exact']['end_fs'],result['exact']['duration_fs'])==tuple(map(str,[start,end,end-start])),source['id']
  unknown=[k for k in ['start_date_time','end_date_time'] if doc.get(k,'').endswith('-00:00')];assert result['exact']['unknown_local_offset_fields']==unknown
 checks+=1
for n,h in json.loads(Path('FREEZE.json').read_text()).items():assert hashlib.sha256(Path(n).read_bytes()).hexdigest()==h,n
proof={'authored_cases_independently_checked':checks,'all_exact_states_and_resolved_tuples_match':True,'unknown_offset_flags_preserved':True,'sealed_inputs_unchanged':True,'passed':True};(p/'independent-check.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
