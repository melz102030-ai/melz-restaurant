((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bIA:function bIA(){},bIC:function bIC(d,e){this.a=d
this.b=e},bID:function bID(d,e){this.a=d
this.b=e},bIB:function bIB(d,e){this.a=d
this.b=e},
cos(d){return new A.wp(d,!1,null)},
cot(){return new A.wp("",!0,null)},
crT(){var x=$.c7A
return x==null?$.c7A=new A.bGE().$0():x},
wp:function wp(d,e,f){this.d=d
this.e=e
this.a=f},
ay6:function ay6(){var _=this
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
bUQ(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIB([],[]).Qn(t)
J.bU9(x,d,v,u,t)}catch(w){J.bU9(x,d,v,u,null)}else J.bU9(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bIA.prototype={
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
if(d instanceof B.qN)throw B.e(B.f4("structured clone of RegExp"))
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
J.fH(d,new A.bIC(x,s))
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
s.b2Q(d,new A.bID(x,s))
return x.a}throw B.e(B.f4("structured clone of other type"))},
aZi(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIB.prototype={
b2Q(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.wp.prototype={
U(){return new A.ay6()}}
A.ay6.prototype={
aq(){var x,w=this
w.aA()
x=window
x.toString
w.z=B.c71(x,"melz-runner-back",new A.bGL(w),!1,y.z)
if(w.a.e)w.Q=B.pM(D.a8X,new A.bGM(w))},
l(){var x=this.z
if(x!=null)x.aw(0)
x=this.Q
if(x!=null)x.aw(0)
x=window
x.toString
x.dispatchEvent(A.bUQ("melz-runner-stop")).toString
this.ao()},
aDj(d,e,f){var x,w,v
if(this.w!=null)return
x=$.c7B
$.c7B=x+1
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
$.bTK()
$.xI().Hl(w,new A.bGC(v),!0)
this.w=w
A.crT().cF(new A.bGD(),y.y)},
adX(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.awJ,D.awN,D.awH],y.v)
if(e===C.cd)v.push(D.awo)
v.push(D.awt)
x=new B.G(v,new A.bGF(),y.A).aQ(0,"|")
w=C.b.xx(v,new A.bGG(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.AK(new B.AN(t)).ow("steps"),x)
t.setAttribute("data-"+new B.AK(new B.AN(t)).ow("step"),v)
v=window
v.toString
v.dispatchEvent(A.bUQ("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s=this,r=null,q="/upload/",p=s.a.e?r:B.cV(s.gcE().aE($.c_U().$1(s.a.d),y.x)),o=s.gcE(),n=o.aE($.hE(),y.e),m=o.aE($.qi().$1(r),y.Y)
if(!m.gmk()){o=B.cV(m)
if(o==null)o=C.mz
x=y.N
o=J.da(o,new A.bGH(),x).fm(0,new A.bGI())
o=B.ali(o,8,o.$ti.h("x.E"))
x=B.hN(o,new A.bGJ(),B.j(o).h("x.E"),x)
w=B.Q(x,B.j(x).h("x.E"))
o=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
v=C.c.b7(B.c1(n.a,o,""))
u=n.b
if(u==null)u=""
if(!C.c.bG(u,"https://"))t="icons/Icon-512.png"
else t=C.c.p(u,"res.cloudinary.com")&&C.c.p(u,q)?C.c.hO(u,q,"/upload/w_256,f_png/"):u
s.aDj(v,t,w)}if(s.a.e)s.adX(D.anH[s.as],C.cd)
else if(p!=null)s.adX(p.y,p.CW)
o=s.w
return B.dk(r,D.a6U,o==null?D.a5C:B.c2F(r,C.Zh,o),r,!1,r)}}
var z=a.updateTypes([])
A.bIC.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:107}
A.bID.prototype={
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
$S:363}
A.bGL.prototype={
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
w=w.a
w=w.e?"/admin/settings":"/track/"+w.d
B.d8(x).eW(0,w,null)}},
$S:213}
A.bGM.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bGK(x))
if(x.as>=3)d.aw(0)},
$S:44}
A.bGK.prototype={
$0(){return this.a.as++},
$S:0}
A.bGC.prototype={
$1(d){return this.a},
$S:1098}
A.bGD.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bUQ("melz-runner-mount"))
x.toString
return x},
$S:143}
A.bGF.prototype={
$1(d){return d.b},
$S:1099}
A.bGG.prototype={
$1(d){return E.UC(d.a)===E.UC(this.a)},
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
x(A.bIA,B.B)
w(B.kv,[A.bIC,A.bID])
x(A.bIB,A.bIA)
x(A.wp,B.vd)
x(A.ay6,B.t6)
w(B.kW,[A.bGE,A.bGK])
w(B.is,[A.bGL,A.bGM,A.bGC,A.bGD,A.bGF,A.bGG,A.bGH,A.bGI,A.bGJ])})()
B.nA(b.typeUniverse,JSON.parse('{"wp":{"K":[],"d":[]},"ay6":{"U":["wp"]}}'))
var y=(function rtii(){var x=B.a7
return{Y:x("bg<n<bR>>"),x:x("bg<bd?>"),d:x("uY"),h:x("Ib"),z:x("bx"),L:x("mj"),I:x("IG"),s:x("Dm"),v:x("A<+(fQ,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("G<+(fQ,c),c>"),p:x("JE"),o:x("zj"),t:x("jU"),P:x("bq"),e:x("ff"),R:x("c5s"),N:x("c"),E:x("a_T<bx>"),y:x("z")}})();(function constants(){var x=a.makeConstList
D.a5G=new B.o_(null,null,null,null,null,C.m,null,null,null,null)
D.a5C=new B.i0(C.H,null,null,D.a5G,null)
D.a6U=new B.N(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a8X=new B.bC(6e7)
D.anH=x([C.jh,C.i1,C.em,C.fp],B.a7("A<fQ>"))
D.awo=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.awt=new B.at(C.cc,"\u062a\u0633\u0644\u064a\u0645")
D.awH=new B.at(C.em,"\u062c\u0627\u0647\u0632")
D.awJ=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.awN=new B.at(C.i1,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c7B=0
$.c7A=null})()};
(a=>{a["7aRQCztv8OpugwvjPcigDRS9yy4="]=a.current})($__dart_deferred_initializers__);