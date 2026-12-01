((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b6Z(d,e,f){return new A.W9(d,e,null,f.h("W9<0>"))},
tF:function tF(){},
a1T:function a1T(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bDl:function bDl(d){this.a=d},
bDk:function bDk(d,e){this.a=d
this.b=e},
bDn:function bDn(d){this.a=d},
bDi:function bDi(d,e,f){this.a=d
this.b=e
this.c=f},
bDm:function bDm(d){this.a=d},
bDj:function bDj(d){this.a=d},
W9:function W9(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bQR(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a8(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.mS:C.hJ
t=p.i(d,r) instanceof B.i0?B.nI(y.F.a(p.i(d,r)).glN()):new B.cE(Date.now(),0,!1)
s=p.i(d,q) instanceof B.i0?B.nI(y.F.a(p.i(d,q)).glN()):new B.cE(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dE(e,o,x,w,v,u,t,s,J.dp(p,new A.b7G(),y.v).cN(0))},
ajd:function ajd(d,e){this.a=d
this.b=e},
ajb:function ajb(d,e){this.a=d
this.b=e},
pf:function pf(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dE:function dE(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b7G:function b7G(){},
b7H:function b7H(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tF.prototype={
Z(){return new A.a1T(this.$ti.h("a1T<tF.T,tF.S>"))}}
A.a1T.prototype={
au(){var x,w=this
w.aH()
x=w.a
x.toString
x=B.bVc(x.$ti.c)
w.e=x
w.BW()},
aQ(d){var x,w=this
w.bs(d)
if(d.c!==w.a.c){if(w.d!=null){w.a2Z()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.xl,x.b,x.c,x.d,x.$ti)}w.BW()}},
E(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.z7(d,x)},
m(){this.a2Z()
this.ar()},
BW(){var x,w=this
w.d=w.a.c.lM(new A.bDl(w),new A.bDm(w),new A.bDn(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.Ec,x.b,x.c,x.d,x.$ti)},
a2Z(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.W9.prototype={
z7(d,e){return this.e.$2(d,e)}}
A.ajd.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ajb.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pf.prototype={
eP(){var x=this,w=x.d
return B.aj(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ik(1000*w.a+w.b)],y.w,y.b)}}
A.dE.prototype={
eP(){var x,w,v,u=this,t=u.r
t=B.ik(1000*t.a+t.b)
x=u.w
x=B.ik(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a7<c,@>>")
w=B.P(new B.G(w,new A.b7H(),v),v.h("ay.E"))
return B.aj(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pf(@)","a7<c,@>(pf)"])
A.bDl.prototype={
$1(d){var x=this.a
x.u(new A.bDk(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bDk.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fu(C.Ed,this.b,null,null,w.$ti.h("fu<1>"))},
$S:0}
A.bDn.prototype={
$2(d,e){var x=this.a
x.u(new A.bDi(x,d,e))},
$S:15}
A.bDi.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fu(C.Ed,null,this.b,this.c,w.$ti.h("fu<1>"))},
$S:0}
A.bDm.prototype={
$0(){var x=this.a
x.u(new A.bDj(x))},
$S:0}
A.bDj.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.lw,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b7G.prototype={
$1(d){var x,w="createdAt",v=B.fN(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.kT:C.vS,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pf(u,t,x,v.i(0,w) instanceof B.i0?B.nI(y.F.a(v.i(0,w)).glN()):new B.cE(Date.now(),0,!1))},
$S:z+0}
A.b7H.prototype={
$1(d){return d.eP()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tF,B.R)
x(A.a1T,B.X)
w(B.hG,[A.bDl,A.b7G,A.b7H])
w(B.kC,[A.bDk,A.bDi,A.bDm,A.bDj])
x(A.bDn,B.kf)
x(A.W9,A.tF)
w(B.rc,[A.ajd,A.ajb])
w(B.A,[A.pf,A.dE])})()
B.nl(b.typeUniverse,JSON.parse('{"tF":{"R":[],"d":[]},"a1T":{"X":["tF<1,2>"]},"W9":{"tF":["1","fu<1>"],"R":[],"d":[],"tF.T":"1","tF.S":"fu<1>"}}'))
var y={B:B.a9("a7<@,@>"),w:B.a9("c"),v:B.a9("pf"),F:B.a9("i0"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.Ed=new B.Hj(2,"active")
C.FY=new B.ai(58737,"MaterialIcons",null,!0)
C.vS=new A.ajb(0,"customer")
C.kT=new A.ajb(1,"admin")
C.hJ=new A.ajd(0,"open")
C.mS=new A.ajd(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cwS","O_",()=>B.qi())})()};
(a=>{a["OFSdB3Hfsk0hAJ9npm4NTrbW8eI="]=a.current})($__dart_deferred_initializers__);