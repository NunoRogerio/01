"""How much does a minute weigh? Every wildfire in the national list that says when the first crew arrived (NIFC, WFIGS), to measure how often a fire outgrows
CAL FIRE's own goal (10 acres, 4 ha) by how long the first crew took and by how big the fire was when they got there.
attack.json: the rows. Run once; months.py reads it."""
import json,os,urllib.parse,urllib.request
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');P=os.path.join(WORLD,'attack.json')
B='https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations/FeatureServer/0/query?'
F='FireDiscoveryDateTime,InitialResponseDateTime,DiscoveryAcres,InitialResponseAcres,IncidentSize,FinalAcres,POOState,PredominantFuelGroup,FireCause,POOProtectingAgency,ContainmentDateTime'
if __name__=='__main__':
    out=[];o=0
    while True:
        q=dict(where="IncidentTypeCategory='WF' AND InitialResponseDateTime IS NOT NULL",outFields=F,outSR=4326,resultOffset=o,resultRecordCount=2000,orderByFields='OBJECTID',f='json')
        r=json.load(urllib.request.urlopen(B+urllib.parse.urlencode(q),timeout=90))['features'];out+=[dict(a['attributes'],x=(a.get('geometry')or{}).get('x'),la=(a.get('geometry')or{}).get('y')) for a in r];o+=2000
        if len(r)<2000: break
    json.dump(out,open(P,'w'));print('rows',len(out))
