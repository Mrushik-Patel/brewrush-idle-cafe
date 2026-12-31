import * as THREE from 'three';

// Orthographic three-quarter isometric camera with bounded pan, pinch/wheel zoom,
// smooth focus transitions, reset support, and UI-safe gesture handling.
export class CameraController {
  constructor(domElement) {
    this.domElement = domElement;
    this.aspect = Math.max(0.4, domElement.clientWidth / Math.max(1, domElement.clientHeight));

    this.baseFrustum = this.aspect < 0.8 ? 16.5 : 12.0;
    this.zoom = 1.0;this.homeZoom=1;
    this.streetLayout = false;
    this.districtLayout=false;
    this.cityLayout=false;
    this.panelOpen = false;
    this.minZoom = 0.72;
    this.maxZoom = 1.65;

    this.target = new THREE.Vector3(0, 0.5, 0.2);
    this.desiredTarget = this.target.clone();
    this.offset = new THREE.Vector3(11.5, 13.0, 12.5);
    this.bounds = { minX: -4.2, maxX: 4.2, minZ: -3.2, maxZ: 3.4 };

    this.camera = new THREE.OrthographicCamera(
      (-this.baseFrustum * this.aspect) / 2,
      (this.baseFrustum * this.aspect) / 2,
      this.baseFrustum / 2,
      -this.baseFrustum / 2,
      0.5,
      80
    );

    this.orthographicCamera=this.camera;
    this.perspectiveCamera=new THREE.PerspectiveCamera(35,this.aspect,.4,220);

    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };
    this.activePointers = new Map();
    this.lastPinchDist = 0;

    this._applyFrustum();
    this._updateCameraPos();
    this._bindEvents();
  }

  _applyFrustum() {
    if(this.cityLayout){
      const t=THREE.MathUtils.smoothstep(1-this.zoom,0,.67);
      this.offset.set(13.7*(1-t*.35),18.0+t*14,19.5*(1-t*.35));
    }
    this._clampTarget(this.desiredTarget);
    const h = this.baseFrustum / this.zoom;
    const w = h * this.aspect;
    const shift = this.panelOpen && this.aspect > 1.1 ? w * 0.11 : 0;
    if(this.camera.isPerspectiveCamera){
      this.camera.aspect=this.aspect;
      this.camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(h/(2*this.offset.length())));
      if(this.panelOpen&&this.aspect>1.1){const fullWidth=1000*this.aspect;this.camera.setViewOffset(fullWidth,1000,fullWidth*.11,0,fullWidth,1000);}
      else this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();return;
    }
    this.camera.left = -w / 2 + shift;
    this.camera.right = w / 2 + shift;
    this.camera.top = h / 2;
    this.camera.bottom = -h / 2;
    this.camera.updateProjectionMatrix();
  }

  _updateCameraPos() {
    this.camera.position.copy(this.target).add(this.offset);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld(true);
  }

  _clampTarget(v) {
    const margin=this.cityLayout?Math.max(0,(1/this.zoom-1)*this.aspect*2.05):0;
    v.x = Math.max(this.bounds.minX+margin, Math.min(this.bounds.maxX-margin, v.x));
    v.z = Math.max(this.bounds.minZ+margin*.65, Math.min(this.bounds.maxZ-margin*.65, v.z));
  }

  resize(width, height) {
    this.aspect = Math.max(0.4, width / Math.max(1, height));
    // Short landscape browser viewports (e.g. 2.8:1 with URL bar)
    // need a closer, café-centric frustum instead of displaying an empty block.
    const wide = this.aspect>2.30 ? Math.max(10.0,11.8-(this.aspect-2.30)*2.55) : 11.8;
    this.baseFrustum = this.districtLayout?Math.max(23,45/this.aspect):this.streetLayout ? Math.max(wide, 22.0 / this.aspect) : (this.aspect < 0.8 ? 13.6 : 9.4);
    this._applyFrustum();
  }

  setStreetLayout(active,city=false,homeZoom=1) {
    this.homeZoom=homeZoom;
    this.streetLayout = active;
    this.districtLayout=false;this.cityLayout=city;
    this.minZoom=city?.33:.72;this.maxZoom=city?2.15:1.65;
    this.bounds=city?{minX:-43,maxX:43,minZ:-34,maxZ:35}:{minX:-4.2,maxX:4.2,minZ:-3.2,maxZ:3.4};
    this.camera=active?this.perspectiveCamera:this.orthographicCamera;
    if(active)this.offset.set(13.7,12.5,20.5);else this.offset.set(11.5,13,12.5);
    this.resize(this.domElement.clientWidth, this.domElement.clientHeight);
    this.reset();
    this.target.copy(this.desiredTarget);
    this._updateCameraPos();
  }

  setDistrictLayout(){
    this.homeZoom=1;this.districtLayout=true;this.streetLayout=true;this.cityLayout=false;this.minZoom=.72;this.maxZoom=1.65;this.panelOpen=false;
    this.camera=this.perspectiveCamera;this.offset.set(18,23,22);
    this.bounds={minX:-12,maxX:12,minZ:-8,maxZ:8};
    this.resize(this.domElement.clientWidth,this.domElement.clientHeight);
    this.reset();this.target.copy(this.desiredTarget);this._updateCameraPos();
  }

  setPanelOpen(open) {
    if (this.panelOpen === open) return;
    this.panelOpen = open;
    this._applyFrustum();
  }

  focusOn(pos, zoomLevel = 1.25) {
    this.desiredTarget.set(pos.x, pos.y??0.5, pos.z);
    this._clampTarget(this.desiredTarget);
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoomLevel));
    this._applyFrustum();
  }

  reset() {
    this.desiredTarget.set(0, this.districtLayout?1.9:this.streetLayout ? 1.1 : 0.5, this.districtLayout?0:this.streetLayout ? -.18 : .2);
    this.zoom = this.homeZoom||1;
    this._applyFrustum();
  }

  update(dt) {
    this.target.lerp(this.desiredTarget, Math.min(1, dt * 8));
    this._updateCameraPos();
  }

  _groundPoint(x,y) {
    const rect=this.domElement.getBoundingClientRect();
    const ndc=new THREE.Vector2((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height*2-1));
    const ray=new THREE.Raycaster();ray.setFromCamera(ndc,this.camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
  }

  _pan(from,to) {
    const old=this._groundPoint(from.x,from.y),next=this._groundPoint(to.x,to.y);
    if(old&&next&&old.distanceTo(next)<75){
      this.desiredTarget.x+=old.x-next.x;this.desiredTarget.z+=old.z-next.z;
      this._clampTarget(this.desiredTarget);
    }
  }

  _bindEvents() {
    const el = this.domElement;

    el.addEventListener('pointerdown', (e) => {
      if(e.button!==0&&e.pointerType==="mouse")return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try{el.setPointerCapture(e.pointerId);}catch{}
      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStart={x:e.clientX,y:e.clientY};
        this.lastPointer = { x: e.clientX, y: e.clientY };
      } else if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchMid={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};this.dragMoved=true;
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};if(this.lastPinchMid)this._pan(this.lastPinchMid,mid);this.lastPinchMid=mid;
        if (this.lastPinchDist > 0) {
          const ratio = dist / this.lastPinchDist;
          this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * ratio));
          this._applyFrustum();
        }
        this.lastPinchDist = dist;
        this.dragMoved = true;
        return;
      }

      if (!this.isDragging) return;
      const current={x:e.clientX,y:e.clientY};
      if(!this.dragMoved&&Math.hypot(current.x-this.dragStart.x,current.y-this.dragStart.y)>5)this.dragMoved=true;
      if(this.dragMoved)this._pan(this.lastPointer,current);
      this.lastPointer=current;
    });

    const endPtr = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {this.lastPinchDist = 0;this.lastPinchMid=null;}
      if(this.activePointers.size===1){this.lastPointer={...this.activePointers.values().next().value};this.dragMoved=true;}
      if (this.activePointers.size === 0) this.isDragging = false;
    };
    el.addEventListener('pointerup', endPtr);
    el.addEventListener('pointercancel', (e)=>{this.dragMoved=true;endPtr(e);});
    el.addEventListener('lostpointercapture',endPtr);

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = Math.exp(-THREE.MathUtils.clamp(e.deltaY,-120,120)*.0015);
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * factor));
        this._applyFrustum();
      },
      { passive: false }
    );
  }
}
