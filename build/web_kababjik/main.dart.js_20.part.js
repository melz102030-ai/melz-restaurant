((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bJk:function bJk(){},bJm:function bJm(d,e){this.a=d
this.b=e},bJn:function bJn(d,e){this.a=d
this.b=e},bJl:function bJl(d,e){this.a=d
this.b=e},
cpl(d){return new A.uc(d,!1,!1,null)},
cpm(){return new A.uc("",!0,!1,null)},
cpn(){return new A.uc("",!1,!0,null)},
csO(){var x=$.c8s
return x==null?$.c8s=new A.bHl().$0():x},
uc:function uc(d,e,f,g){var _=this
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
bHl:function bHl(){},
bHv:function bHv(d){this.a=d},
bHw:function bHw(d){this.a=d},
bHu:function bHu(d){this.a=d},
bHj:function bHj(d){this.a=d},
bHk:function bHk(){},
bHm:function bHm(){},
bHn:function bHn(d){this.a=d},
bHo:function bHo(){},
bHp:function bHp(){},
bHq:function bHq(){},
bHr:function bHr(){},
bHs:function bHs(){},
bHt:function bHt(){},
bVL(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bJl([],[]).Qt(t)
J.bV2(x,d,v,u,t)}catch(w){J.bV2(x,d,v,u,null)}else J.bV2(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bJk.prototype={
Zp(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qt(d){var x,w,v,u,t,s=this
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
w=s.Zp(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fJ(d,new A.bJm(x,s))
return x.a}if(y.j.b(d)){w=s.Zp(d)
u=s.b[w]
if(u!=null)return u
return s.aZA(d,w)}if(y.m.b(d)){x={}
w=s.Zp(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b3e(d,new A.bJn(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZA(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qt(w.i(d,x))
return u}}
A.bJl.prototype={
b3e(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.uc.prototype={
U(){return new A.ayb()}}
A.ayb.prototype={
aq(){var x,w=this
w.az()
x=window
x.toString
w.z=B.c7U(x,"melz-runner-back",new A.bHv(w),!1,y.z)
if(w.a.e)w.Q=B.mF(D.a9f,new A.bHw(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVL("melz-runner-stop")).toString
this.am()},
aDA(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c8t
$.c8t=x+1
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
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("images"),x)
x=C.b.aQ(g,"|")
v.setAttribute("data-"+new B.xf(new B.xj(v)).ny("banners"),x)
this.x=v
$.bUC()
$.xW().Ho(w,new A.bHj(v),!0)
this.w=w
A.csO().cF(new A.bHk(),y.y)},
aea(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axA,D.axE,D.axy],y.v)
if(e===C.c5)v.push(D.axf)
v.push(D.axk)
x=new B.H(v,new A.bHm(),y.A).aQ(0,"|")
w=C.b.xy(v,new A.bHn(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xf(new B.xj(t)).ny("steps"),x)
t.setAttribute("data-"+new B.xf(new B.xj(t)).ny("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVL("melz-runner-status")).toString},
A(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bV1().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hQ(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c0v(),y.b)
if(!w.glC()&&!v.glC()){l=B.cT(w)
if(l==null)l=C.mA
u=y.N
l=J.d8(l,new A.bHo(),u).fg(0,new A.bHp())
l=B.XI(l,8,l.$ti.h("x.E"))
l=B.hy(l,new A.bHq(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b3(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hD(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ao5
l=J.d8(l,new A.bHr(),u).fg(0,new A.bHs())
l=B.XI(l,6,l.$ti.h("x.E"))
u=B.hy(l,new A.bHt(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDA(s,q,t,p)}if(o.a.e)o.aea(C.Ne[o.as],C.c5)
else if(k!=null)o.aea(k.y,k.CW)
l=o.w
return B.dn(n,D.a7a,l==null?D.a5N:B.c3x(n,C.Zr,l),n,!1,n)}}
var z=a.updateTypes([])
A.bJm.prototype={
$2(d,e){this.a.a[d]=this.b.Qt(e)},
$S:108}
A.bJn.prototype={
$2(d,e){this.a.a[d]=this.b.Qt(e)},
$S:1106}
A.bHl.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a_Y(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:361}
A.bHv.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.da(v).c
v===$&&B.b()
v=v.mL()
x=w.c
if(v){x.toString
w=B.da(x).c
w===$&&B.b()
w.aC(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.da(x).eX(0,w,null)}},
$S:203}
A.bHw.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bHu(x))
if(x.as>=3)d.av(0)},
$S:40}
A.bHu.prototype={
$0(){return this.a.as++},
$S:0}
A.bHj.prototype={
$1(d){return this.a},
$S:1107}
A.bHk.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVL("melz-runner-mount"))
x.toString
return x},
$S:142}
A.bHm.prototype={
$1(d){return d.b},
$S:1108}
A.bHn.prototype={
$1(d){return E.UH(d.a)===E.UH(this.a)},
$S:1109}
A.bHo.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1110}
A.bHp.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bHq.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hD(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bHr.prototype={
$1(d){return d.b},
$S:1111}
A.bHs.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bHt.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hD(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bJk,B.B)
w(B.l_,[A.bJm,A.bJn])
x(A.bJl,A.bJk)
x(A.uc,B.vp)
x(A.ayb,B.te)
w(B.kZ,[A.bHl,A.bHu])
w(B.iT,[A.bHv,A.bHw,A.bHj,A.bHk,A.bHm,A.bHn,A.bHo,A.bHp,A.bHq,A.bHr,A.bHs,A.bHt])})()
B.nD(b.typeUniverse,JSON.parse('{"uc":{"M":[],"d":[]},"ayb":{"U":["uc"]}}'))
var y=(function rtii(){var x=B.a7
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<be?>"),d:x("va"),h:x("Im"),z:x("by"),L:x("ml"),I:x("IP"),s:x("Dy"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JM"),o:x("zA"),t:x("jY"),P:x("bt"),e:x("fj"),R:x("c6j"),N:x("c"),E:x("a_Y<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5R=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5N=new B.i8(C.H,null,null,D.a5R,null)
D.a7a=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9f=new B.bD(6e7)
D.ao5=x([],B.a7("z<eJ>"))
D.axf=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.axk=new B.at(C.cc,"\u062a\u0633\u0644\u064a\u0645")
D.axy=new B.at(C.en,"\u062c\u0627\u0647\u0632")
D.axA=new B.at(C.jk,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axE=new B.at(C.i5,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c8t=0
$.c8s=null})()};
(a=>{a["HLoL18nAwDHZtAyM97+zaMQKZ04="]=a.current})($__dart_deferred_initializers__);