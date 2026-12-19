((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8K(d,e,f){return new A.WQ(d,e,null,f.h("WQ<0>"))},
tU:function tU(){},
a2Q:function a2Q(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHo:function bHo(d){this.a=d},
bHn:function bHn(d,e){this.a=d
this.b=e},
bHq:function bHq(d){this.a=d},
bHl:function bHl(d,e,f){this.a=d
this.b=e
this.c=f},
bHp:function bHp(d){this.a=d},
bHm:function bHm(d){this.a=d},
WQ:function WQ(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVl(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a7(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nk:C.i3
t=p.i(d,r) instanceof B.hx?B.m8(y.F.a(p.i(d,r)).gl2()):new B.bQ(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hx?B.m8(y.F.a(p.i(d,q)).gl2()):new B.bQ(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dL(e,o,x,w,v,u,t,s,J.dd(p,new A.b9p(),y.v).cZ(0))},
akm:function akm(d,e){this.a=d
this.b=e},
akk:function akk(d,e){this.a=d
this.b=e},
pA:function pA(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dL:function dL(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b9p:function b9p(){},
b9q:function b9q(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tU.prototype={
W(){return new A.a2Q(this.$ti.h("a2Q<tU.T,tU.S>"))}}
A.a2Q.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZP(x.$ti.c)
w.e=x
w.CA()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4w()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xS,x.b,x.c,x.d,x.$ti)}w.CA()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zI(d,x)},
m(){this.a4w()
this.ap()},
CA(){var x,w=this
w.d=w.a.c.m7(new A.bHo(w),new A.bHp(w),new A.bHq(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.Ey,x.b,x.c,x.d,x.$ti)},
a4w(){var x=this.d
if(x!=null){x.aw(0)
this.d=null}}}
A.WQ.prototype={
zI(d,e){return this.e.$2(d,e)}}
A.akm.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akk.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pA.prototype={
eQ(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iy(1000*w.a+w.b)],y.w,y.b)}}
A.dL.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.iy(1000*t.a+t.b)
x=u.w
x=B.iy(1000*x.a+x.b)
w=u.x
v=B.T(w).h("F<1,a4<c,@>>")
w=B.P(new B.F(w,new A.b9q(),v),v.h("az.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pA(@)","a4<c,@>(pA)"])
A.bHo.prototype={
$1(d){var x=this.a
x.u(new A.bHn(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHn.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.Ez,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bHq.prototype={
$2(d,e){var x=this.a
x.u(new A.bHl(x,d,e))},
$S:15}
A.bHl.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.Ez,null,this.b,this.c,w.$ti.h("fK<1>"))},
$S:0}
A.bHp.prototype={
$0(){var x=this.a
x.u(new A.bHm(x))},
$S:0}
A.bHm.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.lX,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9p.prototype={
$1(d){var x,w="createdAt",v=B.f_(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lf:C.wm,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pA(u,t,x,v.i(0,w) instanceof B.hx?B.m8(y.F.a(v.i(0,w)).gl2()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9q.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tU,B.N)
x(A.a2Q,B.W)
w(B.i_,[A.bHo,A.b9p,A.b9q])
w(B.kQ,[A.bHn,A.bHl,A.bHp,A.bHm])
x(A.bHq,B.ku)
x(A.WQ,A.tU)
w(B.rt,[A.akm,A.akk])
w(B.A,[A.pA,A.dL])})()
B.nv(b.typeUniverse,JSON.parse('{"tU":{"N":[],"d":[]},"a2Q":{"W":["tU<1,2>"]},"WQ":{"tU":["1","fK<1>"],"N":[],"d":[],"tU.T":"1","tU.S":"fK<1>"}}'))
var y={B:B.a9("a4<@,@>"),w:B.a9("c"),v:B.a9("pA"),F:B.a9("hx"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.Ez=new B.HL(2,"active")
C.Gp=new B.ae(58737,"MaterialIcons",null,!0)
C.wm=new A.akk(0,"customer")
C.lf=new A.akk(1,"admin")
C.i3=new A.akm(0,"open")
C.nk=new A.akm(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBV","OA",()=>B.qw())})()};
(a=>{a["miGXWFVV3jP2Xztpe6GQIYC+CO4="]=a.current})($__dart_deferred_initializers__);