// [id, title, who, seconds per beat, [[onset, midi]...]]  public-domain tunes only
const z=(o,m)=>o.map((x,i)=>[x,m[i]]),seq=n=>[...Array(n).keys()];
module.exports=[
['fifth','Symphony No. 5','Beethoven, 1808',.24,z([0,1,2,3],[67,67,67,63])],
['row','Row, Row, Row Your Boat','American, 1852',.24,z([0,3,6,8,9],[60,60,60,62,64])],
['twinkle','Twinkle, Twinkle, Little Star','French, 1761',.42,z(seq(7),[60,60,67,67,69,69,67])],
['birthday','Happy Birthday','Patty and Mildred Hill, 1893',.3,z([0,1,2,4,6,8],[67,67,69,67,72,71])],
['london','London Bridge','English, 1700s',.22,z([0,3,4,6,8,10,12],[67,69,67,65,64,65,67])],
['ode','Ode to Joy','Beethoven, 1824',.38,z(seq(8),[64,64,65,67,67,65,64,62])],
['frere','Frère Jacques','French, 1700s',.38,z(seq(8),[65,67,69,65,65,67,69,65])],
['deck','Deck the Halls','Welsh, 1500s',.18,z([0,3,4,6,8,10,12,14],[72,70,69,67,65,67,69,65])],
['elise','Für Elise','Beethoven, 1810',.24,z(seq(9),[76,75,76,75,76,71,74,72,69])],
['king','In the Hall of the Mountain King','Grieg, 1875',.24,z([0,1,2,3,4,5,6,8,9,10],[59,61,62,64,66,62,66,65,61,65])],
['silent','Silent Night','Franz Gruber, 1818',.3,z([0,3,4,6,12],[67,69,67,64,67])],
['wish','We Wish You a Merry Christmas','English',.24,z([0,2,4,5,6,7,8,10],[62,67,67,69,67,66,64,64])],
['jingle','Jingle Bells','James Pierpont, 1857',.26,z([0,1,2,4,5,6,8,9,10,11,12],[64,64,64,64,64,64,64,67,60,62,64])],
['nacht','Eine kleine Nachtmusik','Mozart, 1787',.2,z([0,3,4,7,8,9,10,11,12],[67,62,67,62,67,62,67,71,74])],
['saints','When the Saints Go Marching In','American',.26,z([0,1,2,3,8,9,10,11],[60,64,65,67,60,64,65,67])],
['syne','Auld Lang Syne','Scottish, 1788',.24,z([0,2,5,6,8,10,13,14,16],[60,65,65,65,69,67,65,67,69])],
];
