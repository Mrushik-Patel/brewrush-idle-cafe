import {WorldClient,validCityId} from './WorldClient.js';
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const btn=(text,action,kind='cream')=>{const b=node('button','btn btn-'+kind,text);b.type='button';b.onclick=action;return b;};
const counts=c=>c.cafes+' cafés · '+c.factories+' factories · '+c.properties+' properties';
export class WorldDirectory {
  constructor({getState,onVisit,client=new WorldClient()}){this.getState=getState;this.onVisit=onVisit;this.client=client;this.generation=0;}
  mount(container){
    this.container=container;this.cities=[];this.mine=null;this.cursor=null;this.message='';this.busy=false;this.online=false;this.mode='browse';
    this.render();this.refresh();
  }
  unmount(){this.generation++;this.container=null;this.busy=false;}
  async run(action,success){
    if(this.busy||!this.container)return;
    this.busy=true;const generation=++this.generation;this.message='';this.render();
    try{const result=await action();if(this.generation!==generation||!this.container)return;this.online=true;this.busy=false;success(result);}
    catch(e){if(this.generation!==generation||!this.container)return;this.message=e.message||'World service unavailable.';this.busy=false;}
    if(this.generation===generation&&this.container)this.render();
  }
  refresh(){return this.run(()=>Promise.all([this.client.list(),this.client.mine()]),([page,mine])=>{this.cities=page.cities;this.mine=mine;this.cursor=page.nextCursor;});}
  more(){return this.run(()=>this.client.list(this.cursor),page=>{const seen=new Set(this.cities.map(c=>c.id));this.cities.push(...page.cities.filter(c=>!seen.has(c.id)));this.cursor=page.nextCursor;});}
  share(){return this.run(()=>this.client.publish(this.getState()),city=>{this.mine=city;this.message='City shared. Other players can visit this saved layout.';});}
  unshare(){return this.run(()=>this.client.remove(),()=>{this.cities=this.cities.filter(c=>c.id!==this.mine?.id);this.mine=null;this.message='Your public city was removed. Solo progress is unchanged.';});}
  visit(id){return this.run(()=>this.client.visit(id),result=>{this.onVisit(result);});}
  render(){
    const wrap=this.container;if(!wrap)return;
    const scroll=wrap.scrollTop,oldCode=wrap.querySelector('#world-code-input')?.value||'';wrap.replaceChildren();
    const switcher=node('div','world-switcher');
    const explore=btn('Explore cities',()=>{this.mode='browse';wrap.scrollTop=0;this.render();},this.mode==='browse'?'sage':'cream');explore.id='world-explore';
    const shareMode=btn('My shared city',()=>{this.mode='share';wrap.scrollTop=0;this.render();},this.mode==='share'?'sage':'cream');shareMode.id='world-share-tab';
    explore.setAttribute('aria-pressed',String(this.mode==='browse'));shareMode.setAttribute('aria-pressed',String(this.mode==='share'));
    switcher.append(explore,shareMode);wrap.append(switcher);
    const status=node('p','world-status',this.message||(this.busy?'Connecting to world cities…':this.online?'Real player snapshots · Read only':'World server unavailable. Solo gameplay still works.'));status.id='world-status';status.setAttribute('role','status');
    if(this.mode==='share'){
      const own=node('section','world-share');
      own.append(node('h3','',this.mine?'Your shared city':'Share your city'));
      own.append(node('p','',this.mine?counts(this.mine):'Optional: publish café buildings, equipment, staffing and owned sites under a generated city name. Cash, gems and personal details stay on your device.'));
      if(this.mine){
        const code=node('input','world-input');code.readOnly=true;code.value=this.mine.id;code.setAttribute('aria-label','Your public city code');code.onfocus=()=>code.select();own.append(code);
        const actions=node('div','world-actions');const update=btn('Update snapshot',()=>this.share(),'sage'),remove=btn('Remove sharing',()=>this.unshare());update.id='world-share';remove.id='world-remove';update.disabled=remove.disabled=this.busy;actions.append(update,remove);own.append(actions);
      }else{
        const publish=btn('Share my city',()=>this.share(),'sage');publish.id='world-share';publish.disabled=this.busy||!this.online;own.append(publish);
      }
      wrap.append(own,status);
    }else{
      const header=node('div','world-list-header');header.append(status);
      const refresh=btn(this.busy?'…':'Refresh',()=>this.refresh());refresh.id='world-refresh';refresh.disabled=this.busy;header.append(refresh);wrap.append(header);
      const others=this.cities.filter(c=>c.id!==this.mine?.id);
      if(this.online&&!this.busy&&!others.length)wrap.append(node('p','world-empty','No other cities shared yet. Ask a friend to share theirs.'));
      for(const c of others){
        const row=node('article','city-directory-row world-city-row');row.dataset.worldCity=c.id;
        row.append(node('h3','',c.name),node('p','',counts(c)),node('small','',new Date(c.updatedAt).toLocaleDateString()));
        const visit=btn('Visit city',()=>this.visit(c.id),'sage');visit.disabled=this.busy;row.append(visit);wrap.append(row);
      }
      if(this.cursor){const more=btn('More cities',()=>this.more());more.disabled=this.busy;wrap.append(more);}
      const lookup=node('form','world-code');const input=node('input','world-input');input.id='world-code-input';input.placeholder='32-character city code';input.maxLength=32;input.autocomplete='off';input.spellcheck=false;input.value=oldCode;input.setAttribute('aria-label','City code');
      const go=btn('Visit',()=>{},'sage');go.type='submit';go.disabled=this.busy||!this.online;lookup.onsubmit=e=>{e.preventDefault();const id=input.value.trim().toLowerCase();if(!validCityId(id)){this.message='Enter the full city code.';this.render();return;}this.visit(id);};lookup.append(input,go);wrap.append(lookup);
    }
    wrap.scrollTop=scroll;
  }
}
