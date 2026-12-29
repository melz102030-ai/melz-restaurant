((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,C,A={bJk:function bJk(){},bJm:function bJm(d,e){this.a=d
this.b=e},bJn:function bJn(d,e){this.a=d
this.b=e},bJl:function bJl(d,e){this.a=d
this.b=e},
cpi(d){return new A.uc(d,!1,!1,null)},
cpj(){return new A.uc("",!0,!1,null)},
cpk(){return new A.uc("",!1,!0,null)},
csM(){var x=$.c8p
return x==null?$.c8p=new A.bHl().$0():x},
uc:function uc(d,e,f,g){var _=this
_.d=d
_.e=e
_.f=f
_.a=g},
ayc:function ayc(){var _=this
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
bVH(d){var x,w,v=!0,u=!0,t=null,s=document.createEvent("CustomEvent")
s.toString
x=y.h.a(s)
x._dartDetail=t
if(y.j.b(t)||y.f.b(t)||typeof t=="string"||typeof t=="number")try{t=new A.bJl([],[]).Qt(t)
J.bV0(x,d,v,u,t)}catch(w){J.bV0(x,d,v,u,null)}else J.bV0(x,d,v,u,null)
return x}},D,E
J=c[1]
B=c[0]
C=c[2]
A=a.updateHolder(c[6],A)
D=c[40]
E=c[13]
A.bJk.prototype={
Zo(d){var x,w=this.a,v=w.length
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
w=s.Zo(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
u={}
x.a=u
v[w]=u
J.fI(d,new A.bJm(x,s))
return x.a}if(y.j.b(d)){w=s.Zo(d)
u=s.b[w]
if(u!=null)return u
return s.aZy(d,w)}if(y.m.b(d)){x={}
w=s.Zo(d)
v=s.b
u=x.a=v[w]
if(u!=null)return u
t={}
t.toString
x.a=t
v[w]=t
s.b36(d,new A.bJn(x,s))
return x.a}throw B.e(B.f6("structured clone of other type"))},
aZy(d,e){var x,w=J.aa(d),v=w.gD(d),u=new Array(v)
u.toString
this.b[e]=u
for(x=0;x<v;++x)u[x]=this.Qt(w.i(d,x))
return u}}
A.bJl.prototype={
b36(d,e){var x,w,v,u
for(x=Object.keys(d),w=x.length,v=0;v<x.length;x.length===w||(0,B.J)(x),++v){u=x[v]
e.$2(u,d[u])}}}
A.uc.prototype={
U(){return new A.ayc()}}
A.ayc.prototype={
aq(){var x,w=this
w.az()
x=window
x.toString
w.z=B.c7R(x,"melz-runner-back",new A.bHv(w),!1,y.z)
if(w.a.e)w.Q=B.mG(D.a9d,new A.bHw(w))},
l(){var x=this.z
if(x!=null)x.av(0)
x=this.Q
if(x!=null)x.av(0)
x=window
x.toString
x.dispatchEvent(A.bVH("melz-runner-stop")).toString
this.am()},
aDy(d,e,f,g){var x,w,v
if(this.w!=null)return
x=$.c8q
$.c8q=x+1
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
v.setAttribute("data-"+new B.xe(new B.xi(v)).ny("melzRunner"),d)
v.setAttribute("data-"+new B.xe(new B.xi(v)).ny("logo"),e)
x=C.b.aQ(f,"|")
v.setAttribute("data-"+new B.xe(new B.xi(v)).ny("images"),x)
x=C.b.aQ(g,"|")
v.setAttribute("data-"+new B.xe(new B.xi(v)).ny("banners"),x)
this.x=v
$.bUA()
$.xV().Ho(w,new A.bHj(v),!0)
this.w=w
A.csM().cF(new A.bHk(),y.y)},
ae9(d,e){var x,w,v,u,t=this.x
if(t==null)return
if(d===C.bG){x="\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0637\u0644\u0628"
w=-1}else{v=B.a([D.axw,D.axA,D.axu],y.v)
if(e===C.c5)v.push(D.axb)
v.push(D.axg)
x=new B.H(v,new A.bHm(),y.A).aQ(0,"|")
w=C.b.xy(v,new A.bHn(d))}v=""+w
u=x+"#"+v
if(u===this.y)return
this.y=u
t.setAttribute("data-"+new B.xe(new B.xi(t)).ny("steps"),x)
t.setAttribute("data-"+new B.xe(new B.xi(t)).ny("step"),v)
v=window
v.toString
v.dispatchEvent(A.bVH("melz-runner-status")).toString},
A(d){var x,w,v,u,t,s,r,q,p,o=this,n=null,m="/upload/",l=o.a,k=l.e||l.f?n:B.cT(o.gcE().aE($.bV_().$1(o.a.d),y.x))
l=o.gcE()
x=l.aE($.hI(),y.e)
w=l.aE($.qn().$1(n),y.Y)
v=l.aE($.c0q(),y.b)
if(!w.glB()&&!v.glB()){l=B.cT(w)
if(l==null)l=C.mB
u=y.N
l=J.d7(l,new A.bHo(),u).fg(0,new A.bHp())
l=B.XK(l,8,l.$ti.h("x.E"))
l=B.hy(l,new A.bHq(),B.j(l).h("x.E"),u)
t=B.Q(l,B.j(l).h("x.E"))
l=B.br("\\s*\\(.*?\\)\\s*",!0,!1,!1)
s=C.c.b3(B.c1(x.a,l,""))
r=x.b
if(r==null)r=""
if(!C.c.bG(r,"https://"))q="icons/Icon-512.png"
else q=C.c.p(r,"res.cloudinary.com")&&C.c.p(r,m)?C.c.hD(r,m,"/upload/w_256,f_png/"):r
l=B.cT(v)
if(l==null)l=D.ao1
l=J.d7(l,new A.bHr(),u).fg(0,new A.bHs())
l=B.XK(l,6,l.$ti.h("x.E"))
u=B.hy(l,new A.bHt(),B.j(l).h("x.E"),u)
p=B.Q(u,B.j(u).h("x.E"))
o.aDy(s,q,t,p)}if(o.a.e)o.ae9(C.Ne[o.as],C.c5)
else if(k!=null)o.ae9(k.y,k.CW)
l=o.w
return B.dn(n,D.a78,l==null?D.a5L:B.c3u(n,C.Zr,l),n,!1,n)}}
var z=a.updateTypes([])
A.bJm.prototype={
$2(d,e){this.a.a[d]=this.b.Qt(e)},
$S:106}
A.bJn.prototype={
$2(d,e){this.a.a[d]=this.b.Qt(e)},
$S:1105}
A.bHl.prototype={
$0(){var x=0,w=B.t(y.P),v,u,t,s,r,q,p,o
var $async$$0=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:v=["games/runner/three.min.js","games/runner/runner.js"],u=v.length,t=y.E,s=0
case 2:if(!(s<u)){x=4
break}r=v[s]
q=document
p=q.createElement("script")
p.src=r
o=new B.a0_(p,"load",!1,t).gV(0)
q.head.appendChild(p).toString
x=5
return B.i(o,$async$$0)
case 5:case 3:++s
x=2
break
case 4:return B.q(null,w)}})
return B.r($async$$0,w)},
$S:275}
A.bHv.prototype={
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
$S:190}
A.bHw.prototype={
$1(d){var x=this.a
if(x.c==null)return
x.u(new A.bHu(x))
if(x.as>=3)d.av(0)},
$S:38}
A.bHu.prototype={
$0(){return this.a.as++},
$S:0}
A.bHj.prototype={
$1(d){return this.a},
$S:1106}
A.bHk.prototype={
$1(d){var x=window
x.toString
x=x.dispatchEvent(A.bVH("melz-runner-mount"))
x.toString
return x},
$S:122}
A.bHm.prototype={
$1(d){return d.b},
$S:1107}
A.bHn.prototype={
$1(d){return E.UJ(d.a)===E.UJ(this.a)},
$S:1108}
A.bHo.prototype={
$1(d){var x=d.r
return x==null?"":x},
$S:1109}
A.bHp.prototype={
$1(d){return C.c.bG(d,"https://")},
$S:9}
A.bHq.prototype={
$1(d){var x="/upload/"
return C.c.p(d,"res.cloudinary.com")&&C.c.p(d,x)?C.c.hD(d,x,"/upload/w_256,h_256,c_pad,b_transparent,f_png/"):d},
$S:33}
A.bHr.prototype={
$1(d){return d.b},
$S:1110}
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
x(A.uc,B.vn)
x(A.ayc,B.td)
w(B.kZ,[A.bHl,A.bHu])
w(B.iS,[A.bHv,A.bHw,A.bHj,A.bHk,A.bHm,A.bHn,A.bHo,A.bHp,A.bHq,A.bHr,A.bHs,A.bHt])})()
B.nD(b.typeUniverse,JSON.parse('{"uc":{"M":[],"d":[]},"ayc":{"U":["uc"]}}'))
var y=(function rtii(){var x=B.a8
return{Y:x("bc<n<bR>>"),b:x("bc<n<eJ>>"),x:x("bc<bd?>"),d:x("v8"),h:x("Ik"),z:x("bx"),L:x("ml"),I:x("IO"),s:x("Dx"),v:x("z<+(h3,c)>"),m:x("ax"),j:x("n<@>"),f:x("a2<@,@>"),A:x("H<+(h3,c),c>"),p:x("JL"),o:x("zy"),t:x("jX"),P:x("bs"),e:x("fi"),R:x("c6g"),N:x("c"),E:x("a0_<bx>"),y:x("A")}})();(function constants(){var x=a.makeConstList
D.a5P=new B.o2(null,null,null,null,null,C.m,null,null,null,null)
D.a5L=new B.i8(C.H,null,null,D.a5P,null)
D.a78=new B.G(1,0.10196078431372549,0.06274509803921569,0.18823529411764706,C.n)
D.a9d=new B.bC(6e7)
D.ao1=x([],B.a8("z<eJ>"))
D.axb=new B.at(C.fp,"\u062a\u0648\u0635\u064a\u0644")
D.axg=new B.at(C.cd,"\u062a\u0633\u0644\u064a\u0645")
D.axu=new B.at(C.eo,"\u062c\u0627\u0647\u0632")
D.axw=new B.at(C.jk,"\u0627\u0646\u062a\u0638\u0627\u0631")
D.axA=new B.at(C.i5,"\u062a\u062d\u0636\u064a\u0631")})();(function staticFields(){$.c8q=0
$.c8p=null})()};
(a=>{a["Ygc50ZdJEFBIGNMyZ/nraAzwkxc="]=a.current})($__dart_deferred_initializers__);