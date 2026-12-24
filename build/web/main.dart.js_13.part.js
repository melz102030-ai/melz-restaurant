((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9m(d,e,f){return new A.X1(d,e,null,f.i("X1<0>"))},
u0:function u0(){},
a32:function a32(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bH6:function bH6(d){this.a=d},
bH5:function bH5(d,e){this.a=d
this.b=e},
bH8:function bH8(d){this.a=d},
bH3:function bH3(d,e,f){this.a=d
this.b=e
this.c=f},
bH7:function bH7(d){this.a=d},
bH4:function bH4(d){this.a=d},
X1:function X1(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVz(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.h(d,"customerId")
if(o==null)o=""
x=p.h(d,"customerName")
if(x==null)x=""
w=p.h(d,"customerPhone")
if(w==null)w=""
v=p.h(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.h(d,"status"),"closed")?C.nk:C.i6
t=p.h(d,r) instanceof B.hk?B.lr(y.F.a(p.h(d,r)).gko()):new B.bF(Date.now(),0,!1)
s=p.h(d,q) instanceof B.hk?B.lr(y.F.a(p.h(d,q)).gko()):new B.bF(Date.now(),0,!1)
p=y.d.a(p.h(d,"messages"))
if(p==null)p=[]
return new A.dM(e,o,x,w,v,u,t,s,J.d8(p,new A.ba1(),y.v).cZ(0))},
akG:function akG(d,e){this.a=d
this.b=e},
akE:function akE(d,e){this.a=d
this.b=e},
px:function px(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dM:function dM(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
ba1:function ba1(){},
ba2:function ba2(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[35]
A.u0.prototype={
W(){return new A.a32(this.$ti.i("a32<u0.T,u0.S>"))}}
A.a32.prototype={
aq(){var x,w=this
w.aA()
x=w.a
x.toString
x=B.bZX(x.$ti.c)
w.e=x
w.CE()},
aO(d){var x,w=this
w.bw(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4G()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.xR,x.b,x.c,x.d,x.$ti)}w.CE()}},
A(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.u8(d,x)},
m(){this.a4G()
this.ap()},
CE(){var x,w=this
w.d=w.a.c.m5(new A.bH6(w),new A.bH7(w),new A.bH8(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.EB,x.b,x.c,x.d,x.$ti)},
a4G(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.X1.prototype={
u8(d,e){return this.e.$2(d,e)}}
A.akG.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akE.prototype={
L(){return"SupportSenderRole."+this.b}}
A.px.prototype={
eQ(){var x=this,w=x.d
return B.ac(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iD(1000*w.a+w.b)],y.w,y.b)}}
A.dM.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.iD(1000*t.a+t.b)
x=u.w
x=B.iD(1000*x.a+x.b)
w=u.x
v=B.T(w).i("G<1,a4<d,@>>")
w=B.R(new B.G(w,new A.ba2(),v),v.i("aB.E"))
return B.ac(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["px(@)","a4<d,@>(px)"])
A.bH6.prototype={
$1(d){var x=this.a
x.u(new A.bH5(x,d))},
$S(){return this.a.$ti.i("~(1)")}}
A.bH5.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EC,this.b,null,null,w.$ti.i("fJ<1>"))},
$S:0}
A.bH8.prototype={
$2(d,e){var x=this.a
x.u(new A.bH3(x,d,e))},
$S:16}
A.bH3.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EC,null,this.b,this.c,w.$ti.i("fJ<1>"))},
$S:0}
A.bH7.prototype={
$0(){var x=this.a
x.u(new A.bH4(x))},
$S:0}
A.bH4.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.lZ,x.b,x.c,x.d,x.$ti)},
$S:0}
A.ba1.prototype={
$1(d){var x,w="createdAt",v=B.fa(y.B.a(d),y.w,y.b),u=J.f(v.h(0,"senderRole"),"admin")?C.lf:C.wn,t=v.h(0,"senderName")
if(t==null)t=""
x=v.h(0,"text")
if(x==null)x=""
return new A.px(u,t,x,v.h(0,w) instanceof B.hk?B.lr(y.F.a(v.h(0,w)).gko()):new B.bF(Date.now(),0,!1))},
$S:z+0}
A.ba2.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.u0,B.N)
x(A.a32,B.X)
w(B.hW,[A.bH6,A.ba1,A.ba2])
w(B.kT,[A.bH5,A.bH3,A.bH7,A.bH4])
x(A.bH8,B.ks)
x(A.X1,A.u0)
w(B.pS,[A.akG,A.akE])
w(B.B,[A.px,A.dM])})()
B.nw(b.typeUniverse,JSON.parse('{"u0":{"N":[],"c":[]},"a32":{"X":["u0<1,2>"]},"X1":{"u0":["1","fJ<1>"],"N":[],"c":[],"u0.T":"1","u0.S":"fJ<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("d"),v:B.a7("px"),F:B.a7("hk"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.EC=new B.HQ(2,"active")
C.Go=new B.aq(58737,"MaterialIcons",null,!0)
C.wn=new A.akE(0,"customer")
C.lf=new A.akE(1,"admin")
C.i6=new A.akG(0,"open")
C.nk=new A.akG(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cCk","OE",()=>B.t8())})()};
(a=>{a["ye36TsHWxAxMudqS2XwI2b8mRuc="]=a.current})($__dart_deferred_initializers__);