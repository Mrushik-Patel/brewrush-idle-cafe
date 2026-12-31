import {WorldClient,validCityId} from './WorldClient.js';
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const btn=(text,action,kind='cream')=>{const b=node('button','btn btn-'+kind,text);b.type='button';b.onclick=action;return b;};
const counts=c=>'Shared café layout · Read-only';
export class WorldDirectory {
  constructor({getState,onVisit,client=new WorldClient()}){this.getState=getState;this.onVisit=onVisit;this.client=client;this.generation=0;}
  mount(container){
    this.container=container;this.cities=[];this.mine=null;this.cursor=null;this.message='';this.busy=false;this.online=false;this.mode='browse';this.demos=[];
    this.render();this.refresh();
  }
  unmount(){this.generation++;this.container=null;this.busy=false;}
  async run(action,success){
    if(this.busy||!this.container)return;
    this.busy=true;const generation=++this.generation;this.message='';this.render();
    try{const result=await action();if(this.generation!==generation||!this.container)return;this.online=true;this.busy=false;success(result);}
    catch(e){if(this.generation!==generation||!this.container)return;this.online=false;this.message=e.message||'World service unavailable.';this.busy=false;}
    if(this.generation===generation&&this.container)this.render();
  }
  refresh(){return this.run(()=>Promise.all([this.client.list(),this.client.mine(),this.client.demos()]),([page,mine,demos])=>{this.cities=page.cities;this.mine=mine;this.demos=demos;this.cursor=page.nextCursor;});}
  more(){return this.run(()=>this.client.list(this.cursor),page=>{const seen=new Set(this.cities.map(c=>c.id));this.cities.push(...page.cities.filter(c=>!seen.has(c.id)));this.cursor=page.nextCursor;});}
  share(){return this.run(()=>this.client.publish(this.getState()),city=>{this.mine=city;this.message='Café shared. Other players can visit this saved layout.';});}
  unshare(){return this.run(()=>this.client.remove(),()=>{this.cities=this.cities.filter(c=>c.id!==this.mine?.id);this.mine=null;this.message='Your public café was removed. Solo progress is unchanged.';});}
  visit(id){return this.run(()=>this.client.visit(id),result=>{this.onVisit(result);});}
  render(){
    const wrap=this.container;if(!wrap)return;
    const scroll=wrap.scrollTop,oldCode=wrap.querySelector('#world-code-input')?.value||'';wrap.replaceChildren();
    const switcher=node('div','world-switcher');
    const explore=btn('Players',()=>{this.mode='browse';wrap.scrollTop=0;this.render();},this.mode==='browse'?'sage':'cream');explore.id='world-explore';
    const shareMode=btn('Share',()=>{this.mode='share';wrap.scrollTop=0;this.render();},this.mode==='share'?'sage':'cream');shareMode.id='world-share-tab';
    explore.setAttribute('aria-pressed',String(this.mode==='browse'));shareMode.setAttribute('aria-pressed',String(this.mode==='share'));
    const friends=btn('Friends',()=>{this.mode='friends';this.render();},this.mode==='friends'?'sage':'cream');friends.id='world-friends';
    const demo=btn('Demos',()=>{this.mode='demo';this.render();},this.mode==='demo'?'sage':'cream');demo.id='world-demos';
    switcher.append(explore,friends,demo,shareMode);wrap.append(switcher);
    const status=node('p','world-status',this.message||(this.busy?'Connecting to player cafés…':this.online?'Real player snapshots · Read only':'World server unavailable. Reconnect to visit.'));status.id='world-status';status.setAttribute('role','status');
    if(this.mode==='share'){
      const own=node('section','world-share');
      own.append(node('h3','',this.mine?'Your shared café':'Share your café'));
      own.append(node('p','',this.mine?counts(this.mine):'Optional: share the visual café, equipment and staff under a generated café name. Cash, gems and personal details stay on your device.'));
      if(this.mine){
        const code=node('input','world-input');code.readOnly=true;code.value=this.mine.id;code.setAttribute('aria-label','Your public café code');code.onfocus=()=>code.select();own.append(code);
        const actions=node('div','world-actions');const update=btn('Update snapshot',()=>this.share(),'sage'),remove=btn('Remove sharing',()=>this.unshare());update.id='world-share';remove.id='world-remove';update.disabled=remove.disabled=this.busy;actions.append(update,remove);own.append(actions);
      }else{
        const publish=btn('Share my café',()=>this.share(),'sage');publish.id='world-share';publish.disabled=this.busy||!this.online;own.append(publish);
      }
      wrap.append(own,status);
    }else if(this.mode==='demo'){
      wrap.append(status,node('p','world-empty','Practice visiting these curated example cafés. They are not real players.'));
      for(const d of this.demos){const row=node('article','city-directory-row');row.dataset.demo=d.id;row.append(node('h3','',d.name),node('p','','DEMO · '+['Street cart','Cozy café','Covered terrace','Rooftop café','Flagship café'][d.tier]));
        const b=btn('Visit demo café',()=>this.run(()=>this.client.demo(d.id),r=>this.onVisit(r)),'sage');b.disabled=this.busy||!this.online;row.append(b);wrap.append(row);}
    }else{
      const header=node('div','world-list-header');header.append(status);
      const refresh=btn(this.busy?'…':'Refresh',()=>this.refresh());refresh.id='world-refresh';refresh.disabled=this.busy;header.append(refresh);wrap.append(header);
      const friends=this.client.friends();const others=this.mode==='friends'?friends.filter(id=>id!==this.mine?.id).map(id=>this.cities.find(c=>c.id===id)||{id,name:'BrewRush Café '+id.slice(0,8).toUpperCase()}):this.cities.filter(c=>c.id!==this.mine?.id);
      if(this.online&&!this.busy&&!others.length)wrap.append(node('p','world-empty','No cafés here yet. Visit a demo or add a real friend’s café code.'));
      for(const c of others){
        const row=node('article','city-directory-row world-city-row');row.dataset.worldCity=c.id;
        row.append(node('h3','',c.name),node('p','',counts(c)),node('small','',c.updatedAt?new Date(c.updatedAt).toLocaleDateString():'Saved café code'));
        const visit=btn('Visit café',()=>this.visit(c.id),'sage');visit.disabled=this.busy;const save=btn(friends.includes(c.id)?'Remove friend':'Save friend',()=>{this.client.toggleFriend(c.id);this.render();});row.append(visit,save);wrap.append(row);
      }
      if(this.cursor&&this.mode==='browse'){const more=btn('More cafés',()=>this.more());more.disabled=this.busy;wrap.append(more);}
      const lookup=node('form','world-code');const input=node('input','world-input');input.id='world-code-input';input.placeholder='32-character café code';input.maxLength=32;input.autocomplete='off';input.spellcheck=false;input.value=oldCode;input.setAttribute('aria-label','Café code');
      const go=btn('Visit',()=>{},'sage');go.type='submit';go.disabled=this.busy||!this.online;lookup.onsubmit=e=>{e.preventDefault();const id=input.value.trim().toLowerCase();if(!validCityId(id)){this.message='Enter the full café code.';this.render();return;}this.visit(id);};lookup.append(input,go);if(this.mode==='friends'){const add=btn('Add friend',()=>{const id=input.value.trim().toLowerCase();if(!validCityId(id)){this.message='Enter the full café code.';this.render();return;}this.run(()=>this.client.visit(id),()=>{if(!this.client.friends().includes(id))this.client.toggleFriend(id);this.message='Friend saved.';});});add.disabled=this.busy||!this.online;lookup.append(add);}wrap.append(lookup);
    }
    wrap.scrollTop=scroll;
  }
}
