const fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8').trim();
function build(){
  return read('index.src.html')
    .replace('/*CSS*/',()=>read('design.css'))
    .replace('/*ENGINE*/',()=>read('core.js')+'\n'+read('visual.js'))
    .replace('/*UI*/',()=>read('ui.js'))+'\n';
}
if(require.main===module){
  if(process.argv[2]==='--stdout') process.stdout.write(build());
  else fs.writeFileSync('Due First.html',build(),{flag:'wx'});
}
module.exports=build;
