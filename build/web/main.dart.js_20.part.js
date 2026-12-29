((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bJz:function bJz(){},bJB:function bJB(d,e){this.a=d
this.b=e},bJC:function bJC(d,e){this.a=d
this.b=e},bJA:function bJA(d,e){this.a=d
this.b=e},
cpA(d){return new A.ud(d,!1,!1,null)},
cpB(){return new A.ud("",!0,!1,null)},
cpC(){return new A.ud("",!1,!0,null)},
ct3(){var x=$.c8H
return x==null?$.c8H=new A.bHA().$0():x},
ud:function ud(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayg:function ayg(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bHA:function bHA(){},
bHK:function bHK(d){this.a=d},
bHL:function bHL(d){this.a=d},
bHJ:function bHJ(d){this.a=d},
bHy:function bHy(d){this.a=d},
bHz:function bHz(){},
bHB:function bHB(){},
bHC:function bHC(d){this.a=d},
bHD:function bHD(){},
bHE:function bHE(){},
bHF:function bHF(){},
bHG:function bHG(){},
bHH:function bHH(){},
bHI:function bHI(){},
bVZ(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bJA([],[]).Qw(t)
J.bVi(x,d,v,u,t)}catch(w){J.bVi(x,d,v,u,null)}else J.bVi(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bJz.prototype={
Zq(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qw(d){var x,w,v,u,t,s=this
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
w=s.Zq(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fJ(d,new A.bJB(x,s))
return x.a}if(y.j.b(d)){w=s.Zq(d)
u=s.b[w]
if(u!=null)return u
return s.aZE(d,w)}if(y.m.b(d)){x={}
w=s.Zq(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b3c(d,new A.bJC(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZE(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qw(w.i(d,x))
return u}}
A.bJA.prototype={
b3c(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ud.prototype={
S(){return new A.ayg()}}
A.ayg.prototype={
ap(){var x,w=this
w.aw()
x=window
x.toString
w.z=B.c88(x,"melz-runner-back",new A.bHK(w),!1,y.z)
if(w.a.e)w.Q=B.m0(D.a9g,new A.bHL(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVZ("melz-runner-stop")).toString
this.ai()},
aDE(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c8I
$.c8I=x+1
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
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("melzRunner"),d)
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("logo"),e)
x=C.b.aN(f,"|")
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("images"),x)
x=C.b.aN(g,"|")
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("banners"),x)
this.x=v
$.bUS()
$.xW().Hr(w,new A.bHy(v),!0)
this.w=w
A.ct3().cF(new A.bHz(),y.y)},
aec(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axD,D.axH,D.axB],y.v)
if(e===C.c5)v.push(D.axi)
v.push(D.axn)
x=new B.H(v,new A.bHB(),y.A).aN(0,"|")
w=C.b.xB(v,new A.bHC(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xf(new B.xj(t)).ny("steps"),x)
t.setAttribute("data-"+new B.xf(new B.xj(t)).ny("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVZ("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bVh().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hI(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c0I(),y.b)
if(!w.glB()&&!v.glB()){l=B.cT(w)
if(l==null)l=C.mD
u=y.N
l=J.d7(l,new A.bHD(),u).fg(0,new A.bHE())
l=B.XL(l,8,l.$ti.h("x.E"))
l=B.hy(l,new A.bHF(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b3(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hD(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ao7
l=J.d7(l,new A.bHG(),u).fg(0,new A.bHH())
l=B.XL(l,6,l.$ti.h("x.E"))
u=B.hy(l,new A.bHI(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDE(s,q,t,p)}if(o.a.e)o.aec(C.Ne[o.as],C.c5)
else if(k!=null)o.aec(k.y,k.CW)
l=o.w
return B.dn(n,D.a7a,l==null?D.a5N:B.c3M(n,C.Zr,l),n,!1,n)}}
var z=a.updateTypes([])
A.bJB.prototype={
$2(d,e){this.a.a[d]=this.b.Qw(e)},
$S:107}
A.bJC.prototype={
$2(d,e){this.a.a[d]=this.b.Qw(e)},
$S:1107}
A.bHA.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a00(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:390}
A.bHK.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.d9(v).c
v===$&&B.b()
v=v.mL()
x=w.c
if(v){x.toString
w=B.d9(x).c
w===$&&B.b()
w.aC(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.d9(x).eX(0,w,null)}},
$S:198}
A.bHL.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bHJ(x))
if(x.as>=3)d.av(0)},
$S:35}
A.bHJ.prototype={
$0(){return this.a.as++},
$S:0}
A.bHy.prototype={
$1(d){return this.a},
$S:1108}
A.bHz.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVZ("melz-runner-mount"))
x.toString
return x},
$S:124}
A.bHB.prototype={
$1(d){return d.b},
$S:1109}
A.bHC.prototype={
$1(d){return E.UK(d.a)===E.UK(this.a)},
$S:1110}
A.bHD.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1111}
A.bHE.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bHF.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hD(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:31}
A.bHG.prototype={
$1(d){return d.b},
$S:1112}
A.bHH.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bHI.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hD(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:31};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bJz,B.B)
w(B.l_,[A.bJB,A.bJC])
x(A.bJA,A.bJz)
x(A.ud,B.vo)
x(A.ayg,B.te)
w(B.kZ,[A.bHA,A.bHJ])
w(B.iS,[A.bHK,A.bHL,A.bHy,A.bHz,A.bHB,A.bHC,A.bHD,A.bHE,A.bHF,A.bHG,A.bHH,A.bHI])})()
B.nD(b.typeUniverse,JSON.parse('{"ud":{"M":[],"d":[]},"ayg":{"U":["ud"]}}'))
var y=(function rtii(){var x=B.a8
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<bd?>"),d:x("v9"),h:x("Ik"),z:x("bx"),L:x("mm"),I:x("IO"),s:x("Dy"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JL"),o:x("zz"),t:x("jX"),P:x("bt"),e:x("fi"),R:x("c6y"),N:x("c"),E:x("a00<bx>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5R=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5N=new B.i8(C.H,null,null,D.a5R,null)
D.a7a=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9g=new B.bB(6e7)
D.ao7=x([],B.a8("z<eJ>"))
D.axi=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.axn=new B.at(C.ce,"\u062a\u0633\u0644\u064a\u0645")
D.axB=new B.at(C.eo,"\u062c\u0627\u0647\u0632")
D.axD=new B.at(C.jk,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axH=new B.at(C.i4,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c8I=0
$.c8H=null})()};
(a=>{a["qrFllYb8ZZorCQ22BkIsLUu10qc="]=a.current})($__dart_deferred_initializers__);