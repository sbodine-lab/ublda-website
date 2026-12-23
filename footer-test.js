(()=>{var Do=Object.create;var Ot=Object.defineProperty;var Uo=Object.getOwnPropertyDescriptor;var Wo=Object.getOwnPropertyNames;var Fo=Object.getPrototypeOf,Ho=Object.prototype.hasOwnProperty;var Nt=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(n){throw t=0,n}};var Go=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of Wo(t))!Ho.call(e,o)&&o!==n&&Ot(e,o,{get:()=>t[o],enumerable:!(r=Uo(t,o))||r.enumerable});return e};var qo=(e,t,n)=>(n=e!=null?Do(Fo(e)):{},Go(t||!e||!e.__esModule?Ot(n,"default",{value:e,enumerable:!0}):n,e));var Qt=Nt(p=>{"use strict";var tt=Symbol.for("react.transitional.element"),Qo=Symbol.for("react.portal"),Jo=Symbol.for("react.fragment"),en=Symbol.for("react.strict_mode"),tn=Symbol.for("react.profiler"),on=Symbol.for("react.consumer"),nn=Symbol.for("react.context"),rn=Symbol.for("react.forward_ref"),sn=Symbol.for("react.suspense"),an=Symbol.for("react.memo"),Yt=Symbol.for("react.lazy"),un=Symbol.for("react.activity"),Gt=Symbol.iterator;function cn(e){return e===null||typeof e!="object"?null:(e=Gt&&e[Gt]||e["@@iterator"],typeof e=="function"?e:null)}var $t={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},jt=Object.assign,Vt={};function ae(e,t,n){this.props=e,this.context=t,this.refs=Vt,this.updater=n||$t}ae.prototype.isReactComponent={};ae.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};ae.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function Kt(){}Kt.prototype=ae.prototype;function ot(e,t,n){this.props=e,this.context=t,this.refs=Vt,this.updater=n||$t}var nt=ot.prototype=new Kt;nt.constructor=ot;jt(nt,ae.prototype);nt.isPureReactComponent=!0;var qt=Array.isArray;function et(){}var R={H:null,A:null,T:null,S:null},Zt=Object.prototype.hasOwnProperty;function rt(e,t,n){var r=n.ref;return{$$typeof:tt,type:e,key:t,ref:r!==void 0?r:null,props:n}}function ln(e,t){return rt(e.type,t,e.props)}function it(e){return typeof e=="object"&&e!==null&&e.$$typeof===tt}function hn(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(n){return t[n]})}var Bt=/\/+/g;function Je(e,t){return typeof e=="object"&&e!==null&&e.key!=null?hn(""+e.key):t.toString(36)}function fn(e){switch(e.status){case"fulfilled":return e.value;case"rejected":throw e.reason;default:switch(typeof e.status=="string"?e.then(et,et):(e.status="pending",e.then(function(t){e.status==="pending"&&(e.status="fulfilled",e.value=t)},function(t){e.status==="pending"&&(e.status="rejected",e.reason=t)})),e.status){case"fulfilled":return e.value;case"rejected":throw e.reason}}throw e}function se(e,t,n,r,o){var s=typeof e;(s==="undefined"||s==="boolean")&&(e=null);var i=!1;if(e===null)i=!0;else switch(s){case"bigint":case"string":case"number":i=!0;break;case"object":switch(e.$$typeof){case tt:case Qo:i=!0;break;case Yt:return i=e._init,se(i(e._payload),t,n,r,o)}}if(i)return o=o(e),i=r===""?"."+Je(e,0):r,qt(o)?(n="",i!=null&&(n=i.replace(Bt,"$&/")+"/"),se(o,t,n,"",function(f){return f})):o!=null&&(it(o)&&(o=ln(o,n+(o.key==null||e&&e.key===o.key?"":(""+o.key).replace(Bt,"$&/")+"/")+i)),t.push(o)),1;i=0;var a=r===""?".":r+":";if(qt(e))for(var u=0;u<e.length;u++)r=e[u],s=a+Je(r,u),i+=se(r,t,n,s,o);else if(u=cn(e),typeof u=="function")for(e=u.call(e),u=0;!(r=e.next()).done;)r=r.value,s=a+Je(r,u++),i+=se(r,t,n,s,o);else if(s==="object"){if(typeof e.then=="function")return se(fn(e),t,n,r,o);throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.")}return i}function Re(e,t,n){if(e==null)return e;var r=[],o=0;return se(e,r,"","",function(s){return t.call(n,s,o++)}),r}function mn(e){if(e._status===-1){var t=e._result;t=t(),t.then(function(n){(e._status===0||e._status===-1)&&(e._status=1,e._result=n)},function(n){(e._status===0||e._status===-1)&&(e._status=2,e._result=n)}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var Xt=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var t=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)},dn={map:Re,forEach:function(e,t,n){Re(e,function(){t.apply(this,arguments)},n)},count:function(e){var t=0;return Re(e,function(){t++}),t},toArray:function(e){return Re(e,function(t){return t})||[]},only:function(e){if(!it(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};p.Activity=un;p.Children=dn;p.Component=ae;p.Fragment=Jo;p.Profiler=tn;p.PureComponent=ot;p.StrictMode=en;p.Suspense=sn;p.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=R;p.__COMPILER_RUNTIME={__proto__:null,c:function(e){return R.H.useMemoCache(e)}};p.cache=function(e){return function(){return e.apply(null,arguments)}};p.cacheSignal=function(){return null};p.cloneElement=function(e,t,n){if(e==null)throw Error("The argument must be a React element, but you passed "+e+".");var r=jt({},e.props),o=e.key;if(t!=null)for(s in t.key!==void 0&&(o=""+t.key),t)!Zt.call(t,s)||s==="key"||s==="__self"||s==="__source"||s==="ref"&&t.ref===void 0||(r[s]=t[s]);var s=arguments.length-2;if(s===1)r.children=n;else if(1<s){for(var i=Array(s),a=0;a<s;a++)i[a]=arguments[a+2];r.children=i}return rt(e.type,o,r)};p.createContext=function(e){return e={$$typeof:nn,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null},e.Provider=e,e.Consumer={$$typeof:on,_context:e},e};p.createElement=function(e,t,n){var r,o={},s=null;if(t!=null)for(r in t.key!==void 0&&(s=""+t.key),t)Zt.call(t,r)&&r!=="key"&&r!=="__self"&&r!=="__source"&&(o[r]=t[r]);var i=arguments.length-2;if(i===1)o.children=n;else if(1<i){for(var a=Array(i),u=0;u<i;u++)a[u]=arguments[u+2];o.children=a}if(e&&e.defaultProps)for(r in i=e.defaultProps,i)o[r]===void 0&&(o[r]=i[r]);return rt(e,s,o)};p.createRef=function(){return{current:null}};p.forwardRef=function(e){return{$$typeof:rn,render:e}};p.isValidElement=it;p.lazy=function(e){return{$$typeof:Yt,_payload:{_status:-1,_result:e},_init:mn}};p.memo=function(e,t){return{$$typeof:an,type:e,compare:t===void 0?null:t}};p.startTransition=function(e){var t=R.T,n={};R.T=n;try{var r=e(),o=R.S;o!==null&&o(n,r),typeof r=="object"&&r!==null&&typeof r.then=="function"&&r.then(et,Xt)}catch(s){Xt(s)}finally{t!==null&&n.types!==null&&(t.types=n.types),R.T=t}};p.unstable_useCacheRefresh=function(){return R.H.useCacheRefresh()};p.use=function(e){return R.H.use(e)};p.useActionState=function(e,t,n){return R.H.useActionState(e,t,n)};p.useCallback=function(e,t){return R.H.useCallback(e,t)};p.useContext=function(e){return R.H.useContext(e)};p.useDebugValue=function(){};p.useDeferredValue=function(e,t){return R.H.useDeferredValue(e,t)};p.useEffect=function(e,t){return R.H.useEffect(e,t)};p.useEffectEvent=function(e){return R.H.useEffectEvent(e)};p.useId=function(){return R.H.useId()};p.useImperativeHandle=function(e,t,n){return R.H.useImperativeHandle(e,t,n)};p.useInsertionEffect=function(e,t){return R.H.useInsertionEffect(e,t)};p.useLayoutEffect=function(e,t){return R.H.useLayoutEffect(e,t)};p.useMemo=function(e,t){return R.H.useMemo(e,t)};p.useOptimistic=function(e,t){return R.H.useOptimistic(e,t)};p.useReducer=function(e,t,n){return R.H.useReducer(e,t,n)};p.useRef=function(e){return R.H.useRef(e)};p.useState=function(e){return R.H.useState(e)};p.useSyncExternalStore=function(e,t,n){return R.H.useSyncExternalStore(e,t,n)};p.useTransition=function(){return R.H.useTransition()};p.version="19.2.3"});var eo=Nt((Bn,Jt)=>{"use strict";Jt.exports=Qt()});function xe(e,t,n,{mips:r=!1,part:o=[0,0,n.width,n.height]}={}){let[s,i,a,u]=o,f=Math.max(1,Math.floor(1e6/a)),h=0,m,d=!1,w=()=>{e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t)},E=()=>{createImageBitmap(n,s,i+h,a,Math.min(f,u-h),{premultiplyAlpha:"none",colorSpaceConversion:"none"}).then(b=>m=b,()=>d=!0)};return w(),e.texStorage2D(e.TEXTURE_2D,r?Math.floor(Math.log2(Math.max(a,u)))+1:1,e.RGBA8,a,u),E(),{fill(){if(d)throw new Error("This picture can't be read.");return m?(w(),e.texSubImage2D(e.TEXTURE_2D,0,0,h,e.RGBA,e.UNSIGNED_BYTE,m),h+=m.height,m.close(),m=void 0,h<u?(E(),"more"):(r&&e.generateMipmap(e.TEXTURE_2D),"full")):"waiting"}}}var Bo=()=>"popover"in HTMLElement.prototype;async function Xo(e){let t=`/film/${e}.avif`;if(!Bo()){let r=new Image;return r.src=t,await r.decode(),r}let n=await fetch(t);if(!n.ok)throw new Error(t);return createImageBitmap(await n.blob(),{imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"})}function zt(e,t){let n=[],r=[],o=new Map,s=new Map,i=!1,a=({art:{shrinks:h,repeats:m},picture:d})=>{let w=e.createTexture();return e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,w),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,h?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,m?e.REPEAT:e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),d instanceof ImageBitmap?{texture:w,strips:xe(e,w,d,{mips:h})}:(e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,d),h&&e.generateMipmap(e.TEXTURE_2D),{texture:w})},u=({art:{name:h,file:m},picture:d,texture:w})=>{d instanceof ImageBitmap&&d.close(),s.set(m,w),o.set(m,"here"),n.includes(h)||f({name:h,file:m})},f=({name:h,file:m})=>{n.includes(h)||n.push(h);let d=n.indexOf(h);e.activeTexture(e.TEXTURE1+d),e.bindTexture(e.TEXTURE_2D,s.get(m)),e.uniform1i(e.getUniformLocation(t,h),d+1)};return{state(h){let m={...h};return o.has(m.file)||(o.set(m.file,"coming"),Xo(m.file).then(d=>{i?d.close?.():r.push({art:m,picture:d})},()=>o.set(m.file,"missing"))),o.get(m.file)},receive(){let h=r[0];if(!h)return!1;try{h.texture||Object.assign(h,a(h));let m=h.strips?.fill()??"full";if(m!=="full")return m==="more";u(h)}catch{e.deleteTexture(h.texture??null),o.set(h.art.file,"missing")}return r.shift(),!0},show:f,close(){i=!0;for(let{picture:h,texture:m}of r)h.close?.(),e.deleteTexture(m??null);s.forEach(h=>e.deleteTexture(h))}}}var M=Math.PI/180,Xe=e=>e/864e5-10957.5;function be(e,t,n,r,o){let s=(23.439-36e-8*n)*M,[i,a,u]=[e*M,t*M,r*M],f=Math.atan2(Math.sin(i)*Math.cos(s)-Math.tan(a)*Math.sin(s),Math.cos(i)),h=Math.asin(Math.sin(a)*Math.cos(s)+Math.cos(a)*Math.sin(s)*Math.sin(i)),m=(280.46061837+360.98564736629*n+o)*M-f,d=Math.asin(Math.sin(u)*Math.sin(h)+Math.cos(u)*Math.cos(h)*Math.cos(m)),w=Math.atan2(-Math.sin(m),Math.tan(h)*Math.cos(u)-Math.sin(u)*Math.cos(m));return{height:d/M,bearing:(w/M+360)%360}}function Ye(e){let t=(357.529+.98560028*e)*M;return 280.459+.98564736*e+1.915*Math.sin(t)+.02*Math.sin(2*t)}function Te(e,t,n){let r=Xe(e);return be(Ye(r),0,r,t,n)}var je={cover:.3,rain:0,snow:0,fog:0,wind:.2,settled:0},le={cover:.35,rain:0,snow:.2,fog:0,wind:.15,settled:1},Ee=[[-10,{zenith:[.006,.015,.05],horizon:[.038,.078,.15],glow:[0,0,0],sunlight:[.085,.15,.26],shade:[.03,.062,.115],bright:[.062,.086,.13],dim:[.012,.021,.044],lamps:1}],[-5,{zenith:[.012,.032,.112],horizon:[.19,.165,.29],glow:[.42,.17,.07],sunlight:[.04,.05,.1],shade:[.085,.12,.21],bright:[.33,.18,.205],dim:[.045,.055,.125],lamps:1}],[-1,{zenith:[.03,.06,.19],horizon:[.78,.33,.25],glow:[1.4,.5,.16],sunlight:[.82,.38,.21],shade:[.2,.2,.32],bright:[1.22,.51,.235],dim:[.15,.11,.215],lamps:.92}],[3,{zenith:[.038,.09,.25],horizon:[.92,.48,.29],glow:[1.6,.68,.2],sunlight:[1.65,.78,.33],shade:[.2,.21,.3],bright:[1.4,.72,.34],dim:[.22,.17,.26],lamps:.72}],[10,{zenith:[.04,.106,.275],horizon:[.64,.56,.66],glow:[.75,.5,.26],sunlight:[1.4,.95,.56],shade:[.3,.36,.48],bright:[1.38,1,.64],dim:[.29,.3,.4],lamps:.42}],[24,{zenith:[.036,.098,.26],horizon:[.42,.53,.88],glow:[.28,.27,.22],sunlight:[1.16,.96,.74],shade:[.3,.38,.5],bright:[1.2,1.16,1.09],dim:[.3,.35,.445],lamps:.3}],[55,{zenith:[.032,.092,.25],horizon:[.38,.52,.9],glow:[.14,.18,.2],sunlight:[1.18,1.02,.82],shade:[.31,.4,.53],bright:[1.2,1.2,1.18],dim:[.31,.365,.47],lamps:.26}]],q=(e,t,n)=>e+(t-e)*n,V=(e,t,n)=>[q(e[0],t[0],n),q(e[1],t[1],n),q(e[2],t[2],n)],K=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},G=(e,t)=>[e[0]*t[0],e[1]*t[1],e[2]*t[2]];function Yo(e){let t=Ee.length-1,n=0;for(;n<t-1&&e>Ee[n+1][0];)n++;let[r,o]=Ee[n],[s,i]=Ee[n+1],a=Math.min(1,Math.max(0,(e-r)/(s-r))),u={};for(let f of Object.keys(o))f==="lamps"?u.lamps=q(o.lamps,i.lamps,a):u[f]=V(o[f],i[f],a);return u}function $o({height:e,bearing:t}){let n=Math.max(e,0)*M,r=t*M;return[-Math.sin(r)*Math.cos(n),Math.sin(n),Math.cos(r)*Math.cos(n)]}function jo({height:e,bearing:t}){let n=1-K(105,150,t);return q(5,13,n)-q(38,32,n)*Math.tan(Math.max(e,0)*M)}function Vo(e,t){return e?{moon:[.5-.5*(Math.cos(e.height*M)*Math.sin(e.bearing*M)),Math.min(1,Math.max(0,e.height/60))**.7,K(-2,0,e.height)*K(-1,-8,t.height)],moonSun:e.lit,moonFace:[...e.north,(1+e.lit[2])/2]}:{moon:[.5,1,0],moonSun:[0,0,1],moonFace:[0,1,1]}}var $e=[[116,0],[128,1],[140,1],[166,2],[262,2],[292,3],[302,3],[319,4]];function Ve(e){let t=new Date(e),n=(e-Date.UTC(t.getUTCFullYear(),0,0))/864e5,r=$e.findIndex(([u])=>n<u);if(r<1)return r?4:0;let[[o,s],[i,a]]=[$e[r-1],$e[r]];return q(s,a,(n-o)/(i-o))}function Ke(e,t,n,r=2){let{height:o,bearing:s}=e,i=Yo(o),a=K(-6,9,o);if(s<180){let C=K(-7,-1,o)*K(16,5,o),N=[1-.06*C,1-.05*C,1+.22*C];i.horizon=G(i.horizon,N),i.glow=G(i.glow,N),i.bright=G(i.bright,N)}let u=Math.max(K(.6,1,t.cover),t.fog),f=Math.max(t.rain,t.snow*.4),h=i.shade[0]*.3+i.shade[1]*.5+i.shade[2]*.2,m=(1-.6*t.rain)*q(.42,1,K(-7,6,o)),d=[h*q(.86,1.3,a)*m,h*q(1.38,1.42,a)*m,h*q(2.35,1.58,a)*m];i.zenith=V(i.zenith,G(d,[.72,.76,.84]),u*.94),i.horizon=V(i.horizon,G(d,[1.3,1.26,1.2]),u*.88),i.bright=V(i.bright,G(d,[1.5,1.48,1.44]),u*.92),i.dim=V(i.dim,G(d,[.74,.77,.83]),u*.92),i.bright=V(i.bright,i.dim,.35*t.rain),i.dim=V(i.dim,i.bright,.45*t.snow);let w=(1-a)*Math.max(t.snow*.9,t.fog*.5)*K(-2,-9,o),E=[1+.95*w,1+.75*w,1+.55*w];i.horizon=G(i.horizon,E),i.bright=G(i.bright,E),i.dim=G(i.dim,E),i.glow=G(i.glow,[1-.8*u,1-.8*u,1-.8*u]);let b=1-.97*u;i.sunlight=G(i.sunlight,[b,b,b]);let A=(1+.15*u)*(1-.45*t.rain)*(1+.14*t.settled);i.shade=G(V(i.shade,d,u*.35),[A,A,A]),i.lamps=q(i.lamps,1,.55*u*(.5+.5*f)*a);let _=o<-4,U=_?[-.608,.507,.61]:$o(e);return{...i,...t,from:U,shadow:_?-20:jo(e),day:a,...Vo(n,e),season:r}}function It(e,t,n){let r={},o=0;for(let s of Object.keys(t)){let[i,a]=[e[s],t[s]];if(typeof a=="number"){let u=s==="season"&&Math.abs(a-i)>3;r[s]=u?a:q(i,a,n),o=Math.max(o,Math.abs(a-r[s]))}else r[s]=V(i,a,n),a.forEach((u,f)=>o=Math.max(o,Math.abs(u-i[f])))}return o<.001?t:r}var ne={latitude:42.28,longitude:-83.74};function Ko({height:e,bearing:t}){return e<-5?"night":e>8?"day":t<180?"sunrise":"sunset"}var Pt={dawn:{height:-3.5,bearing:117},sunrise:{height:1.5,bearing:118},day:{height:22,bearing:155},sunset:{height:2,bearing:237},dusk:{height:-3.5,bearing:243},night:{height:-20,bearing:265}},he={fair:{},winter:le,clear:{cover:.02},cloud:{cover:1},rain:{cover:1,rain:.7,wind:.35},snow:{cover:1,snow:.7,wind:.2,settled:1},fog:{cover:.95,fog:.8}},Y=()=>(new URLSearchParams(location.search).get("sky")??"").split("-");function Ze(){let e=Y().find(n=>Object.hasOwn(Pt,n)),t=e?Pt[e]:Te(Date.now(),ne.latitude,ne.longitude);return{sun:t,hour:Ko(t),bright:t.height>-2,chosen:!!e}}var Dt=[{file:"clouds-fair",from:0,to:.499},{file:"clouds-broken",from:.5,to:.82},{file:"clouds-low",from:.821,to:1}],Ut=2.5,fe=e=>Dt.find(t=>e<=t.to)??Dt[2],Se=e=>({name:"uClouds",file:e.file,repeats:!0});function Wt(e){let t,n=1,r=o=>{t=o,e.show(Se(o))};return{open(o){let s=e.state(Se(fe(o)));return s==="here"&&r(fe(o)),s},turn(o,s){let i=fe(o),a=n,u=t;return i!==t&&e.state(Se(i))==="here"&&(n=s===void 0?0:Math.max(0,n-s/Ut),n||r(i)),i===t&&(n=s===void 0?1:Math.min(1,n+s/Ut)),n!==a||t!==u?{forming:n}:void 0},within:o=>t?Math.min(t.to,Math.max(t.from,o)):o,settled:o=>fe(o)===t||e.state(Se(fe(o)))==="missing"}}function Ft(){let e=performance.now(),[t,n]=[-1,-1],r=s=>{if(s.type==="pointermove"){let{screenX:i,screenY:a}=s;if(Math.hypot(i-t,a-n)<4)return;[t,n]=[i,a]}e=performance.now()},o=["pointermove","pointerdown","touchmove","wheel","scroll","keydown","visibilitychange"];if(!Y().includes("star"))for(let s of o)document.addEventListener(s,r,{passive:!0,capture:!0});return{seconds:s=>Math.max(0,s-e)/1e3,stop:()=>{for(let s of o)document.removeEventListener(s,r,{capture:!0})}}}var Zo=1.3,Qe=(e,t)=>e+Math.random()*(t-e);function Ht(e=matchMedia("(pointer: coarse)").matches?20:30,t=Y().includes("star")){let n=t?4:e,r=n,o=-1/0,s=[0,0,0,0];return(i,a,u,f)=>{if(a<n)r=n;else if(u&&a>=r){o=i,r=a+(t?8:Qe(80,200));let[m,d]=[Qe(-.03,.03),Qe(-.02,.02)];s=f||Math.random()<.35?[-1+m,1.09,-1.25+m,.94+d]:[-.73+m,1.15,-.54+m,.92+d]}let h=(i-o)/1e3;return h<Zo?{path:s,age:h}:void 0}}var pn=qo(eo(),1);var st=({height:e,bearing:t})=>{let[n,r]=[e*M,t*M];return[Math.cos(n)*Math.sin(r),Math.sin(n),Math.cos(n)*Math.cos(r)]},me=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2];function at(e,t,n){let r=Xe(e),o=r/36525,s=(C,N)=>Math.sin((C+N*o)*M),i=218.32+481267.881*o+6.29*s(135,477198.87)-1.27*s(259.3,-413335.36)+.66*s(235.7,890534.22)+.21*s(269.9,954397.74)-.19*s(357.5,35999.05)-.11*s(186.5,966404.03),a=5.13*s(93.3,483202.02)+.28*s(228.2,960400.89)-.28*s(318.3,6003.15)-.17*s(217.6,-407332.21),u=be(i,a,r,t,n),f=st(u),h=u.bearing*M,m=[Math.cos(h),0,-Math.sin(h)],d=u.height*M,w=[-Math.sin(d)*Math.sin(h),Math.cos(d),-Math.sin(d)*Math.cos(h)],E=st(Te(e,t,n)),b=st(be(0,90,r,t,n)),[A,_]=[me(b,m),me(b,w)],U=Math.hypot(A,_);return{height:u.height-.95*Math.cos(d),bearing:u.bearing,lit:[me(E,m),me(E,w),-me(E,f)],north:[A/U,_/U],phase:((i-Ye(r))/360%1+1)%1}}var Kn=Date.parse("2026-12-19T00:00:00-05:00"),Zn=Date.parse("2027-01-13T00:00:00-05:00");var gn=!1;var to=()=>gn;var wn=308,Me=[[-12,{sky:.85,west:.05,top:.03,lamps:.72}],[-4,{sky:.75,west:.22,top:.12,lamps:.62}],[2,{sky:.98,west:.95,top:.4,lamps:.13}],[10,{sky:1.5,west:1.5,top:1.15,lamps:.09}],[22,{sky:1.75,west:2,top:1.7,lamps:.05}],[55,{sky:1.75,west:2.1,top:1.8,lamps:.03}]],yn={horizon:[.52,.61,.79],zenith:[.06,.15,.32]},vn={horizon:[.8,.56,.6],zenith:[.2,.27,.46]},xn={horizon:[.17,.2,.36],zenith:[.012,.05,.18]},D=(e,t,n)=>e+(t-e)*n,x=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},P=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],ut=(...e)=>e.reduce((t,n)=>[t[0]+n[0],t[1]+n[1],t[2]+n[2]]),ct=(e,t,n)=>[D(e[0],t[0],n),D(e[1],t[1],n),D(e[2],t[2],n)],_e=e=>.2126*e[0]+.7152*e[1]+.0722*e[2],de=(e,t,n)=>{let r=Math.max(_e(e),1e-4);return[0,1,2].map(o=>t*D(1,e[o]/r,n))};function bn(e){let t=0;for(;t<Me.length-2&&e>Me[t+1][0];)t++;let[[n,r],[o,s]]=[Me[t],Me[t+1]],i=Math.min(1,Math.max(0,(e-n)/(o-n)));return{sky:D(r.sky,s.sky,i),west:D(r.west,s.west,i),top:D(r.top,s.top,i),lamps:D(r.lamps,s.lamps,i)}}function oo({height:e,bearing:t}){let n=(t-wn)*M,r=Math.cos(e*M);return[Math.sin(n)*r,Math.sin(e*M),Math.cos(n)*r]}function no(e,t,n){let{height:r,bearing:o}=t,s=bn(r),i=Math.max(e.rain,e.snow*.3,e.fog*.3),a=x(.6,1,e.cover),u=(1-.18*a)*(1-.3*i),f=oo(t),h=.5+.5*f[2],m=x(-3,-1,r)*x(13,3,r),d=a*m,w=s.sky*(1-.2*a*e.day)*(1+1.3*d),E=e.day*(1-a)*x(2,12,r),b=x(-1,-3.5,r)*x(-14,-7,r)*(1-a),A=m*(1-h)*(1-a),[_,U]=["horizon","zenith"].map(L=>ct(ct(ct(e[L],yn[L],.75*E),vn[L],.85*A),xn[L],.85*b)),C=ut(P(e.dim,.5),P(e.bright,.5)),N=ut(P(_,.8),P(e.glow,.4*h),P(C,.12+.6*e.cover)),j=ut(P(U,.9),P(e.shade,.5),P(C,.1+.6*e.cover)),Z=D(.7,.42,e.day),B=x(196,216,o)*x(326,306,o)*x(-1,1.5,r)*x(30,16,r),S=x(112,140,o)*x(262,236,o)*x(9,22,r)*(1-B),Q=x(50,75,o)*x(222,180,o)*x(-.5,3,r),J=x(185,222,o)*x(330,310,o)*x(-1,2,r),v=P(e.sunlight,s.sky),W=e.day*(1-a)*x(3,14,r),ee=x(-1.4,.2,r)*x(.15,.4,f[2]),te=Math.min(1,Math.max(0,(n.bearing-165)/135)),re=Math.min(1,Math.max(0,n.height/60))**.7,oe=r<-4;return{uHorizon:_,uZenith:U,uFrom:oe?oo({height:Math.max(20,n.height),bearing:n.bearing}):f,uGlow:P([e.glow[0],e.glow[1]*D(.8,.9,x(3,12,r)),e.glow[2]*.7],1-.75*b),uOpen:w,uWest:de(N,s.west*(1-.25*W)*u*(1+.6*d+.35*A),Z),uTop:de(j,s.top*(1-.25*W)*u*(1+.8*d+.5*A),Z),uLow:P(de(e.sunlight,_e(e.sunlight),.72),2.6*B),uHigh:P(de(e.sunlight,_e(e.sunlight),.7),1.9*S),uLamp:s.lamps+(.2*e.day*(.4+i)+.2*d)*a,uAir:P(de(e.shade,_e(e.shade),D(1,.5,e.day)),w*D(1,1.35,e.day)*(1-.52*W)),uFront:P(v,Q*(.62+.3*W)),uBack:P(v,J*D(1.6,.85,x(3,14,r))),uNight:1.7*x(2,-5,r)+.3*e.day*a*i,uMost:D(.42,.46,x(-10,-5,r)),uHaze:.19+1.1*e.rain+1.6*e.snow+5.5*e.fog,uGrey:Math.max(a,e.fog),uPassing:.55*x(.06,.25,e.cover)*x(.92,.6,e.cover),uSunAt:[f[0]/Math.max(f[2],.01),f[1]/Math.max(f[2],.01),ee*(1-a)],uMoonAt:[D(.045,.205,te),.03+.27*re,.0165],uMoon:[te,re,e.moon[2]*x(150,175,n.bearing)]}}function ro({season:e,settled:t},n=[]){if(t>.5)return{town:"snow",turned:0};if(n.includes("autumn"))return{town:"leafy",turned:1};for(let o of["leafy","spring","bare"])if(n.includes(o))return{town:o,turned:0};if(e>.2&&e<1.4)return{town:"spring",turned:0};let r=e>=1.4&&e<3.5;return{town:r?"leafy":"bare",turned:r?Math.min(1,Math.max(0,e-2)):0}}var io=`
uniform float uRain, uSnow, uWind;
// How thick the snow falls. A picture with little open air can ask for more.
#ifndef SNOWFALL
#define SNOWFALL uSnow
#endif
// Rain and snow hang in upright sheets of air, so many metres away, the farthest first.
const int RAINS = 3, SNOWS = 6;
const float RAIN_AT[3] = float[3](26., 15., 8.5), SNOW_AT[6] = float[6](25., 15., 8.8, 4.8, 2.4, 1.);
// A random number for a cell, without a sine, since this runs once for every sheet.
float roll(vec2 cell, float id) { vec3 q = fract((cell.xyx + id * 17.3) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// One sheet of rain at p, in metres across and up. px is how many metres a pixel
// spans there. It is a calm, steady rain: drops fall at 6 m a second, well apart,
// and each draws a short thin line while the shutter is open. blown is how far
// the wind has carried the gusts, in metres.
float rainSheet(int i, vec2 p, float px, float blown) {
  float id = float(i) + 1., lane = .36 - .06 * float(i), gap = 2.9 - .3 * float(i);
  // Gusts lean it over a little and thin it out behind them.
  p.x += p.y * (.02 + .17 * uWind + .03 * (1. + uWind) * sin(uTime * .23 + id * .8));
  float gust = .5 + .5 * sin((p.x - blown) * .27 + id * 2.);
  float x = p.x / lane, column = floor(x), y = (p.y + uTime * (5.7 + .3 * id)) / gap + 31. * roll(vec2(column, 3.), id), row = floor(y);
  float r = roll(vec2(column, row), id), some = (.22 + .74 * uRain) * min(uRain * 7., 1.) * mix(.6, 1.1, gust);
  if (r > some) return 0.;
  // More random numbers, from this one's later digits.
  float r2 = fract(r * 71.7), r3 = fract(r * 913.3), size = mix(.55, 1., r2 * r2);
  float wide = .0034 * size, blur = max(.0009, px * .55), tall = .20 + .22 * size;
  float across = abs((x - column - .5 - .8 * (r3 - .5)) * lane), along = (y - row) * gap - fract(r * 331.) * (gap - tall);
  return smoothstep(wide + blur, 0., across) * min(1.6 * wide / (.5 * wide + blur), 1.) * smoothstep(0., tall * .55, along) * smoothstep(tall, tall * .75, along) * min((some - r) * 12., 1.);
}

// Each sheet of snow is turned a little, so no rows show: the cosine and sine of 1.3 more each time.
const vec2 TURN[6] = vec2[6](vec2(.2675, .9636), vec2(-.8569, .5155), vec2(-.7259, -.6878), vec2(.4685, -.8835), vec2(.9766, .2151), vec2(.0540, .9985));

// One sheet of snow, the same way. blown is how far the wind has carried it, in
// metres. Flakes sink at about 1 m a second, sway, and turn as they go.
float snowSheet(int i, vec2 p, float px, float blown) {
  float id = float(i) + 1., cell = i == 0 ? .24 : i == 1 ? .19 : i == 2 ? .16 : i == 3 ? .15 : i == 4 ? .18 : .27;
  float pace = .85 + .09 * id, blow = .25 + 4.8 * uWind;
  p += vec2(-blown * (.9 + .06 * id), uTime * pace);
  float s = fract(p.y * .27 + id * .32 + uTime * .05);
  p.x += 2.3 * s * (s - .5) * (s - 1.);
  mat2 turn = mat2(TURN[i].x, -TURN[i].y, TURN[i].y, TURN[i].x);
  vec2 way = turn * vec2(blow, -pace), g = turn * p / cell, at = floor(g);
  float r = roll(at, id), some = (.12 + .80 * SNOWFALL) * min(uSnow * 7., 1.) * (i > 3 ? .72 : 1.);
  if (r > some) return 0.;
  float r2 = fract(r * 71.7), r3 = fract(r * 913.3), speed = length(way), smear = max(speed - .8, 0.) * .0056;
  // Mostly small ones and a few that clung together on the way down.
  float size = mix(.0032, .0125, r3 * r3 * r3) * (i == 5 ? 1.25 : 1.) * (1. - .25 * smoothstep(1., 4., speed));
  vec2 off = (g - at - .2 - .6 * vec2(fract(r * 1571.), r2)) * cell;
  // The wind draws each one out, no two quite the same way.
  way = way / speed + (vec2(r2, fract(r * 331.)) - .5) * .5;
  float drawn = clamp(dot(off, way) / dot(way, way), -smear, smear);
  off -= way * drawn;
  float blur = max(i == 5 ? .011 : i == 4 ? .0065 : i == 3 ? .003 : .0016, px * .7), most = 1.8 * (size + blur);
  if (dot(off, off) > most * most) return 0.;
  // A flake is flat, so it narrows and widens as it turns over.
  float spin = r * 40. + uTime * (r2 - .5) * 4.;
  off = vec2(dot(off, vec2(cos(spin), sin(spin))) / (.78 + .22 * sin(uTime * (1.5 + 3. * r2) + r * 90.)), dot(off, vec2(-sin(spin), cos(spin))));
  float far = length(off);
  // It is a tangle of crystals and never quite round.
  if (i == 2 || i == 3) { float round_ = atan(off.y, off.x); far *= 1. + .09 * sin(3. * round_ + r * 90.) + .06 * sin(5. * round_ + r * 50.); }
  // Out of focus a flake is an even disc with a soft rim. In focus it is bright in the middle.
  return smoothstep(size + blur, max(size - blur, 0.) + blur * (i > 3 ? .30 : 0.), far) * min(1.6 * size * size / (size * size + blur * blur), 1.) * (.6 + .4 * r2) * size / (size + smear * .4) * (1. - .8 * drawn * drawn / (smear * smear + size * size)) * min((some - r) * 12., 1.);
}

float falling(vec2 p) {
  float a = 0., px = fwidth(p.y);
  if (uRain > 0.) for (int i = 0; i < RAINS; i++) { float m = RAIN_AT[i] / 1.6; a = max(a, .85 * rainSheet(i, p * m, px * m, uTime * (1.2 + 7. * uWind))); }
  if (uSnow > 0.) for (int i = 0; i < SNOWS; i++) { float m = SNOW_AT[i] / 1.6; a = max(a, .9 * snowSheet(i, p * m, px * m, uTime * (.25 + 4.8 * uWind))); }
  return a;
}
`;var so=`
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A line of a given half width, softened to the size of a pixel.
float line(float x, float w, float px) { return smoothstep(w + px, max(w - px, 0.), abs(x)) * min(1., w / px + .15); }
`;var ao=`
uniform vec3 uZenith, uHorizon, uGlow, uBright, uDim;           // sky overhead, low down and round the sun, clouds lit and shaded
uniform vec3 uFrom;                                             // the way to the sun, or to the moon at night
uniform float uCover, uDrift;                                   // cloud, and how far the wind has blown it
uniform float uForming;                                         // 0 while one picture of clouds gives way to the next, else 1
uniform sampler2D uClouds;
float veil;                     // how much cloud the last look at the sky met
// Adds up the three lights in the picture for a sun in a given direction. Fitted by plates.py.
const mat4 SUN = mat4(vec4(-0.003, 1.518, -1.139, -0.127), vec4(0.046, 2.848, -2.156, -0.340), vec4(0.755, -2.867, 1.891, 0.527), vec4(0.146, -0.785, 0.915, -0.097));
const mat4 SUN2 = mat4(vec4(0.082, 0.059, 0.831, -0.182), vec4(0.107, 0.273, -0.702, 0.164), vec4(-0.124, -0.171, -0.128, 0.011), vec4(-0.009, -0.023, 0.003, -0.002));
const vec4 OPEN = vec4(0.351, 0.691, -0.042, 0.141);
const vec3 LITS = vec3(0., 192., 1344.) / 1344., HIGHS = vec3(224., 448., 1344.) / 1344., LOWS = vec3(704., 640., 1344.) / 1344.;   // where each part starts and how tall it is
// Part of the picture: u in thirds of a turn, v from the horizon up. Clouds are soft and mostly drawn larger than life, so
// the sharpest level does, and the seam of atan can't show.
vec3 plate(vec3 part, vec2 at) { return textureLod(uClouds, vec2(at.x, part.x + part.y * clamp(min(at.y, 2. - at.y), .002, .998)), 0.).rgb; }

vec3 sky(vec3 d) {
  vec3 v = normalize(d);
  float h = max(v.y, 0.), near = max(dot(v, uFrom), 0.);
  // Blue stays low in the sky much longer than red does. Low down the air is thick and pale.
  vec3 c = mix(uZenith, uHorizon, exp(-h * vec3(7., 5.6, 3.5)));
  c += uGlow * (.5 * pow(near, 4.) + .7 * pow(near, 40.)) * (1. - .7 * smoothstep(.0, .9, h));

  // Each kind of sky thins out before the next takes over.
  bool fair = uCover < .5, closed = uCover > .82;
  float full = fair ? uCover / .5 : closed ? (uCover - .82) / .18 : (uCover - .5) / .32;
  vec2 at = vec2(atan(v.z, v.x) / 6.283185 * 3., log(1. + h) / .59884);
  vec2 start = fair ? vec2(.12, .14) : closed ? vec2(.54, .54) : vec2(.24, .13);   // what the view shows first
  float haze = exp(-h * 9.);

  // The high layer, slower because it is further away.
  float power = fair ? 1.333 : 2.5, low = smoothstep(-.01, .11, v.y);
  float high = plate(HIGHS, vec2(at.x + start.y + uDrift * .00022, at.y)).r;
  float a = (1. - pow(1. - high, power)) * low * uForming * (closed ? 1. : fair ? .10 + .30 * full : .24);
  veil = a;
  vec3 lit = mix(uDim, uBright, closed ? 2.3 - 2.1 * high : .75) + uGlow * .5 * pow(near, 5.);
  c = mix(c, mix(lit, c, haze * .6), a);

  // The low clouds. Where there are to be fewer, the thin places open first.
  at.x += start.x + uDrift * .00045;
  float thick = plate(LOWS, at).r;
  // A band of the same picture again, much smaller, frays the edges and roughens what is lit.
  float fine = thick < .01 ? 0. : plate(fair ? LOWS : LITS, vec2(at.x * 5., .32 + .5 * abs(fract(at.y * (fair ? 7. : 3.4) + .13) * 2. - 1.))).g - (fair ? .3 : .5);
  // Heaped clouds are crisper still at their edges. This is drawn on a flat base and turns with the wind.
  if (!fair && thick > .01) {
    float turn = uDrift * .00045 * 2.094395;
    vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * v.xz / (h + .35) * 75.;
    float crisp = noise(q) + .6 * noise(q * 2.3 + 7.) - .8;
    thick += crisp * (closed ? .10 : .22) * smoothstep(.0, .25, thick) * smoothstep(.75, .3, thick);
    fine += crisp * .22;
  }
  thick += fine * .22 * smoothstep(.0, .25, thick) * smoothstep(1., .5, thick);
  float open = fair ? .75 * (1. - full) * (1. - full) : .22 * (1. - full);
  thick = max(thick * smoothstep(-.001, 2.5 * open, thick), 0.);
  a = (1. - pow(1. - min(thick, 1.), power)) * low * uForming;
  if (a < .001) return c;
  veil = 1. - (1. - veil) * (1. - a);
  // The sun as this piece of cloud has it: to its right, up and beyond it.
  vec2 ahead = normalize(v.xz + 1e-6);
  vec3 s = vec3(dot(uFrom.xz, vec2(-ahead.y, ahead.x)), uFrom.y, dot(uFrom.xz, ahead));
  vec4 m = vec4(plate(LITS, at), 1.);
  float sun = dot(m, vec4(1., s.y, s.y * s.y, s.z) * SUN + vec4(s.z * s.z, s.z * s.y, s.x, s.x * s.y) * SUN2), air = dot(m, OPEN) + fine * .08;
  sun = clamp(sun + fine * .15, 0., 1.);
  sun *= sun * (1.7 - .7 * sun);
  lit = closed ? mix(uDim * .45, uBright, clamp(air * 2.1 - 1.05, 0., 1.) * (1. - .60 * thick)) : uDim * (.35 + .8 * air) * (1. - .6 * sun) + uBright * sun * (1.05 - .25 * thick);
  // Thin edges pass on the light from a sun behind them.
  lit += uGlow * pow(near, 6.) * (.25 + .9 * (1. - thick));
  return mix(c, mix(lit, c, haze * .85), a);
}
`,uo=`
uniform vec3 uMoon, uMoonSun, uMoonFace;                        // see sky/light.ts
flat in vec3 moon;                                              // its place and size
// The seas on the moon's near side, by their real places: right, up, size and depth.
const vec4 SEAS[11] = vec4[](
  vec4(-.23, .54, .34, 1.), vec4(.26, .47, .21, 1.), vec4(.50, .15, .26, 1.), vec4(.75, -.13, .19, .9), vec4(.55, -.26, .10, .8), vec4(.82, .29, .11, 1.),
  vec4(-.76, .28, .32, .9), vec4(-.62, .00, .28, .8), vec4(-.57, -.41, .12, .9), vec4(-.27, -.36, .23, .8), vec4(-.34, .02, .22, .7));

// What the moon adds to the sky behind the building.
vec3 moonlight(vec2 p, float pixel) {
  vec2 m = (p - moon.xy) / moon.z;
  float far = length(m), open = pow(1. - veil, 1.4) * smoothstep(1., .9, uCover), full = uMoonFace.z;
  vec3 tint = mix(vec3(1., .66, .36), vec3(1., .95, .86), smoothstep(.15, .55, uMoon.y));
  // The air glows round it. Thin cloud and the edges of thick cloud pass its light on and shine far more.
  float thin = 4. * veil * (1. - veil);
  vec3 c = mix(tint, vec3(.62, .80, 1.), .6) * full * (.10 * exp(-far * .55) + .035 * exp(-far * .13)) * (1. - .75 * veil);
  c += mix(tint, vec3(.72, .86, 1.), .45) * full * thin * (.22 * exp(-far * .38) + .075 * exp(-far * .11));
  c *= smoothstep(1., .85, uCover);
  float soft = pixel / moon.z;
  if (far < 1. + soft) {
    vec3 n = vec3(m, sqrt(max(1. - far * far, 0.)));
    float lit = dot(n, uMoonSun), light = 1.;
    vec2 q = vec2(m.x * uMoonFace.y - m.y * uMoonFace.x, dot(m, uMoonFace.xy));
    vec2 shore = q + .20 * vec2(noise(q * 4.5 + 7.), noise(q * 4.5 + 31.)) - .10;
    for (int i = 0; i < 11; i++) light *= 1. - SEAS[i].w * .62 * smoothstep(1.45, .45, length(shore - SEAS[i].xy) / SEAS[i].z);
    float face = .16 + .78 * max(light, .26) + .05 * noise(q * 9.) + .10 * smoothstep(.16, .0, length(q - vec2(-.14, -.68)));
    // The rest of the face is faintly lit by the earth.
    lit = smoothstep(-.02, .10, lit) * pow(clamp(lit, .0, 1.), .30) + .007 * (1. - full);
    c += tint * face * lit * 1.45 * open * smoothstep(1. + soft, 1. - soft, far);
  }
  return c * uMoon.z;
}
`,co=`
uniform vec4 uPath;                                             // where it starts and ends
uniform float uAge;                                             // seconds since it appeared, or less than 0
const float FLIGHT = .75;                                       // seconds it takes
// A bright point with a thin trail that fades behind it.
vec3 shootingStar(vec2 p, float pixel) {
  vec2 way = uPath.zw - uPath.xy, from = p - uPath.xy;
  float far = length(way), k = dot(from, way) / (far * far), off = (from.x * way.y - from.y * way.x) / far;
  float head = uAge / FLIGHT, wide = max(.0010, pixel * .7), since = uAge - k * FLIGHT, front = (k - head) * far;
  float trail = since < 0. || k < 0. ? 0. : smoothstep(.0, .5, k) * smoothstep(1., .8, k) * exp(-since * 8.) * exp(-off * off / (wide * wide * mix(1.2, .4, min(since * 4., 1.))));
  float point = smoothstep(.0, .4, head) * smoothstep(1., .85, head) * exp(-(off * off + front * front) / (wide * wide * 1.5));
  return vec3(.86, .94, 1.) * (1.3 * trail + 1.6 * point);
}
`;var lo=`
vec3 film(vec3 x) { return x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); }
vec3 finish(vec3 c, float day) {
  c *= 1.1;
  // Bending red, green and blue each on its own turns bright orange to neon.
  // Bending them together keeps the hue but never burns out. Film does some of both.
  float most = max(max(c.r, max(c.g, c.b)), 1e-4);
  c = pow(mix(film(c), c * film(vec3(most)) / most, .45), vec3(1. / 2.2));
  c = clamp(mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.03), 0., 1.);
  return mix(c, c * c * (3. - 2. * c), .26 * day);
}
`;var lt=`#version 300 es
precision highp float;
uniform vec4 uView;                             // middle of the view and half its size
uniform vec3 uMoonAt;
uniform float uTime, uPassing;
out vec2 at;                                    // where we look
flat out vec3 moon;
flat out float sunny;                           // how much of the sun the passing clouds let in
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
  gl_Position = vec4(p, 0., 1.);
  at = uView.xy + p * uView.zw;
  moon = uMoonAt;
  sunny = 1. - .6 * uPassing * smoothstep(.1, 1.2, sin(uTime * .13) + .6 * sin(uTime * .057 + 2.));
}`,ho=`#version 300 es
precision highp float;
uniform sampler2D uTile[4];
out vec4 color;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  color = vec4(texelFetch(uTile[0], p, 0).r, texelFetch(uTile[1], p, 0).r, texelFetch(uTile[2], p, 0).r, texelFetch(uTile[3], p, 0).r);
}`,fo=`#version 300 es
precision highp float;
uniform sampler2D uRoomDay, uRoomLamps, uRoomMasks, uCityDay, uCityNight, uCityMasks, uTrail, uLedge;
uniform vec4 uRoom, uCity, uLedgeAt;                            // left, right, bottom and top of the pictures
uniform float uPiled;                                           // whether the snow on the sill is loaded
uniform vec4 uCard;                                             // left, right, bottom and top of the card over the picture, in pixels
uniform vec4 uWords;                                            // middle and half size of the words, in pixels
uniform vec4 uWhole;                                            // the whole room, which the trail in the mist is laid out on
uniform vec2 uShift;                                            // how far the room has moved in front of the view
uniform float uTime, uPixel, uSharp;                            // seconds, size of a pixel, sharpness level of the city
uniform float uInk, uSoft, uMost;                               // 1 for dark words, 0 for white ones, how softly their place ends and how light it may be
uniform float uWiped, uDay, uOpen, uLamp, uNight, uHaze, uGrey, uFog, uSettled, uTurned;
uniform float uPassing;                                         // whether clouds pass in front of the sun
uniform vec3 uWest, uTop, uLow, uHigh, uAir, uFront, uBack, uSunAt, uSunlight;
uniform vec4 uView;                                           // middle of the view and half its size
in vec2 at;
flat in float sunny;
out vec4 color;
${so}${ao}${uo}${co}${io}${lo}
const vec3 LUMA = vec3(.2126, .7152, .0722);
float luma(vec3 c) { return dot(c, LUMA); }
vec3 square(vec3 c) { return c * c; }
vec2 within(vec2 p, vec4 r) { return vec2(p.x - r.x, r.w - p.y) / vec2(r.y - r.x, r.w - r.z); }

// ---------------------------------------------------------------- on the glass

// The point of the glass we look through: metres along it and up from the
// floor, then how many metres a pixel covers. The glass stands 1.3 m west of
// the eye and the panes are .9 m wide.
vec3 pane(vec2 p) {
  vec2 way = vec2(.6157 + .7880 * p.x, .7880 - .6157 * p.x);    // north and west
  float far = 1.3 / max(way.y, .05), up = .76 + far * p.y;
  if (up < 5.57) return vec3(.19 + far * way.x, up, far * uPixel);
  far = 4.81 / p.y;                                             // the glass roof
  return vec3(.19 + far * way.x, 9. + far * way.y, far * uPixel);
}

// Rain on it: how far the drops bend the view at p, how clear the glass is
// there (the rest is misted) and how dark the edge of a drop is. A drop is a
// small lens with the whole view in it, upside down.
float spark;                                                    // light of the room in a drop
// Lays one drop over the rest: l is the place in it, 1 at the rim.
void lens(inout vec4 all, vec2 l, vec2 whole, float seen, float shine) {
  float d = length(l), on = smoothstep(1., .72, d) * seen;
  all = mix(all, vec4(whole - l * .30, 1., smoothstep(.45, 1., d)), on);
  // The lamps behind us show as a point high up and a thin rim low down.
  spark = mix(spark, shine * max(smoothstep(.32, .08, length(l - vec2(.30, .38))), .55 * smoothstep(.55, .85, d) * smoothstep(-.35, -.9, l.y)), on);
}
vec4 wet(vec3 g, vec2 p) {
  spark = 0.;
  vec2 whole = vec2(0., .02 - p.y * .8);
  vec4 all = vec4(0.);
  // Beads that gather, grow and let go: many of a millimetre or two, few larger ones, none quite round.
  for (int i = 0; i < 3; i++) {
    float size = i == 0 ? .034 : i == 1 ? .019 : .0105;
    vec2 q = g.xy / size + float(i) * vec2(7.3, 3.1);
    q.x += 7. * hash(vec2(floor(q.y), size));                   // no drops in columns
    vec2 id = floor(q);
    float a = hash(id), b = hash(id + 17.3), age = fract(uTime * (.02 + .05 * b) + a * 17.);
    if (hash(id + 5.7) > .25 + .55 * uRain) continue;
    float r = (.09 + .23 * b * b * b) * smoothstep(0., .5, age) * smoothstep(1., .97, age);
    vec2 l = (fract(q) - .5 - .5 * (vec2(hash(id + 3.1), hash(id + 9.7)) - .5)) / max(r, .01);
    l.y *= .92 - .22 * a - .12 * step(0., l.y);
    l *= 1.25 - .5 * noise(l * 1.4 + id * 5.3);
    lens(all, l, whole, smoothstep(.35, 1.1, r * size / g.z), .25 + .75 * b);
  }
  // Drops that run down in crooked tracks and wipe the mist off as they go.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .085 : .055, f = float(i);
    float lane = floor(g.x / size + f * .37), a = hash(lane + f * 40.), b = hash(lane * 1.7 + 8.);
    if (a > .20 + .60 * uRain) continue;
    // It waits, runs and waits again. It never climbs.
    float t = uTime * (.05 + .07 * b) + a * 9., fall = t + .09 * sin(t * 6.28) + .02 * sin(t * 18.8 + 2.), y = g.y / 1.5 + fall;
    float bend = .62 * (noise(vec2(g.y * 4., a * 90.)) - .5) + .22 * (noise(vec2(g.y * 15., a * 50.)) - .5);
    float metres = (fract(g.x / size + f * .37) - .5 - bend) * size, up = fract(y) * 1.5;      // from the drop
    float wide = .0030 + .0032 * b, seen = smoothstep(.35, 1.1, wide / g.z), age = up / 1.5;
    // Behind it the glass is clear for a while, with a few small drops left over.
    float w = wide * mix(.75, .35, age), track = smoothstep(w, w * .3, abs(metres)) * step(.01, up) * smoothstep(.55, .05, age) * seen;
    all = mix(all, vec4(-metres / w * .03, 0., 1., .25 * metres * metres / (w * w)), track * .8);
    float each = floor(g.y / .026), c = hash(each + lane * 7.);
    if (c > .45 && up > .03) lens(all, vec2(metres - (c - .7) * w, (fract(g.y / .026) - .5) * .026) / (wide * (.9 * c - .15)), whole, seen * smoothstep(.95, .6, age), .5 * c);
    lens(all, vec2(metres, (up - .01) * .7) / wide, whole, seen, 1.);
  }
  return all;
}

// Where warm air meets cold panes they mist over a little, low in the corners.
float chill(vec3 g) {
  if (g.y > 9.) return 0.;
  float along = fract((g.x + .78) / .9) * .9, side = min(along, .9 - along), low = g.y > 3.55 ? 3.60 : .42;
  float reach = max(side - .03, 0.) * 3.4 + max(g.y - low - .03, 0.) * 2.2 + side * max(g.y - low, 0.) * 7.;
  return smoothstep(.75, .0, reach + .45 * (noise(g.xy * 9.) - .5));
}

// Dust and old drops on the outside of the panes. They show where light falls on them.
float dusty(vec3 g) {
  vec2 q = g.xy * vec2(1., .55);
  float film = smoothstep(.35, .9, noise(q * 3.1 + 4.) * .6 + noise(q * 11.) * .4);
  float runs = smoothstep(.55, .95, noise(vec2(g.x * 46., g.y * 1.1))) * smoothstep(.3, .8, noise(g.xy * vec2(3., .8) + 9.));
  return .5 * film + .5 * runs;
}

// ---------------------------------------------------------------- outside

vec3 outside(vec2 p, float blur) {
  vec3 d = vec3(p, 1.), c = vec3(0.);
  // Low down everything is seen through more air.
  vec3 far = mix(uHorizon + uGlow * .35 * pow(max(dot(normalize(d), uFrom), 0.), 4.), mix(uDim, uBright, .62), uGrey) * uOpen;
  float open = 1.;                                              // how much of the sky the town leaves
  vec2 uv = within(p, uCity);
  uv.y = min(uv.y, .995);
  if (uv.y > -.02) {
    float level = uSharp + blur;
    vec4 s = textureLod(uCityMasks, uv, level);
    s.r *= smoothstep(-.02, .0, uv.y);
    open = 1. - s.r;
    if (s.r > .003) {
      vec3 day = square(textureLod(uCityDay, uv, level).rgb) * .6, night = square(textureLod(uCityNight, uv, level).rgb) * 2.;
      float l = max(luma(day), .002);
      day = mix(day, l * vec3(1.06, 1., .92), .55 * smoothstep(.10, .45, s.a));       // colors fade with distance
      if (uTurned > 0.) {
        // October: each tree turns gold or rust in its own time.
        float green = smoothstep(.02, .30, (day.g - max(day.r, day.b)) / l), kind = noise(p * vec2(38., 24.) + 3.);
        day = mix(day, l * mix(vec3(2.1, .62, .16), vec3(1.75, .95, .16), smoothstep(.3, .6, kind)) * 1.15, green * uTurned * smoothstep(.12, .3, kind));
      }
      // The shadows of the clouds drift over the town.
      float lit = uPassing > 0. ? mix(1., smoothstep(.34, .62, noise(vec2(p.x * 3.1 - uTime * .035, p.y * 13. + 7.))), uPassing) : 1.;
      c = day * uAir + day / l * (s.g * s.g * uFront + s.b * s.b * uBack) * 3. * lit;
      float haze = 1. - pow(max(1. - s.a, .002), uHaze);
      c = mix(c, far * s.r, haze) + night * vec3(1.15, .93, .70) * uNight * mix(1., .35, haze);
    }
  }
  if (open < .004) return c;
  vec3 above = sky(d) * uOpen;
  if (uFog > 0.) above = mix(above, far, uFog * exp(-max(p.y, 0.) * 2.2));
  if (uSunAt.z > 0.) {
    float d = length(p - uSunAt.xy);
    above += uSunlight * uSunAt.z * (9. * smoothstep(.0175, .0130, d) * pow(1. - veil, 1.5) + 1.3 * exp(-d * 24.) * (1. - .7 * veil));
  }
  if (uMoon.z > 0.) above += moonlight(p, uPixel);
  if (uAge >= 0.) above += shootingStar(p, uPixel) * (1. - veil);
  return c + above * open;
}

// ---------------------------------------------------------------- the room

vec3 inside(vec3 day, vec3 lamps, vec3 sun) {                   // sun: low sun, share from the west, high sun
  day = square(day) * .5;
  float l = luma(day);
  return day * mix(uTop, uWest, sun.y) + day / max(l, .003) * (sun.x * sun.x * uLow + sun.z * sun.z * uHigh) * 3. * sunny + square(lamps) * .4 * uLamp;
}

void main() {
  // Nothing is drawn where the card hides it.
  if (gl_FragCoord.x > uCard.x && gl_FragCoord.x < uCard.y && gl_FragCoord.y > uCard.z && gl_FragCoord.y < uCard.w) { color = vec4(.5, .5, .5, 1.); return; }
  vec2 q = at + uShift;
  // Under the card the view goes past the floor, which folds back on itself.
  if (q.y < uRoom.z) q.y = uRoom.z + .05 - abs(mod(uRoom.z - q.y, .1) - .05);
  vec2 uv = within(q, uRoom);
  vec4 m = texture(uRoomMasks, uv, -.3);
  m.g *= mix(.6, 1., m.r);                                      // the sunlit wall behind us shows less in the glass
  vec3 c = inside(texture(uRoomDay, uv, -.3).rgb, texture(uRoomLamps, uv, -.3).rgb, vec3(m.g, m.b, m.a));
  float cover = m.r;
  float clear = smoothstep(.985, .96, cover) * (1. - cover);
  if (clear > .002) {
    vec2 p = at;
    vec3 g = pane(q);
    vec4 drop = vec4(0.);
    float blur = .6 * uFog, mist = max(uRain, uSnow > .02 ? (.25 + .5 * uSnow) * chill(g) : 0.);
    if (uWiped > 0.) mist *= 1. - smoothstep(.0, .55, texture(uTrail, within(q, uWhole)).r);
    if (uRain > 0.) {
      drop = wet(g, at);
      if (mist < uRain) { float some = smoothstep(.0, .8, mist / uRain); drop *= some; spark *= some; }   // wiped off
      p += drop.xy;
    }
    float roof = g.y > 9. ? uSettled * .5 * smoothstep(.3, .7, noise(g.xy * vec2(1.3, .8))) : 0.;
    blur += mist * 1.7 * (1. - drop.z) + 2.6 * step(.05, abs(drop.y)) * drop.z + 4. * roof;     // a drop shrinks the whole view
    vec3 o = outside(p, blur);
    vec3 air = mix(uHorizon, mix(uDim, uBright, .5), uGrey) * uOpen;
    if (uRain + uSnow > 0.) {
      float a = 0.;
      if (uRain > 0.) for (int i = 0; i < 3; i++) { float t = RAIN_AT[i]; a = max(a, rainSheet(i, at * t, uPixel * t, uDrift * 5. - uTime * 2.5)); }
      if (uSnow > 0.) for (int i = 0; i < 4; i++) { float t = SNOW_AT[i]; a = max(a, .92 * snowSheet(i, at * t, uPixel * t, uDrift * 1.6 - uTime * 1.35)); }
      // Flakes are white against the town and gray against a bright sky.
      vec3 flake = mix(uBright * uOpen * .9 + mix(.20, .06, uDay), uDim * uOpen * .62, uDay * smoothstep(.55, .95, luma(o) / luma(uBright * uOpen)));
      o = mix(o, uSnow > uRain ? flake : air * .8 + .05, a * (uSnow > uRain ? 1. : .55 * (1. - drop.z)));
    }
    o = mix(o, air, mist * .20 * (1. - drop.z));                // mist catches the light of the sky
    if (uRain > 0.) {
      // Drops have a dark edge and a bright spot.
      o *= 1. - .5 * drop.w * drop.w;
      o += (vec3(1., .74, .46) * uLamp * .20 + uBright * uOpen * .12) * spark;
    } else {
      o = mix(o, air + uSunlight * (.12 * uDay + .5 * uSunAt.z), (.035 * uDay + .05 * uSunAt.z) * dusty(g));
    }
    if (roof > 0.) o = mix(o, mix(uAir, uBright * uOpen, .5), roof);
    // The snow on the sill outside and what stuck to the glass, as rendered: it is lit from beyond.
    if (uPiled > 0. && uSettled > .01 && q.y < uLedgeAt.w && q.y > uLedgeAt.z) {
      vec4 s = texture(uLedge, within(q, uLedgeAt), -.5);
      float on = s.r * smoothstep(.0, .5, uSettled) * smoothstep(uLedgeAt.w, uLedgeAt.w - .06, q.y);
      if (on > .003) {
        // Light that has gone through snow comes out a little blue. Crumbs on the glass are no brighter than the sky behind them.
        vec3 body = square(vec3(s.g)) * uAir * 1.12 + (s.b * s.b * uBack + s.a * s.a * uFront) * 3. * sunny;
        body = mix(body, luma(body) * vec3(.90, 1.01, 1.16), .75 - .55 * uSunAt.z) / max(s.r, .05);
        body *= min(1., 1.15 * luma(air) / max(luma(body), .001));
        o = mix(o, mix(body, air, .22) + vec3(.045, .037, .029) * uLamp, on);
      }
    }
    c += o * clear;
  }
  // A lens and an eye both let bright panes spill a little light over the dark frames beside them.
  float glare = .6 * (1. - textureLod(uRoomMasks, uv, 5.).r) + .4 * (1. - textureLod(uRoomMasks, uv, 7.).r);
  c += mix(uHorizon, mix(uDim, uBright, .6), max(uGrey, .3)) * uOpen * glare * .035 * cover;
  // Low sun spills over the frames around it.
  if (uSunAt.z > 0.) { float d = length(at - uSunAt.xy); c += uSunlight * uSunAt.z * (.14 * exp(-d * 10.) + .05 * exp(-d * 2.5)); }
  // Light falls off a little towards the corners of a lens.
  vec2 corner = at - uView.xy;
  c *= 1. - .16 * smoothstep(.1, 1.6, dot(corner, corner) / dot(uView.zw, uView.zw) * 1.6);
  vec3 t = finish(c, uDay);
  // Behind the words, frames that are too dark or too light come closer to the
  // sky between them. The sky itself stays as it is.
  vec2 off = max(abs(gl_FragCoord.xy - uWords.xy) - uWords.zw, 0.) / uSoft;
  float words = exp(-3. * dot(off, off));
  if (words > .004) {
    float l = dot(t, vec3(.25, .65, .10));
    float want = uInk > .5 ? max(l, .64 + (l - .64) * .17) : min(l, uMost + (l - uMost) * .16);
    t = uInk > .5 ? t + (want - l) * words : t * mix(1., want / max(l, .01), words);
  }
  // Fine grain, as film and sensors have. It is strongest in the middle tones.
  float grain = hash(gl_FragCoord.xy + 61. * fract(uTime * 7.3)) + hash(gl_FragCoord.yx + 17. * fract(uTime * 5.1)) - 1.;
  float tone = dot(t, vec3(.25, .65, .10));
  color = vec4(t + grain * (.004 + .040 * tone * (1. - tone)), 1.);
}`;var $=[-1.01,1.04,-.78,.87],mo=[-.54,.66,-.78,.87],po=[-1.04,.8,-.4,.2],go=[-.6,.72,-.4,.2],wo=1800,yo=1300,vo=[-1.01,1.04,-.46,.25],xo=[-.54,.66,-.46,.25],bo="https://raw.githubusercontent.com/sbodine-lab/ublda-website/footer-real/public/film/end/",To="(max-aspect-ratio: 21/20)",Tn=-.2,En=.07,Sn=[-.975,1,-.4,.8],Rn=[-.5,.62,-.5,.8],Mn={wide:[.35,.5],upright:[.615,.4]};function Eo(e,t,n=0,r=0){let[o,s,i,a]=t?Rn:Sn,u=(s-o)/2,f=(a-i)/2;e>u/f?f=u/e:u=f*e;let[h,m]=Mn[t?"upright":"wide"],d=o+u+h*(s-o-2*u),w=a-f-m*(a-i-2*f);if(r>0){let E=Math.min(1,n/r),b=f*.92,A=Math.max(Tn-b+2*b*(1-r),En-b);w+=(Math.min(w,A)-w)*E,u*=1+(b/f-1)*E,f+=(b-f)*E}return{x:d,y:w,w:u,h:f}}var[ht,ft]=[330,266],[So,Ro]=[2.5,9];function Mo(){let e=document.createElement("canvas");[e.width,e.height]=[ht,ft];let t=e.getContext("2d"),n=[],r=!0;return{canvas:e,wipe(o,s,i){let a={x:(o-$[0])/($[1]-$[0])*ht,y:($[3]-s)/($[3]-$[2])*ft,at:i},u=n[n.length-1];(!u||Math.hypot(a.x-u.x,a.y-u.y)>1.5)&&n.push(a)},draw(o){if(n=n.filter(({at:s})=>o-s<Ro).slice(-240),!n.length&&r)return!1;r=!n.length,t.globalCompositeOperation="source-over",t.fillStyle="#000",t.fillRect(0,0,ht,ft),t.globalCompositeOperation="lighten",t.lineCap="round";for(let s=1;s<n.length;s++){let[i,a]=[n[s-1],n[s]];if(a.at-i.at>.25)continue;let u=1-Math.max(0,o-a.at-So)/(Ro-So);t.strokeStyle=`rgb(${Math.round(255*u)} 0 0)`,t.lineWidth=3+3.5*u,t.beginPath(),t.moveTo(i.x,i.y),t.lineTo(a.x,a.y),t.stroke()}return!0},get blank(){return r}}}var _n=1e3/30,An=navigator.hardwareConcurrency>=8?52e5:26e5,Ae=.03;function _o(e,t,n){let r=e.createProgram();for(let[o,s]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let i=e.createShader(o);e.shaderSource(i,s),e.compileShader(i),e.attachShader(r,i),e.deleteShader(i)}return e.linkProgram(r),r}var Cn={premultiplyAlpha:"none",colorSpaceConversion:"none"},Ao=()=>new Promise(requestAnimationFrame);function Co(e,t,{clock:n=0,gaveUp:r}={}){let o=e.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!o||o.isContextLost())return;let s=o.getExtension("KHR_parallel_shader_compile"),i=_o(o,lt,ho),a=_o(o,lt,fo),u=l=>!s||!!o.getProgramParameter(l,s.COMPLETION_STATUS_KHR),f=e.closest("footer"),h=f.querySelector(".club-directory"),m=f.querySelector(".club-invite"),d=matchMedia(To),w=new AbortController,E=!1,b=0,A=!1,_=!1,U=!0,C=0,N=1,j=0,Z=32+n*1.6,B=-1,S=1,Q=!1,J=0,v,W,ee=performance.now()+1200,te=Ft(),re=Ht(),oe,L,k={x:0,y:0,midX:0,midY:0,toX:0,toY:0},ke=new Map,T=(l,...c)=>{ke.has(l)||ke.set(l,o.getUniformLocation(a,l));let g=ke.get(l);c.length===1?o.uniform1f(g,c[0]):c.length===2?o.uniform2f(g,c[0],c[1]):c.length===3?o.uniform3f(g,c[0],c[1],c[2]):o.uniform4f(g,c[0],c[1],c[2],c[3])},Le=zt(o,a),pe=Wt(Le),mt=["uRoomDay","uRoomLamps","uRoomMasks","uCityDay","uCityNight","uCityMasks","uTrail","uLedge"],[Oe,Ne,dt]=[0,2,2+mt.length],[ko,pt,Lo]=[3,6,7],ie=l=>o.activeTexture(o.TEXTURE0+l),ge=[],ze=new Set,X={room:"",town:"",ledge:""},Ie=l=>{let c=o.createTexture();return ze.add(c),o.bindTexture(o.TEXTURE_2D,c),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,l?o.LINEAR_MIPMAP_LINEAR:o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),c},Pe=l=>{ze.delete(l),o.deleteTexture(l)},De=(l,c)=>c.forEach((g,y)=>{ge[l+y]&&Pe(ge[l+y]),ge[l+y]=g,ie(Ne+l+y),o.bindTexture(o.TEXTURE_2D,g)}),Oo=l=>{ie(Ne+pt),ge[pt]??=Ie(!1),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_COLORSPACE_CONVERSION_WEBGL,o.NONE),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,o.RGBA,o.UNSIGNED_BYTE,l)},gt=async l=>{let c=await fetch(`${bo}${l}.avif`,{signal:w.signal});if(!c.ok)throw new Error(l);return createImageBitmap(await c.blob(),Cn)},wt=async(l,c,g)=>{ie(Oe);let y=Ie(c),z=xe(o,y,l,{mips:c,part:g});do if(await Ao(),E)throw new Error("The reader has left.");while(z.fill()!=="full");return y},yt=async l=>{let c=await gt(l);try{return await wt(c,!0)}finally{c.close()}},vt=async l=>{let c=await gt(l),[g,y]=[c.width/2,c.height/2],z=[];try{for(let[I,H]of[[0,0],[g,0],[0,y],[g,y]])z.push(await wt(c,!1,[I,H,g,y]))}finally{c.close()}do await Ao();while(!E&&!u(i));if(E)throw new Error("The reader has left.");ie(Oe);let F=Ie(!0);o.texStorage2D(o.TEXTURE_2D,Math.floor(Math.log2(Math.max(g,y)))+1,o.RGBA8,g,y);let O=o.createFramebuffer();return o.bindFramebuffer(o.FRAMEBUFFER,O),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,F,0),o.useProgram(i),o.uniform1iv(o.getUniformLocation(i,"uTile"),z.map((I,H)=>dt+H)),z.forEach((I,H)=>{ie(dt+H),o.bindTexture(o.TEXTURE_2D,I)}),o.viewport(0,0,g,y),o.drawArrays(o.TRIANGLES,0,3),o.bindFramebuffer(o.FRAMEBUFFER,null),o.deleteFramebuffer(O),z.forEach(Pe),ie(Oe),o.generateMipmap(o.TEXTURE_2D),F},xt=async(l,c)=>[await yt(`${l}-day`),await yt(`${l}-${c}`),await vt(`${l}-masks`)],Ue=()=>ro(t().sky.light,Y()),We=(l,c)=>l===c||d.matches&&l===`${c}-upright`,Fe=()=>({room:!We(X.room,"room"),town:!We(X.town,`city-${Ue().town}`),ledge:t().sky.light.settled>0&&!We(X.ledge,"ledge")}),bt=()=>Object.values(Fe()).some(Boolean),He=!1,Tt=!1,Et=async()=>{if(!(He||Tt)){He=!0;try{let l=Fe(),c=d.matches?"-upright":"",g=`city-${Ue().town}${c}`;l.room&&(De(0,await xt(`room${c}`,"lamps")),X.room=`room${c}`),l.town&&(De(ko,await xt(g,"night")),X.town=g),l.ledge&&(De(Lo,[await vt(`ledge${c}-masks`)]),X.ledge=`ledge${c}`),He=!1,ue()}catch{Tt=!0,!E&&!_&&we()}}},Ge=()=>{let{clientWidth:l,clientHeight:c}=e;S=Math.min(devicePixelRatio,2,Math.sqrt(An/(l*c||1)))*N;let[g,y]=[Math.max(1,Math.round(l*S)),Math.max(1,Math.round(c*S))];(e.width!==g||e.height!==y)&&([e.width,e.height]=[g,y]),J=parseFloat(getComputedStyle(h).borderTopLeftRadius)||0},St=()=>{let l=e.getBoundingClientRect(),c=f.getBoundingClientRect().bottom,g=h.getBoundingClientRect(),y=l.height||1,z=F=>Math.min(1,Math.max(0,F/y));return{box:l,over:g,now:z(l.bottom-g.top),most:Q?z(c-g.top):0}},Rt=l=>{let{sky:c,held:g}=t(),y=pe.turn(c.light.cover,g?void 0:l);if(y&&T("uForming",y.forming),v===c.light&&W===c&&!y)return;let z=W&&Math.abs(W.sun.height-c.sun.height)<4;v=v&&!g&&z?It(v,c.light,1-Math.exp(-l*1.1)):c.light,W=c;for(let[F,O]of[...Object.entries(v),...Object.entries(no(v,c.sun,c.moon))]){let I=F[0]==="u"?F:"u"+F[0].toUpperCase()+F.slice(1);typeof O=="number"?T(I,O):T(I,...O)}T("uCover",pe.within(v.cover)),T("uInk",c.bright?1:0),T("uTurned",Ue().turned)},qe=(l,{box:c,over:g,now:y,most:z}=St())=>{o.useProgram(a),o.viewport(0,0,e.width,e.height),B=B<0||!l?y:B+(y-B)*(1-Math.exp(-l*14)),L=Eo(e.width/e.height,d.matches,B,z);let F=n*.21,O=[.0035*Math.sin(F),.002*Math.sin(F*1.37)];T("uView",L.x+O[0],L.y+O[1],L.w,L.h),T("uShift",Ae*k.x-O[0]*.6,Ae*.4*k.y-O[1]*.6);let I=ye=>ye.endsWith("-upright");T("uRoom",...I(X.room)?mo:$),T("uWhole",...$),T("uCity",...I(X.town)?go:po),T("uLedgeAt",...I(X.ledge)?xo:vo),T("uPiled",X.ledge?1:0),T("uPixel",2*L.h/e.height),T("uSharp",Math.max(0,Math.log2((I(X.town)?yo:wo)*2*L.h/e.height)-.5)),T("uTime",n),T("uDrift",Z),T("uCard",(g.left-c.left+1)*S,(g.right-c.left-1)*S,(c.bottom-g.bottom+J)*S,(c.bottom-g.top-J)*S);let H=m.firstElementChild.getBoundingClientRect();T("uWords",((H.left+H.right)/2-c.left)*S,(c.bottom-(H.top+H.bottom)/2)*S,H.width/2*S,H.height/2*S),T("uSoft",Math.min(210,.22*c.height)*S),o.drawArrays(o.TRIANGLES,0,3)},No=()=>{oe?.draw(n)&&Oo(oe.canvas),T("uWiped",oe&&!oe.blank?1:0)},zo=()=>{if(!A){if(!u(a))return!1;if(!o.getProgramParameter(a,o.LINK_STATUS))return we(),!1;o.useProgram(a),mt.forEach((c,g)=>o.uniform1i(o.getUniformLocation(a,c),Ne+g)),T("uAge",-1),T("uForming",1),A=!0,Ge()}o.useProgram(a);let l=Le.receive();if(!_){if(to()&&performance.now()<ee)return!1;let c=pe.open(t().sky.light.cover);if(c==="missing"&&we(),c!=="here")return!1}return!l&&!!X.town&&(_?!Fe().room:!bt())},Mt=()=>{_||(e.dataset.live="true"),_=!0},_t=l=>{if(o.isContextLost()||(b=requestAnimationFrame(_t),!zo()))return;let{held:c,sky:g}=t();if(c){Rt(0),T("uAge",-1),qe(0),Mt(),pe.settled(g.light.cover)&&cancelAnimationFrame(b);return}let y=l-C,z=te.seconds(l),F=!!v&&v.day<.01&&v.cover<.5&&!(v.rain+v.fog)&&v.snow<.25,O=re(l,z,F,!!v&&v.moon[2]>0),I=St(),H=(!!O||Math.abs(I.now-B)>5e-4)&&N===1,ye=z>300?2:1;if(C&&!H&&y<_n*ye-4)return;let kt=y>180;if(j=C&&y>45*ye?j+(kt?4:1):Math.max(0,j-1),j>12){if(j=0,N*=kt?.5:.8,N<.5&&B<.02){we();return}N=Math.max(N,.5),Ge()}let ce=C?Math.min(y,100)/1e3:0;C=l,n+=ce,Z+=ce*(1+3*(v?.wind??.2));let ve=1-Math.exp(-ce*5);k.midX+=(k.toX-k.midX)*ve,k.midY+=(k.toY-k.midY)*ve,k.x+=(k.midX-k.x)*ve,k.y+=(k.midY-k.y)*ve,Rt(ce),No(),T("uAge",O?O.age:-1),O&&T("uPath",...O.path.map((Lt,Po)=>Po%2?Lt-.8:Lt+.78)),qe(ce,I),Mt()},ue=()=>{cancelAnimationFrame(b),C=0,!(E||o.isContextLost()||!U||document.hidden)&&(Q=getComputedStyle(e.parentElement).position==="sticky",bt()&&Et(),b=requestAnimationFrame(_t))},Io=l=>{if(l.pointerType!=="mouse"||(k.toX=l.clientX/innerWidth*2-1,k.toY=1-l.clientY/innerHeight*2,!L||!v||t().held||!(v.rain+v.snow)))return;let c=e.getBoundingClientRect();oe??=Mo(),oe.wipe(L.x+((l.clientX-c.left)/c.width*2-1)*L.w+Ae*k.x,L.y+(1-(l.clientY-c.top)/c.height*2)*L.h+Ae*.4*k.y,n)},Be=new ResizeObserver(()=>{!A||o.isContextLost()||(Ge(),_&&qe(0),ue())}),At=new IntersectionObserver(l=>{U=l[l.length-1].isIntersecting,ue()}),Ct=()=>{E=!0,_=!1,delete e.dataset.live,cancelAnimationFrame(b),w.abort(),te.stop(),Be.disconnect(),At.disconnect(),Le.close(),ze.forEach(Pe),o.deleteProgram(a),o.deleteProgram(i),setTimeout(()=>{e.isConnected||o.getExtension("WEBGL_lose_context")?.loseContext()})},we=()=>{Ct(),r?.()};return Be.observe(e),Be.observe(m),At.observe(e),addEventListener("pointermove",Io,{passive:!0,signal:w.signal}),document.addEventListener("visibilitychange",ue,{signal:w.signal}),Et(),{wake:ue,stop:Ct}}var Ce=e=>new Promise(t=>setTimeout(t,e));window.footerTest=async(e,t=!1)=>{let n=new DOMParser().parseFromString(await(await fetch("/privacy")).text(),"text/html");document.head.replaceChildren(...[...n.querySelectorAll('link[rel="stylesheet"],style')].map(a=>{let u=document.importNode(a,!0);return u.href&&(u.href=a.getAttribute("href")),u}));let r=n.querySelector(".club-end"),o=[];for(let a=r.parentElement;a&&a.tagName!=="BODY";a=a.parentElement)a.tagName!=="NOSCRIPT"&&o.push(a);let s=document.importNode(r,!0);for(let a of o){let u=document.importNode(a,!1),f=document.createElement("div");a===o[0]&&(f.style.height="150vh",u.append(f)),u.append(s),s=u}document.body.className=n.body.className,document.documentElement.className=n.documentElement.className,document.body.removeAttribute("style"),document.body.replaceChildren(s),await Ce(1500);let i=[];for(let a of e){history.replaceState(null,"",`?sky=${a}`);let u=document.querySelector(".end-scene");u.replaceChildren();let f=document.createElement("canvas");u.append(f);let{sun:h,hour:m,bright:d}=Ze(),w=Y().find(v=>Object.hasOwn(he,v)),E=w==="winter"?le:{...je,...w&&he[w]},b=at(Date.now(),ne.latitude,ne.longitude),A={hour:m,bright:d,sun:h,moon:b,winter:w==="winter",light:Ke(h,E,b,Ve(Date.now()))},_=document.querySelector(".club-end");_.scrollIntoView({behavior:"instant"});let U=!1,C=performance.now(),N=Co(f,()=>({held:!1,sky:A}),{gaveUp:()=>U=!0});for(;!f.dataset.live&&!U&&performance.now()-C<25e3;)await Ce(50);let j=Math.round(performance.now()-C);await Ce(1500);let Z=_.getBoundingClientRect().top+scrollY,B=document.documentElement.scrollHeight-innerHeight,S=[],Q=0,J=0;await new Promise(v=>{let W=ee=>{Q?S.push(ee-Q):J=ee,Q=ee;let te=(ee-J)/8e3;if(te>1)return v();let re=.5-.5*Math.cos(te*Math.PI*6);scrollTo({top:Z-innerHeight*.4+(B-Z+innerHeight*.4)*re,behavior:"instant"}),requestAnimationFrame(W)};requestAnimationFrame(W)}),S.sort((v,W)=>v-W),i.push({word:a,live:!!f.dataset.live,gave:U,ready:j,canvas:`${f.width}x${f.height}`,frames:S.length,median:+S[S.length>>1].toFixed(1),p99:+S[Math.floor(S.length*.99)].toFixed(1),max:+S[S.length-1].toFixed(1),late:S.filter(v=>v>25).length}),_.scrollIntoView({behavior:"instant"}),t||N?.stop(),await Ce(300)}return i};})();
/*! Bundled license information:

react/cjs/react.production.js:
  (**
   * @license React
   * react.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
