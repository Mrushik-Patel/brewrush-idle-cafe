// Project actual city assets to ownership boards. Prefer a board immediately
// above the world anchor; a selected site may shift around the HUD while
// keeping its pointer on the roof, never obscuring existing controls.
export function placeCityLabels(markers,{width,height,top=0,bottom=0,excluded=[],labelWidth=148,labelHeight=44}){
 const overlap=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
 const results=[];
 for(const m of [...markers].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))){
   if(!m.visible||m.x<0||m.x>width||m.y<0||m.y>height)continue;
   const clampX=x=>Math.max(4,Math.min(width-labelWidth-4,x));
   const baseX=clampX(m.x-labelWidth/2),baseY=m.y-labelHeight-8;
   const candidates=[[baseX,baseY,false]];
   if(m.owned||m.priority>=120){
     // Keep the selected asset discoverable even beside the objective banner.
     for(const delta of [-labelWidth*.48,labelWidth*.48])candidates.push([clampX(baseX+delta),baseY,false]);
     const below=Math.max(top+3,m.y+8);
     for(const x of [baseX,clampX(baseX-labelWidth*.48),clampX(baseX+labelWidth*.48)])candidates.push([x,below,true]);
   }
   for(const [l,t,below] of candidates){
     if(t<top+3||t+labelHeight>height-bottom-3)continue;
     const box={left:l,right:l+labelWidth,top:t,bottom:t+labelHeight};
     if(excluded.some(r=>overlap(box,r))||results.some(r=>overlap(box,r.box)))continue;
     results.push({...m,box,below,arrowX:Math.max(10,Math.min(labelWidth-10,m.x-l))});break;
   }
 }
 return results;
}
