((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bIy:function bIy(){},bIA:function bIA(d,e){this.a=d
this.b=e},bIB:function bIB(d,e){this.a=d
this.b=e},bIz:function bIz(d,e){this.a=d
this.b=e},
con(d){return new A.zX(d,null)},
crN(){var x=$.c7w
return x==null?$.c7w=new A.bGE().$0():x},
zX:function zX(d,e){this.d=d
this.a=e},
ay6:function ay6(){var _=this
_.x=_.w=null
_.y=""
_.z=null
_.d=$
_.c=_.a=null},
bGE:function bGE(){},
bGK:function bGK(d){this.a=d},
bGC:function bGC(d){this.a=d},
bGD:function bGD(){},
bGF:function bGF(){},
bGG:function bGG(d){this.a=d},
bGH:function bGH(){},
bGI:function bGI(){},
bGJ:function bGJ(){},
bUM(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIz([],[]).Qn(t)
J.bU5(x,d,v,u,t)}catch(w){J.bU5(x,d,v,u,null)}else J.bU5(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bIy.prototype={
Zi(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qn(d){var x,w,v,u,t,s=this
if(d==null)return d
if(B.oH(d))return d
if(typeof d=="number")return d
if(typeof d=="string")return d
if(d instanceof B.bl)return new Date(d.a)
if(d instanceof B.qM)throw B.e(B.f4("structured clone of RegExp"))
if(y.L.b(d))return d
if(y.d.b(d))return d
if(y.I.b(d))return d
if(y.s.b(d))return d
if(y.o.b(d)||y.t.b(d)||y.p.b(d)||y.R.b(d))return d
if(y.f.b(d)){x={}
w=s.Zi(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fG(d,new A.bIA(x,s))
return x.a}if(y.j.b(d)){w=s.Zi(d)
u=s.b[w]
if(u!=null)return u
return s.aZi(d,w)}if(y.m.b(d)){x={}
w=s.Zi(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b2Q(d,new A.bIB(x,s))
return x.a}throw B.e(B.f4("structured clone of other type"))},
aZi(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIz.prototype={
b2Q(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.zX.prototype={
U(){return new A.ay6()}}
A.ay6.prototype={
aq(){this.az()
var x=window
x.toString
this.z=B.c6Y(x,"melz-runner-back",new A.bGK(this),!1,y.z)},
l(){var x=this.z
if(x!=null)x.aA(0)
x=window
x.toString
x.dispatchEvent(A.bUM("melz-runner-stop")).toString
this.ao()},
aDi(d,e,f){var x,w,v
if(this.w!=null)return
x=$.c7x
$.c7x=x+1
w="runner-game-"+x
v=document.createElement("div")
x=v.style
x.width="100%"
x=v.style
x.height="100%"
x=v.style
x.position="relative"
x=v.style
x.background="#1a1030"
v.setAttribute("data-"+new B.AK(new B.AN(v)).ow("melzRunner"),d)
v.setAttribute("data-"+new B.AK(new B.AN(v)).ow("logo"),e)
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.AK(new B.AN(v)).ow("images"),x)
this.x=v
$.bTG()
$.xH().Hl(w,new A.bGC(v),!0)
this.w=w
A.crN().cF(new A.bGD(),y.y)},
aTP(d){var x,w,v,u,t=this.x
if(t==null||d==null)return
if(d.y===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.awG,D.awK,D.awE],y.v)
if(d.CW===C.cl)v.push(D.awl)
v.push(D.awq)
x=new B.G(v,new A.bGF(),y.A).aQ(0,"|")
w=C.b.xx(v,new A.bGG(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.AK(new B.AN(t)).ow("steps"),x)
t.setAttribute("data-"+new B.AK(new B.AN(t)).ow("step"),v)
v=window
v.toString
v.dispatchEvent(A.bUM("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s=this,r=null,q="/upload/",p=s.gcE(),o=B.cV(p.aE($.c_Q().$1(s.a.d),y.x)),n=p.aE($.hD(),y.e),m=p.aE($.qh().$1(r),y.Y)
if(!m.gmk()){p=B.cV(m)
if(p==null)p=C.mz
x=y.N
p=J.da(p,new A.bGH(),x).fm(0,new A.bGI())
p=B.ali(p,8,p.$ti.h("x.E"))
x=B.hM(p,new A.bGJ(),B.j(p).h("x.E"),x)
w=B.Q(x,B.j(x).h("x.E"))
p=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
v=C.c.b7(B.c1(n.a,p,""))
u=n.b
if(u==null)u=""
if(!C.c.bG(u,"https://"))t="icons/Icon-512.png"
else t=C.c.p(u,"res.cloudinary.com")&&C.c.p(u,q)?C.c.hO(u,q,"/upload/w_256,f_png/"):u
s.aDi(v,t,w)}s.aTP(o)
p=s.w
return B.dk(r,D.a6U,p==null?D.a5C:B.c2B(r,C.Zh,p),r,!1,r)}}
var z=a.updateTypes([])
A.bIA.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:107}
A.bIB.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:1097}
A.bGE.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a_T(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:367}
A.bGK.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.d8(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.d8(x).c
w===$&&B.b()
w.aD(null)}else{x.toString
w=w.a.d
B.d8(x).eW(0,"/track/"+w,null)}},
$S:212}
A.bGC.prototype={
$1(d){return this.a},
$S:1098}
A.bGD.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bUM("melz-runner-mount"))
x.toString
return x},
$S:143}
A.bGF.prototype={
$1(d){return d.b},
$S:1099}
A.bGG.prototype={
$1(d){return E.UC(d.a)===E.UC(this.a.y)},
$S:1100}
A.bGH.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1101}
A.bGI.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bGJ.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hO(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:35};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bIy,B.B)
w(B.kv,[A.bIA,A.bIB])
x(A.bIz,A.bIy)
x(A.zX,B.vd)
x(A.ay6,B.t6)
x(A.bGE,B.kW)
w(B.is,[A.bGK,A.bGC,A.bGD,A.bGF,A.bGG,A.bGH,A.bGI,A.bGJ])})()
B.nA(b.typeUniverse,JSON.parse('{"zX":{"K":[],"d":[]},"ay6":{"U":["zX"]}}'))
var y=(function rtii(){var x=B.a8
return{Y:x("bg<n<bR>>"),x:x("bg<bd?>"),d:x("uY"),h:x("Ib"),z:x("bx"),L:x("mj"),I:x("IG"),s:x("Dm"),v:x("A<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("G<+(h3,c),c>"),p:x("JE"),o:x("zi"),t:x("jU"),P:x("bq"),e:x("ff"),R:x("c5o"),N:x("c"),E:x("a_T<bx>"),y:x("z")}})();(function constants(){D.a5G=new B.o_(null,null,null,null,null,C.m,null,null,null,null)
D.a5C=new B.i0(C.H,null,null,D.a5G,null)
D.a6U=new B.N(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.awl=new B.at(C.fS,"\u062a\u0648\u0635\u064a\u0644")
D.awq=new B.at(C.cc,"\u062a\u0633\u0644\u064a\u0645")
D.awE=new B.at(C.eH,"\u062c\u0627\u0647\u0632")
D.awG=new B.at(C.kU,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.awK=new B.at(C.jg,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c7x=0
$.c7w=null})()};
(a=>{a["nxKSiposBxDyRAF2CWFyL0+98Xc="]=a.current})($__dart_deferred_initializers__);