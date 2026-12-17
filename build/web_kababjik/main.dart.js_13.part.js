((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8E(d,e,f){return new A.WL(d,e,null,f.h("WL<0>"))},
tW:function tW(){},
a2K:function a2K(d){var _=this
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
WL:function WL(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bV_(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a7(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nj:C.i2
t=p.i(d,r) instanceof B.hw?B.m6(y.F.a(p.i(d,r)).gl0()):new B.bU(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hw?B.m6(y.F.a(p.i(d,q)).gl0()):new B.bU(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dK(e,o,x,w,v,u,t,s,J.dd(p,new A.b9j(),y.v).cY(0))},
akh:function akh(d,e){this.a=d
this.b=e},
akf:function akf(d,e){this.a=d
this.b=e},
pw:function pw(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dK:function dK(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b9j:function b9j(){},
b9k:function b9k(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tW.prototype={
W(){return new A.a2K(this.$ti.h("a2K<tW.T,tW.S>"))}}
A.a2K.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZu(x.$ti.c)
w.e=x
w.CA()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4u()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xP,x.b,x.c,x.d,x.$ti)}w.CA()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zF(d,x)},
m(){this.a4u()
this.aq()},
CA(){var x,w=this
w.d=w.a.c.m6(new A.bH6(w),new A.bH7(w),new A.bH8(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.Ez,x.b,x.c,x.d,x.$ti)},
a4u(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.WL.prototype={
zF(d,e){return this.e.$2(d,e)}}
A.akh.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akf.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pw.prototype={
eQ(){var x=this,w=x.d
return B.af(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ix(1000*w.a+w.b)],y.w,y.b)}}
A.dK.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.ix(1000*t.a+t.b)
x=u.w
x=B.ix(1000*x.a+x.b)
w=u.x
v=B.T(w).h("F<1,a4<c,@>>")
w=B.P(new B.F(w,new A.b9k(),v),v.h("az.E"))
return B.af(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pw(@)","a4<c,@>(pw)"])
A.bH6.prototype={
$1(d){var x=this.a
x.u(new A.bH5(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bH5.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EA,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bH8.prototype={
$2(d,e){var x=this.a
x.u(new A.bH3(x,d,e))},
$S:16}
A.bH3.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EA,null,this.b,this.c,w.$ti.h("fK<1>"))},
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
w.e=new B.fK(D.lY,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9j.prototype={
$1(d){var x,w="createdAt",v=B.eZ(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lg:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pw(u,t,x,v.i(0,w) instanceof B.hw?B.m6(y.F.a(v.i(0,w)).gl0()):new B.bU(Date.now(),0,!1))},
$S:z+0}
A.b9k.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tW,B.O)
x(A.a2K,B.X)
w(B.i0,[A.bH6,A.b9j,A.b9k])
w(B.kQ,[A.bH5,A.bH3,A.bH7,A.bH4])
x(A.bH8,B.ks)
x(A.WL,A.tW)
w(B.rs,[A.akh,A.akf])
w(B.A,[A.pw,A.dK])})()
B.nv(b.typeUniverse,JSON.parse('{"tW":{"O":[],"d":[]},"a2K":{"X":["tW<1,2>"]},"WL":{"tW":["1","fK<1>"],"O":[],"d":[],"tW.T":"1","tW.S":"fK<1>"}}'))
var y={B:B.a8("a4<@,@>"),w:B.a8("c"),v:B.a8("pw"),F:B.a8("hw"),b:B.a8("@"),d:B.a8("n<@>?")};(function constants(){C.EA=new B.HH(2,"active")
C.Gp=new B.ai(58737,"MaterialIcons",null,!0)
C.wl=new A.akf(0,"customer")
C.lg=new A.akf(1,"admin")
C.i2=new A.akh(0,"open")
C.nj=new A.akh(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBu","Ou",()=>B.qt())})()};
(a=>{a["995BfPoe0+0Bb73+8qep6b5i7Mc="]=a.current})($__dart_deferred_initializers__);