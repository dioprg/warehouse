/* Node.js 기본 모듈만 사용하여 데모 HTML과 SVG를 재생성. */
const fs=require('fs'),path=require('path'),m=require('./src/robot-map.js');
const put=(name,data)=>fs.writeFileSync(path.join(__dirname,name),data,'utf8');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
put('index.html',read('src/demo-template.html').replace('/*__ROBOT_MAP_SOURCE__*/',()=>read('src/robot-map.js')));
const save=(name,robots,options)=>put('svg/'+name+'.svg',m.renderSvg(robots,options));
save('grid-map',m.DEFAULTS,{animate:false});save('grid-map-animated',m.DEFAULTS,{});
save('robot-states',[{id:'EMPTY',col:1,row:1,battery:85},{id:'LOADED',col:5,row:1,battery:48,loaded:true},{id:'LOW BATTERY',col:1,row:3,battery:18,loaded:true},{id:'ERROR',col:5,row:3,battery:78,loaded:true,error:true}],{cols:8,rows:5,cell:72,animate:false});
save('robot-rotation',[{id:'0°',col:1,row:1,angle:0,loaded:true,battery:85},{id:'90°',col:6,row:1,angle:90,loaded:true,battery:85},{id:'180°',col:2,row:4,angle:180,loaded:true,battery:85},{id:'270°',col:6,row:4,angle:270,loaded:true,battery:85}],{cols:8,rows:6,cell:72,animate:false});
save('robot-transfer',[{id:'01 · EMPTY',col:1,row:1,angle:0,battery:85,target:true},{id:'02 · EXTENDED',col:1,row:3,angle:0,battery:85,target:true,extension:1,status:'transferring'},{id:'03 · GRIPPED',col:5,row:1,angle:0,battery:85,loaded:true,extension:1,status:'transferring'},{id:'04 · LOADED',col:5,row:3,angle:0,battery:85,loaded:true}],{cols:9,rows:5,cell:68,animate:false});
save('robot-single',[{id:'R-001',col:0,row:0,angle:0,battery:85,loaded:true}],{cols:2,rows:1,cell:100,margin:24,animate:false});
