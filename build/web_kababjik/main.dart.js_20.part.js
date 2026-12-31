((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bKb:function bKb(){},bKd:function bKd(d,e){this.a=d
this.b=e},bKe:function bKe(d,e){this.a=d
this.b=e},bKc:function bKc(d,e){this.a=d
this.b=e},
cqq(d){return new A.ug(d,!1,!1,null)},
cqr(){return new A.ug("",!0,!1,null)},
cqs(){return new A.ug("",!1,!0,null)},
ctU(){var x=$.c9v
return x==null?$.c9v=new A.bI5().$0():x},
ug:function ug(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayt:function ayt(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bI5:function bI5(){},
bIf:function bIf(d){this.a=d},
bIg:function bIg(d){this.a=d},
bIe:function bIe(d){this.a=d},
bI3:function bI3(d){this.a=d},
bI4:function bI4(){},
bI6:function bI6(){},
bI7:function bI7(d){this.a=d},
bI8:function bI8(){},
bI9:function bI9(){},
bIa:function bIa(){},
bIb:function bIb(){},
bIc:function bIc(){},
bId:function bId(){},
bWI(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bKc([],[]).Qx(t)
J.bW_(x,d,v,u,t)}catch(w){J.bW_(x,d,v,u,null)}else J.bW_(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bKb.prototype={
Zs(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qx(d){var x,w,v,u,t,s=this
if(d==null)return d
if(B.oL(d))return d
if(typeof d=="number")return d
if(typeof d=="string")return d
if(d instanceof B.bj)return new Date(d.a)
if(d instanceof B.qV)throw B.e(B.f7("structured clone of RegExp"))
if(y.L.b(d))return d
if(y.d.b(d))return d
if(y.I.b(d))return d
if(y.s.b(d))return d
if(y.o.b(d)||y.t.b(d)||y.p.b(d)||y.R.b(d))return d
if(y.f.b(d)){x={}
w=s.Zs(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fK(d,new A.bKd(x,s))
return x.a}if(y.j.b(d)){w=s.Zs(d)
u=s.b[w]
if(u!=null)return u
return s.aZK(d,w)}if(y.m.b(d)){x={}
w=s.Zs(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b3o(d,new A.bKe(x,s))
return x.a}throw B.e(B.f7("structured clone of other type"))},
aZK(d,e){var x,w=J.ab(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qx(w.i(d,x))
return u}}
A.bKc.prototype={
b3o(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.I)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ug.prototype={
S(){return new A.ayt()}}
A.ayt.prototype={
ap(){var x,w=this
w.aw()
x=window
x.toString
w.z=B.c8X(x,"melz-runner-back",new A.bIf(w),!1,y.z)
if(w.a.e)w.Q=B.m1(D.a9o,new A.bIg(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bWI("melz-runner-stop")).toString
this.ai()},
aDJ(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c9w
$.c9w=x+1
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
v.setAttribute("data-"+new B.xk(new B.xo(v)).ny("melzRunner"),d)
v.setAttribute("data-"+new B.xk(new B.xo(v)).ny("logo"),e)
x=C.b.aO(f,"|")
v.setAttribute("data-"+new B.xk(new B.xo(v)).ny("images"),x)
x=C.b.aO(g,"|")
v.setAttribute("data-"+new B.xk(new B.xo(v)).ny("banners"),x)
this.x=v
$.bVz()
$.y1().Hu(w,new A.bI3(v),!0)
this.w=w
A.ctU().cF(new A.bI4(),y.y)},
aef(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axS,D.axW,D.axQ],y.v)
if(e===C.c5)v.push(D.axx)
v.push(D.axC)
x=new B.H(v,new A.bI6(),y.A).aO(0,"|")
w=C.b.xC(v,new A.bI7(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xk(new B.xo(t)).ny("steps"),x)
t.setAttribute("data-"+new B.xk(new B.xo(t)).ny("step"),v)
v=window
v.toString
v.dispatchEvent(A.bWI("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cU(o.gcE().aE($.bVZ().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hR(),y.e)
w=l.aE($.qq().$1(n),y.Y)
v=l.aE($.c1u(),y.b)
if(!w.glC()&&!v.glC()){l=B.cU(w)
if(l==null)l=C.mE
u=y.N
l=J.cX(l,new A.bI8(),u).fi(0,new A.bI9())
l=B.XS(l,8,l.$ti.h("x.E"))
l=B.hA(l,new A.bIa(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b3(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hg(r,m,"/upload/w_256,f_png/"):r
l=B.cU(v)
if(l==null)l=D.aom
l=J.cX(l,new A.bIb(),u).fi(0,new A.bIc())
l=B.XS(l,6,l.$ti.h("x.E"))
u=B.hA(l,new A.bId(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDJ(s,q,t,p)}if(o.a.e)o.aef(C.Ni[o.as],C.c5)
else if(k!=null)o.aef(k.y,k.CW)
l=o.w
return B.di(n,D.a7i,l==null?D.a5V:B.c4A(n,C.Zu,l),n,!1,n)}}
var z=a.updateTypes([])
A.bKd.prototype={
$2(d,e){this.a.a[d]=this.b.Qx(e)},
$S:104}
A.bKe.prototype={
$2(d,e){this.a.a[d]=this.b.Qx(e)},
$S:1110}
A.bI5.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a08(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:248}
A.bIf.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.db(v).c
v===$&&B.b()
v=v.mL()
x=w.c
if(v){x.toString
w=B.db(x).c
w===$&&B.b()
w.aC(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.db(x).eX(0,w,null)}},
$S:207}
A.bIg.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bIe(x))
if(x.as>=3)d.av(0)},
$S:36}
A.bIe.prototype={
$0(){return this.a.as++},
$S:0}
A.bI3.prototype={
$1(d){return this.a},
$S:1111}
A.bI4.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bWI("melz-runner-mount"))
x.toString
return x},
$S:119}
A.bI6.prototype={
$1(d){return d.b},
$S:1112}
A.bI7.prototype={
$1(d){return E.UQ(d.a)===E.UQ(this.a)},
$S:1113}
A.bI8.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1114}
A.bI9.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bIa.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hg(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bIb.prototype={
$1(d){return d.b},
$S:1115}
A.bIc.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bId.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hg(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bKb,B.B)
w(B.l_,[A.bKd,A.bKe])
x(A.bKc,A.bKb)
x(A.ug,B.vs)
x(A.ayt,B.ti)
w(B.kZ,[A.bI5,A.bIe])
w(B.iU,[A.bIf,A.bIg,A.bI3,A.bI4,A.bI6,A.bI7,A.bI8,A.bI9,A.bIa,A.bIb,A.bIc,A.bId])})()
B.nF(b.typeUniverse,JSON.parse('{"ug":{"K":[],"d":[]},"ayt":{"U":["ug"]}}'))
var y=(function rtii(){var x=B.a8
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<be?>"),d:x("ve"),h:x("Is"),z:x("by"),L:x("mn"),I:x("IV"),s:x("DE"),v:x("A<+(h3,c)>"),m:x("ay"),j:x("n<@>"),f:x("a3<@,@>"),A:x("H<+(h3,c),c>"),p:x("JS"),o:x("zG"),t:x("jZ"),P:x("bu"),e:x("fj"),R:x("c7m"),N:x("c"),E:x("a08<by>"),y:x("z")}})();(function constants(){var x=a.makeConstList
D.a5Z=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5V=new B.i9(C.H,null,null,D.a5Z,null)
D.a7i=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9o=new B.bD(6e7)
D.aom=x([],B.a8("A<eJ>"))
D.axx=new B.at(C.fr,"\u062a\u0648\u0635\u064a\u0644")
D.axC=new B.at(C.ce,"\u062a\u0633\u0644\u064a\u0645")
D.axQ=new B.at(C.ep,"\u062c\u0627\u0647\u0632")
D.axS=new B.at(C.jl,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axW=new B.at(C.i5,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c9w=0
$.c9v=null})()};
(a=>{a["TZOy+yT5FqMIXBZViD9CDH7FmHQ="]=a.current})($__dart_deferred_initializers__);