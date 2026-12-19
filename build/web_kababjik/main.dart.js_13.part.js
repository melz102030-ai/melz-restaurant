((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8I(d,e,f){return new A.WP(d,e,null,f.h("WP<0>"))},
tU:function tU(){},
a2O:function a2O(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHn:function bHn(d){this.a=d},
bHm:function bHm(d,e){this.a=d
this.b=e},
bHp:function bHp(d){this.a=d},
bHk:function bHk(d,e,f){this.a=d
this.b=e
this.c=f},
bHo:function bHo(d){this.a=d},
bHl:function bHl(d){this.a=d},
WP:function WP(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVn(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a8(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nl:C.i2
t=p.i(d,r) instanceof B.hx?B.m8(y.F.a(p.i(d,r)).gl0()):new B.bP(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hx?B.m8(y.F.a(p.i(d,q)).gl0()):new B.bP(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dL(e,o,x,w,v,u,t,s,J.de(p,new A.b9n(),y.v).cZ(0))},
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
b9n:function b9n(){},
b9o:function b9o(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[34]
A.tU.prototype={
W(){return new A.a2O(this.$ti.h("a2O<tU.T,tU.S>"))}}
A.a2O.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZR(x.$ti.c)
w.e=x
w.Cz()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4u()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.xT,x.b,x.c,x.d,x.$ti)}w.Cz()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zH(d,x)},
m(){this.a4u()
this.ap()},
Cz(){var x,w=this
w.d=w.a.c.m6(new A.bHn(w),new A.bHo(w),new A.bHp(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.Ev,x.b,x.c,x.d,x.$ti)},
a4u(){var x=this.d
if(x!=null){x.aw(0)
this.d=null}}}
A.WP.prototype={
zH(d,e){return this.e.$2(d,e)}}
A.akm.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akk.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pA.prototype={
eQ(){var x=this,w=x.d
return B.ac(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iy(1000*w.a+w.b)],y.w,y.b)}}
A.dL.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.iy(1000*t.a+t.b)
x=u.w
x=B.iy(1000*x.a+x.b)
w=u.x
v=B.S(w).h("F<1,a4<c,@>>")
w=B.P(new B.F(w,new A.b9o(),v),v.h("ay.E"))
return B.ac(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pA(@)","a4<c,@>(pA)"])
A.bHn.prototype={
$1(d){var x=this.a
x.u(new A.bHm(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHm.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.Ew,this.b,null,null,w.$ti.h("fJ<1>"))},
$S:0}
A.bHp.prototype={
$2(d,e){var x=this.a
x.u(new A.bHk(x,d,e))},
$S:16}
A.bHk.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.Ew,null,this.b,this.c,w.$ti.h("fJ<1>"))},
$S:0}
A.bHo.prototype={
$0(){var x=this.a
x.u(new A.bHl(x))},
$S:0}
A.bHl.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.lV,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9n.prototype={
$1(d){var x,w="createdAt",v=B.eY(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.ld:C.wm,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pA(u,t,x,v.i(0,w) instanceof B.hx?B.m8(y.F.a(v.i(0,w)).gl0()):new B.bP(Date.now(),0,!1))},
$S:z+0}
A.b9o.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tU,B.N)
x(A.a2O,B.W)
w(B.i_,[A.bHn,A.b9n,A.b9o])
w(B.kQ,[A.bHm,A.bHk,A.bHo,A.bHl])
x(A.bHp,B.ku)
x(A.WP,A.tU)
w(B.pW,[A.akm,A.akk])
w(B.A,[A.pA,A.dL])})()
B.nu(b.typeUniverse,JSON.parse('{"tU":{"N":[],"d":[]},"a2O":{"W":["tU<1,2>"]},"WP":{"tU":["1","fJ<1>"],"N":[],"d":[],"tU.T":"1","tU.S":"fJ<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("c"),v:B.a7("pA"),F:B.a7("hx"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.Ew=new B.HK(2,"active")
C.Go=new B.ai(58737,"MaterialIcons",null,!0)
C.wm=new A.akk(0,"customer")
C.ld=new A.akk(1,"admin")
C.i2=new A.akm(0,"open")
C.nl=new A.akm(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBZ","Oz",()=>B.qy())})()};
(a=>{a["8CpBL3QXp3ZW/IcTOVBd4cIpkM0="]=a.current})($__dart_deferred_initializers__);