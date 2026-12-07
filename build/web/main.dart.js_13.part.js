((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b6Z(d,e,f){return new A.Wa(d,e,null,f.h("Wa<0>"))},
tE:function tE(){},
a1U:function a1U(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bDl:function bDl(d){this.a=d},
bDk:function bDk(d,e){this.a=d
this.b=e},
bDn:function bDn(d){this.a=d},
bDi:function bDi(d,e,f){this.a=d
this.b=e
this.c=f},
bDm:function bDm(d){this.a=d},
bDj:function bDj(d){this.a=d},
Wa:function Wa(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bQK(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a8(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.mR:C.hI
t=p.i(d,r) instanceof B.hT?B.nJ(y.F.a(p.i(d,r)).glN()):new B.cD(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hT?B.nJ(y.F.a(p.i(d,q)).glN()):new B.cD(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dD(e,o,x,w,v,u,t,s,J.dm(p,new A.b7G(),y.v).cM(0))},
ajd:function ajd(d,e){this.a=d
this.b=e},
ajb:function ajb(d,e){this.a=d
this.b=e},
pg:function pg(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dD:function dD(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b7G:function b7G(){},
b7H:function b7H(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[32]
A.tE.prototype={
Z(){return new A.a1U(this.$ti.h("a1U<tE.T,tE.S>"))}}
A.a1U.prototype={
au(){var x,w=this
w.aH()
x=w.a
x.toString
x=B.bV6(x.$ti.c)
w.e=x
w.BN()},
aQ(d){var x,w=this
w.bs(d)
if(d.c!==w.a.c){if(w.d!=null){w.a2Y()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.ft(D.xo,x.b,x.c,x.d,x.$ti)}w.BN()}},
E(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.z3(d,x)},
m(){this.a2Y()
this.ar()},
BN(){var x,w=this
w.d=w.a.c.lM(new A.bDl(w),new A.bDm(w),new A.bDn(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.ft(D.Ec,x.b,x.c,x.d,x.$ti)},
a2Y(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.Wa.prototype={
z3(d,e){return this.e.$2(d,e)}}
A.ajd.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ajb.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pg.prototype={
eP(){var x=this,w=x.d
return B.ai(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ik(1000*w.a+w.b)],y.w,y.b)}}
A.dD.prototype={
eP(){var x,w,v,u=this,t=u.r
t=B.ik(1000*t.a+t.b)
x=u.w
x=B.ik(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a7<c,@>>")
w=B.P(new B.G(w,new A.b7H(),v),v.h("ay.E"))
return B.ai(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pg(@)","a7<c,@>(pg)"])
A.bDl.prototype={
$1(d){var x=this.a
x.u(new A.bDk(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bDk.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.ft(C.Ed,this.b,null,null,w.$ti.h("ft<1>"))},
$S:0}
A.bDn.prototype={
$2(d,e){var x=this.a
x.u(new A.bDi(x,d,e))},
$S:15}
A.bDi.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.ft(C.Ed,null,this.b,this.c,w.$ti.h("ft<1>"))},
$S:0}
A.bDm.prototype={
$0(){var x=this.a
x.u(new A.bDj(x))},
$S:0}
A.bDj.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.ft(D.lv,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b7G.prototype={
$1(d){var x,w="createdAt",v=B.fN(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.kS:C.vU,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pg(u,t,x,v.i(0,w) instanceof B.hT?B.nJ(y.F.a(v.i(0,w)).glN()):new B.cD(Date.now(),0,!1))},
$S:z+0}
A.b7H.prototype={
$1(d){return d.eP()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tE,B.R)
x(A.a1U,B.X)
w(B.hG,[A.bDl,A.b7G,A.b7H])
w(B.kC,[A.bDk,A.bDi,A.bDm,A.bDj])
x(A.bDn,B.kf)
x(A.Wa,A.tE)
w(B.rc,[A.ajd,A.ajb])
w(B.A,[A.pg,A.dD])})()
B.nl(b.typeUniverse,JSON.parse('{"tE":{"R":[],"d":[]},"a1U":{"X":["tE<1,2>"]},"Wa":{"tE":["1","ft<1>"],"R":[],"d":[],"tE.T":"1","tE.S":"ft<1>"}}'))
var y={B:B.a9("a7<@,@>"),w:B.a9("c"),v:B.a9("pg"),F:B.a9("hT"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.Ed=new B.Hg(2,"active")
C.FX=new B.ah(58737,"MaterialIcons",null,!0)
C.vU=new A.ajb(0,"customer")
C.kS=new A.ajb(1,"admin")
C.hI=new A.ajd(0,"open")
C.mR=new A.ajd(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cwO","O_",()=>B.qi())})()};
(a=>{a["oz5qRE6D5aao5+bwisMOlw7dxFc="]=a.current})($__dart_deferred_initializers__);