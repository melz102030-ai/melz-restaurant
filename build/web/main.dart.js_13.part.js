((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b6G(d,e,f){return new A.W1(d,e,null,f.h("W1<0>"))},
tA:function tA(){},
a1K:function a1K(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bCY:function bCY(d){this.a=d},
bCX:function bCX(d,e){this.a=d
this.b=e},
bD_:function bD_(d){this.a=d},
bCV:function bCV(d,e,f){this.a=d
this.b=e
this.c=f},
bCZ:function bCZ(d){this.a=d},
bCW:function bCW(d){this.a=d},
W1:function W1(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bQi(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a6(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.mP:C.hG
t=p.i(d,r) instanceof B.hR?B.nF(y.F.a(p.i(d,r)).glL()):new B.cD(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hR?B.nF(y.F.a(p.i(d,q)).glL()):new B.cD(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dD(e,o,x,w,v,u,t,s,J.dk(p,new A.b7n(),y.v).cM(0))},
aj0:function aj0(d,e){this.a=d
this.b=e},
aiZ:function aiZ(d,e){this.a=d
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
b7n:function b7n(){},
b7o:function b7o(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[32]
A.tA.prototype={
Z(){return new A.a1K(this.$ti.h("a1K<tA.T,tA.S>"))}}
A.a1K.prototype={
au(){var x,w=this
w.aH()
x=w.a
x.toString
x=B.bUE(x.$ti.c)
w.e=x
w.BM()},
aQ(d){var x,w=this
w.bs(d)
if(d.c!==w.a.c){if(w.d!=null){w.a2U()
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.xj,x.b,x.c,x.d,x.$ti)}w.BM()}},
E(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.a()
return w.z2(d,x)},
m(){this.a2U()
this.ar()},
BM(){var x,w=this
w.d=w.a.c.lK(new A.bCY(w),new A.bCZ(w),new A.bD_(w))
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.E7,x.b,x.c,x.d,x.$ti)},
a2U(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.W1.prototype={
z2(d,e){return this.e.$2(d,e)}}
A.aj0.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.aiZ.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pc.prototype={
f_(){var x=this,w=x.d
return B.ag(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ih(1000*w.a+w.b)],y.w,y.b)}}
A.dD.prototype={
f_(){var x,w,v,u=this,t=u.r
t=B.ih(1000*t.a+t.b)
x=u.w
x=B.ih(1000*x.a+x.b)
w=u.x
v=B.T(w).h("H<1,a5<c,@>>")
w=B.P(new B.H(w,new A.b7o(),v),v.h("ax.E"))
return B.ag(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pc(@)","a5<c,@>(pc)"])
A.bCY.prototype={
$1(d){var x=this.a
x.u(new A.bCX(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bCX.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.a()
x.e=new B.fs(C.E8,this.b,null,null,w.$ti.h("fs<1>"))},
$S:0}
A.bD_.prototype={
$2(d,e){var x=this.a
x.u(new A.bCV(x,d,e))},
$S:14}
A.bCV.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.a()
x.e=new B.fs(C.E8,null,this.b,this.c,w.$ti.h("fs<1>"))},
$S:0}
A.bCZ.prototype={
$0(){var x=this.a
x.u(new A.bCW(x))},
$S:0}
A.bCW.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.a()
w.e=new B.fs(D.lu,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b7n.prototype={
$1(d){var x,w="createdAt",v=B.h_(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.kR:C.vO,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pc(u,t,x,v.i(0,w) instanceof B.hR?B.nF(y.F.a(v.i(0,w)).glL()):new B.cD(Date.now(),0,!1))},
$S:z+0}
A.b7o.prototype={
$1(d){return d.f_()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tA,B.R)
x(A.a1K,B.X)
w(B.hF,[A.bCY,A.b7n,A.b7o])
w(B.ky,[A.bCX,A.bCV,A.bCZ,A.bCW])
x(A.bD_,B.kc)
x(A.W1,A.tA)
w(B.r8,[A.aj0,A.aiZ])
w(B.A,[A.pc,A.dD])})()
B.ni(b.typeUniverse,JSON.parse('{"tA":{"R":[],"d":[]},"a1K":{"X":["tA<1,2>"]},"W1":{"tA":["1","fs<1>"],"R":[],"d":[],"tA.T":"1","tA.S":"fs<1>"}}'))
var y={B:B.a9("a5<@,@>"),w:B.a9("c"),v:B.a9("pc"),F:B.a9("hR"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.E8=new B.Ha(2,"active")
C.FQ=new B.ah(58737,"MaterialIcons",null,!0)
C.vO=new A.aiZ(0,"customer")
C.kR=new A.aiZ(1,"admin")
C.hG=new A.aj0(0,"open")
C.mP=new A.aj0(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cwk","NY",()=>B.qf())})()};
(a=>{a["aqGfWc6/J7QbELA3eSJZ5VzVCmU="]=a.current})($__dart_deferred_initializers__);