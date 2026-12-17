import{P as R,B as F,a as g,D as pe,S as x,A as S,M as P,b as ae,G as I,C as _,c as Z,d as re,e as ee,V as E,f as $,g as D,R as fe,h as ge,F as K,O as ve,U as j,i as b,W as Q,H as q,N as we,j as xe,k as Te,l as Me,m as be,L as Se,n as ye,o as Pe,p as oe,q as Ce,r as Re,s as _e,t as Fe,u as Ae,v as ze}from"./three-DO0-5Nq_.js";const y=2400,Ee=.8,De=.38,te=.35,Ie=.5,ie=u=>{const e=P.clamp(u,0,1);return e*e*(3-2*e)};class Ne extends R{count=y;from=new Float32Array(y*3);target=new Float32Array(y*3);offsets=new Float32Array(y*3);morphStart=0;morphing=!1;fadeStart=0;fadeFrom=0;fadeTo=0;fadeDuration=te;disposed=!1;constructor(){const e=new F,t=new Float32Array(y*3),i=new Float32Array(y),a=new Float32Array(y),s=new Float32Array(y);for(let o=0;o<y;o++){const n=(o+.5)/y,h=o*2.399963229728653,l=1-2*n,c=Math.sqrt(Math.max(0,1-l*l)),d=.35+.65*(o*.7548776662466927%1);t[o*3]=Math.cos(h)*c*d*6,t[o*3+1]=l*d*3.8,t[o*3+2]=Math.sin(h)*c*d*2,i[o]=o*.618033988749895%1*Math.PI*2,a[o]=.8+o*.414213562373095%1*.4,s[o]=o*.732050807568877%1}e.setAttribute("position",new g(t,3).setUsage(pe)),e.setAttribute("aPhase",new g(i,1)),e.setAttribute("aSize",new g(a,1)),e.setAttribute("aWarmth",new g(s,1));const r=new x({uniforms:{uTime:{value:0},uOpacity:{value:0},uPixelRatio:{value:1},uSize:{value:5.8},uMorph:{value:0}},vertexShader:`
        attribute float aPhase;
        attribute float aSize;
        attribute float aWarmth;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSize;
        varying float vTwinkle;
        varying float vWarmth;
        void main() {
          vec3 drift = vec3(
            sin(uTime * 0.31 + aPhase),
            cos(uTime * 0.27 + aPhase * 1.37),
            sin(uTime * 0.23 + aPhase * 0.83)
          ) * vec3(0.008, 0.008, 0.005);
          vec4 viewPosition = modelViewMatrix * vec4(position + drift, 1.0);
          gl_Position = projectionMatrix * viewPosition;
          // Size is steady; only brightness breathes gently with a fixed phase.
          gl_PointSize = clamp(uSize * aSize * uPixelRatio * 20.0 /
            max(1.0, -viewPosition.z), 1.0 * uPixelRatio, 12.0 * uPixelRatio);
          vTwinkle = 0.92 + 0.08 * sin(uTime * 0.75 + aPhase);
          vWarmth = aWarmth;
        }
      `,fragmentShader:`
        uniform float uOpacity;
        varying float vTwinkle;
        varying float vWarmth;
        void main() {
          float radius = length(gl_PointCoord - 0.5) * 2.0;
          if (radius >= 1.0) discard;
          float core = exp(-radius * radius * 42.0);
          float halo = exp(-radius * radius * 7.5) * 0.28;
          float bloom = exp(-radius * radius * 2.6) * 0.085;
          float edge = 1.0 - smoothstep(0.55, 1.0, radius);
          vec3 gold = vec3(1.0, 0.76, 0.38);
          vec3 pearl = vec3(1.0, 0.98, 0.89);
          vec3 color = mix(gold, pearl, 0.4 + 0.6 * vWarmth);
          color = mix(color, pearl, core * 0.7);
          gl_FragColor = vec4(color, (core + halo + bloom) * edge *
            vTwinkle * uOpacity * 0.78);
        }
      `,transparent:!0,blending:S,depthWrite:!1,toneMapped:!1});super(e,r),this.name="particle-numbers",this.visible=!1,this.frustumCulled=!1,this.from.set(t),this.target.set(t)}show(e,t){if(this.disposed)return;if(e.length!==this.count*3||!e.every(Number.isFinite))throw new RangeError(`ParticleNumbers requires ${this.count*3} finite target coordinates`);this.checkTime(t),this.update(t);const i=this.visible&&this.material.uniforms.uOpacity.value>.05&&e.some((s,r)=>Math.abs(s-this.target[r])>1e-4);this.from.set(this.geometry.getAttribute("position").array);const a=this.geometry.getAttribute("aPhase");for(let s=0;s<this.count;s++){const r=s*3,o=a.getX(s),n=Math.hypot(e[r]-this.from[r],e[r+1]-this.from[r+1],e[r+2]-this.from[r+2]),h=i?De*Math.min(1,n/.6):0;this.offsets[r]=Math.cos(o)*h,this.offsets[r+1]=Math.sin(o)*h*.58,this.offsets[r+2]=Math.sin(o*1.37)*h*.5}this.target.set(e),this.morphStart=t,this.morphing=!0,this.material.uniforms.uMorph.value=0,this.fadeFrom=this.material.uniforms.uOpacity.value,this.fadeTo=1,this.fadeStart=t,this.fadeDuration=te,this.visible=!0}hide(e){this.disposed||(this.checkTime(e),this.update(e),this.fadeFrom=this.material.uniforms.uOpacity.value,this.fadeTo=0,this.fadeStart=e,this.fadeDuration=Ie)}update(e){if(this.disposed)return;this.checkTime(e);const t=this.material.uniforms;if(t.uTime.value=e,this.morphing){const a=P.clamp((e-this.morphStart)/Ee,0,1),s=ie(a),r=Math.sin(Math.PI*a)**2,o=this.geometry.getAttribute("position"),n=o.array;for(let h=0;h<n.length;h++)n[h]=a===1?this.target[h]:this.from[h]+(this.target[h]-this.from[h])*s+this.offsets[h]*r;o.needsUpdate=!0,t.uMorph.value=a,a===1&&(this.morphing=!1)}const i=ie((e-this.fadeStart)/this.fadeDuration);t.uOpacity.value=this.fadeFrom+(this.fadeTo-this.fadeFrom)*i,this.fadeTo===0&&i===1&&(this.visible=!1)}resize(e){!this.disposed&&Number.isFinite(e)&&e>0&&(this.material.uniforms.uPixelRatio.value=e)}dispose(){this.disposed||(this.disposed=!0,this.visible=!1,this.geometry.dispose(),this.material.dispose(),this.removeFromParent())}checkTime(e){if(!Number.isFinite(e))throw new RangeError("ParticleNumbers time must be finite seconds")}}class ne{constructor(e,t){this.count=e,this.from=new g(new Float32Array(e*3),3),this.to=new g(new Float32Array(e*3),3),t.setAttribute("aDecorationFrom",this.from),t.setAttribute("aDecorationTo",this.to)}from;to;uniforms={uDecorationFrame:{value:new ae},uDecorationProgress:{value:1},uFromTree:{value:1},uToTree:{value:1}};start=0;duration=1;transition(e,t,i){this.update(t);const a=this.uniforms.uDecorationProgress.value,s=P.lerp(this.uniforms.uFromTree.value,this.uniforms.uToTree.value,a),r=this.from.array,o=this.to.array;for(let n=0;n<r.length;n++)r[n]=P.lerp(r[n],o[n],a),o[n]=e?e[n]:0;this.from.needsUpdate=this.to.needsUpdate=!0,this.uniforms.uFromTree.value=s,this.uniforms.uToTree.value=e?0:1,this.start=t,this.duration=Math.max(.01,i),this.uniforms.uDecorationProgress.value=0}update(e,t){const i=P.clamp((e-this.start)/this.duration,0,1);this.uniforms.uDecorationProgress.value=i*i*(3-2*i),t&&this.uniforms.uDecorationFrame.value.copy(t).invert()}}const he=`
attribute vec3 aDecorationFrom, aDecorationTo;
uniform mat4 uDecorationFrame;
uniform float uDecorationProgress, uFromTree, uToTree;
vec3 decorationPosition(vec3 tree) {
 float w = mix(uFromTree,uToTree,uDecorationProgress);
 vec3 contribution = mix(aDecorationFrom,aDecorationTo,uDecorationProgress);
 return tree*w + (uDecorationFrame*vec4(contribution,1.-w)).xyz;
}`,Le={high:{tier:"high",tree:26e3,stars:5200,snow:260},balanced:{tier:"balanced",tree:2e4,stars:3900,snow:195},lite:{tier:"lite",tree:15e3,stars:2600,snow:130}};function Be(){if(typeof navigator>"u")return{};const u=navigator.connection;return{cores:navigator.hardwareConcurrency||void 0,memoryGb:navigator.deviceMemory,coarsePointer:typeof window<"u"&&typeof window.matchMedia=="function"?window.matchMedia("(pointer: coarse)").matches:!1,touchPoints:navigator.maxTouchPoints||0,saveData:u?.saveData===!0}}function Ue(u=Be()){const e=typeof u.cores=="number"&&Number.isFinite(u.cores)&&u.cores>0?u.cores:4;let t=e>=8?"high":e>=4?"balanced":"lite";const i=typeof u.memoryGb=="number"&&Number.isFinite(u.memoryGb)?u.memoryGb:void 0;return i!==void 0&&i>0&&(i<=2?t="lite":i<=4&&t==="high"&&(t="balanced")),u.coarsePointer===!0&&(u.touchPoints??0)>0&&t==="high"&&(t="balanced"),u.saveData===!0&&t==="high"&&(t="balanced"),{...Le[t]}}const T={textParticleSpacing:4,textParticleDensity:.34,textParticleSize:3.6,textGlowIntensity:2,textBloomStrength:.72,maxDpr:1.7,maxPointDpr:1.25,treeBottom:-3.8,treeHeight:8.4,treeRadius:2.75};class We extends I{count;morphs=[];pointLayers=[];constructor(e=12e3){super(),this.count=Math.max(0,Math.floor(e));const t=[Math.floor(this.count*.25),Math.floor(this.count*.5)];t.push(this.count-t[0]-t[1]);const i=[.1,.52,.84],a=[.025,.09,.25],s=[1,.6,.26];for(let r=0;r<3;r++){const o=t[r],n=new F,h=new Float32Array(o*3),l=new Float32Array(o*4),c=new Float32Array(o*4);for(let m=0;m<o;m++)l.set([(m+Math.random())/Math.max(1,o),(Math.random()+Math.random()-1)*i[r],(Math.random()+Math.random()-1)*a[r],Math.random()*Math.PI*2],m*4),c.set([Math.random(),Math.random(),Math.random(),Math.random()],m*4);n.setAttribute("position",new g(h,3)),n.setAttribute("aPath",new g(l,4)),n.setAttribute("aSeed",new g(c,4));const d=new ne(o,n);this.morphs.push(d);const f=new x({uniforms:{...d.uniforms,uTime:{value:0},uTreeMix:{value:1},uPixelRatio:{value:1},uLayer:{value:r},uStrength:{value:s[r]},uBottom:{value:T.treeBottom},uHeight:{value:T.treeHeight},uRadius:{value:T.treeRadius}},vertexShader:`
          ${he}
          attribute vec4 aPath;
          attribute vec4 aSeed;
          uniform float uTime, uTreeMix, uPixelRatio, uLayer, uStrength;
          uniform float uBottom, uHeight, uRadius;
          varying float vAlpha;
          varying vec3 vColor;
          void main() {
            // Each point travels along the helix at its own speed. Endpoint fades
            // conceal wrapping without ever uploading positions from JavaScript.
            float travel = fract(aPath.x + uTime * (0.010 + aSeed.x * 0.004));
            float t = 0.025 + travel * 0.95;
            float theta = t * 23.2478 + 0.55;
            float flutter = sin(uTime * (0.32 + aSeed.y * 0.28) + aPath.w);
            float width = aPath.y * (0.58 + 0.42 * (1.0 - t));
            float thickness = aPath.z + flutter * (0.006 + uLayer * 0.015);
            // Across-band displacement includes vertical and azimuthal components;
            // radial displacement adds true thickness to the silver point cloud.
            theta -= width * 0.38;
            // Envelope includes the across-band height and all flutter excursions.
            // Even the inner edge of the dust population stays outside the crown.
            float dustLift = uLayer > 1.5 ? sin(uTime * 0.24 + aPath.w) * 0.10 : 0.0;
            // 1.08 encloses branch tips and spiral foliage; the clearance also
            // covers inward thickness, radial dust flutter and tree shader drift.
            float radius = 1.08 * uRadius * pow(max(0.0, 1.0 - t - (width + dustLift) / uHeight), 0.94)
              + 0.52 + thickness;
            vec3 p = vec3(cos(theta) * radius,
              uBottom + t * uHeight + width,
              sin(theta) * radius);
            if (uLayer > 1.5) {
              p.y += dustLift;
              p.xz += vec2(sin(aPath.w + uTime * 0.17), cos(aPath.w + uTime * 0.21)) * 0.055;
            }
            p = decorationPosition(p);
            vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * viewPosition;
            float pulse = 0.78 + 0.22 * sin(uTime * (0.5 + aSeed.z * 0.5) + aPath.w);
            float ends = smoothstep(0.0, 0.045, travel) * (1.0 - smoothstep(0.95, 1.0, travel));
            // Modest back-side attenuation retains readable front/back overlap.
            vec3 normal = normalize(normalMatrix * vec3(cos(theta), 0.0, sin(theta)));
            float facing = 0.58 + 0.42 * smoothstep(-0.5, 0.65, normal.z);
            float treeWeight = mix(uFromTree,uToTree,uDecorationProgress);
            vAlpha = uStrength * pulse * mix(0.38, ends * facing, treeWeight);
            vColor = mix(vec3(1.04, 1.12, 1.24), vec3(1.24, 1.23, 1.17), aSeed.w * 0.6);
            float size = (1.45 + aSeed.z * 1.25) * (uLayer < 0.5 ? 1.12 : 1.0);
            gl_PointSize = clamp(size * uPixelRatio * 20.0 / max(1.0, -viewPosition.z), 0.6, 4.0 * uPixelRatio);
          }
        `,fragmentShader:`
          varying float vAlpha;
          varying vec3 vColor;
          void main() {
            float radius = length(gl_PointCoord - 0.5) * 2.0;
            if (radius > 1.0) discard;
            float core = exp(-radius * radius * 7.0);
            float halo = exp(-radius * radius * 2.8) * 0.11;
            float edge = 1.0 - smoothstep(0.65, 1.0, radius);
            gl_FragColor = vec4(vColor * (core + halo), vAlpha * edge);
          }
        `,transparent:!0,blending:S,depthWrite:!1,toneMapped:!1}),M=new R(n,f);M.name=["ribbon-pearl-core","ribbon-silver-width","ribbon-floating-dust"][r],M.frustumCulled=!1,this.pointLayers.push(M),this.add(M)}this.name="particle-ribbon"}transitionText(e,t,i){let a=0;for(const s of this.morphs)s.transition(e?e.subarray(a*3,(a+s.count)*3):null,t,i),a+=s.count}update(e,t=1){this.visible=!0,this.updateMatrixWorld(!0);for(const i of this.morphs)i.update(e,this.matrixWorld);for(const i of this.pointLayers)i.material.uniforms.uTime.value=e,i.material.uniforms.uTreeMix.value=t}resize(e){for(const t of this.pointLayers)t.material.uniforms.uPixelRatio.value=e}dispose(){for(const e of this.pointLayers)e.geometry.dispose(),e.material.dispose();this.clear(),this.removeFromParent()}}function ke(u){const e=new Float32Array(u*3),t=new Float32Array(u*3),i=new Float32Array(u),a=new Float32Array(u*4),s=["#e5b86e","#f6d89c","#fff0cd","#c99750","#fffaf0"].map(o=>new _(o)),r=Math.PI*(3-Math.sqrt(5));for(let o=0;o<u;o++){const n=(o+Math.random())/u,h=1-Math.pow(1-n,.52),l=o%6===0,c=l?h*Math.PI*10+Math.floor(o/6)%3*Math.PI*2/3+(Math.random()-.5)*.09:o*r+(Math.random()-.5)*.65,d=l||Math.random()<.64,f=l?1.015+Math.random()*.025:d?.78+Math.random()*.22:Math.sqrt(Math.random())*.84,M=h*11%1,w=(.74+.26*Math.pow(1-M,.5))*(1+.025*Math.sin(c*7+h*6)),C=T.treeRadius*Math.pow(1-h,.94)*f*w;e[o*3]=Math.cos(c)*C,e[o*3+1]=T.treeBottom+h*T.treeHeight+(Math.random()-.5)*.055,e[o*3+2]=Math.sin(c)*C;const A=Math.random(),N=s[A<.19?4:A<.42?2:A<.73?1:A<.95?0:3],L=(l?1.28:d?.8+.42*Math.pow(1-M,3):.96)+Math.random()*.32;t[o*3]=N.r*L,t[o*3+1]=N.g*L,t[o*3+2]=N.b*L,i[o]=.65+Math.random()*.62+Math.pow(Math.random(),16)*1.2;for(let k=0;k<4;k++)a[o*4+k]=Math.random()}return{positions:e,colors:t,sizes:i,seeds:a}}class Oe{constructor(e,t){this.seeds=t,this.initial=e.slice(),this.current=e.slice(),this.from=e.slice(),this.target=e.slice(),this.progress=new Float32Array(e.length/3).fill(1)}initial;current;from;target;progress;started=-100;duration=1.7;amount=1;treeFrom=1;treeTarget=1;shape="TREE";getTreeMix(){return this.treeFrom+(this.treeTarget-this.treeFrom)*this.ease(this.amount)}ease(e){return e*e*(3-2*e)}snapshot(){if(this.amount>=1)return this.current.set(this.target),this.current;if(this.amount<=0)return this.current.set(this.from),this.current;const e=this.ease(this.amount),t=Math.sin(Math.PI*e);for(let i=0;i<this.current.length;i+=3){const a=i/3*4,s=t*Math.min(1,Math.hypot(this.target[i]-this.from[i],this.target[i+1]-this.from[i+1],this.target[i+2]-this.from[i+2])*.6);this.current[i]=this.from[i]+(this.target[i]-this.from[i])*e+Math.sin(this.seeds[a]*6.283)*s*this.seeds[a+2]*2.6,this.current[i+1]=this.from[i+1]+(this.target[i+1]-this.from[i+1])*e+Math.cos(this.seeds[a+1]*6.283)*s*1.7,this.current[i+2]=this.from[i+2]+(this.target[i+2]-this.from[i+2])*e+Math.sin(this.seeds[a+3]*6.283)*s*3.4}return this.current}to(e,t,i=1.7,a=0,s="TEXT"){if(e.length!==this.target.length)throw Error("Morph requires the same particle count");const r=this.getTreeMix();this.snapshot(),this.from.set(this.current),this.target.set(e),this.started=t,this.duration=Math.max(.1,i),this.amount=0,this.treeFrom=r,this.treeTarget=a,this.shape=s}update(e){this.amount=Math.min(1,Math.max(0,(e-this.started)/this.duration)),this.progress.fill(this.amount)}scatter(){const e=new Float32Array(this.target.length);for(let t=0;t<e.length;t+=3){const i=t/3*4,a=3+this.seeds[i]*7,s=this.seeds[i+1]*Math.PI*2;e[t]=Math.cos(s)*a,e[t+1]=(this.seeds[i+2]-.5)*10+.5,e[t+2]=(this.seeds[i+3]-.5)*10}return e}gather(){const e=new Float32Array(this.target.length);for(let t=0;t<e.length;t+=3){const i=t/3*4;e[t]=(this.seeds[i]-.5)*.6,e[t+1]=(this.seeds[i+1]-.5)*.8+.4,e[t+2]=(this.seeds[i+2]-.5)*.6}return e}}const Ge=`
 attribute vec3 aTarget;attribute vec3 aColor;attribute float aSize;attribute vec4 aSeed;
 uniform float uTime,uProgress,uTree,uPixelRatio,uSize,uTextGlow,uTextDensity,uTextSize;uniform vec3 uTextColor;
 uniform mat4 uTextFrame;
 varying vec3 vColor;varying float vLight;varying float vVisible;varying float vTree;
 void main(){float e=uProgress*uProgress*(3.-2.*uProgress);float arc=sin(3.14159265*e)*min(1.,length(aTarget-position)*.6);
 vec3 p=mix(position,aTarget,e);
 p+=vec3(sin(aSeed.x*6.283)*aSeed.z*2.6,cos(aSeed.y*6.283)*1.7,sin(aSeed.w*6.283)*3.4)*arc;
 float drift=.012+uTree*.042;
 p+=vec3(sin(uTime*.6+aSeed.x*60.),cos(uTime*.45+aSeed.y*50.),sin(uTime*.4+aSeed.z*70.))*drift;
 float orbit=uTree*sin(uTime*.18+aSeed.y*6.28)*.065;
 p.xz=mat2(cos(orbit),-sin(orbit),sin(orbit),cos(orbit))*p.xz;
 float escape=pow(max(0.,sin(uTime*.23+aSeed.w*100.)),18.)*step(.965,aSeed.z)*uTree;
 p+=vec3(sin(aSeed.x*10.)*1.1,1.5,cos(aSeed.y*10.)*.8)*escape;
 p=mix((uTextFrame*vec4(p,1.)).xyz,p,uTree);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(mix(uTextSize,aSize*uSize,uTree)*uPixelRatio*(20./-mv.z),.65,9.*uPixelRatio);
 vColor=mix(mix(uTextColor,vec3(1.,.96,.84),aSeed.w*.6)*uTextGlow,aColor,uTree);
  vVisible=mix(step(aSeed.z,uTextDensity),1.,uTree);vTree=uTree;
 vLight=mix(.62+.38*sin(uTime*(1.2+aSeed.x*3.)+aSeed.y*70.),.86+.14*sin(uTime*(1.2+aSeed.x*3.)+aSeed.y*70.),uTree);
 }`,He=`precision highp float;varying vec3 vColor;varying float vLight;varying float vVisible;varying float vTree;
 void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(r>1.)discard;float core=exp(-r*r*9.);float halo=exp(-r*r*3.)*mix(.18,.40,vTree);gl_FragColor=vec4(vColor*(core+halo)*vLight,(1.-smoothstep(.65,1.,r))*.9*vVisible); }`;class Ve extends R{morph;count;seeds;colors;sizes;constructor(e){const t=ke(e),i=new F,a=new g(t.positions.slice(),3),s=new g(t.positions.slice(),3);a.setUsage(Z),s.setUsage(Z),i.setAttribute("position",a),i.setAttribute("aTarget",s),i.setAttribute("aColor",new g(t.colors,3)),i.setAttribute("aSize",new g(t.sizes,1)),i.setAttribute("aSeed",new g(t.seeds,4));const r=new x({vertexShader:Ge,fragmentShader:He,uniforms:{uTime:{value:0},uTextFrame:{value:new ae},uProgress:{value:1},uTree:{value:1},uPixelRatio:{value:1},uSize:{value:1.65},uTextGlow:{value:T.textGlowIntensity},uTextDensity:{value:T.textParticleDensity},uTextSize:{value:T.textParticleSize},uTextColor:{value:new _("#ffd596")}},transparent:!0,depthWrite:!1,blending:S,toneMapped:!1});super(i,r),this.count=e,this.seeds=t.seeds,this.colors=t.colors,this.sizes=t.sizes,this.morph=new Oe(t.positions,t.seeds),this.frustumCulled=!1}transition(e,t,i=1.7,a=0,s="TEXT"){this.morph.to(e,t,i,a,s),this.geometry.attributes.position.array.set(this.morph.from),this.geometry.attributes.aTarget.array.set(e),this.geometry.attributes.position.needsUpdate=!0,this.geometry.attributes.aTarget.needsUpdate=!0}update(e){this.morph.update(e),this.material.uniforms.uTime.value=e,this.material.uniforms.uProgress.value=this.morph.amount,this.material.uniforms.uTree.value=this.morph.getTreeMix()}setTextStyle(e){this.material.uniforms.uTextColor.value.set(e.color),this.material.uniforms.uTextGlow.value=e.glow}resize(e){this.material.uniforms.uPixelRatio.value=e}dispose(){this.geometry.dispose(),this.material.dispose()}}const le="Noto Sans SC Variable",Qe=[le],V=(u,e)=>`600 ${e}px ${JSON.stringify(u)}`;class qe{style={color:"#ffd596",glow:1,transitionDuration:1.75};cache=new Map;faces=new Map;generation=0;glyphSignature(e,t,i){e.clearRect(0,0,128,128),e.font=i,e.textAlign="center",e.textBaseline="middle",e.fillStyle="#fff",e.fillText(t,64,64);const a=e.getImageData(0,0,128,128).data;let s=2166136261,r=0;for(let o=3;o<a.length;o+=4)s=Math.imul(s^a[o],16777619),r+=a[o];return`${s}:${r}`}async resolveFaces(e,t,i){const a=document.createElement("canvas");a.width=a.height=128;const s=a.getContext("2d",{willReadFrequently:!0});if(!s)throw new Error("Canvas 2D is unavailable");const r=[];for(const o of Array.from(e)){const n=`${t??"auto"}|${o}`;let h=this.faces.get(n);if(!h){const l=[...new Set([...t?[t]:[],.../[0-9A-Za-z]/u.test(o)?["Noto Sans SC Variable"]:[],...Qe])],c=this.glyphSignature(s,o,"400 88px monospace");for(const d of l){const f=V(d,88);if(await document.fonts.load(f,o),document.fonts.check(f,o)&&this.glyphSignature(s,o,`${f}, monospace`)!==c){h=d;break}}h??=le,await document.fonts.load(V(h,88),o),i===this.generation&&this.faces.set(n,h)}r.push(h)}return r}async create(e,t){const{text:i,fontSize:a=180,particleDensity:s=T.textParticleSpacing,width:r=13,center:o=[0,.45,0]}=t;if(!i.trim())throw new Error("Particle text cannot be empty");if(!Number.isInteger(e)||e<=0||!Number.isFinite(a)||a<=0||!Number.isFinite(s)||s<=0||!Number.isFinite(r)||r<=0||!o.every(Number.isFinite))throw new RangeError("Particle text requires finite positive dimensions and count");this.style.color=t.color??"#ffd596",this.style.glow=t.glow??T.textGlowIntensity,this.style.transitionDuration=t.transitionDuration??1.75;const n=this.generation,h=await this.resolveFaces(i,t.fontFamily,n);await document.fonts.ready;const l=JSON.stringify([i,h,a,s]);let c=this.cache.get(l);if(!c){const m=document.createElement("canvas"),w=m.getContext("2d",{willReadFrequently:!0});if(!w)throw new Error("Canvas 2D is unavailable");const C=Array.from(i),A=C.map((p,v)=>(w.font=V(h[v],a),w.measureText(p).width+a*.055)),N=a*.75;m.width=Math.ceil(A.reduce((p,v)=>p+v,0)+N*2),m.height=Math.ceil(a*2.5),w.textAlign="left",w.textBaseline="middle",w.fillStyle="#fff";let L=N;C.forEach((p,v)=>{w.save(),w.font=V(h[v],a),w.translate(L,m.height/2),w.fillText(p,0,0),w.restore(),L+=A[v]});const k=w.getImageData(0,0,m.width,m.height).data,z=[];let G=1/0,H=-1/0,X=1/0,Y=-1/0;const O=(p,v)=>p<0||v<0||p>=m.width||v>=m.height?0:k[(v*m.width+p)*4+3],B=Math.max(1,Math.round(s));for(let p=0;p<m.height;p+=B)for(let v=0;v<m.width;v+=B){if(O(v,p)<=100)continue;const me=Math.min(O(v-B,p),O(v+B,p),O(v,p-B),O(v,p+B))<=100;z.push(v,p,me?1:0),G=Math.min(G,v),H=Math.max(H,v),X=Math.min(X,p),Y=Math.max(Y,p)}if(!z.length)throw new Error("Text produced no readable pixels");const ce=(G+H)/2,de=(X+Y)/2;for(let p=0;p<z.length;p+=3)z[p]-=ce,z[p+1]=de-z[p+1];c={points:new Float32Array(z),width:H-G},n===this.generation&&this.cache.set(l,c)}const d=r/Math.max(1,c.width),f=new Float32Array(e*3),M=c.points.length/3;for(let m=0;m<e;m++){const w=Math.min(M-1,Math.floor((m+.5)*M/e))*3,C=d*Math.min(.65,s*.15);f[m*3]=c.points[w]*d+o[0]+Math.sin(m*127.1)*C,f[m*3+1]=c.points[w+1]*d+o[1]+Math.cos(m*91.7)*C,f[m*3+2]=o[2]+(c.points[w+2]?.065:-.025)+Math.sin(m*63.7)*.025}return f}dispose(){this.generation++,this.cache.clear(),this.faces.clear()}}class je extends I{count;geometry=new F;material;points;constructor(e=3e3){super();const t=Math.max(0,Math.floor(e));this.count=t,this.name="independent-star-shell";const i=new Float32Array(t*3),a=new Float32Array(t*3),s=new Float32Array(t*4);for(let r=0;r<t;r++){const o=Math.random()*Math.PI*2,n=Math.random()*2-1,h=42+Math.random()*62,l=Math.sqrt(1-n*n);i.set([Math.cos(o)*l*h,n*h,-Math.abs(Math.sin(o)*l*h)-15],r*3),a.set([Math.random(),Math.random(),Math.random()],r*3);const c=.12+Math.random()*.23;s.set([Math.random()*Math.PI*2,.16+Math.random()*.36,c,c+.22+Math.random()*.32],r*4)}this.geometry.setAttribute("position",new g(i,3)),this.geometry.setAttribute("aSeed",new g(a,3)),this.geometry.setAttribute("aTwinkle",new g(s,4)),this.material=new x({uniforms:{uTime:{value:0},uPixelRatio:{value:typeof window>"u"?1:Math.min(window.devicePixelRatio||1,2)}},vertexShader:`
        attribute vec3 aSeed;
        attribute vec4 aTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vBrightness;
        varying float vWarmth;
        varying float vRare;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          float depth = max(1.0, -viewPosition.z);
          float wave = 0.5 + 0.5 * sin(uTime * aTwinkle.y + aTwinkle.x);
          float pulse = mix(aTwinkle.z, aTwinkle.w, wave * wave * (3.0 - 2.0 * wave));
          vBrightness = (0.30 + 0.50 * aSeed.z * aSeed.z) * pulse * clamp(65.0 / depth, 0.4, 1.0);
          vWarmth = aSeed.y;
          vRare = step(.975, aSeed.z);
          float flare = pow(max(0., sin(uTime * (.19 + aSeed.x*.13) + aTwinkle.x)), 18.0) * vRare;
          vBrightness *= 1.25 + flare * 1.1;
          gl_PointSize = clamp((0.9 + 2.1 * aSeed.z + vRare*3.5) * 65.0 / depth, 0.8, 6.0) * uPixelRatio;
          gl_Position = projectionMatrix * viewPosition;
        }
      `,fragmentShader:`
        varying float vBrightness;
        varying float vWarmth;
        varying float vRare;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float glow = exp(-r * r * 4.8) * (1.0 - smoothstep(0.3, 1.0, r));
          vec2 q = abs(gl_PointCoord-.5)*2.;
          float rays = (exp(-q.x*35.) + exp(-q.y*35.))*exp(-r*r*3.)*.22*vRare;
          glow += rays*(1.-smoothstep(.7,1.,r));
          vec3 color = mix(vec3(.68,.79,1.), vec3(1.0, 0.89, 0.64), vWarmth);
          gl_FragColor = vec4(color, glow * vBrightness);
        }
      `,transparent:!0,blending:S,depthWrite:!1,toneMapped:!1}),this.points=new R(this.geometry,this.material),this.add(this.points)}update(e,t){this.material.uniforms.uTime.value=e,this.rotation.y=Math.sin(e*.015)*.012}resize(e){this.material.uniforms.uPixelRatio.value=e}dispose(){this.geometry.dispose(),this.material.dispose(),this.remove(this.points),this.removeFromParent()}}class Xe extends R{count;constructor(e=260){const t=Number.isFinite(e)?Math.max(0,Math.floor(e)):0,i=new F,a=new Float32Array(t*3),s=new Float32Array(t*3);for(let r=0;r<t;r++)a.set([(Math.random()-.5)*29,(Math.random()-.5)*22,-7+Math.random()*13],r*3),s.set([Math.random(),Math.random(),Math.random()],r*3);i.setAttribute("position",new g(a,3)),i.setAttribute("aSeed",new g(s,3)),super(i,new x({uniforms:{uTime:{value:0},uPixelRatio:{value:1}},vertexShader:"attribute vec3 aSeed;uniform float uTime,uPixelRatio;varying float vAlpha;varying float vShape;void main(){vec3 p=position;p.y=11.-mod(11.-position.y+uTime*(.22+aSeed.x*.30),22.);p.x+=sin(uTime*.25+aSeed.y*40.)*(.15+aSeed.x*.3);p.z+=cos(uTime*.19+aSeed.z*30.)*.12;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(2.+aSeed.z*3.)*uPixelRatio*17./max(4.,-v.z);vAlpha=(.18+.25*aSeed.y)*smoothstep(-11.,-9.,p.y)*(1.-smoothstep(9.,11.,p.y));vShape=aSeed.z;}",fragmentShader:"varying float vAlpha,vShape;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);if(r>1.)discard;float a=exp(-r*r*5.);float angle=atan(p.y,p.x);float arms=pow(abs(cos(angle*3.)),10.)*exp(-r*r*2.);a=mix(a,a*.6+arms*.4,step(.7,vShape));gl_FragColor=vec4(.86,.93,1.,a*vAlpha*(1.-smoothstep(.7,1.,r)));}",transparent:!0,depthWrite:!1,blending:S,toneMapped:!1})),this.count=t,this.name="sparse-snow",this.frustumCulled=!1}update(e){this.material.uniforms.uTime.value=e}resize(e){this.material.uniforms.uPixelRatio.value=e}dispose(){this.geometry.dispose(),this.material.dispose(),this.removeFromParent()}}class Ye extends I{count=1200;glow;morph;constructor(){super(),this.name="tree-topper",this.position.y=4.7;const e=new Float32Array(this.count*3),t=new Float32Array(this.count*3);for(let s=0;s<this.count;s++){const r=s%10,o=s*.61803398875%1,n=Math.PI/2+r*Math.PI/5,h=n+Math.PI/5,l=r%2===0?.43:.19,c=r%2===0?.19:.43,d=.18+.82*Math.sqrt(s*.754877666%1);e.set([(Math.cos(n)*l*(1-o)+Math.cos(h)*c*o)*d,(Math.sin(n)*l*(1-o)+Math.sin(h)*c*o)*d,(s%2?1:-1)*(.035+.185*(1-d))],s*3),t.set([s*.381966%1,s*.56984%1,s===0?1:0],s*3)}const i=new F;i.setAttribute("position",new g(e,3)),i.setAttribute("aSeed",new g(t,3)),this.morph=new ne(this.count,i);const a=new x({uniforms:{...this.morph.uniforms,uTime:{value:0},uPixelRatio:{value:1}},vertexShader:`
        ${he}
        attribute vec3 aSeed;
        uniform float uTime, uPixelRatio;
        varying float vLight, vHalo;
        void main() {
          float treeWeight = mix(uFromTree,uToTree,uDecorationProgress);
          vHalo = aSeed.z * treeWeight;
          vec3 p = position;
          float orbit = uTime*.16;
          p.xz = mat2(cos(orbit),-sin(orbit),sin(orbit),cos(orbit))*p.xz;
          p = decorationPosition(p);
          vec4 viewPosition = modelViewMatrix*vec4(p,1.);
          gl_Position = projectionMatrix*viewPosition;
          gl_PointSize = clamp(mix(2.2+aSeed.x*1.6,76.,vHalo)*uPixelRatio*20./max(1.,-viewPosition.z),1.,150.*uPixelRatio);
          vLight = mix(.38+.16*sin(uTime*(.5+aSeed.x)+aSeed.y*30.),.24,vHalo);
        }`,fragmentShader:`
        varying float vLight,vHalo;
        void main() {
          float r = length(gl_PointCoord-.5)*2.;
          if(r>1.) discard;
          float light = mix(exp(-r*r*7.)+exp(-r*r*3.)*.16,exp(-r*r*5.5)*.45,vHalo);
          gl_FragColor = vec4(vec3(1.5,1.30,.86)*light,vLight*(1.-smoothstep(.65,1.,r)));
        }`,transparent:!0,blending:S,depthWrite:!1,toneMapped:!1});this.glow=new R(i,a),this.glow.name="topper-volume-particles",this.glow.frustumCulled=!1,this.add(this.glow)}transitionText(e,t,i){this.morph.transition(e,t,i)}update(e,t=1){this.visible=!0,this.updateMatrixWorld(!0),this.morph.update(e,this.matrixWorld),this.glow.material.uniforms.uTime.value=e}resize(e){this.glow.material.uniforms.uPixelRatio.value=e}dispose(){this.glow.geometry.dispose(),this.glow.material.dispose(),this.clear(),this.removeFromParent()}}class $e extends I{count=3960;outer=new I;materials=[];particleMaterials=[];disposed=!1;constructor(){super(),this.name="celestial-dais",this.position.set(0,-4.35,0),this.rotation.x=.12,this.scale.set(1.3,1,1.3);const e=new re({color:16768416,transparent:!0,opacity:.72,blending:S,depthWrite:!1,side:ee,toneMapped:!1});this.materials.push(e);const t=new I;t.name="hexagram-inlay";for(const n of[Math.PI/2,-Math.PI/2])for(let h=0;h<3;h++){const l=n+h*Math.PI*2/3,c=l+Math.PI*2/3,d=new E(Math.cos(l)*3.5,.025,Math.sin(l)*3.5),f=new E(Math.cos(c)*3.5,.025,Math.sin(c)*3.5),M=new $(d.distanceTo(f),.025),m=new D(M,e);m.rotation.set(-Math.PI/2,0,-Math.atan2(f.z-d.z,f.x-d.x)),m.position.copy(d.add(f).multiplyScalar(.5)),t.add(m)}this.add(t),this.outer.name="slow-gold-orbits";for(const[n,h]of[[3.9,.025],[4.14,.012],[4.55,.035]]){const l=new D(new fe(n-h,n,192),e);l.rotation.x=-Math.PI/2,l.position.y=.02,this.outer.add(l)}const i=new x({uniforms:{uTime:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vUv;uniform float uTime;void main(){float r=length(vUv-.5)*2.;float edge=1.-smoothstep(.7,1.,r);float glow=exp(-r*r*2.8)*.055+exp(-pow((r-.87)*18.,2.))*.07;gl_FragColor=vec4(vec3(1.,.66,.24),glow*edge*(.96+.04*sin(uTime*.4)));}",transparent:!0,side:ee,depthWrite:!1,blending:S,toneMapped:!1});this.materials.push(i);const a=new D(new ge(4.8,128),i);a.name="translucent-stage-light",a.rotation.x=-Math.PI/2,a.position.y=-.035,this.add(a);const s=n=>P.euclideanModulo(Math.sin(n*127.1+13.7)*43758.5453,1),r=[],o=[];for(let n=0;n<this.count;n++){const h=n*2.399963229728653;if(n<1800){const l=Math.sqrt(s(n))*3.7;r.push(Math.cos(h)*l,.04+s(n+1)*.12,Math.sin(h)*l)}else{const l=3.85+s(n)*.75;o.push(Math.cos(h)*l,.025+s(n+1)*.13,Math.sin(h)*l)}}t.add(this.points(r)),this.outer.add(this.points(o));for(let n=0;n<72;n++){const h=n*Math.PI/36,l=new D(new $(.014,n%6===0?.14:.06),e);l.rotation.set(-Math.PI/2,0,-h),l.position.set(Math.cos(h)*4.35,.035,Math.sin(h)*4.35),this.outer.add(l)}this.add(this.outer)}points(e){const t=new F;t.setAttribute("position",new K(e,3));const i=new Float32Array(e.length/3);for(let s=0;s<i.length;s++)i[s]=s*.61803398875%1;t.setAttribute("aSeed",new g(i,1));const a=new x({uniforms:{uTime:{value:0},uPixelRatio:{value:1}},vertexShader:"attribute float aSeed;uniform float uTime,uPixelRatio;varying float vLight;void main(){vec3 p=position;p.y+=sin(uTime*.6+aSeed*30.)*.025;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(1.1+aSeed*1.3)*uPixelRatio*20./max(1.,-v.z);vLight=.12+.24*(.5+.5*sin(uTime*(.4+aSeed)+aSeed*80.));}",fragmentShader:"varying float vLight;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=exp(-r*r*4.)*(1.-smoothstep(.6,1.,r));gl_FragColor=vec4(vec3(1.,.77,.38)*1.3,a*vLight);}",transparent:!0,depthWrite:!1,blending:S,toneMapped:!1});return this.materials.push(a),this.particleMaterials.push(a),new R(t,a)}resize(e){for(const t of this.particleMaterials)t.uniforms.uPixelRatio.value=e}update(e,t){for(const i of this.materials)i instanceof x&&i.uniforms.uTime&&(i.uniforms.uTime.value=e);this.outer.rotation.y=e*.045}dispose(){if(!this.disposed){this.disposed=!0,this.traverse(e=>{(e instanceof R||e instanceof D)&&e.geometry.dispose()});for(const e of this.materials)e.dispose();this.clear(),this.removeFromParent()}}}const ue={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class W{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const Ke=new ve(-1,1,1,-1,0,1);class Je extends F{constructor(){super(),this.setAttribute("position",new K([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new K([0,2,0,0,2,0],2))}}const Ze=new Je;class J{constructor(e){this._mesh=new D(Ze,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Ke)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class et extends W{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof x?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=j.clone(e.uniforms),this.material=new x({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new J(this.material)}render(e,t,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class se extends W{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,i){const a=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let r,o;this.inverse?(r=0,o=1):(r=1,o=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(a.REPLACE,a.REPLACE,a.REPLACE),s.buffers.stencil.setFunc(a.ALWAYS,r,4294967295),s.buffers.stencil.setClear(o),s.buffers.stencil.setLocked(!0),e.setRenderTarget(i),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(a.EQUAL,1,4294967295),s.buffers.stencil.setOp(a.KEEP,a.KEEP,a.KEEP),s.buffers.stencil.setLocked(!0)}}class tt extends W{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class it{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const i=e.getSize(new b);this._width=i.width,this._height=i.height,t=new Q(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:q}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new et(ue),this.copyPass.material.blending=we,this.clock=new xe}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let i=!1;for(let a=0,s=this.passes.length;a<s;a++){const r=this.passes[a];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(a),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,i),r.needsSwap){if(i){const o=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(o.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(o.EQUAL,1,4294967295)}this.swapBuffers()}se!==void 0&&(r instanceof se?i=!0:r instanceof tt&&(i=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new b);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const i=this._width*this._pixelRatio,a=this._height*this._pixelRatio;this.renderTarget1.setSize(i,a),this.renderTarget2.setSize(i,a);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(i,a)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class st extends W{constructor(e,t,i=null,a=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=i,this.clearColor=a,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new _}render(e,t,i){const a=e.autoClear;e.autoClear=!1;let s,r;this.overrideMaterial!==null&&(r=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:i),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=r),e.autoClear=a}}const at={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new _(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class U extends W{constructor(e,t,i,a){super(),this.strength=t!==void 0?t:1,this.radius=i,this.threshold=a,this.resolution=e!==void 0?new b(e.x,e.y):new b(256,256),this.clearColor=new _(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);this.renderTargetBright=new Q(s,r,{type:q}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let c=0;c<this.nMips;c++){const d=new Q(s,r,{type:q});d.texture.name="UnrealBloomPass.h"+c,d.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(d);const f=new Q(s,r,{type:q});f.texture.name="UnrealBloomPass.v"+c,f.texture.generateMipmaps=!1,this.renderTargetsVertical.push(f),s=Math.round(s/2),r=Math.round(r/2)}const o=at;this.highPassUniforms=j.clone(o.uniforms),this.highPassUniforms.luminosityThreshold.value=a,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new x({uniforms:this.highPassUniforms,vertexShader:o.vertexShader,fragmentShader:o.fragmentShader}),this.separableBlurMaterials=[];const n=[3,5,7,9,11];s=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);for(let c=0;c<this.nMips;c++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(n[c])),this.separableBlurMaterials[c].uniforms.invSize.value=new b(1/s,1/r),s=Math.round(s/2),r=Math.round(r/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const h=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=h,this.bloomTintColors=[new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const l=ue;this.copyUniforms=j.clone(l.uniforms),this.blendMaterial=new x({uniforms:this.copyUniforms,vertexShader:l.vertexShader,fragmentShader:l.fragmentShader,blending:S,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new _,this.oldClearAlpha=1,this.basic=new re,this.fsQuad=new J(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let i=Math.round(e/2),a=Math.round(t/2);this.renderTargetBright.setSize(i,a);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(i,a),this.renderTargetsVertical[s].setSize(i,a),this.separableBlurMaterials[s].uniforms.invSize.value=new b(1/i,1/a),i=Math.round(i/2),a=Math.round(a/2)}render(e,t,i,a,s){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const r=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=i.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=i.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let o=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this.fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=o.texture,this.separableBlurMaterials[n].uniforms.direction.value=U.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[n]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=U.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[n]),e.clear(),this.fsQuad.render(e),o=this.renderTargetsVertical[n];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(i),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=r}getSeperableBlurMaterial(e){const t=[];for(let i=0;i<e;i++)t.push(.39894*Math.exp(-.5*i*i/(e*e))/e);return new x({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new b(.5,.5)},direction:{value:new b(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new x({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}U.BlurDirectionX=new b(1,0);U.BlurDirectionY=new b(0,1);const rt={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class ot extends W{constructor(){super();const e=rt;this.uniforms=j.clone(e.uniforms),this.material=new Te({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new J(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Me.getTransfer(this._outputColorSpace)===be&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Se?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ye?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Pe?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===oe?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ce?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Re&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class nt{composer;renderPass;bloomPass;outputPass;renderer;width;height;pixelRatio;constructor(e,t,i){this.renderer=e;const a=e.getSize(new b);this.width=Math.max(1,a.x),this.height=Math.max(1,a.y),this.pixelRatio=e.getPixelRatio(),this.composer=new it(e),this.renderPass=new st(t,i),this.bloomPass=new U(new b(this.width,this.height),.65,.45,.88),this.outputPass=new ot,this.composer.addPass(this.renderPass),this.composer.addPass(this.bloomPass),this.composer.addPass(this.outputPass),this.resize(this.width,this.height)}setTextMix(e){this.bloomPass.strength=P.lerp(T.textBloomStrength,.95,e)}render(e){this.composer.render(Number.isFinite(e)?Math.max(0,Math.min(e,.1)):0)}resize(e,t){const i=this.width,a=this.height;this.width=Number.isFinite(e)?Math.max(1,Math.floor(e)):1,this.height=Number.isFinite(t)?Math.max(1,Math.floor(t)):1;const s=this.renderer.getPixelRatio(),r=s!==this.pixelRatio;r&&(this.pixelRatio=s,this.composer.setPixelRatio(s)),(!r||i!==this.width||a!==this.height)&&this.composer.setSize(this.width,this.height)}dispose(){this.renderPass.dispose(),this.bloomPass.dispose(),this.outputPass.dispose(),this.composer.dispose()}}const ht={minPixelRatio:.85,decreaseStep:.25,increaseStep:.15,sampleSeconds:3,lowWindows:2,warmupSeconds:2,lowFps:43,recoveryFps:57,recoverySeconds:10,maxFrameSeconds:.25};class lt{options;targetPixelRatio;current;warmupRemaining;windowFrames=0;windowSeconds=0;consecutiveLow=0;healthySeconds=0;constructor(e,t={},i=e){const a={...ht,...t},{minPixelRatio:s,sampleSeconds:r,warmupSeconds:o,lowWindows:n,recoverySeconds:h}=a;if(!(s>0)||!Number.isFinite(s))throw new RangeError("minPixelRatio must be a positive number");if(!(r>0)||!(o>=0)||!(h>0))throw new RangeError("sampling durations must be positive");if(!Number.isFinite(n)||n<1)throw new RangeError("lowWindows must be at least 1");const l=Number.isFinite(e)&&e>0?e:1;this.targetPixelRatio=l,this.options={...a,minPixelRatio:Math.min(s,l)};const c=this.options.minPixelRatio;this.current=Math.min(l,Math.max(c,Number.isFinite(i)?i:l)),this.warmupRemaining=o}get pixelRatio(){return this.current}get warmingUp(){return this.warmupRemaining>0}resetForResume(){this.warmupRemaining=this.options.warmupSeconds,this.clearWindow(),this.consecutiveLow=0,this.healthySeconds=0}clearWindow(){this.windowFrames=0,this.windowSeconds=0}sample(e){if(!Number.isFinite(e)||e<=0)return null;if(e>this.options.maxFrameSeconds)return this.clearWindow(),this.healthySeconds=0,null;if(this.warmupRemaining>0){const f=this.warmupRemaining-e;return this.warmupRemaining=f<1e-9?0:f,null}if(this.windowFrames++,this.windowSeconds+=e,this.windowSeconds+1e-9<this.options.sampleSeconds)return null;const t=this.windowFrames/this.windowSeconds,i=this.windowSeconds;this.clearWindow();const{minPixelRatio:a,lowFps:s,recoveryFps:r,lowWindows:o,decreaseStep:n,increaseStep:h,recoverySeconds:l}=this.options;let c="stable",d=!1;return t<s?(this.healthySeconds=0,this.consecutiveLow++,c="low",this.consecutiveLow>=o&&this.current>a&&(this.current=Math.round(Math.max(a,this.current-n)*1e6)/1e6,this.consecutiveLow=0,d=!0,c="downgrade")):(this.consecutiveLow=0,t>r&&this.current<this.targetPixelRatio?(this.healthySeconds+=i,this.healthySeconds>=l&&(this.current=Math.round(Math.min(this.targetPixelRatio,this.current+h)*1e6)/1e6,this.healthySeconds=0,d=!0,c="upgrade")):this.healthySeconds=0),{fps:t,pixelRatio:this.current,changed:d,reason:c}}}class ut{constructor(e,t,i,a,s,r,o){this.particles=e,this.text=t,this.now=i,this.width=a,this.onState=s,this.numbers=r,this.decorations=o}state="INITIAL";token=0;timer;dead=!1;cancel(){this.token++,this.timer!==void 0&&clearTimeout(this.timer),this.timer=void 0}later(e,t,i){this.timer=setTimeout(()=>{this.timer=void 0,t===this.token&&!this.dead&&this.set(i)},e)}gesture(e){const t={ONE:"NUMBER_1",TWO:"NUMBER_2",THREE:"NUMBER_3",OK:"NUMBER_3",FIST:"TREE_RESET",PALM:"TEXT_HAPPY"};t[e]&&this.set(t[e])}async set(e){if(this.dead||e===this.state)return;this.cancel();const t=this.token;this.state=e,this.onState(e);const i=this.particles,a=()=>this.now(),s=e.startsWith("NUMBER");if(s||this.numbers?.hide(a()),e==="INITIAL"||e==="TREE_RESET"){i.transition(i.morph.initial,a(),1.15,1,"TREE"),this.decorations?.transitionText(null,a(),1.15),e==="TREE_RESET"&&this.later(1200,t,"INITIAL");return}if(e==="SCATTER"){i.transition(i.morph.scatter(),a(),1.2,0,"SCATTER");return}e==="NUMBER_3"&&this.later(1e3,t,"TEXT_CHRISTMAS");try{if(s){if(i.morph.treeTarget!==1&&i.transition(i.morph.initial,a(),1.15,1,"TREE"),this.decorations?.transitionText(null,a(),1.15),!this.numbers)return;const h=await this.text.create(this.numbers.count,{text:e.slice(-1),width:1.4,center:[0,0,0],particleDensity:3});if(t!==this.token||this.dead)return;this.numbers.show(h,a());return}const r={text:e==="TEXT_CHRISTMAS"?"圣诞快乐":"天天开心",width:Math.min(13,this.width()*.86),center:[0,.3,0]},[o,n]=await Promise.all([this.text.create(i.count,r),this.decorations?this.text.create(this.decorations.count,r):Promise.resolve(null)]);if(t!==this.token||this.dead)return;i.setTextStyle(this.text.style),i.transition(o,a(),this.text.style.transitionDuration,0,"TEXT"),this.decorations?.transitionText(n,a(),this.text.style.transitionDuration),e==="TEXT_HAPPY"&&this.later(6500,t,"TREE_RESET")}catch(r){if(t!==this.token||this.dead)return;this.cancel(),this.numbers?.hide(a()),this.state="INITIAL",this.onState("INITIAL"),i.transition(i.morph.initial,a(),1.15,1,"TREE"),this.decorations?.transitionText(null,a(),1.15),console.error("Particle text:",r)}}dispose(){this.dead=!0,this.cancel()}}class dt{constructor(e,t,i){this.host=e,this.onStats=i,this.adaptive=new lt(this.dpr),this.renderer=new _e({antialias:!1,alpha:!1,powerPreference:"high-performance"}),this.renderer.setClearColor(65793),this.renderer.setPixelRatio(this.dpr),this.renderer.outputColorSpace=Fe,this.renderer.toneMapping=oe,this.renderer.toneMappingExposure=1.12,this.renderer.domElement.setAttribute("aria-label","实时 WebGL 金色粒子圣诞树场景"),this.renderer.domElement.setAttribute("role","img"),e.append(this.renderer.domElement),this.camera.position.set(0,1,21.5),this.camera.lookAt(0,.85,0);const a=Ue();this.particles=new Ve(a.tree),this.stars=new je(a.stars),this.snow=new Xe(a.snow),this.ParticleTreeGroup.scale.setScalar(1.17),this.ParticleTreeGroup.name="ParticleTreeGroup",this.ParticleTreeGroup.add(this.particles,this.ribbon,this.topper),this.scene.add(this.ParticleTreeGroup,this.numbers),this.planet=new $e,this.scene.add(this.stars,this.planet,this.snow),this.addHalo(0,.6,-.6,3,4.4,new _("#ffd18a"),.14,!0),this.addHalo(0,-3.65,-.25,2.7,.65,new _("#ffe3ae"),.12,!0),this.post=new nt(this.renderer,this.scene,this.camera),this.machine=new ut(this.particles,this.text,()=>this.time,()=>this.viewWidth(),t,this.numbers,{count:this.ribbon.count+this.topper.count,transitionText:(r,o,n)=>{this.ribbon.transitionText(r?r.subarray(0,this.ribbon.count*3):null,o,n),this.topper.transitionText(r?r.subarray(this.ribbon.count*3):null,o,n)}}),this.observer=new ResizeObserver(this.scheduleResize),this.observer.observe(e),this.resize(),document.addEventListener("visibilitychange",this.boundVisibility);const s=this.renderer.domElement;s.style.touchAction="none",s.addEventListener("pointerdown",this.down),s.addEventListener("pointermove",this.move),s.addEventListener("pointerup",this.up),s.addEventListener("pointercancel",this.up),s.addEventListener("lostpointercapture",this.up),this.frame=requestAnimationFrame(this.animate)}scene=new Ae;camera=new ze(42,1,.1,180);renderer;particles;numbers=new Ne;machine;stars;planet;snow;topper=new Ye;post;text=new qe;frame=0;time=0;last=0;dpr=Math.min(devicePixelRatio||1,T.maxDpr);adaptive;disposed=!1;observer;resizeRaf=0;resizeTimer=null;appliedWidth=0;appliedHeight=0;halos=[];ParticleTreeGroup=new I;ribbon=new We;drag=null;velocity=0;idleSince=0;autoSpeed=0;scheduleResize=()=>{if(this.disposed)return;const e=this.host.clientWidth,t=this.host.clientHeight;if(!e||!t||e===this.appliedWidth&&t===this.appliedHeight){this.cancelPendingResize();return}this.cancelPendingResize(),this.resizeRaf=requestAnimationFrame(()=>{this.resizeRaf=0,this.resizeTimer=setTimeout(()=>{this.resizeTimer=null,this.resize()},120)})};cancelPendingResize(){this.resizeRaf&&(cancelAnimationFrame(this.resizeRaf),this.resizeRaf=0),this.resizeTimer!==null&&(clearTimeout(this.resizeTimer),this.resizeTimer=null)}boundVisibility=()=>{this.last=0,this.adaptive.resetForResume(),!document.hidden&&!this.frame&&!this.disposed&&(this.frame=requestAnimationFrame(this.animate))};down=e=>{e.button!==0||this.drag||(this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp},this.velocity=0,this.renderer.domElement.setPointerCapture(e.pointerId))};move=e=>{if(!this.drag||this.drag.id!==e.pointerId)return;const t=(e.clientX-this.drag.x)*.006;this.ParticleTreeGroup.rotation.y+=t;const i=Math.max(8,e.timeStamp-this.drag.time)/1e3;this.velocity=P.clamp(t/i,-3,3),this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}};up=e=>{this.drag?.id===e.pointerId&&(this.drag=null,this.idleSince=this.time,this.renderer.domElement.hasPointerCapture(e.pointerId)&&this.renderer.domElement.releasePointerCapture(e.pointerId))};addHalo(e,t,i,a,s,r,o,n){const h=new x({uniforms:{uColor:{value:r},uStrength:{value:o},uTime:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vUv;uniform vec3 uColor;uniform float uStrength,uTime;void main(){float r=length((vUv-.5)*2.);float a=exp(-r*r*5.)*(1.-smoothstep(.5,1.,r));gl_FragColor=vec4(uColor*uStrength*(.93+.07*sin(uTime*1.5)),a);}",transparent:!0,blending:S,depthWrite:!1,toneMapped:!1}),l=new D(new $(a*2,s*2),h);l.position.set(e,t,i),l.userData.tree=n,l.userData.strength=o,this.halos.push(l),(n?this.ParticleTreeGroup:this.scene).add(l)}viewWidth(){return 2*Math.tan(P.degToRad(42)/2)*this.camera.position.z*this.camera.aspect}resize(){if(this.disposed)return;const e=this.host.clientWidth,t=this.host.clientHeight;!e||!t||(this.camera.aspect=e/t,this.camera.position.z=this.camera.aspect<1?21.5/this.camera.aspect:21.5,this.camera.updateProjectionMatrix(),this.syncRenderResolution(e,t),this.appliedWidth=e,this.appliedHeight=t,this.numbers.position.set(this.viewWidth()*.29,.45,.65))}syncRenderResolution(e,t){this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(e,t);const i=Math.min(this.dpr,T.maxPointDpr);this.particles.resize(i),this.numbers.resize(i),this.ribbon.resize(i),this.topper.resize(i),this.planet.resize(i),this.snow.resize(i),this.stars.resize(i),this.post.resize(e,t)}gesture(e){this.machine.gesture(e)}animate=e=>{if(this.frame=0,this.disposed||document.hidden)return;const t=this.last?(e-this.last)/1e3:0,i=this.last?Math.min(t,.06):1/60;this.last=e,this.time+=i,this.particles.update(this.time),this.numbers.update(this.time),this.stars.update(this.time,i),this.planet.update(this.time,i),this.snow.update(this.time);const a=this.ParticleTreeGroup;a.rotation.x=0;{this.drag||(a.rotation.y+=this.velocity*i,this.velocity*=Math.exp(-3.6*i));const o=!this.drag&&this.time-this.idleSince>3?.075:0;this.autoSpeed=P.lerp(this.autoSpeed,o,1-Math.exp(-2*i)),this.drag||(a.rotation.y+=this.autoSpeed*i),a.position.y=this.planet.position.y+.025-T.treeBottom*a.scale.y+Math.sin(this.time*.7)*.012}a.updateMatrixWorld(!0),this.particles.material.uniforms.uTextFrame.value.copy(a.matrixWorld).invert();const s=this.particles.morph.getTreeMix();this.ribbon.update(this.time,s),this.topper.update(this.time,s),this.post.setTextMix(s);for(const o of this.halos){const n=o.material.uniforms;o.userData.tree&&o.quaternion.copy(a.quaternion).invert().multiply(this.camera.quaternion),n.uTime.value=this.time,n.uStrength.value=o.userData.strength*(o.userData.tree?s:1)}this.post.render(i);const r=this.adaptive.sample(t);r&&(this.dpr=r.pixelRatio,this.onStats({fps:Math.round(r.fps),particles:this.particles.count+this.ribbon.count+this.numbers.count+this.stars.count+this.planet.count+this.snow.count+this.topper.count,quality:this.dpr<1.2?"流畅":"高画质"}),r.changed&&this.syncRenderResolution(this.host.clientWidth,this.host.clientHeight)),this.frame=requestAnimationFrame(this.animate)};dispose(){if(this.disposed)return;this.disposed=!0,cancelAnimationFrame(this.frame),this.cancelPendingResize(),this.observer.disconnect(),document.removeEventListener("visibilitychange",this.boundVisibility);const e=this.renderer.domElement;e.removeEventListener("pointerdown",this.down),e.removeEventListener("pointermove",this.move),e.removeEventListener("pointerup",this.up),e.removeEventListener("pointercancel",this.up),e.removeEventListener("lostpointercapture",this.up),this.ribbon.dispose(),this.topper.dispose(),this.snow.dispose(),this.numbers.dispose(),this.machine.dispose(),this.text.dispose(),this.particles.dispose(),this.stars.dispose(),this.planet.dispose(),this.post.dispose();for(const t of this.halos)t.geometry.dispose(),t.material.dispose();this.renderer.dispose(),this.renderer.forceContextLoss(),this.renderer.domElement.remove()}}export{dt as SceneManager};
