((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
ba1(d,e,f){return new A.Xv(d,e,null,f.h("Xv<0>"))},
uj:function uj(){},
a3K:function a3K(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bIM:function bIM(d){this.a=d},
bIL:function bIL(d,e){this.a=d
this.b=e},
bIO:function bIO(d){this.a=d},
bIJ:function bIJ(d,e,f){this.a=d
this.b=e
this.c=f},
bIN:function bIN(d){this.a=d},
bIK:function bIK(d){this.a=d},
Xv:function Xv(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bXB(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nl:C.ia
t=p.i(d,r) instanceof B.hj?B.lA(y.F.a(p.i(d,r)).gku()):new B.bi(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hj?B.lA(y.F.a(p.i(d,q)).gku()):new B.bi(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dP(e,o,x,w,v,u,t,s,J.d7(p,new A.baP(),y.v).da(0))},
ali:function ali(d,e){this.a=d
this.b=e},
alg:function alg(d,e){this.a=d
this.b=e},
pJ:function pJ(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dP:function dP(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
baP:function baP(){},
baQ:function baQ(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[34]
A.uj.prototype={
U(){return new A.a3K(this.$ti.h("a3K<uj.T,uj.S>"))}}
A.a3K.prototype={
aq(){var x,w=this
w.az()
x=w.a
x.toString
x=B.c0Y(x.$ti.c)
w.e=x
w.CV()},
aO(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5e()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fM(D.xT,x.b,x.c,x.d,x.$ti)}w.CV()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.uk(d,x)},
l(){this.a5e()
this.an()},
CV(){var x,w=this
w.d=w.a.c.lB(new A.bIM(w),new A.bIN(w),new A.bIO(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fM(D.ET,x.b,x.c,x.d,x.$ti)},
a5e(){var x=this.d
if(x!=null){x.av(0)
this.d=null}}}
A.Xv.prototype={
uk(d,e){return this.e.$2(d,e)}}
A.ali.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.alg.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pJ.prototype={
eW(){var x=this,w=x.d
return B.ab(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.i3(1000*w.a+w.b)],y.w,y.b)}}
A.dP.prototype={
eW(){var x,w,v,u=this,t=u.r
t=B.i3(1000*t.a+t.b)
x=u.w
x=B.i3(1000*x.a+x.b)
w=u.x
v=B.T(w).h("H<1,a2<c,@>>")
w=B.Q(new B.H(w,new A.baQ(),v),v.h("aA.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pJ(@)","a2<c,@>(pJ)"])
A.bIM.prototype={
$1(d){var x=this.a
x.u(new A.bIL(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bIL.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fM(C.EU,this.b,null,null,w.$ti.h("fM<1>"))},
$S:0}
A.bIO.prototype={
$2(d,e){var x=this.a
x.u(new A.bIJ(x,d,e))},
$S:16}
A.bIJ.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fM(C.EU,null,this.b,this.c,w.$ti.h("fM<1>"))},
$S:0}
A.bIN.prototype={
$0(){var x=this.a
x.u(new A.bIK(x))},
$S:0}
A.bIK.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fM(D.lY,x.b,x.c,x.d,x.$ti)},
$S:0}
A.baP.prototype={
$1(d){var x,w="createdAt",v=B.fg(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lg:C.wn,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pJ(u,t,x,v.i(0,w) instanceof B.hj?B.lA(y.F.a(v.i(0,w)).gku()):new B.bi(Date.now(),0,!1))},
$S:z+0}
A.baQ.prototype={
$1(d){return d.eW()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.uj,B.M)
x(A.a3K,B.U)
w(B.iR,[A.bIM,A.baP,A.baQ])
w(B.kY,[A.bIL,A.bIJ,A.bIN,A.bIK])
x(A.bIO,B.kZ)
x(A.Xv,A.uj)
w(B.q4,[A.ali,A.alg])
w(B.B,[A.pJ,A.dP])})()
B.nE(b.typeUniverse,JSON.parse('{"uj":{"M":[],"d":[]},"a3K":{"U":["uj<1,2>"]},"Xv":{"uj":["1","fM<1>"],"M":[],"d":[],"uj.T":"1","uj.S":"fM<1>"}}'))
var y={B:B.a9("a2<@,@>"),w:B.a9("c"),v:B.a9("pJ"),F:B.a9("hj"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.EU=new B.Ia(2,"active")
C.GH=new B.as(58737,"MaterialIcons",null,!0)
C.wn=new A.alg(0,"customer")
C.lg=new A.alg(1,"admin")
C.ia=new A.ali(0,"open")
C.nl=new A.ali(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cEI","P2",()=>B.tr())})()};
(a=>{a["snDb33rEZnBQjt/ujrnGXicvvGw="]=a.current})($__dart_deferred_initializers__);