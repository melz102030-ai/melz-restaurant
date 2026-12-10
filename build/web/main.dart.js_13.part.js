((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b6Z(d,e,f){return new A.Wa(d,e,null,f.h("Wa<0>"))},
tF:function tF(){},
a1V:function a1V(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bDt:function bDt(d){this.a=d},
bDs:function bDs(d,e){this.a=d
this.b=e},
bDv:function bDv(d){this.a=d},
bDq:function bDq(d,e,f){this.a=d
this.b=e
this.c=f},
bDu:function bDu(d){this.a=d},
bDr:function bDr(d){this.a=d},
Wa:function Wa(d,e,f,g){var _=this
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
u=J.f(p.i(d,"status"),"closed")?C.mS:C.hK
t=p.i(d,r) instanceof B.hU?B.nJ(y.F.a(p.i(d,r)).glO()):new B.cE(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hU?B.nJ(y.F.a(p.i(d,q)).glO()):new B.cE(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dD(e,o,x,w,v,u,t,s,J.dm(p,new A.b7G(),y.v).cM(0))},
aje:function aje(d,e){this.a=d
this.b=e},
ajc:function ajc(d,e){this.a=d
this.b=e},
ph:function ph(d,e,f,g){var _=this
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
b7G:function b7G(){},
b7H:function b7H(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[32]
A.tF.prototype={
Z(){return new A.a1V(this.$ti.h("a1V<tF.T,tF.S>"))}}
A.a1V.prototype={
au(){var x,w=this
w.aH()
x=w.a
x.toString
x=B.bVd(x.$ti.c)
w.e=x
w.BM()},
aQ(d){var x,w=this
w.bs(d)
if(d.c!==w.a.c){if(w.d!=null){w.a2Z()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.xo,x.b,x.c,x.d,x.$ti)}w.BM()}},
E(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.z3(d,x)},
m(){this.a2Z()
this.ar()},
BM(){var x,w=this
w.d=w.a.c.lN(new A.bDt(w),new A.bDu(w),new A.bDv(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.Ee,x.b,x.c,x.d,x.$ti)},
a2Z(){var x=this.d
if(x!=null){x.aB(0)
this.d=null}}}
A.Wa.prototype={
z3(d,e){return this.e.$2(d,e)}}
A.aje.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ajc.prototype={
L(){return"SupportSenderRole."+this.b}}
A.ph.prototype={
eP(){var x=this,w=x.d
return B.al(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.il(1000*w.a+w.b)],y.w,y.b)}}
A.dD.prototype={
eP(){var x,w,v,u=this,t=u.r
t=B.il(1000*t.a+t.b)
x=u.w
x=B.il(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a7<c,@>>")
w=B.P(new B.G(w,new A.b7H(),v),v.h("ay.E"))
return B.al(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["ph(@)","a7<c,@>(ph)"])
A.bDt.prototype={
$1(d){var x=this.a
x.u(new A.bDs(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bDs.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fu(C.Ef,this.b,null,null,w.$ti.h("fu<1>"))},
$S:0}
A.bDv.prototype={
$2(d,e){var x=this.a
x.u(new A.bDq(x,d,e))},
$S:15}
A.bDq.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fu(C.Ef,null,this.b,this.c,w.$ti.h("fu<1>"))},
$S:0}
A.bDu.prototype={
$0(){var x=this.a
x.u(new A.bDr(x))},
$S:0}
A.bDr.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fu(D.lv,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b7G.prototype={
$1(d){var x,w="createdAt",v=B.fN(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.kS:C.vV,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.ph(u,t,x,v.i(0,w) instanceof B.hU?B.nJ(y.F.a(v.i(0,w)).glO()):new B.cE(Date.now(),0,!1))},
$S:z+0}
A.b7H.prototype={
$1(d){return d.eP()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tF,B.R)
x(A.a1V,B.X)
w(B.hI,[A.bDt,A.b7G,A.b7H])
w(B.kC,[A.bDs,A.bDq,A.bDu,A.bDr])
x(A.bDv,B.kf)
x(A.Wa,A.tF)
w(B.ra,[A.aje,A.ajc])
w(B.A,[A.ph,A.dD])})()
B.nl(b.typeUniverse,JSON.parse('{"tF":{"R":[],"d":[]},"a1V":{"X":["tF<1,2>"]},"Wa":{"tF":["1","fu<1>"],"R":[],"d":[],"tF.T":"1","tF.S":"fu<1>"}}'))
var y={B:B.a9("a7<@,@>"),w:B.a9("c"),v:B.a9("ph"),F:B.a9("hU"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.Ef=new B.Hh(2,"active")
C.FZ=new B.ah(58737,"MaterialIcons",null,!0)
C.vV=new A.ajc(0,"customer")
C.kS=new A.ajc(1,"admin")
C.hK=new A.aje(0,"open")
C.mS=new A.aje(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cwW","O1",()=>B.qg())})()};
(a=>{a["WhsQDTvYeOIUDt8QrcjZ3eRe+qY="]=a.current})($__dart_deferred_initializers__);