((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8H(d,e,f){return new A.WP(d,e,null,f.h("WP<0>"))},
tV:function tV(){},
a2O:function a2O(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHh:function bHh(d){this.a=d},
bHg:function bHg(d,e){this.a=d
this.b=e},
bHj:function bHj(d){this.a=d},
bHe:function bHe(d,e,f){this.a=d
this.b=e
this.c=f},
bHi:function bHi(d){this.a=d},
bHf:function bHf(d){this.a=d},
WP:function WP(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bV5(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a7(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nk:C.i2
t=p.i(d,r) instanceof B.hx?B.m7(y.F.a(p.i(d,r)).gl1()):new B.bQ(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hx?B.m7(y.F.a(p.i(d,q)).gl1()):new B.bQ(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dL(e,o,x,w,v,u,t,s,J.dc(p,new A.b9m(),y.v).cX(0))},
akj:function akj(d,e){this.a=d
this.b=e},
akh:function akh(d,e){this.a=d
this.b=e},
py:function py(d,e,f,g){var _=this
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
b9m:function b9m(){},
b9n:function b9n(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tV.prototype={
W(){return new A.a2O(this.$ti.h("a2O<tV.T,tV.S>"))}}
A.a2O.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZB(x.$ti.c)
w.e=x
w.CC()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4v()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.xQ,x.b,x.c,x.d,x.$ti)}w.CC()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zF(d,x)},
m(){this.a4v()
this.aq()},
CC(){var x,w=this
w.d=w.a.c.m7(new A.bHh(w),new A.bHi(w),new A.bHj(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.Ez,x.b,x.c,x.d,x.$ti)},
a4v(){var x=this.d
if(x!=null){x.aC(0)
this.d=null}}}
A.WP.prototype={
zF(d,e){return this.e.$2(d,e)}}
A.akj.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akh.prototype={
L(){return"SupportSenderRole."+this.b}}
A.py.prototype={
eQ(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iw(1000*w.a+w.b)],y.w,y.b)}}
A.dL.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.iw(1000*t.a+t.b)
x=u.w
x=B.iw(1000*x.a+x.b)
w=u.x
v=B.T(w).h("E<1,a4<c,@>>")
w=B.P(new B.E(w,new A.b9n(),v),v.h("az.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["py(@)","a4<c,@>(py)"])
A.bHh.prototype={
$1(d){var x=this.a
x.u(new A.bHg(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHg.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EA,this.b,null,null,w.$ti.h("fJ<1>"))},
$S:0}
A.bHj.prototype={
$2(d,e){var x=this.a
x.u(new A.bHe(x,d,e))},
$S:16}
A.bHe.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EA,null,this.b,this.c,w.$ti.h("fJ<1>"))},
$S:0}
A.bHi.prototype={
$0(){var x=this.a
x.u(new A.bHf(x))},
$S:0}
A.bHf.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.lZ,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9m.prototype={
$1(d){var x,w="createdAt",v=B.eZ(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lh:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.py(u,t,x,v.i(0,w) instanceof B.hx?B.m7(y.F.a(v.i(0,w)).gl1()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9n.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tV,B.O)
x(A.a2O,B.X)
w(B.hR,[A.bHh,A.b9m,A.b9n])
w(B.kQ,[A.bHg,A.bHe,A.bHi,A.bHf])
x(A.bHj,B.kr)
x(A.WP,A.tV)
w(B.rv,[A.akj,A.akh])
w(B.A,[A.py,A.dL])})()
B.nv(b.typeUniverse,JSON.parse('{"tV":{"O":[],"d":[]},"a2O":{"X":["tV<1,2>"]},"WP":{"tV":["1","fJ<1>"],"O":[],"d":[],"tV.T":"1","tV.S":"fJ<1>"}}'))
var y={B:B.aa("a4<@,@>"),w:B.aa("c"),v:B.aa("py"),F:B.aa("hx"),b:B.aa("@"),d:B.aa("n<@>?")};(function constants(){C.EA=new B.HG(2,"active")
C.Gp=new B.ah(58737,"MaterialIcons",null,!0)
C.wl=new A.akh(0,"customer")
C.lh=new A.akh(1,"admin")
C.i2=new A.akj(0,"open")
C.nk=new A.akj(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBD","Ow",()=>B.qx())})()};
(a=>{a["mafzFwv0YW6e4z6Qrxo3ZXFmvZo="]=a.current})($__dart_deferred_initializers__);