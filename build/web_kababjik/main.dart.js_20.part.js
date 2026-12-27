((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bID:function bID(){},bIF:function bIF(d,e){this.a=d
this.b=e},bIG:function bIG(d,e){this.a=d
this.b=e},bIE:function bIE(d,e){this.a=d
this.b=e},
coA(d){return new A.u3(d,!1,!1,null)},
coB(){return new A.u3("",!0,!1,null)},
coC(){return new A.u3("",!1,!0,null)},
cs0(){var x=$.c7K
return x==null?$.c7K=new A.bGE().$0():x},
u3:function u3(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ay5:function ay5(){var _=this
_.x=_.w=null
_.y=""
_.Q=_.z=null
_.as=0
_.d=$
_.c=_.a=null},
bGE:function bGE(){},
bGO:function bGO(d){this.a=d},
bGP:function bGP(d){this.a=d},
bGN:function bGN(d){this.a=d},
bGC:function bGC(d){this.a=d},
bGD:function bGD(){},
bGF:function bGF(){},
bGG:function bGG(d){this.a=d},
bGH:function bGH(){},
bGI:function bGI(){},
bGJ:function bGJ(){},
bGK:function bGK(){},
bGL:function bGL(){},
bGM:function bGM(){},
bUZ(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIE([],[]).Qn(t)
J.bUg(x,d,v,u,t)}catch(w){J.bUg(x,d,v,u,null)}else J.bUg(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bID.prototype={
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
if(d instanceof B.qN)throw B.e(B.f5("structured clone of RegExp"))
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
J.fI(d,new A.bIF(x,s))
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
s.b2Y(d,new A.bIG(x,s))
return x.a}throw B.e(B.f5("structured clone of other type"))},
aZk(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qn(w.i(d,x))
return u}}
A.bIE.prototype={
b2Y(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.u3.prototype={
U(){return new A.ay5()}}
A.ay5.prototype={
aq(){var x,w=this
w.aA()
x=window
x.toString
w.z=B.c7b(x,"melz-runner-back",new A.bGO(w),!1,y.z)
if(w.a.e)w.Q=B.pM(D.a8Z,new A.bGP(w))},
l(){var x=this.z
if(x!=null)x.aw(0)
x=this.Q
if(x!=null)x.aw(0)
x=window
x.toString
x.dispatchEvent(A.bUZ("melz-runner-stop")).toString
this.ao()},
aDl(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c7L
$.c7L=x+1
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
v.setAttribute("data-"+new B.x4(new B.x8(v)).nx("melzRunner"),d)
v.setAttribute("data-"+new B.x4(new B.x8(v)).nx("logo"),e)
x=C.b.aP(f,"|")
v.setAttribute("data-"+new B.x4(new B.x8(v)).nx("images"),x)
x=C.b.aP(g,"|")
v.setAttribute("data-"+new B.x4(new B.x8(v)).nx("banners"),x)
this.x=v
$.bTR()
$.xL().Hl(w,new A.bGC(v),!0)
this.w=w
A.cs0().cF(new A.bGD(),y.y)},
adY(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.awO,D.awS,D.awM],y.v)
if(e===C.cc)v.push(D.awt)
v.push(D.awy)
x=new B.G(v,new A.bGF(),y.A).aP(0,"|")
w=C.b.xx(v,new A.bGG(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.x4(new B.x8(t)).nx("steps"),x)
t.setAttribute("data-"+new B.x4(new B.x8(t)).nx("step"),v)
v=window
v.toString
v.dispatchEvent(A.bUZ("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.c05().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hF(),y.e)
w=l.aE($.qi().$1(n),y.Y)
v=l.aE($.c_M(),y.b)
if(!w.glB()&&!v.glB()){l=B.cT(w)
if(l==null)l=C.my
u=y.N
l=J.d8(l,new A.bGH(),u).ff(0,new A.bGI())
l=B.XB(l,8,l.$ti.h("x.E"))
l=B.hw(l,new A.bGJ(),B.j(l).h("x.E"),u)
t=B.P(l,B.j(l).h("x.E"))
l=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b7(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hC(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ans
l=J.d8(l,new A.bGK(),u).ff(0,new A.bGL())
l=B.XB(l,6,l.$ti.h("x.E"))
u=B.hw(l,new A.bGM(),B.j(l).h("x.E"),u)
p=B.P(u,B.j(u).h("x.E"))
o.aDl(s,q,t,p)}if(o.a.e)o.adY(D.anL[o.as],C.cc)
else if(k!=null)o.adY(k.y,k.CW)
l=o.w
return B.dk(n,D.a6W,l==null?D.a5E:B.c2P(n,C.Zh,l),n,!1,n)}}
var z=a.updateTypes([])
A.bIF.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:110}
A.bIG.prototype={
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
o=new B.a_S(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:241}
A.bGO.prototype={
$1(d){var x,w=this.a,v=w.c
if(v==null)return
v=B.da(v).c
v===$&&B.b()
v=v.mK()
x=w.c
if(v){x.toString
w=B.da(x).c
w===$&&B.b()
w.aD(null)}else{x.toString
w=w.a
if(w.e)w="/admin/settings"
else w=w.f?"/home":"/track/"+w.d
B.da(x).eW(0,w,null)}},
$S:187}
A.bGP.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bGN(x))
if(x.as>=3)d.aw(0)},
$S:44}
A.bGN.prototype={
$0(){return this.a.as++},
$S:0}
A.bGC.prototype={
$1(d){return this.a},
$S:1099}
A.bGD.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bUZ("melz-runner-mount"))
x.toString
return x},
$S:129}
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
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bGJ.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bGK.prototype={
$1(d){return d.b},
$S:1103}
A.bGL.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bGM.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:33};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bID,B.B)
w(B.kw,[A.bIF,A.bIG])
x(A.bIE,A.bID)
x(A.u3,B.vg)
x(A.ay5,B.t6)
w(B.kW,[A.bGE,A.bGN])
w(B.is,[A.bGO,A.bGP,A.bGC,A.bGD,A.bGF,A.bGG,A.bGH,A.bGI,A.bGJ,A.bGK,A.bGL,A.bGM])})()
B.nA(b.typeUniverse,JSON.parse('{"u3":{"K":[],"d":[]},"ay5":{"U":["u3"]}}'))
var y=(function rtii(){var x=B.a6
return{Y:x("bf<n<bR>>"),b:x("bf<n<eJ>>"),x:x("bf<be?>"),d:x("v0"),h:x("Id"),z:x("by"),L:x("mj"),I:x("IH"),s:x("Dn"),v:x("z<+(fR,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("G<+(fR,c),c>"),p:x("JF"),o:x("zn"),t:x("jV"),P:x("br"),e:x("fh"),R:x("c5C"),N:x("c"),E:x("a_S<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5I=new B.o_(null,null,null,null,null,C.m,null,null,null,null)
D.a5E=new B.i8(C.H,null,null,D.a5I,null)
D.a6W=new B.M(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a8Z=new B.bD(6e7)
D.ans=x([],B.a6("z<eJ>"))
D.anL=x([C.jh,C.i1,C.el,C.fp],B.a6("z<fR>"))
D.awt=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.awy=new B.at(C.cb,"\u062a\u0633\u0644\u064a\u0645")
D.awM=new B.at(C.el,"\u062c\u0627\u0647\u0632")
D.awO=new B.at(C.jh,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.awS=new B.at(C.i1,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c7L=0
$.c7K=null})()};
(a=>{a["5DQtzg5mluc08mmWGU8Pb83w/WI="]=a.current})($__dart_deferred_initializers__);