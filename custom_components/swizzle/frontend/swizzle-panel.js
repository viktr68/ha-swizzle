var l={"panel-sv":"4f04a6684168"};var nt={not_loaded:"Swizzle is not loaded",read_only:"An admin has made you read-only, so you can't change this"};var at={loading:"Loading\u2026"};var ht={title:"Nothing here yet",tonight:"The drinks you can make right now will show here.",drinks:"Your recipes will show here, each drink with its versions.",bar:"What you have at home will show here, from bottles to limes.",shopping:"What has run out, and what is worth buying next, will show here.",log:"The drinks you have made will show here, newest first.",menus:"Your menus will show here.",settings:"There is nothing to set up yet."};var lt={label:"Swizzle sections",tonight:"Tonight",drinks:"Drinks",bar:"Bar",shopping:"Shopping",log:"Log",menus:"Menus",settings:"Settings"};var dt={common:at,empty:ht,nav:lt};var ct=["sv"];var f={language:"en",texts:{}};function L(r,t){f.texts[r]=t}var pt=r=>ct.find(t=>t.toLowerCase()===r);function jt(r){let t=(r||"en").toLowerCase().replace("_","-");return pt(t)??pt(t.split("-")[0])??"en"}var q;function ft(r){q=r}function mt(r){return r?Wt(r.locale?.language||r.language):void 0}function Wt(r){let t=jt(r);if(q)return q.use(t);f.language=t}function ut(r,t){let e=t.indexOf(".");return f.texts[r]?.areas[t.slice(0,e)]?.[t.slice(e+1)]}function qt(r,t){return t?r.replace(/\{(\w+)\}/g,(e,s)=>{let i=t[s];return i==null?e:String(i)}):r}function w(r,t){let e=f.language,s=ut(e,r);return s===void 0&&(s=ut(e="en",r)),s===void 0?r:(typeof s!="string"&&(s=s[new Intl.PluralRules(e).select(Number(t?.count??0))]??s.other),qt(s,t))}function gt(r){if(r&&typeof r=="object"){let t=r;if(t.translation_domain==="swizzle"&&t.translation_key){let e=f.texts[f.language]?.exceptions[t.translation_key]??f.texts.en?.exceptions[t.translation_key];if(e)return e}if("message"in t)return String(t.message)}return String(r)}var Vt=4e3,Ft=15e3,Kt=6e5,D=class{constructor(t,e=Vt,s=Ft,i=Gt){this.loaded=new Set;this.busy=new Set;this.attempts=new Map;this.waits=new Map;this.wanted="en";this.fetch=t,this.patience=e,this.retry=s,this.changed=i}use(t){if(this.wanted=t,t==="en"||this.loaded.has(t)){this.apply(t);return}let e=this.waits.get(t);if(e)return e;if(this.attempts.has(t)){this.apply(t),this.busy.has(t)||this.start(t);return}let s,i=Promise.race([this.start(t),new Promise(o=>s=setTimeout(o,this.patience))]).then(()=>{clearTimeout(s),this.waits.delete(t),this.wanted===t&&this.apply(t)});return this.waits.set(t,i),i}async start(t){let e=(this.attempts.get(t)??0)+1;this.attempts.set(t,e),this.busy.add(t);try{L(t,await this.fetch(t,e))}catch(s){console.warn(`Swizzle: couldn't load the "${t}" texts, showing English`,s),setTimeout(()=>{this.wanted===t?this.start(t):this.busy.delete(t)},Math.min(this.retry*2**(e-1),Kt));return}this.busy.delete(t),this.loaded.add(t),!this.waits.has(t)&&this.wanted===t&&(this.apply(t),this.changed())}apply(t){f.language=f.texts[t]?t:"en"}};function Gt(){let r=t=>{for(let e of t.querySelectorAll("*"))e.localName.startsWith("swizzle-")&&e.requestUpdate?.(),e.shadowRoot&&r(e.shadowRoot)};r(document)}var $t=async(r,t)=>{let e=`panel-${r}`,s=t>1?`&try=${t}`:"";return(await import(new URL(`./languages/${e}.js?v=${l[e]}${s}`,import.meta.url).href)).default};L("en",{areas:dt,exceptions:nt});ft(new D($t));var B=globalThis,I=B.ShadowRoot&&(B.ShadyCSS===void 0||B.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,V=Symbol(),_t=new WeakMap,P=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==V)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(I&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=_t.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&_t.set(e,t))}return t}toString(){return this.cssText}},yt=r=>new P(typeof r=="string"?r:r+"",void 0,V),T=(r,...t)=>{let e=r.length===1?r[0]:t.reduce((s,i,o)=>s+(n=>{if(n._$cssResult$===!0)return n.cssText;if(typeof n=="number")return n;throw Error("Value passed to 'css' function must be a 'css' function result: "+n+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[o+1],r[0]);return new P(e,r,V)},vt=(r,t)=>{if(I)r.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=B.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,r.appendChild(s)}},F=I?r=>r:r=>r instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return yt(e)})(r):r;var{is:Yt,defineProperty:Jt,getOwnPropertyDescriptor:Xt,getOwnPropertyNames:Zt,getOwnPropertySymbols:Qt,getPrototypeOf:te}=Object,j=globalThis,xt=j.trustedTypes,ee=xt?xt.emptyScript:"",se=j.reactiveElementPolyfillSupport,R=(r,t)=>r,K={toAttribute(r,t){switch(t){case Boolean:r=r?ee:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,t){let e=r;switch(t){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},bt=(r,t)=>!Yt(r,t),At={attribute:!0,type:String,converter:K,reflect:!1,useDefault:!1,hasChanged:bt};Symbol.metadata??=Symbol("metadata"),j.litPropertyMetadata??=new WeakMap;var g=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=At){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Jt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:o}=Xt(this.prototype,t)??{get(){return this[e]},set(n){this[e]=n}};return{get:i,set(n){let c=i?.call(this);o?.call(this,n),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??At}static _$Ei(){if(this.hasOwnProperty(R("elementProperties")))return;let t=te(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(R("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(R("properties"))){let e=this.properties,s=[...Zt(e),...Qt(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(F(i))}else t!==void 0&&e.push(F(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return vt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let o=(s.converter?.toAttribute!==void 0?s.converter:K).toAttribute(e,s.type);this._$Em=t,o==null?this.removeAttribute(i):this.setAttribute(i,o),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let o=s.getPropertyOptions(i),n=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:K;this._$Em=i;let c=n.fromAttribute(e,o.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,o){if(t!==void 0){let n=this.constructor;if(i===!1&&(o=this[t]),s??=n.getPropertyOptions(t),!((s.hasChanged??bt)(o,e)||s.useDefault&&s.reflect&&o===this._$Ej?.get(t)&&!this.hasAttribute(n._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:o},n){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,n??e??this[t]),o!==!0||n!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,o]of this._$Ep)this[i]=o;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,o]of s){let{wrapped:n}=o,c=this[i];n!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,o,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};g.elementStyles=[],g.shadowRootOptions={mode:"open"},g[R("elementProperties")]=new Map,g[R("finalized")]=new Map,se?.({ReactiveElement:g}),(j.reactiveElementVersions??=[]).push("2.1.2");var tt=globalThis,wt=r=>r,W=tt.trustedTypes,St=W?W.createPolicy("lit-html",{createHTML:r=>r}):void 0,kt="$lit$",_=`lit$${Math.random().toFixed(9).slice(2)}$`,Ut="?"+_,re=`<${Ut}>`,A=document,U=()=>A.createComment(""),M=r=>r===null||typeof r!="object"&&typeof r!="function",et=Array.isArray,ie=r=>et(r)||typeof r?.[Symbol.iterator]=="function",G=`[ 	
\f\r]`,k=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Et=/-->/g,Ct=/>/g,v=RegExp(`>|${G}(?:([^\\s"'>=/]+)(${G}*=${G}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Pt=/'/g,Tt=/"/g,Mt=/^(?:script|style|textarea|title)$/i,st=r=>(t,...e)=>({_$litType$:r,strings:t,values:e}),C=st(1),Fe=st(2),Ke=st(3),b=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),Rt=new WeakMap,x=A.createTreeWalker(A,129);function zt(r,t){if(!et(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return St!==void 0?St.createHTML(t):t}var oe=(r,t)=>{let e=r.length-1,s=[],i,o=t===2?"<svg>":t===3?"<math>":"",n=k;for(let c=0;c<e;c++){let a=r[c],p,u,h=-1,m=0;for(;m<a.length&&(n.lastIndex=m,u=n.exec(a),u!==null);)m=n.lastIndex,n===k?u[1]==="!--"?n=Et:u[1]!==void 0?n=Ct:u[2]!==void 0?(Mt.test(u[2])&&(i=RegExp("</"+u[2],"g")),n=v):u[3]!==void 0&&(n=v):n===v?u[0]===">"?(n=i??k,h=-1):u[1]===void 0?h=-2:(h=n.lastIndex-u[2].length,p=u[1],n=u[3]===void 0?v:u[3]==='"'?Tt:Pt):n===Tt||n===Pt?n=v:n===Et||n===Ct?n=k:(n=v,i=void 0);let $=n===v&&r[c+1].startsWith("/>")?" ":"";o+=n===k?a+re:h>=0?(s.push(p),a.slice(0,h)+kt+a.slice(h)+_+$):a+_+(h===-2?c:$)}return[zt(r,o+(r[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},z=class r{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let o=0,n=0,c=t.length-1,a=this.parts,[p,u]=oe(t,e);if(this.el=r.createElement(p,s),x.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=x.nextNode())!==null&&a.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(kt)){let m=u[n++],$=i.getAttribute(h).split(_),H=/([.?@])?(.*)/.exec(m);a.push({type:1,index:o,name:H[2],strings:$,ctor:H[1]==="."?J:H[1]==="?"?X:H[1]==="@"?Z:E}),i.removeAttribute(h)}else h.startsWith(_)&&(a.push({type:6,index:o}),i.removeAttribute(h));if(Mt.test(i.tagName)){let h=i.textContent.split(_),m=h.length-1;if(m>0){i.textContent=W?W.emptyScript:"";for(let $=0;$<m;$++)i.append(h[$],U()),x.nextNode(),a.push({type:2,index:++o});i.append(h[m],U())}}}else if(i.nodeType===8)if(i.data===Ut)a.push({type:2,index:o});else{let h=-1;for(;(h=i.data.indexOf(_,h+1))!==-1;)a.push({type:7,index:o}),h+=_.length-1}o++}}static createElement(t,e){let s=A.createElement("template");return s.innerHTML=t,s}};function S(r,t,e=r,s){if(t===b)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,o=M(t)?void 0:t._$litDirective$;return i?.constructor!==o&&(i?._$AO?.(!1),o===void 0?i=void 0:(i=new o(r),i._$AT(r,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=S(r,i._$AS(r,t.values),i,s)),t}var Y=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??A).importNode(e,!0);x.currentNode=i;let o=x.nextNode(),n=0,c=0,a=s[0];for(;a!==void 0;){if(n===a.index){let p;a.type===2?p=new N(o,o.nextSibling,this,t):a.type===1?p=new a.ctor(o,a.name,a.strings,this,t):a.type===6&&(p=new Q(o,this,t)),this._$AV.push(p),a=s[++c]}n!==a?.index&&(o=x.nextNode(),n++)}return x.currentNode=A,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},N=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=S(this,t,e),M(t)?t===d||t==null||t===""?(this._$AH!==d&&this._$AR(),this._$AH=d):t!==this._$AH&&t!==b&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):ie(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==d&&M(this._$AH)?this._$AA.nextSibling.data=t:this.T(A.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=z.createElement(zt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let o=new Y(i,this),n=o.u(this.options);o.p(e),this.T(n),this._$AH=o}}_$AC(t){let e=Rt.get(t.strings);return e===void 0&&Rt.set(t.strings,e=new z(t)),e}k(t){et(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let o of t)i===e.length?e.push(s=new r(this.O(U()),this.O(U()),this,this.options)):s=e[i],s._$AI(o),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=wt(t).nextSibling;wt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},E=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,o){this.type=1,this._$AH=d,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=o,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=d}_$AI(t,e=this,s,i){let o=this.strings,n=!1;if(o===void 0)t=S(this,t,e,0),n=!M(t)||t!==this._$AH&&t!==b,n&&(this._$AH=t);else{let c=t,a,p;for(t=o[0],a=0;a<o.length-1;a++)p=S(this,c[s+a],e,a),p===b&&(p=this._$AH[a]),n||=!M(p)||p!==this._$AH[a],p===d?t=d:t!==d&&(t+=(p??"")+o[a+1]),this._$AH[a]=p}n&&!i&&this.j(t)}j(t){t===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},J=class extends E{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===d?void 0:t}},X=class extends E{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==d)}},Z=class extends E{constructor(t,e,s,i,o){super(t,e,s,i,o),this.type=5}_$AI(t,e=this){if((t=S(this,t,e,0)??d)===b)return;let s=this._$AH,i=t===d&&s!==d||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,o=t!==d&&(s===d||i);i&&this.element.removeEventListener(this.name,this,s),o&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Q=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){S(this,t)}};var ne=tt.litHtmlPolyfillSupport;ne?.(z,N),(tt.litHtmlVersions??=[]).push("3.3.3");var Nt=(r,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let o=e?.renderBefore??null;s._$litPart$=i=new N(t.insertBefore(U(),o),o,void 0,e??{})}return i._$AI(r),i};var rt=globalThis,y=class extends g{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Nt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return b}};y._$litElement$=!0,y.finalized=!0,rt.litElementHydrateSupport?.({LitElement:y});var ae=rt.litElementPolyfillSupport;ae?.({LitElement:y});(rt.litElementVersions??=[]).push("4.2.2");var Ot={data:r=>r.callWS({type:"swizzle/data"})};function Ht(r,t){customElements.get(r)||customElements.define(r,t)}var O=["tonight","drinks","bar","shopping","log","menus","settings"],he="/swizzle",it=r=>he+(r===O[0]?"":`/${r}`);function Lt(r){let t=r.split("/").filter(Boolean)[0];return O.find(e=>e===t)??O[0]}function Dt(r){history.replaceState(history.state,"",it(r)),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:!0}}))}var Bt=T`
  :host {
    display: block;
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
  }
  .card {
    background: var(--ha-card-background, var(--card-background-color));
    border-radius: var(--ha-card-border-radius, 12px);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color));
    box-shadow: var(--ha-card-box-shadow, none);
    padding: 16px;
    margin-bottom: 12px;
  }
  h2 {
    font-size: 20px;
    font-weight: 500;
    margin: 0 0 4px;
  }
  .muted {
    color: var(--secondary-text-color);
    font-size: 14px;
  }
  .error-box {
    background: rgba(219, 68, 55, 0.12);
    color: var(--error-color, #db4437);
    border-radius: 8px;
    padding: 10px 12px;
    margin: 8px 0;
  }
`;var ot=class extends y{constructor(){super(...arguments);this.narrow=!1;this._error="";this._started=!1}static{this.properties={hass:{attribute:!1},narrow:{type:Boolean},route:{attribute:!1},_data:{state:!0},_error:{state:!0}}}scheduleUpdate(){let e=mt(this.hass);return e?e.then(()=>super.scheduleUpdate()):super.scheduleUpdate()}updated(){this.hass&&!this._started&&(this._started=!0,this.load()),this._shown!==this.current&&(this._shown=this.current,this.renderRoot.querySelector('nav a[aria-current="page"]')?.scrollIntoView({block:"nearest",inline:"center"}))}async load(){try{this._data=await Ot.data(this.hass),this._error=""}catch(e){this._error=gt(e)}}get current(){return Lt(this.route?.path??"")}open(e,s){e.ctrlKey||e.metaKey||e.shiftKey||(e.preventDefault(),Dt(s))}render(){let e=this.current;return C`
      <header>
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Swizzle</h1>
      </header>
      <nav aria-label=${w("nav.label")}>
        ${O.map(s=>C`<a href=${it(s)} aria-current=${s===e?"page":d} @click=${i=>this.open(i,s)}>${w(`nav.${s}`)}</a>`)}
      </nav>
      <main>
        ${this._error?C`<div class="error-box" role="alert">${this._error}</div>`:this._data?this.renderTab(e):C`<p class="muted">${w("common.loading")}</p>`}
      </main>
    `}renderTab(e){return C`<div class="card empty">
      <h2>${w("empty.title")}</h2>
      <p class="muted">${w(`empty.${e}`)}</p>
    </div>`}static{this.styles=[Bt,T`
      :host {
        min-height: 100vh;
        background: var(--primary-background-color);
      }
      header {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 4px;
        height: var(--header-height, 56px);
        padding: 0 4px;
        padding-top: env(safe-area-inset-top);
        background: var(--app-header-background-color, var(--primary-color));
        color: var(--app-header-text-color, var(--text-primary-color));
        border-bottom: var(--app-header-border-bottom, none);
      }
      header h1 {
        flex: 1;
        font-size: 20px;
        font-weight: 400;
        margin: 0 0 0 8px;
      }
      nav {
        position: sticky;
        top: calc(var(--header-height, 56px) + env(safe-area-inset-top));
        z-index: 1;
        display: flex;
        overflow-x: auto; /* seven tabs don't fit a phone */
        scrollbar-width: none;
        background: var(--primary-background-color);
        border-bottom: 1px solid var(--divider-color);
      }
      nav a {
        flex: 1 0 auto;
        box-sizing: border-box;
        height: 44px;
        line-height: 44px;
        padding: 0 14px;
        text-align: center;
        text-decoration: none;
        font-size: 15px;
        font-weight: 500;
        color: var(--secondary-text-color);
        border-bottom: 2px solid transparent;
      }
      nav a[aria-current="page"] {
        color: var(--primary-color);
        border-bottom-color: var(--primary-color);
      }
      nav a:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
      }
      main {
        padding: 12px 12px 96px;
        max-width: 720px;
        margin: 0 auto;
      }
      .empty {
        text-align: center;
        padding: 32px 16px;
      }
      .empty p {
        margin: 0;
      }
    `]}};Ht("swizzle-panel",ot);
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
