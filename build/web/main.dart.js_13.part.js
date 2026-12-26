((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9T(d,e,f){return new A.Xp(d,e,null,f.h("Xp<0>"))},
ub:function ub(){},
a3C:function a3C(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bIl:function bIl(d){this.a=d},
bIk:function bIk(d,e){this.a=d
this.b=e},
bIn:function bIn(d){this.a=d},
bIi:function bIi(d,e,f){this.a=d
this.b=e
this.c=f},
bIm:function bIm(d){this.a=d},
bIj:function bIj(d){this.a=d},
Xp:function Xp(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bX1(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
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
return new A.dO(e,o,x,w,v,u,t,s,J.da(p,new A.bay(),y.v).d9(0))},
alb:function alb(d,e){this.a=d
this.b=e},
al9:function al9(d,e){this.a=d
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
A.ub.prototype={
U(){return new A.a3C(this.$ti.h("a3C<ub.T,ub.S>"))}}
A.a3C.prototype={
aq(){var x,w=this
w.aA()
x=w.a
x.toString
x=B.c0r(x.$ti.c)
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
w.d=w.a.c.lA(new A.bIl(w),new A.bIm(w),new A.bIn(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.EO,x.b,x.c,x.d,x.$ti)},
a5c(){var x=this.d
if(x!=null){x.aw(0)
this.d=null}}}
A.Xp.prototype={
uk(d,e){return this.e.$2(d,e)}}
A.alb.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.al9.prototype={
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
w=B.Q(new B.G(w,new A.baz(),v),v.h("aA.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pE(@)","a2<c,@>(pE)"])
A.bIl.prototype={
$1(d){var x=this.a
x.u(new A.bIk(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bIk.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EP,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bIn.prototype={
$2(d,e){var x=this.a
x.u(new A.bIi(x,d,e))},
$S:16}
A.bIi.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EP,null,this.b,this.c,w.$ti.h("fK<1>"))},
$S:0}
A.bIm.prototype={
$0(){var x=this.a
x.u(new A.bIj(x))},
$S:0}
A.bIj.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.lX,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bay.prototype={
$1(d){var x,w="createdAt",v=B.fc(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lf:C.wn,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pE(u,t,x,v.i(0,w) instanceof B.hi?B.lx(y.F.a(v.i(0,w)).gku()):new B.bl(Date.now(),0,!1))},
$S:z+0}
A.baz.prototype={
$1(d){return d.eV()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.ub,B.K)
x(A.a3C,B.U)
w(B.is,[A.bIl,A.bay,A.baz])
w(B.kW,[A.bIk,A.bIi,A.bIm,A.bIj])
x(A.bIn,B.kv)
x(A.Xp,A.ub)
w(B.q_,[A.alb,A.al9])
w(B.B,[A.pE,A.dO])})()
B.nA(b.typeUniverse,JSON.parse('{"ub":{"K":[],"d":[]},"a3C":{"U":["ub<1,2>"]},"Xp":{"ub":["1","fK<1>"],"K":[],"d":[],"ub.T":"1","ub.S":"fK<1>"}}'))
var y={B:B.a7("a2<@,@>"),w:B.a7("c"),v:B.a7("pE"),F:B.a7("hi"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.EP=new B.I2(2,"active")
C.GA=new B.as(58737,"MaterialIcons",null,!0)
C.wn=new A.al9(0,"customer")
C.lf=new A.al9(1,"admin")
C.ia=new A.alb(0,"open")
C.nl=new A.alb(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cE4","OY",()=>B.tk())})()};
(a=>{a["Wf2EroYqMoJL0aEBQ9NHXVQiUDE="]=a.current})($__dart_deferred_initializers__);