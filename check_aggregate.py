"""Independent microsecond quantization and aggregate recount from saved evidence."""
from pathlib import Path
from fractions import Fraction
from collections import Counter
import json,sys

out=Path(sys.argv[1]);cases=json.loads(Path('cohort.json').read_text())['rows'];rows=json.loads((out/'cases.json').read_text());a=json.loads((out/'analysis.json').read_text());Q=10**9;micro_checked=0
factors={'ps':1000,'ns':10**6,'us':Q,'ms':10**12,'sec':10**15,'min':60*10**15,'h':3600*10**15,'d':86400*10**15,'wk':604800*10**15}
for c,r in zip(cases,rows):
 if c['reference']['state']!='resolved' or not any(r['schema_accept'].values()):continue
 doc=c['document'];ref=c['reference'];start=int(ref['start_fs']);end=int(ref['end_fs'])
 if c['kind']=='endpoints':ms=start//Q*Q;me=end//Q*Q
 else:
  width=Fraction(str(doc['duration']['value']))*factors[doc['duration']['unit']];rounded=round(width/Q)*Q
  if 'start_date_time' in doc:ms=start//Q*Q;me=ms+rounded
  else:me=end//Q*Q;ms=me-rounded
 assert [r['microsecond'][k] for k in ['start_fs','end_fs','duration_fs']]==list(map(str,[ms,me,me-ms])),c['id'];micro_checked+=1
recount={}
for family in ['omh','ieee']:
 accepted=[(c,r) for c,r in zip(cases,rows) if r['schema_accept'][family]];primary={};triage=Counter(c['reference']['state'] for c,r in accepted)
 for method in ['exact','microsecond']:
  eligible=[(c,r) for c,r in accepted if c['reference']['state']=='resolved'];exact=sum(all(r[method][k]==c['reference'][k] for k in ['state','start_fs','end_fs','duration_fs']) for c,r in eligible);primary[method+'_eligible']=len(eligible);primary[method+'_all_exact']=exact
  assert all(r[method]['state']==c['reference']['state'] for c,r in accepted)
 assert primary==a['primary'][family]
 assert len(accepted)==a['counts'][family]['accepted'] and len(cases)-len(accepted)==a['counts'][family]['schema_rejected']
 for state,n in triage.items():assert a['counts'][family]['reference_'+state]==n
 string_disagreements=sum(r['string_order_accept']!=(c['reference']['state']=='resolved') for c,r in accepted if c['kind']=='endpoints');assert string_disagreements==a['counts'][family]['string_order_disagreements']
 recount[family]={'primary':primary,'triage':dict(triage),'string_order_disagreements':string_disagreements}
result={'microsecond_tuples_independently_checked':micro_checked,'aggregate_recount':recount,'all_passed':True};(out/'aggregate-check.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
