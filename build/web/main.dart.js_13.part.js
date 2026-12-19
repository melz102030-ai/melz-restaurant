((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8L(d,e,f){return new A.WU(d,e,null,f.h("WU<0>"))},
tW:function tW(){},
a2T:function a2T(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHv:function bHv(d){this.a=d},
bHu:function bHu(d,e){this.a=d
this.b=e},
bHx:function bHx(d){this.a=d},
bHs:function bHs(d,e,f){this.a=d
this.b=e
this.c=f},
bHw:function bHw(d){this.a=d},
bHt:function bHt(d){this.a=d},
WU:function WU(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVr(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a8(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nm:C.i2
t=p.i(d,r) instanceof B.hh?B.lp(y.F.a(p.i(d,r)).gkn()):new B.bP(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hh?B.lp(y.F.a(p.i(d,q)).gkn()):new B.bP(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dM(e,o,x,w,v,u,t,s,J.dd(p,new A.b9q(),y.v).cX(0))},
akp:function akp(d,e){this.a=d
this.b=e},
akn:function akn(d,e){this.a=d
this.b=e},
pB:function pB(d,e,f,g){var _=this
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
C=c[34]
A.tW.prototype={
W(){return new A.a2T(this.$ti.h("a2T<tW.T,tW.S>"))}}
A.a2T.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZV(x.$ti.c)
w.e=x
w.CB()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4t()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.xU,x.b,x.c,x.d,x.$ti)}w.CB()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zI(d,x)},
m(){this.a4t()
this.ap()},
CB(){var x,w=this
w.d=w.a.c.m6(new A.bHv(w),new A.bHw(w),new A.bHx(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.Ew,x.b,x.c,x.d,x.$ti)},
a4t(){var x=this.d
if(x!=null){x.az(0)
this.d=null}}}
A.WU.prototype={
zI(d,e){return this.e.$2(d,e)}}
A.akp.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akn.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pB.prototype={
eR(){var x=this,w=x.d
return B.ac(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ix(1000*w.a+w.b)],y.w,y.b)}}
A.dM.prototype={
eR(){var x,w,v,u=this,t=u.r
t=B.ix(1000*t.a+t.b)
x=u.w
x=B.ix(1000*x.a+x.b)
w=u.x
v=B.S(w).h("F<1,a4<c,@>>")
w=B.P(new B.F(w,new A.b9r(),v),v.h("ay.E"))
return B.ac(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pB(@)","a4<c,@>(pB)"])
A.bHv.prototype={
$1(d){var x=this.a
x.u(new A.bHu(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHu.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fI(C.Ex,this.b,null,null,w.$ti.h("fI<1>"))},
$S:0}
A.bHx.prototype={
$2(d,e){var x=this.a
x.u(new A.bHs(x,d,e))},
$S:15}
A.bHs.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fI(C.Ex,null,this.b,this.c,w.$ti.h("fI<1>"))},
$S:0}
A.bHw.prototype={
$0(){var x=this.a
x.u(new A.bHt(x))},
$S:0}
A.bHt.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.lW,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9q.prototype={
$1(d){var x,w="createdAt",v=B.eY(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.le:C.wn,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pB(u,t,x,v.i(0,w) instanceof B.hh?B.lp(y.F.a(v.i(0,w)).gkn()):new B.bP(Date.now(),0,!1))},
$S:z+0}
A.b9r.prototype={
$1(d){return d.eR()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tW,B.N)
x(A.a2T,B.W)
w(B.hR,[A.bHv,A.b9q,A.b9r])
w(B.kQ,[A.bHu,A.bHs,A.bHw,A.bHt])
x(A.bHx,B.kt)
x(A.WU,A.tW)
w(B.pX,[A.akp,A.akn])
w(B.A,[A.pB,A.dM])})()
B.nv(b.typeUniverse,JSON.parse('{"tW":{"N":[],"d":[]},"a2T":{"W":["tW<1,2>"]},"WU":{"tW":["1","fI<1>"],"N":[],"d":[],"tW.T":"1","tW.S":"fI<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("c"),v:B.a7("pB"),F:B.a7("hh"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.Ex=new B.HI(2,"active")
C.Gp=new B.ai(58737,"MaterialIcons",null,!0)
C.wn=new A.akn(0,"customer")
C.le=new A.akn(1,"admin")
C.i2=new A.akp(0,"open")
C.nm=new A.akp(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cC2","OB",()=>B.qy())})()};
(a=>{a["7jn0wWi4bT5q9ibP06misaclJOY="]=a.current})($__dart_deferred_initializers__);