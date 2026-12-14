from pathlib import Path
import json
from jsonschema import Draft4Validator,Draft7Validator,FormatChecker
from referencing import Registry,Resource
P=Path(__file__).parent/'data/source'
BASE={'omh':'https://w3id.org/openmhealth/schemas/omh/','ieee':'https://w3id.org/ieee/ieee-1752-schema/'}

def validators():
 checker=FormatChecker();assert 'date-time' in checker.checkers,'Install jsonschema[format]; date-time checking required'
 registry=Registry()
 for family in BASE:
  for path in (P/family).glob('*.json'):
   schema=json.loads(path.read_text());resource=Resource.from_contents(schema);registry=registry.with_resource(BASE[family]+path.name,resource)
   if '$id' in schema:registry=registry.with_resource(schema['$id'],resource)
   if family=='omh':registry=registry.with_resource(BASE[family]+path.name.replace('-1.0','-1.x'),resource)
 return {f:cls({'$ref':BASE[f]+'time-interval-1.0.json'},registry=registry,format_checker=checker) for f,cls in [('omh',Draft4Validator),('ieee',Draft7Validator)]}
