((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bKm:function bKm(){},bKo:function bKo(d,e){this.a=d
this.b=e},bKp:function bKp(d,e){this.a=d
this.b=e},bKn:function bKn(d,e){this.a=d
this.b=e},
cqB(d){return new A.uh(d,!1,!1,null)},
cqC(){return new A.uh("",!0,!1,null)},
cqD(){return new A.uh("",!1,!0,null)},
cu4(){var x=$.c9F
return x==null?$.c9F=new A.bIg().$0():x},
uh:function uh(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayz:function ayz(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bIg:function bIg(){},
bIq:function bIq(d){this.a=d},
bIr:function bIr(d){this.a=d},
bIp:function bIp(d){this.a=d},
bIe:function bIe(d){this.a=d},
bIf:function bIf(){},
bIh:function bIh(){},
bIi:function bIi(d){this.a=d},
bIj:function bIj(){},
bIk:function bIk(){},
bIl:function bIl(){},
bIm:function bIm(){},
bIn:function bIn(){},
bIo:function bIo(){},
bWP(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bKn([],[]).Qy(t)
J.bW8(x,d,v,u,t)}catch(w){J.bW8(x,d,v,u,null)}else J.bW8(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bKm.prototype={
Zs(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qy(d){var x,w,v,u,t,s=this
if(d==null)return d
if(B.oM(d))return d
if(typeof d=="number")return d
if(typeof d=="string")return d
if(d instanceof B.bj)return new Date(d.a)
if(d instanceof B.qW)throw B.e(B.f7("structured clone of RegExp"))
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
J.fK(d,new A.bKo(x,s))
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
s.b3i(d,new A.bKp(x,s))
return x.a}throw B.e(B.f7("structured clone of other type"))},
aZK(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qy(w.i(d,x))
return u}}
A.bKn.prototype={
b3i(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.I)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.uh.prototype={
S(){return new A.ayz()}}
A.ayz.prototype={
ap(){var x,w=this
w.aw()
x=window
x.toString
w.z=B.c96(x,"melz-runner-back",new A.bIq(w),!1,y.z)
if(w.a.e)w.Q=B.m2(D.a9q,new A.bIr(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bWP("melz-runner-stop")).toString
this.ai()},
aDI(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c9G
$.c9G=x+1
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
v.setAttribute("data-"+new B.xl(new B.xp(v)).ny("melzRunner"),d)
v.setAttribute("data-"+new B.xl(new B.xp(v)).ny("logo"),e)
x=C.b.aO(f,"|")
v.setAttribute("data-"+new B.xl(new B.xp(v)).ny("images"),x)
x=C.b.aO(g,"|")
v.setAttribute("data-"+new B.xl(new B.xp(v)).ny("banners"),x)
this.x=v
$.bVI()
$.y1().Hu(w,new A.bIe(v),!0)
this.w=w
A.cu4().cF(new A.bIf(),y.y)},
aef(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axT,D.axX,D.axR],y.v)
if(e===C.c6)v.push(D.axy)
v.push(D.axD)
x=new B.H(v,new A.bIh(),y.A).aO(0,"|")
w=C.b.xB(v,new A.bIi(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xl(new B.xp(t)).ny("steps"),x)
t.setAttribute("data-"+new B.xl(new B.xp(t)).ny("step"),v)
v=window
v.toString
v.dispatchEvent(A.bWP("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cU(o.gcE().aE($.bW7().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hJ(),y.e)
w=l.aE($.qr().$1(n),y.Y)
v=l.aE($.c1B(),y.b)
if(!w.glB()&&!v.glB()){l=B.cU(w)
if(l==null)l=C.mF
u=y.N
l=J.cS(l,new A.bIj(),u).fi(0,new A.bIk())
l=B.XY(l,8,l.$ti.h("x.E"))
l=B.hA(l,new A.bIl(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b3(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.h7(r,m,"/upload/w_256,f_png/"):r
l=B.cU(v)
if(l==null)l=D.aok
l=J.cS(l,new A.bIm(),u).fi(0,new A.bIn())
l=B.XY(l,6,l.$ti.h("x.E"))
u=B.hA(l,new A.bIo(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDI(s,q,t,p)}if(o.a.e)o.aef(C.Nk[o.as],C.c6)
else if(k!=null)o.aef(k.y,k.CW)
l=o.w
return B.di(n,D.a7k,l==null?D.a5X:B.c4J(n,C.Zw,l),n,!1,n)}}
var z=a.updateTypes([])
A.bKo.prototype={
$2(d,e){this.a.a[d]=this.b.Qy(e)},
$S:113}
A.bKp.prototype={
$2(d,e){this.a.a[d]=this.b.Qy(e)},
$S:1110}
A.bIg.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a0d(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:308}
A.bIq.prototype={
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
B.db(x).eY(0,w,null)}},
$S:186}
A.bIr.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bIp(x))
if(x.as>=3)d.av(0)},
$S:36}
A.bIp.prototype={
$0(){return this.a.as++},
$S:0}
A.bIe.prototype={
$1(d){return this.a},
$S:1111}
A.bIf.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bWP("melz-runner-mount"))
x.toString
return x},
$S:141}
A.bIh.prototype={
$1(d){return d.b},
$S:1112}
A.bIi.prototype={
$1(d){return E.UX(d.a)===E.UX(this.a)},
$S:1113}
A.bIj.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1114}
A.bIk.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bIl.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.h7(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bIm.prototype={
$1(d){return d.b},
$S:1115}
A.bIn.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bIo.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.h7(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bKm,B.B)
w(B.l_,[A.bKo,A.bKp])
x(A.bKn,A.bKm)
x(A.uh,B.vs)
x(A.ayz,B.ti)
w(B.kZ,[A.bIg,A.bIp])
w(B.iU,[A.bIq,A.bIr,A.bIe,A.bIf,A.bIh,A.bIi,A.bIj,A.bIk,A.bIl,A.bIm,A.bIn,A.bIo])})()
B.nF(b.typeUniverse,JSON.parse('{"uh":{"K":[],"d":[]},"ayz":{"U":["uh"]}}'))
var y=(function rtii(){var x=B.a9
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<be?>"),d:x("ve"),h:x("Ir"),z:x("bx"),L:x("mo"),I:x("IV"),s:x("DE"),v:x("A<+(h4,c)>"),m:x("ay"),j:x("n<@>"),f:x("a1<@,@>"),A:x("H<+(h4,c),c>"),p:x("JS"),o:x("zF"),t:x("jY"),P:x("bt"),e:x("fi"),R:x("c7w"),N:x("c"),E:x("a0d<bx>"),y:x("z")}})();(function constants(){var x=a.makeConstList
D.a60=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5X=new B.ia(C.H,null,null,D.a60,null)
D.a7k=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9q=new B.bB(6e7)
D.aok=x([],B.a9("A<eJ>"))
D.axy=new B.at(C.fr,"\u062a\u0648\u0635\u064a\u0644")
D.axD=new B.at(C.cg,"\u062a\u0633\u0644\u064a\u0645")
D.axR=new B.at(C.eq,"\u062c\u0627\u0647\u0632")
D.axT=new B.at(C.jn,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axX=new B.at(C.i7,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c9G=0
$.c9F=null})()};
(a=>{a["GPurNuX4ogmrds7QASJa/iQeQUc="]=a.current})($__dart_deferred_initializers__);