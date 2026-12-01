((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b6O(d,e,f){return new A.W5(d,e,null,f.h("W5<0>"))},
tA:function tA(){},
a1O:function a1O(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bD5:function bD5(d){this.a=d},
bD4:function bD4(d,e){this.a=d
this.b=e},
bD7:function bD7(d){this.a=d},
bD2:function bD2(d,e,f){this.a=d
this.b=e
this.c=f},
bD6:function bD6(d){this.a=d},
bD3:function bD3(d){this.a=d},
W5:function W5(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bQr(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a6(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.mQ:C.hG
t=p.i(d,r) instanceof B.hS?B.nF(y.F.a(p.i(d,r)).glN()):new B.cD(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hS?B.nF(y.F.a(p.i(d,q)).glN()):new B.cD(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dD(e,o,x,w,v,u,t,s,J.dk(p,new A.b7v(),y.v).cM(0))},
aj5:function aj5(d,e){this.a=d
this.b=e},
aj3:function aj3(d,e){this.a=d
this.b=e},
pc:function pc(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dD:function dD(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b7v:function b7v(){},
b7w:function b7w(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[32]
A.tA.prototype={
Z(){return new A.a1O(this.$ti.h("a1O<tA.T,tA.S>"))}}
A.a1O.prototype={
au(){var x,w=this
w.aH()
x=w.a
x.toString
x=B.bUO(x.$ti.c)
w.e=x
w.BN()},
aQ(d){var x,w=this
w.bs(d)
if(d.c!==w.a.c){if(w.d!=null){w.a2V()
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.xj,x.b,x.c,x.d,x.$ti)}w.BN()}},
E(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.a()
return w.z3(d,x)},
m(){this.a2V()
this.ar()},
BN(){var x,w=this
w.d=w.a.c.lM(new A.bD5(w),new A.bD6(w),new A.bD7(w))
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.E7,x.b,x.c,x.d,x.$ti)},
a2V(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.W5.prototype={
z3(d,e){return this.e.$2(d,e)}}
A.aj5.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.aj3.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pc.prototype={
eR(){var x=this,w=x.d
return B.ag(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ij(1000*w.a+w.b)],y.w,y.b)}}
A.dD.prototype={
eR(){var x,w,v,u=this,t=u.r
t=B.ij(1000*t.a+t.b)
x=u.w
x=B.ij(1000*x.a+x.b)
w=u.x
v=B.T(w).h("H<1,a5<c,@>>")
w=B.P(new B.H(w,new A.b7w(),v),v.h("ay.E"))
return B.ag(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pc(@)","a5<c,@>(pc)"])
A.bD5.prototype={
$1(d){var x=this.a
x.u(new A.bD4(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bD4.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.a()
x.e=new B.fs(C.E8,this.b,null,null,w.$ti.h("fs<1>"))},
$S:0}
A.bD7.prototype={
$2(d,e){var x=this.a
x.u(new A.bD2(x,d,e))},
$S:14}
A.bD2.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.a()
x.e=new B.fs(C.E8,null,this.b,this.c,w.$ti.h("fs<1>"))},
$S:0}
A.bD6.prototype={
$0(){var x=this.a
x.u(new A.bD3(x))},
$S:0}
A.bD3.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.lv,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b7v.prototype={
$1(d){var x,w="createdAt",v=B.fL(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.kR:C.vP,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pc(u,t,x,v.i(0,w) instanceof B.hS?B.nF(y.F.a(v.i(0,w)).glN()):new B.cD(Date.now(),0,!1))},
$S:z+0}
A.b7w.prototype={
$1(d){return d.eR()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tA,B.R)
x(A.a1O,B.X)
w(B.hF,[A.bD5,A.b7v,A.b7w])
w(B.kz,[A.bD4,A.bD2,A.bD6,A.bD3])
x(A.bD7,B.kd)
x(A.W5,A.tA)
w(B.r8,[A.aj5,A.aj3])
w(B.A,[A.pc,A.dD])})()
B.ni(b.typeUniverse,JSON.parse('{"tA":{"R":[],"d":[]},"a1O":{"X":["tA<1,2>"]},"W5":{"tA":["1","fs<1>"],"R":[],"d":[],"tA.T":"1","tA.S":"fs<1>"}}'))
var y={B:B.a9("a5<@,@>"),w:B.a9("c"),v:B.a9("pc"),F:B.a9("hS"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.E8=new B.Hd(2,"active")
C.FQ=new B.ah(58737,"MaterialIcons",null,!0)
C.vP=new A.aj3(0,"customer")
C.kR=new A.aj3(1,"admin")
C.hG=new A.aj5(0,"open")
C.mQ=new A.aj5(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cwu","O_",()=>B.qf())})()};
(a=>{a["xbQ9OjBA7hV8DVUQy6cAAt5/i+o="]=a.current})($__dart_deferred_initializers__);