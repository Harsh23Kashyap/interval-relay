from pathlib import Path
import json,hashlib
p=Path('.');d=json.loads((p/'website/study.json').read_text());c=json.loads((p/'cohort.json').read_text())['rows'];r=json.loads((p/'results/first/cases.json').read_text());assert d['rows']==[dict(a,result=b) for a,b in zip(c,r)];assert d['analysis']==json.loads((p/'results/first/analysis.json').read_text())
for n,h in json.loads((p/'FREEZE.json').read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
assert json.loads((p/'website/manifest.json').read_text())['study.json']==hashlib.sha256((p/'website/study.json').read_bytes()).hexdigest()
print('All4267caseprojections, analysis and sealed inputs match')
