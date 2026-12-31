((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
baD(d,e,f){return new A.XG(d,e,null,f.h("XG<0>"))},
up:function up(){},
a3U:function a3U(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bJX:function bJX(d){this.a=d},
bJW:function bJW(d,e){this.a=d
this.b=e},
bJZ:function bJZ(d){this.a=d},
bJU:function bJU(d,e,f){this.a=d
this.b=e
this.c=f},
bJY:function bJY(d){this.a=d},
bJV:function bJV(d){this.a=d},
XG:function XG(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bYT(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nr:C.ic
t=p.i(d,r) instanceof B.hl?B.lz(y.F.a(p.i(d,r)).gkw()):new B.bj(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hl?B.lz(y.F.a(p.i(d,q)).gkw()):new B.bj(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dR(e,o,x,w,v,u,t,s,J.cW(p,new A.bbq(),y.v).d3(0))},
alu:function alu(d,e){this.a=d
this.b=e},
als:function als(d,e){this.a=d
this.b=e},
pL:function pL(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dR:function dR(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
bbq:function bbq(){},
bbr:function bbr(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[34]
A.up.prototype={
S(){return new A.a3U(this.$ti.h("a3U<up.T,up.S>"))}}
A.a3U.prototype={
ap(){var x,w=this
w.aw()
x=w.a
x.toString
x=B.c2g(x.$ti.c)
w.e=x
w.D0()},
aP(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5r()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.y2,x.b,x.c,x.d,x.$ti)}w.D0()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.ul(d,x)},
l(){this.a5r()
this.ai()},
D0(){var x,w=this
w.d=w.a.c.lC(new A.bJX(w),new A.bJY(w),new A.bJZ(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.F0,x.b,x.c,x.d,x.$ti)},
a5r(){var x=this.d
if(x!=null){x.av(0)
this.d=null}}}
A.XG.prototype={
ul(d,e){return this.e.$2(d,e)}}
A.alu.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.als.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pL.prototype={
eX(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.i5(1000*w.a+w.b)],y.w,y.b)}}
A.dR.prototype={
eX(){var x,w,v,u=this,t=u.r
t=B.i5(1000*t.a+t.b)
x=u.w
x=B.i5(1000*x.a+x.b)
w=u.x
v=B.S(w).h("H<1,a3<c,@>>")
w=B.Q(new B.H(w,new A.bbr(),v),v.h("aA.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pL(@)","a3<c,@>(pL)"])
A.bJX.prototype={
$1(d){var x=this.a
x.u(new A.bJW(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bJW.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fL(C.F1,this.b,null,null,w.$ti.h("fL<1>"))},
$S:0}
A.bJZ.prototype={
$2(d,e){var x=this.a
x.u(new A.bJU(x,d,e))},
$S:15}
A.bJU.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fL(C.F1,null,this.b,this.c,w.$ti.h("fL<1>"))},
$S:0}
A.bJY.prototype={
$0(){var x=this.a
x.u(new A.bJV(x))},
$S:0}
A.bJV.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.m2,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bbq.prototype={
$1(d){var x,w="createdAt",v=B.fg(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.ll:C.ww,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pL(u,t,x,v.i(0,w) instanceof B.hl?B.lz(y.F.a(v.i(0,w)).gkw()):new B.bj(Date.now(),0,!1))},
$S:z+0}
A.bbr.prototype={
$1(d){return d.eX()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.up,B.K)
x(A.a3U,B.U)
w(B.iT,[A.bJX,A.bbq,A.bbr])
w(B.kZ,[A.bJW,A.bJU,A.bJY,A.bJV])
x(A.bJZ,B.l_)
x(A.XG,A.up)
w(B.q6,[A.alu,A.als])
w(B.B,[A.pL,A.dR])})()
B.nF(b.typeUniverse,JSON.parse('{"up":{"K":[],"d":[]},"a3U":{"U":["up<1,2>"]},"XG":{"up":["1","fL<1>"],"K":[],"d":[],"up.T":"1","up.S":"fL<1>"}}'))
var y={B:B.a8("a3<@,@>"),w:B.a8("c"),v:B.a8("pL"),F:B.a8("hl"),b:B.a8("@"),d:B.a8("n<@>?")};(function constants(){C.F1=new B.Ih(2,"active")
C.GN=new B.as(58737,"MaterialIcons",null,!0)
C.ww=new A.als(0,"customer")
C.ll=new A.als(1,"admin")
C.ic=new A.alu(0,"open")
C.nr=new A.alu(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cG5","Pd",()=>B.tw())})()};
(a=>{a["IMYr09bCkJ1kKoDSBwFGFNK3i8E="]=a.current})($__dart_deferred_initializers__);