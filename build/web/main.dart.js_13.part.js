((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8Y(d,e,f){return new A.WR(d,e,null,f.h("WR<0>"))},
tU:function tU(){},
a2O:function a2O(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bGr:function bGr(d){this.a=d},
bGq:function bGq(d,e){this.a=d
this.b=e},
bGt:function bGt(d){this.a=d},
bGo:function bGo(d,e,f){this.a=d
this.b=e
this.c=f},
bGs:function bGs(d){this.a=d},
bGp:function bGp(d){this.a=d},
WR:function WR(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bUF(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a9(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nj:C.i4
t=p.i(d,r) instanceof B.hi?B.lq(y.F.a(p.i(d,r)).gkn()):new B.bQ(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hi?B.lq(y.F.a(p.i(d,q)).gkn()):new B.bQ(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dK(e,o,x,w,v,u,t,s,J.db(p,new A.b9D(),y.v).d0(0))},
akq:function akq(d,e){this.a=d
this.b=e},
ako:function ako(d,e){this.a=d
this.b=e},
pu:function pu(d,e,f,g){var _=this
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
b9D:function b9D(){},
b9E:function b9E(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[35]
A.tU.prototype={
W(){return new A.a2O(this.$ti.h("a2O<tU.T,tU.S>"))}}
A.a2O.prototype={
ar(){var x,w=this
w.aC()
x=w.a
x.toString
x=B.bZ2(x.$ti.c)
w.e=x
w.Cz()},
aN(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4r()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fH(D.xQ,x.b,x.c,x.d,x.$ti)}w.Cz()}},
A(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zG(d,x)},
m(){this.a4r()
this.ap()},
Cz(){var x,w=this
w.d=w.a.c.m4(new A.bGr(w),new A.bGs(w),new A.bGt(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fH(D.Eu,x.b,x.c,x.d,x.$ti)},
a4r(){var x=this.d
if(x!=null){x.az(0)
this.d=null}}}
A.WR.prototype={
zG(d,e){return this.e.$2(d,e)}}
A.akq.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ako.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pu.prototype={
eP(){var x=this,w=x.d
return B.ab(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iA(1000*w.a+w.b)],y.w,y.b)}}
A.dK.prototype={
eP(){var x,w,v,u=this,t=u.r
t=B.iA(1000*t.a+t.b)
x=u.w
x=B.iA(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a4<d,@>>")
w=B.Q(new B.G(w,new A.b9E(),v),v.h("ay.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pu(@)","a4<d,@>(pu)"])
A.bGr.prototype={
$1(d){var x=this.a
x.u(new A.bGq(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bGq.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fH(C.Ev,this.b,null,null,w.$ti.h("fH<1>"))},
$S:0}
A.bGt.prototype={
$2(d,e){var x=this.a
x.u(new A.bGo(x,d,e))},
$S:16}
A.bGo.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fH(C.Ev,null,this.b,this.c,w.$ti.h("fH<1>"))},
$S:0}
A.bGs.prototype={
$0(){var x=this.a
x.u(new A.bGp(x))},
$S:0}
A.bGp.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fH(D.lY,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9D.prototype={
$1(d){var x,w="createdAt",v=B.f9(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.ld:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pu(u,t,x,v.i(0,w) instanceof B.hi?B.lq(y.F.a(v.i(0,w)).gkn()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9E.prototype={
$1(d){return d.eP()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tU,B.M)
x(A.a2O,B.X)
w(B.hS,[A.bGr,A.b9D,A.b9E])
w(B.kQ,[A.bGq,A.bGo,A.bGs,A.bGp])
x(A.bGt,B.kq)
x(A.WR,A.tU)
w(B.pP,[A.akq,A.ako])
w(B.A,[A.pu,A.dK])})()
B.nt(b.typeUniverse,JSON.parse('{"tU":{"M":[],"c":[]},"a2O":{"X":["tU<1,2>"]},"WR":{"tU":["1","fH<1>"],"M":[],"c":[],"tU.T":"1","tU.S":"fH<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("d"),v:B.a7("pu"),F:B.a7("hi"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.Ev=new B.HJ(2,"active")
C.Gl=new B.ap(58737,"MaterialIcons",null,!0)
C.wl=new A.ako(0,"customer")
C.ld=new A.ako(1,"admin")
C.i4=new A.akq(0,"open")
C.nj=new A.akq(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBb","Ox",()=>B.t1())})()};
(a=>{a["aQKwjLjta2cI1lWLYRfSFI36xbQ="]=a.current})($__dart_deferred_initializers__);