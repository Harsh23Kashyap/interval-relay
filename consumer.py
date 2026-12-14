"""Two explicit interval consumers; neither repairs source data."""
from datetime import date,datetime,timezone,timedelta
from fractions import Fraction
import re
S=10**15
FACTORS={'ps':10**3,'ns':10**6,'us':10**9,'ms':10**12,'sec':S,'min':60*S,'h':3600*S,'d':86400*S,'wk':604800*S}
PATTERN=re.compile(r'^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:\d{2})$')

def parse(text):
 m=PATTERN.fullmatch(text)
 if not m:raise ValueError('Explicit RFC3339-style offset required')
 y,mo,d,h,mi,se=map(int,m.groups()[:6]);digits=m[7] or '';zone=m[8]
 if len(digits)>15 or h>23 or mi>59 or se>59:raise ValueError('Outside finite-second/fifteen-digit profile')
 day=(date(y,mo,d)-date(1970,1,1)).days
 offset=0 if zone.lower()=='z' else (1 if zone[0]=='+' else -1)*(int(zone[1:3])*60+int(zone[4:6]))
 if abs(offset)>1439:raise ValueError('Invalid offset')
 return (day*86400+h*3600+mi*60+se-offset*60)*S+int(digits.ljust(15,'0') or '0')

def micros(text):
 t=datetime.fromisoformat(text.upper()).astimezone(timezone.utc)-datetime(1970,1,1,tzinfo=timezone.utc)
 return (t.days*86400+t.seconds)*S+t.microseconds*10**9

def normalize(doc,mode='exact'):
 parser=parse if mode=='exact' else micros
 unknown=[key for key in ['start_date_time','end_date_time'] if doc.get(key,'').endswith('-00:00')]
 def result(state,start=None,end=None):return {'state':state,'start_fs':str(start) if start is not None else None,'end_fs':str(end) if end is not None else None,'duration_fs':str(end-start) if start is not None and end is not None else None,'unknown_local_offset_fields':unknown}
 try:
  if 'duration' in doc:
   value=Fraction(str(doc['duration']['value']));unit=doc['duration']['unit']
   if value<0:return result('temporal_order_rejected')
   if unit not in FACTORS:return result('needs_policy')
   width=value*FACTORS[unit]
   if width.denominator!=1:return result('needs_policy')
   width=int(width)
   if mode=='microsecond':
    td=timedelta(seconds=float(value)*FACTORS[unit]/S);width=(td.days*86400+td.seconds)*S+td.microseconds*10**9
   if 'start_date_time' in doc:start=parser(doc['start_date_time']);end=start+width
   else:end=parser(doc['end_date_time']);start=end-width
  elif 'start_date_time' in doc and 'end_date_time' in doc:start=parser(doc['start_date_time']);end=parser(doc['end_date_time'])
  else:return result('needs_policy')
  return result('temporal_order_rejected' if end<start else 'resolved',start,end)
 except (ValueError,OverflowError,TypeError,KeyError):return result('needs_policy')
