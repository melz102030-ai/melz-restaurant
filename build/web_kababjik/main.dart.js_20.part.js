((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bIX:function bIX(){},bIZ:function bIZ(d,e){this.a=d
this.b=e},bJ_:function bJ_(d,e){this.a=d
this.b=e},bIY:function bIY(d,e){this.a=d
this.b=e},
coY(d){return new A.ua(d,!1,!1,null)},
coZ(){return new A.ua("",!0,!1,null)},
cp_(){return new A.ua("",!1,!0,null)},
csq(){var x=$.c84
return x==null?$.c84=new A.bGY().$0():x},
ua:function ua(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
aya:function aya(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bGY:function bGY(){},
bH7:function bH7(d){this.a=d},
bH8:function bH8(d){this.a=d},
bH6:function bH6(d){this.a=d},
bGW:function bGW(d){this.a=d},
bGX:function bGX(){},
bGZ:function bGZ(){},
bH_:function bH_(d){this.a=d},
bH0:function bH0(){},
bH1:function bH1(){},
bH2:function bH2(){},
bH3:function bH3(){},
bH4:function bH4(){},
bH5:function bH5(){},
bVn(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIY([],[]).Qn(t)
J.bUF(x,d,v,u,t)}catch(w){J.bUF(x,d,v,u,null)}else J.bUF(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bIX.prototype={
Zj(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qn(d){var x,w,v,u,t,s=this
if(d==null)return d
if(B.oL(d))return d
if(typeof d=="number")return d
if(typeof d=="string")return d
if(d instanceof B.bi)return new Date(d.a)
if(d instanceof B.qT)throw B.e(B.f6("structured clone of RegExp"))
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
J.fJ(d,new A.bIZ(x,s))
return x.a}if(y.j.b(d)){w=s.Zj(d)
u=s.b[w]
if(u!=null)return u
return s.aZp(d,w)}if(y.m.b(d)){x={}
w=s.Zj(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b31(d,new A.bJ_(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZp(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIY.prototype={
b31(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ua.prototype={
U(){return new A.aya()}}
A.aya.prototype={
aq(){var x,w=this
w.az()
x=window
x.toString
w.z=B.c7w(x,"melz-runner-back",new A.bH7(w),!1,y.z)
if(w.a.e)w.Q=B.mF(D.a9c,new A.bH8(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVn("melz-runner-stop")).toString
this.am()},
aDq(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c85
$.c85=x+1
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
v.setAttribute("data-"+new B.xc(new B.xg(v)).nx("melzRunner"),d)
v.setAttribute("data-"+new B.xc(new B.xg(v)).nx("logo"),e)
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.xc(new B.xg(v)).nx("images"),x)
x=C.b.aQ(g,"|")
v.setAttribute("data-"+new B.xc(new B.xg(v)).nx("banners"),x)
this.x=v
$.bUe()
$.xU().Hj(w,new A.bGW(v),!0)
this.w=w
A.csq().cF(new A.bGX(),y.y)},
ae0(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axu,D.axy,D.axs],y.v)
if(e===C.c5)v.push(D.ax9)
v.push(D.axe)
x=new B.H(v,new A.bGZ(),y.A).aQ(0,"|")
w=C.b.xx(v,new A.bH_(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xc(new B.xg(t)).nx("steps"),x)
t.setAttribute("data-"+new B.xc(new B.xg(t)).nx("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVn("melz-runner-status")).toString},
A(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bUE().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hP(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c07(),y.b)
if(!w.glB()&&!v.glB()){l=B.cT(w)
if(l==null)l=C.mx
u=y.N
l=J.d8(l,new A.bH0(),u).fg(0,new A.bH1())
l=B.XH(l,8,l.$ti.h("x.E"))
l=B.hx(l,new A.bH2(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b7(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hC(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ao0
l=J.d8(l,new A.bH3(),u).fg(0,new A.bH4())
l=B.XH(l,6,l.$ti.h("x.E"))
u=B.hx(l,new A.bH5(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDq(s,q,t,p)}if(o.a.e)o.ae0(C.Nb[o.as],C.c5)
else if(k!=null)o.ae0(k.y,k.CW)
l=o.w
return B.dm(n,D.a77,l==null?D.a5K:B.c39(n,C.Zo,l),n,!1,n)}}
var z=a.updateTypes([])
A.bIZ.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:114}
A.bJ_.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:1102}
A.bGY.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a_X(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:367}
A.bH7.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.da(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.da(x).c
w===$&&B.b()
w.aC(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.da(x).eX(0,w,null)}},
$S:188}
A.bH8.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bH6(x))
if(x.as>=3)d.av(0)},
$S:38}
A.bH6.prototype={
$0(){return this.a.as++},
$S:0}
A.bGW.prototype={
$1(d){return this.a},
$S:1103}
A.bGX.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVn("melz-runner-mount"))
x.toString
return x},
$S:132}
A.bGZ.prototype={
$1(d){return d.b},
$S:1104}
A.bH_.prototype={
$1(d){return E.UG(d.a)===E.UG(this.a)},
$S:1105}
A.bH0.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1106}
A.bH1.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH2.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:34}
A.bH3.prototype={
$1(d){return d.b},
$S:1107}
A.bH4.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH5.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:34};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bIX,B.B)
w(B.kZ,[A.bIZ,A.bJ_])
x(A.bIY,A.bIX)
x(A.ua,B.vn)
x(A.aya,B.td)
w(B.kY,[A.bGY,A.bH6])
w(B.iS,[A.bH7,A.bH8,A.bGW,A.bGX,A.bGZ,A.bH_,A.bH0,A.bH1,A.bH2,A.bH3,A.bH4,A.bH5])})()
B.nD(b.typeUniverse,JSON.parse('{"ua":{"M":[],"d":[]},"aya":{"U":["ua"]}}'))
var y=(function rtii(){var x=B.a7
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<be?>"),d:x("v8"),h:x("Il"),z:x("by"),L:x("ml"),I:x("IO"),s:x("Dw"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JL"),o:x("zx"),t:x("jY"),P:x("bt"),e:x("fj"),R:x("c5W"),N:x("c"),E:x("a_X<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5O=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5K=new B.i8(C.H,null,null,D.a5O,null)
D.a77=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9c=new B.bD(6e7)
D.ao0=x([],B.a7("z<eJ>"))
D.ax9=new B.at(C.fo,"\u062a\u0648\u0635\u064a\u0644")
D.axe=new B.at(C.cc,"\u062a\u0633\u0644\u064a\u0645")
D.axs=new B.at(C.em,"\u062c\u0627\u0647\u0632")
D.axu=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axy=new B.at(C.i2,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c85=0
$.c84=null})()};
(a=>{a["XOrGd74CqfeD4xdbOkTSuW2zWTw="]=a.current})($__dart_deferred_initializers__);