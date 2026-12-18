((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8L(d,e,f){return new A.WR(d,e,null,f.h("WR<0>"))},
tU:function tU(){},
a2R:function a2R(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHt:function bHt(d){this.a=d},
bHs:function bHs(d,e){this.a=d
this.b=e},
bHv:function bHv(d){this.a=d},
bHq:function bHq(d,e,f){this.a=d
this.b=e
this.c=f},
bHu:function bHu(d){this.a=d},
bHr:function bHr(d){this.a=d},
WR:function WR(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVk(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a7(d),o=p.i(d,"customerId")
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
return new A.dM(e,o,x,w,v,u,t,s,J.dc(p,new A.b9q(),y.v).cX(0))},
akm:function akm(d,e){this.a=d
this.b=e},
akk:function akk(d,e){this.a=d
this.b=e},
py:function py(d,e,f,g){var _=this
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
b9q:function b9q(){},
b9r:function b9r(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tU.prototype={
W(){return new A.a2R(this.$ti.h("a2R<tU.T,tU.S>"))}}
A.a2R.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZQ(x.$ti.c)
w.e=x
w.CC()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4v()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.xR,x.b,x.c,x.d,x.$ti)}w.CC()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zF(d,x)},
m(){this.a4v()
this.ap()},
CC(){var x,w=this
w.d=w.a.c.m7(new A.bHt(w),new A.bHu(w),new A.bHv(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.Ez,x.b,x.c,x.d,x.$ti)},
a4v(){var x=this.d
if(x!=null){x.aw(0)
this.d=null}}}
A.WR.prototype={
zF(d,e){return this.e.$2(d,e)}}
A.akm.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akk.prototype={
L(){return"SupportSenderRole."+this.b}}
A.py.prototype={
eQ(){var x=this,w=x.d
return B.ae(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ix(1000*w.a+w.b)],y.w,y.b)}}
A.dM.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.ix(1000*t.a+t.b)
x=u.w
x=B.ix(1000*x.a+x.b)
w=u.x
v=B.T(w).h("E<1,a4<c,@>>")
w=B.P(new B.E(w,new A.b9r(),v),v.h("az.E"))
return B.ae(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["py(@)","a4<c,@>(py)"])
A.bHt.prototype={
$1(d){var x=this.a
x.u(new A.bHs(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHs.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EA,this.b,null,null,w.$ti.h("fJ<1>"))},
$S:0}
A.bHv.prototype={
$2(d,e){var x=this.a
x.u(new A.bHq(x,d,e))},
$S:15}
A.bHq.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EA,null,this.b,this.c,w.$ti.h("fJ<1>"))},
$S:0}
A.bHu.prototype={
$0(){var x=this.a
x.u(new A.bHr(x))},
$S:0}
A.bHr.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.lZ,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9q.prototype={
$1(d){var x,w="createdAt",v=B.f_(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lh:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.py(u,t,x,v.i(0,w) instanceof B.hx?B.m8(y.F.a(v.i(0,w)).gl2()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9r.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tU,B.N)
x(A.a2R,B.W)
w(B.hR,[A.bHt,A.b9q,A.b9r])
w(B.kQ,[A.bHs,A.bHq,A.bHu,A.bHr])
x(A.bHv,B.ks)
x(A.WR,A.tU)
w(B.ru,[A.akm,A.akk])
w(B.A,[A.py,A.dM])})()
B.nv(b.typeUniverse,JSON.parse('{"tU":{"N":[],"d":[]},"a2R":{"W":["tU<1,2>"]},"WR":{"tU":["1","fJ<1>"],"N":[],"d":[],"tU.T":"1","tU.S":"fJ<1>"}}'))
var y={B:B.aa("a4<@,@>"),w:B.aa("c"),v:B.aa("py"),F:B.aa("hx"),b:B.aa("@"),d:B.aa("n<@>?")};(function constants(){C.EA=new B.HJ(2,"active")
C.Gq=new B.ad(58737,"MaterialIcons",null,!0)
C.wl=new A.akk(0,"customer")
C.lh=new A.akk(1,"admin")
C.i3=new A.akm(0,"open")
C.nk=new A.akm(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBV","Oy",()=>B.qx())})()};
(a=>{a["VqZoGzU3G/ySqQZ8Lbgylyq5p1E="]=a.current})($__dart_deferred_initializers__);