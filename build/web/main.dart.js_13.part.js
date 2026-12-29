((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
baj(d,e,f){return new A.Xx(d,e,null,f.h("Xx<0>"))},
um:function um(){},
a3K:function a3K(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bJk:function bJk(d){this.a=d},
bJj:function bJj(d,e){this.a=d
this.b=e},
bJm:function bJm(d){this.a=d},
bJh:function bJh(d,e,f){this.a=d
this.b=e
this.c=f},
bJl:function bJl(d){this.a=d},
bJi:function bJi(d){this.a=d},
Xx:function Xx(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bYc(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.np:C.ib
t=p.i(d,r) instanceof B.hk?B.ly(y.F.a(p.i(d,r)).gkw()):new B.bi(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hk?B.ly(y.F.a(p.i(d,q)).gkw()):new B.bi(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dP(e,o,x,w,v,u,t,s,J.d7(p,new A.bb6(),y.v).da(0))},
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
bb6:function bb6(){},
bb7:function bb7(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[34]
A.um.prototype={
S(){return new A.a3K(this.$ti.h("a3K<um.T,um.S>"))}}
A.a3K.prototype={
ap(){var x,w=this
w.aw()
x=w.a
x.toString
x=B.c1y(x.$ti.c)
w.e=x
w.CZ()},
aP(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5p()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.xY,x.b,x.c,x.d,x.$ti)}w.CZ()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.ul(d,x)},
l(){this.a5p()
this.ai()},
CZ(){var x,w=this
w.d=w.a.c.lC(new A.bJk(w),new A.bJl(w),new A.bJm(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.EX,x.b,x.c,x.d,x.$ti)},
a5p(){var x=this.d
if(x!=null){x.av(0)
this.d=null}}}
A.Xx.prototype={
ul(d,e){return this.e.$2(d,e)}}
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
v=B.S(w).h("H<1,a2<c,@>>")
w=B.Q(new B.H(w,new A.bb7(),v),v.h("aA.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pJ(@)","a2<c,@>(pJ)"])
A.bJk.prototype={
$1(d){var x=this.a
x.u(new A.bJj(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bJj.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fL(C.EY,this.b,null,null,w.$ti.h("fL<1>"))},
$S:0}
A.bJm.prototype={
$2(d,e){var x=this.a
x.u(new A.bJh(x,d,e))},
$S:16}
A.bJh.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fL(C.EY,null,this.b,this.c,w.$ti.h("fL<1>"))},
$S:0}
A.bJl.prototype={
$0(){var x=this.a
x.u(new A.bJi(x))},
$S:0}
A.bJi.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fL(D.m0,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bb6.prototype={
$1(d){var x,w="createdAt",v=B.fg(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lj:C.ws,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pJ(u,t,x,v.i(0,w) instanceof B.hk?B.ly(y.F.a(v.i(0,w)).gkw()):new B.bi(Date.now(),0,!1))},
$S:z+0}
A.bb7.prototype={
$1(d){return d.eW()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.um,B.M)
x(A.a3K,B.U)
w(B.iS,[A.bJk,A.bb6,A.bb7])
w(B.kZ,[A.bJj,A.bJh,A.bJl,A.bJi])
x(A.bJm,B.l_)
x(A.Xx,A.um)
w(B.q4,[A.ali,A.alg])
w(B.B,[A.pJ,A.dP])})()
B.nD(b.typeUniverse,JSON.parse('{"um":{"M":[],"d":[]},"a3K":{"U":["um<1,2>"]},"Xx":{"um":["1","fL<1>"],"M":[],"d":[],"um.T":"1","um.S":"fL<1>"}}'))
var y={B:B.a8("a2<@,@>"),w:B.a8("c"),v:B.a8("pJ"),F:B.a8("hk"),b:B.a8("@"),d:B.a8("n<@>?")};(function constants(){C.EY=new B.Ib(2,"active")
C.GJ=new B.as(58737,"MaterialIcons",null,!0)
C.ws=new A.alg(0,"customer")
C.lj=new A.alg(1,"admin")
C.ib=new A.ali(0,"open")
C.np=new A.ali(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cFh","P4",()=>B.tt())})()};
(a=>{a["yMYxaAG+sDCA5WGBw/+tQ0jPjjU="]=a.current})($__dart_deferred_initializers__);