((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bJ0:function bJ0(){},bJ2:function bJ2(d,e){this.a=d
this.b=e},bJ3:function bJ3(d,e){this.a=d
this.b=e},bJ1:function bJ1(d,e){this.a=d
this.b=e},
cp4(d){return new A.ua(d,!1,!1,null)},
cp5(){return new A.ua("",!0,!1,null)},
cp6(){return new A.ua("",!1,!0,null)},
csx(){var x=$.c8b
return x==null?$.c8b=new A.bH1().$0():x},
ua:function ua(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayd:function ayd(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bH1:function bH1(){},
bHb:function bHb(d){this.a=d},
bHc:function bHc(d){this.a=d},
bHa:function bHa(d){this.a=d},
bH_:function bH_(d){this.a=d},
bH0:function bH0(){},
bH2:function bH2(){},
bH3:function bH3(d){this.a=d},
bH4:function bH4(){},
bH5:function bH5(){},
bH6:function bH6(){},
bH7:function bH7(){},
bH8:function bH8(){},
bH9:function bH9(){},
bVr(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bJ1([],[]).Qn(t)
J.bUJ(x,d,v,u,t)}catch(w){J.bUJ(x,d,v,u,null)}else J.bUJ(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bJ0.prototype={
Zk(d){var x,w=this.a,v=w.length
for(x=0;x<v;++x)if(w[x]===d)return x
w.push(d)
this.b.push(null)
return v},
Qn(d){var x,w,v,u,t,s=this
if(d==null)return d
if(B.oM(d))return d
if(typeof d=="number")return d
if(typeof d=="string")return d
if(d instanceof B.bi)return new Date(d.a)
if(d instanceof B.qS)throw B.e(B.f6("structured clone of RegExp"))
if(y.L.b(d))return d
if(y.d.b(d))return d
if(y.I.b(d))return d
if(y.s.b(d))return d
if(y.o.b(d)||y.t.b(d)||y.p.b(d)||y.R.b(d))return d
if(y.f.b(d)){x={}
w=s.Zk(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fJ(d,new A.bJ2(x,s))
return x.a}if(y.j.b(d)){w=s.Zk(d)
u=s.b[w]
if(u!=null)return u
return s.aZo(d,w)}if(y.m.b(d)){x={}
w=s.Zk(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b30(d,new A.bJ3(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZo(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bJ1.prototype={
b30(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.ua.prototype={
U(){return new A.ayd()}}
A.ayd.prototype={
aq(){var x,w=this
w.az()
x=window
x.toString
w.z=B.c7D(x,"melz-runner-back",new A.bHb(w),!1,y.z)
if(w.a.e)w.Q=B.nu(D.a9g,new A.bHc(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVr("melz-runner-stop")).toString
this.an()},
aDp(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c8c
$.c8c=x+1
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
$.bUi()
$.xT().Hl(w,new A.bH_(v),!0)
this.w=w
A.csx().cF(new A.bH0(),y.y)},
ae_(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axB,D.axF,D.axz],y.v)
if(e===C.c5)v.push(D.axg)
v.push(D.axl)
x=new B.H(v,new A.bH2(),y.A).aQ(0,"|")
w=C.b.xz(v,new A.bH3(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xb(new B.xf(t)).nx("steps"),x)
t.setAttribute("data-"+new B.xb(new B.xf(t)).nx("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVr("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bUI().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hP(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c0c(),y.b)
if(!w.glB()&&!v.glB()){l=B.cT(w)
if(l==null)l=C.mz
u=y.N
l=J.d8(l,new A.bH4(),u).fg(0,new A.bH5())
l=B.XH(l,8,l.$ti.h("x.E"))
l=B.hx(l,new A.bH6(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b7(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hC(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ao6
l=J.d8(l,new A.bH7(),u).fg(0,new A.bH8())
l=B.XH(l,6,l.$ti.h("x.E"))
u=B.hx(l,new A.bH9(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDp(s,q,t,p)}if(o.a.e)o.ae_(C.Nc[o.as],C.c5)
else if(k!=null)o.ae_(k.y,k.CW)
l=o.w
return B.dm(n,D.a7a,l==null?D.a5N:B.c3e(n,C.Zq,l),n,!1,n)}}
var z=a.updateTypes([])
A.bJ2.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:117}
A.bJ3.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:1102}
A.bH1.prototype={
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
$S:247}
A.bHb.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.db(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.db(x).c
w===$&&B.b()
w.aD(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.db(x).eX(0,w,null)}},
$S:226}
A.bHc.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bHa(x))
if(x.as>=3)d.av(0)},
$S:45}
A.bHa.prototype={
$0(){return this.a.as++},
$S:0}
A.bH_.prototype={
$1(d){return this.a},
$S:1103}
A.bH0.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVr("melz-runner-mount"))
x.toString
return x},
$S:148}
A.bH2.prototype={
$1(d){return d.b},
$S:1104}
A.bH3.prototype={
$1(d){return E.UG(d.a)===E.UG(this.a)},
$S:1105}
A.bH4.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1106}
A.bH5.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH6.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:34}
A.bH7.prototype={
$1(d){return d.b},
$S:1107}
A.bH8.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bH9.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:34};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bJ0,B.B)
w(B.kZ,[A.bJ2,A.bJ3])
x(A.bJ1,A.bJ0)
x(A.ua,B.vn)
x(A.ayd,B.td)
w(B.kY,[A.bH1,A.bHa])
w(B.iS,[A.bHb,A.bHc,A.bH_,A.bH0,A.bH2,A.bH3,A.bH4,A.bH5,A.bH6,A.bH7,A.bH8,A.bH9])})()
B.nE(b.typeUniverse,JSON.parse('{"ua":{"M":[],"d":[]},"ayd":{"U":["ua"]}}'))
var y=(function rtii(){var x=B.a7
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<be?>"),d:x("v8"),h:x("Il"),z:x("by"),L:x("mm"),I:x("IO"),s:x("Dw"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JL"),o:x("zw"),t:x("jY"),P:x("bt"),e:x("fj"),R:x("c62"),N:x("c"),E:x("a_Z<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5R=new B.o3(null,null,null,null,null,C.m,null,null,null,null)
D.a5N=new B.i9(C.G,null,null,D.a5R,null)
D.a7a=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9g=new B.bB(6e7)
D.ao6=x([],B.a7("z<eJ>"))
D.axg=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.axl=new B.at(C.cc,"\u062a\u0633\u0644\u064a\u0645")
D.axz=new B.at(C.em,"\u062c\u0627\u0647\u0632")
D.axB=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axF=new B.at(C.i3,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c8c=0
$.c8b=null})()};
(a=>{a["zbOQHeRCRASul6vXVI9h3LqbsMI="]=a.current})($__dart_deferred_initializers__);