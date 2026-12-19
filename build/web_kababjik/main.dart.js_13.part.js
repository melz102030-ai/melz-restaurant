((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8J(d,e,f){return new A.WP(d,e,null,f.h("WP<0>"))},
tV:function tV(){},
a2O:function a2O(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHs:function bHs(d){this.a=d},
bHr:function bHr(d,e){this.a=d
this.b=e},
bHu:function bHu(d){this.a=d},
bHp:function bHp(d,e,f){this.a=d
this.b=e
this.c=f},
bHt:function bHt(d){this.a=d},
bHq:function bHq(d){this.a=d},
WP:function WP(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVt(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a8(d),o=p.i(d,"customerId")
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
return new A.dL(e,o,x,w,v,u,t,s,J.de(p,new A.b9o(),y.v).cZ(0))},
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
b9o:function b9o(){},
b9p:function b9p(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[34]
A.tV.prototype={
W(){return new A.a2O(this.$ti.h("a2O<tV.T,tV.S>"))}}
A.a2O.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZX(x.$ti.c)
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
w.d=w.a.c.m6(new A.bHs(w),new A.bHt(w),new A.bHu(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.Ew,x.b,x.c,x.d,x.$ti)},
a4u(){var x=this.d
if(x!=null){x.az(0)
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
w=B.P(new B.F(w,new A.b9p(),v),v.h("ay.E"))
return B.ac(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pA(@)","a4<c,@>(pA)"])
A.bHs.prototype={
$1(d){var x=this.a
x.u(new A.bHr(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHr.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.Ex,this.b,null,null,w.$ti.h("fJ<1>"))},
$S:0}
A.bHu.prototype={
$2(d,e){var x=this.a
x.u(new A.bHp(x,d,e))},
$S:15}
A.bHp.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.Ex,null,this.b,this.c,w.$ti.h("fJ<1>"))},
$S:0}
A.bHt.prototype={
$0(){var x=this.a
x.u(new A.bHq(x))},
$S:0}
A.bHq.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.lV,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9o.prototype={
$1(d){var x,w="createdAt",v=B.eY(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.ld:C.wm,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pA(u,t,x,v.i(0,w) instanceof B.hx?B.m8(y.F.a(v.i(0,w)).gl0()):new B.bP(Date.now(),0,!1))},
$S:z+0}
A.b9p.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tV,B.N)
x(A.a2O,B.W)
w(B.i_,[A.bHs,A.b9o,A.b9p])
w(B.kQ,[A.bHr,A.bHp,A.bHt,A.bHq])
x(A.bHu,B.ku)
x(A.WP,A.tV)
w(B.pW,[A.akm,A.akk])
w(B.A,[A.pA,A.dL])})()
B.nu(b.typeUniverse,JSON.parse('{"tV":{"N":[],"d":[]},"a2O":{"W":["tV<1,2>"]},"WP":{"tV":["1","fJ<1>"],"N":[],"d":[],"tV.T":"1","tV.S":"fJ<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("c"),v:B.a7("pA"),F:B.a7("hx"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.Ex=new B.HK(2,"active")
C.Gp=new B.ai(58737,"MaterialIcons",null,!0)
C.wm=new A.akk(0,"customer")
C.ld=new A.akk(1,"admin")
C.i2=new A.akm(0,"open")
C.nl=new A.akm(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cC3","Oz",()=>B.qy())})()};
(a=>{a["m+Xy4C8oJOZfsFFenADEMD0xuuE="]=a.current})($__dart_deferred_initializers__);