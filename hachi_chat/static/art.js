function paint(c,face=false){
const w=face?160:1440,h=face?160:420;c.width=w*2;c.height=h*2;let g=c.getContext('2d');g.scale(2,2)
function path(d,col,line,width=2){let p=new Path2D(d);if(col){g.fillStyle=col;g.fill(p)}if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p)}}
function oval(x,y,a,b,col){g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle=col;g.fill()}
function box(x,y,a,b,col){g.fillStyle=col;g.fillRect(x,y,a,b)}
function place(x,y,s,fn){g.save();g.translate(x,y);g.scale(s,s);fn();g.restore()}
const ink='#433d36',white='#fff9e8',brown='#ba7d48'
function squirrel(){
g.lineJoin='round';g.lineCap='round'
path('M111 134 Q164 125 146 73 C145 43 116 48 125 75 Q139 96 104 107Z',brown,ink,4)
path('M132 60 Q141 62 141 76',null,'#edb977',5)
path('M35 101 Q13 114 19 142 L113 142 Q124 113 100 99',white,ink,4)
path('M31 61 C4 31 29 13 46 40 Q68 28 91 39 C111 10 136 36 113 63 C145 120 4 124 31 61',brown,ink,4)
oval(31,44,7,9,'#eeac8a');oval(107,44,7,9,'#eeac8a')
path('M69 67 C29 26 1 104 69 105 C137 104 112 26 69 67',white)
for(let x of [47,91]){oval(x,72,6,8,ink);oval(x-1,69,2,2,'white');oval(x+(x>60?9:-9),85,7,4,'#ffae8b')}
oval(69,80,4,3,ink);path('M62 85 Q66 91 69 85 Q73 91 77 85',null,ink,2.5)
path('M39 104 Q69 116 100 103 L102 114 Q71 132 36 114Z','#188163',ink,3)
path('M88 116 L105 113 L113 134 L98 137Z','#158564',ink,3)
path('M48 37 Q63 18 89 36 Q70 45 48 37','#409960',ink,3)
path('M69 33 Q70 19 83 17',null,ink,3)
for(let x of [36,94]){oval(x,140,14,9,ink);oval(x,140,11,7,'#dfaa70')}
}
if(face){place(4,-4,1,squirrel);return}
let grad=g.createLinearGradient(0,0,0,400);grad.addColorStop(0,'#d7f2f4');grad.addColorStop(1,'#fffae7');g.fillStyle=grad;g.fillRect(0,0,w,h)
oval(1168,123,55,55,'#ffcb76')
function cloud(x,y,s){place(x,y,s,()=>path('M0 0 Q0 -14 23 -14 C28 -50 73 -49 80 -24 Q102 -30 113 -12 Q143 -13 146 0Z','#fffef4'))}
cloud(76,81,.88);cloud(290,139,.56);cloud(1242,75,.72);cloud(1056,150,.55);cloud(905,55,.46)
path('M0 184 Q98 134 232 216 L371 194 Q458 184 579 230 L794 228 Q921 177 969 179 Q1094 208 1170 174 Q1263 125 1440 170 V420 H0Z','#abd9cf')
path('M0 142 Q65 118 184 172 Q315 230 461 243 Q680 261 926 231 Q1050 216 1154 198 Q1275 172 1440 104V420H0Z','#7ac0b1')
path('M0 197 Q139 169 272 238 Q410 296 651 296 L945 310 Q1142 204 1237 213 Q1357 202 1440 150 V420 H0Z','#499f90')
function pine(x,y,s,color){place(x,y,s,()=>{box(-1.4,-16,3,18,'#42796a');path('M0 -66L-13 -37H-9L-18 -21H-13L-23 -6H23L13 -21H18L9 -37H13Z',color)})}
for(let i=0;i<50;i++){let x=i*31;pine(x,260-60*Math.cos(x/228),.35+i%4*.08,'#499f90')}
function house(x,y,s,col,roof){place(x,y,s,()=>{box(0,-43,65,46,col);path('M-7 -41 L15 -61 H57L73 -41Z',roof);path('M0 -41 L17 -59 L34 -41V2H0Z','#fff8df');for(let xx of [7,20,41,52])box(xx,-32,7,11,'#57898a');box(11,-15,11,18,'#987d62');box(40,-12,17,10,'#66989a')})}
for(let i=0;i<24;i++)house(i*65-12,309+i%3*9,.82+i%3*.11,['#e9bc83','#f6daa3','#f5ead2'][i%3],['#316c6b','#df7454','#416b7d'][i%3])
path('M0 273 Q113 297 248 339 Q465 414 753 380 Q980 399 1440 262V420H0Z','#94c979')
for(let i=0;i<16;i++){let x=i*26;pine(x-5,337+Math.sin(i/8)*49,1.1+i%3*.28,['#21796a','#398b6b','#55a361'][i%3]);pine(1440-x,320+Math.sin(i/8)*60,1+i%4*.19,['#21796a','#398b6b','#55a361'][i%3])}
house(50,368,1.42,'#ffdeab','#d96243');house(168,389,1.05,'#ffeac8','#395e69');house(1296,344,1.46,'#ffe1bc','#c75439')
path('M0 362 Q80 337 226 398 Q399 420 644 422 L1440 420V340 Q1340 395 1170 382 Q940 419 0 420Z','#409768')
path('M0 420V393Q155 366 280 420 M1110 420Q1290 390 1440 364V420','#217965')
path('M-20 41 L405 193 M-20 48L405 200',null,'#406b69',2)
place(171,118,.94,()=>{path('M-9 -9 H10M0 -9 V16',null,ink,5);path('M-32 15H32 Q40 15 40 27V66Q40 73 31 73H-31Q-40 73 -40 65V26Q-40 15 -32 15','#f46243','#805039',2);box(-38,24,76,32,'#fff3cf');for(let i=-33;i<32;i+=23)box(i,27,20,23,'#346979');box(-27,60,54,4,'#ffcc83')})
for(let [x,y] of [[352,74],[381,61],[1047,87]])place(x,y,.8,()=>path('M0 0 Q9 0 13 7Q18 0 27 0',null,'#457b79',3))
place(974,107,1.05,squirrel)
}
