((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bID:function bID(){},bIF:function bIF(d,e){this.a=d
this.b=e},bIG:function bIG(d,e){this.a=d
this.b=e},bIE:function bIE(d,e){this.a=d
this.b=e},
coy(d){return new A.ws(d,!1,null)},
coz(){return new A.ws("",!0,null)},
crY(){var x=$.c7H
return x==null?$.c7H=new A.bGE().$0():x},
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
bUX(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bIE([],[]).Qn(t)
J.bUe(x,d,v,u,t)}catch(w){J.bUe(x,d,v,u,null)}else J.bUe(x,d,v,u,null)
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
A.ws.prototype={
U(){return new A.ay5()}}
A.ay5.prototype={
aq(){var x,w=this
w.aA()
x=window
x.toString
w.z=B.c78(x,"melz-runner-back",new A.bGO(w),!1,y.z)
if(w.a.e)w.Q=B.pM(D.a8Z,new A.bGP(w))},
l(){var x=this.z
if(x!=null)x.aw(0)
x=this.Q
if(x!=null)x.aw(0)
x=window
x.toString
x.dispatchEvent(A.bUX("melz-runner-stop")).toString
this.ao()},
aDl(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c7I
$.c7I=x+1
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
$.bTP()
$.xL().Hl(w,new A.bGC(v),!0)
this.w=w
A.crY().cF(new A.bGD(),y.y)},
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
v.dispatchEvent(A.bUX("melz-runner-status")).toString},
v(d){var x,w,v,u,t,s,r=this,q=null,p="/upload/",o=r.a.e?q:B.cT(r.gcE().aE($.c02().$1(r.a.d),y.x)),n=r.gcE(),m=n.aE($.hF(),y.e),l=n.aE($.qi().$1(q),y.Y),k=n.aE($.c_J(),y.b)
if(!l.glB()&&!k.glB()){n=B.cT(l)
if(n==null)n=C.my
x=y.N
n=J.d8(n,new A.bGH(),x).ff(0,new A.bGI())
n=B.XB(n,8,n.$ti.h("x.E"))
n=B.hw(n,new A.bGJ(),B.j(n).h("x.E"),x)
w=B.P(n,B.j(n).h("x.E"))
n=B.bs("\\s*\\(.*?\\)\\s*",!0,!1,!1)
v=C.c.b7(B.c1(m.a,n,""))
u=m.b
if(u==null)u=""
if(!C.c.bG(u,"https://"))t="icons/Icon-512.png"
else t=C.c.p(u,"res.cloudinary.com")&&C.c.p(u,p)?C.c.hC(u,p,"/upload/w_256,f_png/"):u
n=B.cT(k)
if(n==null)n=D.ans
n=J.d8(n,new A.bGK(),x).ff(0,new A.bGL())
n=B.XB(n,6,n.$ti.h("x.E"))
x=B.hw(n,new A.bGM(),B.j(n).h("x.E"),x)
s=B.P(x,B.j(x).h("x.E"))
r.aDl(v,t,w,s)}if(r.a.e)r.adY(D.anL[r.as],C.cc)
else if(o!=null)r.adY(o.y,o.CW)
n=r.w
return B.dk(q,D.a6W,n==null?D.a5E:B.c2M(q,C.Zh,n),q,!1,q)}}
var z=a.updateTypes([])
A.bIF.prototype={
$2(d,e){this.a.a[d]=this.b.Qn(e)},
$S:108}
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
w=w.e?"/admin/settings":"/track/"+w.d
B.da(x).eW(0,w,null)}},
$S:200}
A.bGP.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bGN(x))
if(x.as>=3)d.aw(0)},
$S:42}
A.bGN.prototype={
$0(){return this.a.as++},
$S:0}
A.bGC.prototype={
$1(d){return this.a},
$S:1099}
A.bGD.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bUX("melz-runner-mount"))
x.toString
return x},
$S:142}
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
$S:32}
A.bGK.prototype={
$1(d){return d.b},
$S:1103}
A.bGL.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bGM.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hC(d,x,"/upload/w_768,c_limit,f_jpg,q_80/"):d},
$S:32};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.bID,B.B)
w(B.kw,[A.bIF,A.bIG])
x(A.bIE,A.bID)
x(A.ws,B.vf)
x(A.ay5,B.t6)
w(B.kW,[A.bGE,A.bGN])
w(B.is,[A.bGO,A.bGP,A.bGC,A.bGD,A.bGF,A.bGG,A.bGH,A.bGI,A.bGJ,A.bGK,A.bGL,A.bGM])})()
B.nA(b.typeUniverse,JSON.parse('{"ws":{"K":[],"d":[]},"ay5":{"U":["ws"]}}'))
var y=(function rtii(){var x=B.a6
return{Y:x("bf<n<bR>>"),b:x("bf<n<eJ>>"),x:x("bf<be?>"),d:x("v_"),h:x("Id"),z:x("by"),L:x("mj"),I:x("IH"),s:x("Dn"),v:x("z<+(fR,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("G<+(fR,c),c>"),p:x("JF"),o:x("zn"),t:x("jV"),P:x("br"),e:x("fh"),R:x("c5z"),N:x("c"),E:x("a_S<by>"),y:x("A")}})();(function constants(){var x=a.makeConstList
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
D.awS=new B.at(C.i1,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c7I=0
$.c7H=null})()};
(a=>{a["tTUejGafNQ8I5dwR7iFJ5woabIs="]=a.current})($__dart_deferred_initializers__);