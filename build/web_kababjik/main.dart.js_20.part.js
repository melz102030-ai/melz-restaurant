((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bIA:function bIA(){},bIC:function bIC(d,e){this.a=d
this.b=e},bID:function bID(d,e){this.a=d
this.b=e},bIB:function bIB(d,e){this.a=d
this.b=e},
cov(d){return new A.ws(d,!1,null)},
cow(){return new A.ws("",!0,null)},
crV(){var x=$.c7D
return x==null?$.c7D=new A.bGE().$0():x},
ws:function ws(d,e,f){this.d=d
this.e=e
this.a=f},
ay5:function ay5(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bGE:function bGE(){},
bGL:function bGL(d){this.a=d},
bGM:function bGM(d){this.a=d},
bGK:function bGK(d){this.a=d},
bGC:function bGC(d){this.a=d},
bGD:function bGD(){},
bGF:function bGF(){},
bGG:function bGG(d){this.a=d},
bGH:function bGH(){},
bGI:function bGI(){},
bGJ:function bGJ(){},
bUU(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIB([],[]).Qn(t)
J.bUb(x,d,v,u,t)}catch(w){J.bUb(x,d,v,u,null)}else J.bUb(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bIA.prototype={
Zj(d){var x,w=this.a,v=w.length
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
if(d instanceof B.qN)throw B.e(B.f4("structured clone of RegExp"))
if(y.L.b(d))return d
if(y.d.b(d))return d
if(y.I.b(d))return d
if(y.s.b(d))return d
if(y.o.b(d)||y.t.b(d)||y.p.b(d)||y.R.b(d))return d
if(y.f.b(d)){x={}
w=s.Zj(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fI(d,new A.bIC(x,s))
return x.a}if(y.j.b(d)){w=s.Zj(d)
u=s.b[w]
if(u!=null)return u
return s.aZk(d,w)}if(y.m.b(d)){x={}
w=s.Zj(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b2Y(d,new A.bID(x,s))
return x.a}throw B.e(B.f4("structured clone of other type"))},
aZk(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIB.prototype={
b2Y(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ws.prototype={
U(){return new A.ay5()}}
A.ay5.prototype={
aq(){var x,w=this
w.aA()
x=window
x.toString
w.z=B.c74(x,"melz-runner-back",new A.bGL(w),!1,y.z)
if(w.a.e)w.Q=B.pM(D.a8Z,new A.bGM(w))},
l(){var x=this.z
if(x!=null)x.aw(0)
x=this.Q
if(x!=null)x.aw(0)
x=window
x.toString
x.dispatchEvent(A.bUU("melz-runner-stop")).toString
this.ao()},
aDl(d,e,f){var x,w,v
if(this.w!=null)return
x=$.c7E
$.c7E=x+1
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
v.setAttribute("data-"+new B.AM(new B.AP(v)).ov("melzRunner"),d)
v.setAttribute("data-"+new B.AM(new B.AP(v)).ov("logo"),e)
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.AM(new B.AP(v)).ov("images"),x)
this.x=v
$.bTM()
$.xJ().Hl(w,new A.bGC(v),!0)
this.w=w
A.crV().cF(new A.bGD(),y.y)},
adY(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.awN,D.awR,D.awL],y.v)
if(e===C.cc)v.push(D.aws)
v.push(D.awx)
x=new B.G(v,new A.bGF(),y.A).aQ(0,"|")
w=C.b.xx(v,new A.bGG(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.AM(new B.AP(t)).ov("steps"),x)
t.setAttribute("data-"+new B.AM(new B.AP(t)).ov("step"),v)
v=window
v.toString
v.dispatchEvent(A.bUU("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s=this,r=null,q="/upload/",p=s.a.e?r:B.cV(s.gcE().aE($.c_Z().$1(s.a.d),y.x)),o=s.gcE(),n=o.aE($.hE(),y.e),m=o.aE($.qi().$1(r),y.Y)
if(!m.gmk()){o=B.cV(m)
if(o==null)o=C.my
x=y.N
o=J.db(o,new A.bGH(),x).fm(0,new A.bGI())
o=B.alh(o,8,o.$ti.h("x.E"))
x=B.hN(o,new A.bGJ(),B.j(o).h("x.E"),x)
w=B.Q(x,B.j(x).h("x.E"))
o=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
v=C.c.b7(B.c1(n.a,o,""))
u=n.b
if(u==null)u=""
if(!C.c.bI(u,"https://"))t="icons/Icon-512.png"
else t=C.c.p(u,"res.cloudinary.com")&&C.c.p(u,q)?C.c.hO(u,q,"/upload/w_256,f_png/"):u
s.aDl(v,t,w)}if(s.a.e)s.adY(D.anK[s.as],C.cc)
else if(p!=null)s.adY(p.y,p.CW)
o=s.w
return B.dk(r,D.a6W,o==null?D.a5E:B.c2I(r,C.Zh,o),r,!1,r)}}
var z=a.updateTypes([])
A.bIC.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:110}
A.bID.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:1098}
A.bGE.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a_R(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:242}
A.bGL.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.d9(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.d9(x).c
w===$&&B.b()
w.aD(null)}else{x.toString
w=w.a
w=w.e?"/admin/settings":"/track/"+w.d
B.d9(x).eW(0,w,null)}},
$S:202}
A.bGM.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bGK(x))
if(x.as>=3)d.aw(0)},
$S:45}
A.bGK.prototype={
$0(){return this.a.as++},
$S:0}
A.bGC.prototype={
$1(d){return this.a},
$S:1099}
A.bGD.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bUU("melz-runner-mount"))
x.toString
return x},
$S:148}
A.bGF.prototype={
$1(d){return d.b},
$S:1100}
A.bGG.prototype={
$1(d){return E.UA(d.a)===E.UA(this.a)},
$S:1101}
A.bGH.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1102}
A.bGI.prototype={
$1(d){return C.c.bI(d,"https://")},
$S:9}
A.bGJ.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hO(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bIA,B.B)
w(B.kw,[A.bIC,A.bID])
x(A.bIB,A.bIA)
x(A.ws,B.vf)
x(A.ay5,B.t6)
w(B.kW,[A.bGE,A.bGK])
w(B.is,[A.bGL,A.bGM,A.bGC,A.bGD,A.bGF,A.bGG,A.bGH,A.bGI,A.bGJ])})()
B.nA(b.typeUniverse,JSON.parse('{"ws":{"K":[],"d":[]},"ay5":{"U":["ws"]}}'))
var y=(function rtii(){var x=B.a7
return{Y:x("bg<n<bR>>"),x:x("bg<be?>"),d:x("v_"),h:x("Id"),z:x("by"),L:x("mj"),I:x("IH"),s:x("Dn"),v:x("z<+(fR,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("G<+(fR,c),c>"),p:x("JF"),o:x("zl"),t:x("jV"),P:x("br"),e:x("fg"),R:x("c5v"),N:x("c"),E:x("a_R<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5I=new B.o_(null,null,null,null,null,C.m,null,null,null,null)
D.a5E=new B.i8(C.H,null,null,D.a5I,null)
D.a6W=new B.M(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a8Z=new B.bD(6e7)
D.anK=x([C.jh,C.i1,C.el,C.fp],B.a7("z<fR>"))
D.aws=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.awx=new B.at(C.cb,"\u062a\u0633\u0644\u064a\u0645")
D.awL=new B.at(C.el,"\u062c\u0627\u0647\u0632")
D.awN=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.awR=new B.at(C.i1,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c7E=0
$.c7D=null})()};
(a=>{a["LbJkiQy7mJRTnu8UIUDqMvXzqrI="]=a.current})($__dart_deferred_initializers__);