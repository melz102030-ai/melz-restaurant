((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9T(d,e,f){return new A.Xp(d,e,null,f.h("Xp<0>"))},
uc:function uc(){},
a3D:function a3D(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bIo:function bIo(d){this.a=d},
bIn:function bIn(d,e){this.a=d
this.b=e},
bIq:function bIq(d){this.a=d},
bIl:function bIl(d,e,f){this.a=d
this.b=e
this.c=f},
bIp:function bIp(d){this.a=d},
bIm:function bIm(d){this.a=d},
Xp:function Xp(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bX6(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nl:C.ia
t=p.i(d,r) instanceof B.hi?B.lx(y.F.a(p.i(d,r)).gku()):new B.bl(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hi?B.lx(y.F.a(p.i(d,q)).gku()):new B.bl(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dO(e,o,x,w,v,u,t,s,J.d7(p,new A.bay(),y.v).d9(0))},
alc:function alc(d,e){this.a=d
this.b=e},
ala:function ala(d,e){this.a=d
this.b=e},
pE:function pE(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dO:function dO(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
bay:function bay(){},
baz:function baz(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[33]
A.uc.prototype={
U(){return new A.a3D(this.$ti.h("a3D<uc.T,uc.S>"))}}
A.a3D.prototype={
aq(){var x,w=this
w.aA()
x=w.a
x.toString
x=B.c0y(x.$ti.c)
w.e=x
w.CV()},
aN(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5c()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xR,x.b,x.c,x.d,x.$ti)}w.CV()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.uk(d,x)},
l(){this.a5c()
this.ao()},
CV(){var x,w=this
w.d=w.a.c.lB(new A.bIo(w),new A.bIp(w),new A.bIq(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.EO,x.b,x.c,x.d,x.$ti)},
a5c(){var x=this.d
if(x!=null){x.aw(0)
this.d=null}}}
A.Xp.prototype={
uk(d,e){return this.e.$2(d,e)}}
A.alc.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ala.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pE.prototype={
eV(){var x=this,w=x.d
return B.ab(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.hV(1000*w.a+w.b)],y.w,y.b)}}
A.dO.prototype={
eV(){var x,w,v,u=this,t=u.r
t=B.hV(1000*t.a+t.b)
x=u.w
x=B.hV(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a2<c,@>>")
w=B.P(new B.G(w,new A.baz(),v),v.h("aA.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pE(@)","a2<c,@>(pE)"])
A.bIo.prototype={
$1(d){var x=this.a
x.u(new A.bIn(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bIn.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EP,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bIq.prototype={
$2(d,e){var x=this.a
x.u(new A.bIl(x,d,e))},
$S:15}
A.bIl.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EP,null,this.b,this.c,w.$ti.h("fK<1>"))},
$S:0}
A.bIp.prototype={
$0(){var x=this.a
x.u(new A.bIm(x))},
$S:0}
A.bIm.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.lX,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bay.prototype={
$1(d){var x,w="createdAt",v=B.fd(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lf:C.wn,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pE(u,t,x,v.i(0,w) instanceof B.hi?B.lx(y.F.a(v.i(0,w)).gku()):new B.bl(Date.now(),0,!1))},
$S:z+0}
A.baz.prototype={
$1(d){return d.eV()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.uc,B.K)
x(A.a3D,B.U)
w(B.is,[A.bIo,A.bay,A.baz])
w(B.kW,[A.bIn,A.bIl,A.bIp,A.bIm])
x(A.bIq,B.kv)
x(A.Xp,A.uc)
w(B.q_,[A.alc,A.ala])
w(B.B,[A.pE,A.dO])})()
B.nA(b.typeUniverse,JSON.parse('{"uc":{"K":[],"d":[]},"a3D":{"U":["uc<1,2>"]},"Xp":{"uc":["1","fK<1>"],"K":[],"d":[],"uc.T":"1","uc.S":"fK<1>"}}'))
var y={B:B.a7("a2<@,@>"),w:B.a7("c"),v:B.a7("pE"),F:B.a7("hi"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.EP=new B.I2(2,"active")
C.GA=new B.as(58737,"MaterialIcons",null,!0)
C.wn=new A.ala(0,"customer")
C.lf=new A.ala(1,"admin")
C.ia=new A.alc(0,"open")
C.nl=new A.alc(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cEa","OY",()=>B.tk())})()};
(a=>{a["zt2zCoFmdc/Qg6xxNy8txe7kc8o="]=a.current})($__dart_deferred_initializers__);