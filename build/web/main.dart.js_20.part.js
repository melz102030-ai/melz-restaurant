((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bIX:function bIX(){},bIZ:function bIZ(d,e){this.a=d
this.b=e},bJ_:function bJ_(d,e){this.a=d
this.b=e},bIY:function bIY(d,e){this.a=d
this.b=e},
coV(d){return new A.ua(d,!1,!1,null)},
coW(){return new A.ua("",!0,!1,null)},
coX(){return new A.ua("",!1,!0,null)},
cso(){var x=$.c81
return x==null?$.c81=new A.bGY().$0():x},
ua:function ua(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayb:function ayb(){var _=this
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
bVj(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIY([],[]).Qn(t)
J.bUD(x,d,v,u,t)}catch(w){J.bUD(x,d,v,u,null)}else J.bUD(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bIX.prototype={
Zi(d){var x,w=this.a,v=w.length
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
w=s.Zi(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fI(d,new A.bIZ(x,s))
return x.a}if(y.j.b(d)){w=s.Zi(d)
u=s.b[w]
if(u!=null)return u
return s.aZn(d,w)}if(y.m.b(d)){x={}
w=s.Zi(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b2U(d,new A.bJ_(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZn(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIY.prototype={
b2U(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.K)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ua.prototype={
U(){return new A.ayb()}}
A.ayb.prototype={
aq(){var x,w=this
w.az()
x=window
x.toString
w.z=B.c7t(x,"melz-runner-back",new A.bH7(w),!1,y.z)
if(w.a.e)w.Q=B.mG(D.a9a,new A.bH8(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVj("melz-runner-stop")).toString
this.am()},
aDo(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c82
$.c82=x+1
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
v.setAttribute("data-"+new B.xb(new B.xf(v)).nx("melzRunner"),d)
v.setAttribute("data-"+new B.xb(new B.xf(v)).nx("logo"),e)
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.xb(new B.xf(v)).nx("images"),x)
x=C.b.aQ(g,"|")
v.setAttribute("data-"+new B.xb(new B.xf(v)).nx("banners"),x)
this.x=v
$.bUc()
$.xT().Hj(w,new A.bGW(v),!0)
this.w=w
A.cso().cF(new A.bGX(),y.y)},
ae_(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axq,D.axu,D.axo],y.v)
if(e===C.c5)v.push(D.ax5)
v.push(D.axa)
x=new B.H(v,new A.bGZ(),y.A).aQ(0,"|")
w=C.b.xx(v,new A.bH_(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xb(new B.xf(t)).nx("steps"),x)
t.setAttribute("data-"+new B.xb(new B.xf(t)).nx("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVj("melz-runner-status")).toString},
A(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bUC().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hH(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c02(),y.b)
if(!w.glA()&&!v.glA()){l=B.cT(w)
if(l==null)l=C.my
u=y.N
l=J.d7(l,new A.bH0(),u).fg(0,new A.bH1())
l=B.XJ(l,8,l.$ti.h("x.E"))
l=B.hx(l,new A.bH2(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b7(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hC(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.anX
l=J.d7(l,new A.bH3(),u).fg(0,new A.bH4())
l=B.XJ(l,6,l.$ti.h("x.E"))
u=B.hx(l,new A.bH5(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDo(s,q,t,p)}if(o.a.e)o.ae_(C.Nb[o.as],C.c5)
else if(k!=null)o.ae_(k.y,k.CW)
l=o.w
return B.dm(n,D.a75,l==null?D.a5I:B.c36(n,C.Zo,l),n,!1,n)}}
var z=a.updateTypes([])
A.bIZ.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:102}
A.bJ_.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:1101}
A.bGY.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a_Z(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:370}
A.bH7.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.d9(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.d9(x).c
w===$&&B.b()
w.aC(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.d9(x).eX(0,w,null)}},
$S:188}
A.bH8.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bH6(x))
if(x.as>=3)d.av(0)},
$S:42}
A.bH6.prototype={
$0(){return this.a.as++},
$S:0}
A.bGW.prototype={
$1(d){return this.a},
$S:1102}
A.bGX.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVj("melz-runner-mount"))
x.toString
return x},
$S:148}
A.bGZ.prototype={
$1(d){return d.b},
$S:1103}
A.bH_.prototype={
$1(d){return E.UI(d.a)===E.UI(this.a)},
$S:1104}
A.bH0.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1105}
A.bH1.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH2.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bH3.prototype={
$1(d){return d.b},
$S:1106}
A.bH4.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH5.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bIX,B.B)
w(B.kZ,[A.bIZ,A.bJ_])
x(A.bIY,A.bIX)
x(A.ua,B.vl)
x(A.ayb,B.tc)
w(B.kY,[A.bGY,A.bH6])
w(B.iR,[A.bH7,A.bH8,A.bGW,A.bGX,A.bGZ,A.bH_,A.bH0,A.bH1,A.bH2,A.bH3,A.bH4,A.bH5])})()
B.nD(b.typeUniverse,JSON.parse('{"ua":{"M":[],"d":[]},"ayb":{"U":["ua"]}}'))
var y=(function rtii(){var x=B.a9
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<bd?>"),d:x("v6"),h:x("Ij"),z:x("bx"),L:x("ml"),I:x("IN"),s:x("Dv"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JK"),o:x("zv"),t:x("jX"),P:x("bs"),e:x("fi"),R:x("c5T"),N:x("c"),E:x("a_Z<bx>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5M=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5I=new B.i8(C.H,null,null,D.a5M,null)
D.a75=new B.F(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9a=new B.bC(6e7)
D.anX=x([],B.a9("z<eJ>"))
D.ax5=new B.at(C.fo,"\u062a\u0648\u0635\u064a\u0644")
D.axa=new B.at(C.cd,"\u062a\u0633\u0644\u064a\u0645")
D.axo=new B.at(C.en,"\u062c\u0627\u0647\u0632")
D.axq=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axu=new B.at(C.i2,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c82=0
$.c81=null})()};
(a=>{a["/lgt9oB7g17FTcC1YeMBYxTzvCc="]=a.current})($__dart_deferred_initializers__);