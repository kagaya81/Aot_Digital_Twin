# every numbered marker on the site plan: number, name as in the legend, zone, positions. Rough reads below are snapped to the printed circles.
# usage: facs.py <site plan image> <dx> <dy>   (dx, dy: shift from that image to the model's plan pixels); writes facs.json
import sys,json,os,cv2,numpy as np
Z={'The Grand Drop Off':[(1,'Main Drop Off',(601,1017)),(2,'Courtyard Water Feature',(809,1001)),(3,'Grand Lobby',(607,929)),(4,'Reading Room',(494,881)),(5,'Meeting Room',(714,805)),(6,'Multi Purpose Room',(760,888)),(7,'Fern Garden',(811,862)),(8,'Game Room 1',(507,911)),(9,'Game Room 2',(515,938)),(10,'Waiting Lounge',(587,862),(637,845)),(11,'Water Courtyard',(607,807)),(12,'Forest Grove',(593,767)),(13,'Water Stream Pavilion 1',(532,789)),(14,'Water Stream Pavilion 2',(646,748))],
'Forest Valley':[(15,'Forest Pool',(960,938)),(16,'Bubble Pool',(1038,866)),(17,'Calm Pool',(1102,813)),(18,'Pool Deck',(911,917),(1124,779)),(19,'Tranquil Water Garden',(1239,726)),(20,'Waterfront Dining Pavilion',(1305,764)),(21,'Alfresco Pavilion',(1255,637)),(22,'Family BBQ Pavilion',(1233,562)),(23,'Rock Climbing Wall',(1290,596)),(24,'Family Lawn',(1169,522)),(25,'Cocoon Cabana',(1055,414),(1100,443),(1106,487)),(26,'Forest Adventure Trail',(1113,380))],
'Forest Hideaway':[(27,'Lazy Pod',(912,208),(921,312)),(28,'Treehouse Pod',(1029,298)),(29,'Aqua Gym',(947,274)),(30,'Spa Bed',(960,228)),(31,'Spa Seats',(918,252)),(32,'Foot Massage Pool',(865,291)),(33,'Water Bed',(791,388)),(34,'Family Pool',(680,430)),(35,'Family Deck',(707,463)),(36,'Main Deck',(672,388)),(37,'Party Pavilion 1',(699,107)),(38,'Party Pavilion 2',(724,135)),(39,'Recreational Tennis Court',(859,161)),(40,'Function Room 1 (Clubhouse Level 2)',(611,375)),(41,'Function Room 2 (Clubhouse Level 2)',(690,357)),(42,'Function Room 3 (Clubhouse Level 2)',(716,299)),(43,'Gymnasium (Clubhouse Level 2)',(751,225)),(44,'Kids Water Play',(685,156)),(45,'Kids Pool',(675,210)),(46,'Poolside Retreat',(699,319)),(47,'Changing Rooms',(713,254),(748,786)),(48,'Floating Cabana',(233,607),(296,585),(359,566),(422,543),(247,644),(309,622),(372,602),(435,580)),(49,'The Grand Alley',(336,596)),(50,'Cabana Park',(606,611),(637,661)),(51,'Water Courtyard',(515,684)),(52,'Lounge',(482,638))],
'Forest Creek':[(53,'50m Lap Pool',(290,872)),(54,'Pool Deck',(428,856)),(55,'Tot Play',(67,906)),(56,'Fitness Park',(197,1006)),(57,'Swing Garden',(267,1027)),(58,'Forest Hammock',(854,634)),(59,'Forest Deck',(976,576),(766,684)),(60,'Water Oasis',(931,623),(815,681)),(61,'Yoga Lawn',(1126,558))],
'Private Villa':[(62,'Putting Green',(121,512)),(63,'Play Lawn',(140,395)),(64,'Adventure Playground',(166,313)),(65,'Forest Villa Dining',(256,328)),(66,'Forest Gourmet Dining',(355,322)),(67,'Spa Pool',(267,296)),(68,'Dip Pool',(341,295)),(69,'Forest Creek',(239,365)),(70,'Jogging Trail',(332,375))],
'Ancillary':[('A','Genset',(1343,700)),('B','Bin Centre (B1)',(1018,263)),('C','Side Gate',(303,1125)),('D','Guardhouse',(572,966)),('E','Management Office',(524,968)),('F','Ventilation Shaft',(933,159),(472,307),(98,604),(43,960),(1184,426),(1136,479),(1178,564),(1279,577),(1331,661),(1263,829),(992,1174)),('G','Substation (B1)',(1299,681)),('H','Water Tank (Roof)',(199,543),(531,430),(663,575),(818,484),(458,720),(515,703),(140,836),(266,972),(460,920),(769,792),(946,699),(989,671),(1213,899),(1058,1028)),('I','Bicycle Park',(119,998))]}
f,dx,dy=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);im=cv2.imread(f);k=4;out=[];vis=im.copy()
for z,L in Z.items():
    for n,name,*P in L:
        q=[]
        for x,y in P:
            a=16;x0,y0=max(0,x-a),max(0,y-a);c=cv2.resize(im[y0:y+a,x0:x+a],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
            h=cv2.HoughCircles(cv2.cvtColor(c,cv2.COLOR_BGR2GRAY),cv2.HOUGH_GRADIENT,1,200,param1=90,param2=14,minRadius=32,maxRadius=44)
            X,Y=(x,y)
            if h is not None:
                u,v,r=h[0][0];X,Y=x0+u/k-.4,y0+v/k-.4
            if h is None or abs(X-x)+abs(Y-y)>7:print('check',n,name,(x,y),(round(X),round(Y)))
            if abs(X-x)+abs(Y-y)>7:X,Y=x,y
            q.append([round(X+dx),round(Y+dy)]);cv2.circle(vis,(round(X),round(Y)),12,(255,0,255),1);cv2.putText(vis,str(n),(round(X)+11,round(Y)-8),0,.42,(0,0,255),1,cv2.LINE_AA)
        out.append([str(n),name,z,q])
for o in out:
    if o[0]=='25':o[3]=[[1056,578],[1118,599],[1124,638]]   # the discs themselves, not the numbers beside them
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','facs.json'),'w'),separators=(',',':'))
print(len(out),sum(len(o[3]) for o in out))
if len(sys.argv)>4:cv2.imwrite(sys.argv[4],vis)
