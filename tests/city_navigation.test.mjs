import test from 'node:test';
import assert from 'node:assert/strict';
import {placeCityLabels} from '../src/CityNavigation.js';
const m=(id,x,y,priority=1,visible=true)=>({id,x,y,priority,visible});
test('ownership map selects higher priority boards and excludes HUD, drawers and out-of-view anchors',()=>{
 const result=placeCityLabels([m('low',300,210),m('owned',300,210,3),m('hud',200,80),m('panel',720,220),m('outside',-5,200),m('invisible',500,200,1,false)],{width:844,height:300,top:50,bottom:50,excluded:[{left:650,right:844,top:90,bottom:250}],labelWidth:116,labelHeight:42});
 assert.deepEqual(result.map(v=>v.id),['owned']);
 assert.equal(result[0].box.bottom,202);
});
test('small landscape boards stay on-screen without overlap',()=>{
 const result=placeCityLabels([m('left',5,185),m('right',835,185)],{width:844,height:288,top:48,bottom:54,labelWidth:116,labelHeight:42});
 assert.equal(result.length,2);
 assert.equal(result[0].box.left,4);
 assert.equal(result[1].box.right,840);
});
test('selected factory board can shift beside a central HUD banner',()=>{
 const result=placeCityLabels([m('factory',372,159,120)],{width:1000,height:480,top:65,bottom:80,excluded:[{left:386,right:613,top:67,bottom:113}],labelWidth:148,labelHeight:46});
 assert.equal(result.length,1);
 assert.ok(result[0].box.right<=382||result[0].box.top>=117);
});
