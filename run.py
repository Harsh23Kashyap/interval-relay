from pathlib import Path
from collections import Counter
import json,sys
from schema_gate import validators
from consumer import normalize

def main(dest):
 out=Path(dest);out.mkdir(parents=True,exist_ok=False);vs=validators();cases=json.loads(Path('cohort.json').read_text())['rows'];results=[];counts={};primary={}
 official=[]
 for fixture in json.loads(Path('data/source/official-fixtures.json').read_text()):
  accepted=vs[fixture['source']].is_valid(fixture['document']);assert accepted==fixture['expected_schema_accept'],fixture['path'];official.append({'source':fixture['source'],'path':fixture['path'],'accepted':accepted,'matches_source_contract':True})
 for row in cases:
  doc=row['document'];gates={f:v.is_valid(doc) for f,v in vs.items()};exact=normalize(doc) if any(gates.values()) else None;micro=normalize(doc,'microsecond') if any(gates.values()) else None;string_order=doc['end_date_time']>=doc['start_date_time'] if row['kind']=='endpoints' else None;results.append({'id':row['id'],'schema_accept':gates,'exact':exact,'microsecond':micro,'string_order_accept':string_order})
 for family in vs:
  c=Counter();p=Counter()
  for row,res in zip(cases,results):
   if not res['schema_accept'][family]:c['schema_rejected']+=1;continue
   c['accepted']+=1;c['reference_'+row['reference']['state']]+=1
   for mode in ['exact','microsecond']:
    c[mode+'_state_'+res[mode]['state']]+=1
    if res[mode]['state']!=row['reference']['state']:c[mode+'_state_disagreements']+=1
    if row['reference']['state']=='resolved':
     p[mode+'_eligible']+=1
     if all(res[mode][k]==row['reference'][k] for k in ['state','start_fs','end_fs','duration_fs']):p[mode+'_all_exact']+=1
   if row['kind']=='endpoints' and res['string_order_accept']!=(row['reference']['state']=='resolved'):c['string_order_disagreements']+=1
  counts[family]=dict(c);primary[family]=dict(p)
 analysis={'case_count':len(cases),'source_contracts':len(official),'counts':counts,'primary':primary,'interpretation':'Finite authored interoperability fixtures; not prevalence, clinical outcomes, standards certification or a schema vulnerability claim.'}
 (out/'cases.json').write_text(json.dumps(results,separators=(',',':'))+'\n');(out/'analysis.json').write_text(json.dumps(analysis,indent=2)+'\n');(out/'official-contracts.json').write_text(json.dumps(official,indent=2)+'\n');print(json.dumps(analysis,indent=2))
if __name__=='__main__':main(sys.argv[1])
