// Heights from authored walkable floor geometry, not from a generic hovering
// animation offset. All dimensions match the detailed venue builders.
export function walkSurfaceHeight(location,x,z){
 const inside=(x0,x1,z0,z1)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
 if(location==='cozy_cafe'){
   if(inside(-7.47,7.47,-5.95,1.35))return inside(-4.63,4.63,-4.17,.61)?.22:.20;
   if(inside(-7.8,7.8,.97,2.67))return .17;
   return .026;
 }
 if(location==='street_cart'){
   if(inside(-4.82,4.38,-4.22,.72))return .2115;
   if(inside(-11.52,8.625,.49,5.31))return .0365;
   return .010;
 }
 if(inside(-4.80,4.55,-4.20,.82))return .2095;
 if(location==='airport_lounge')return .035;
 if(location==='rooftop_cafe')return -.045;
 if(location==='beach_resort')return -.020;
 return .02;
}
