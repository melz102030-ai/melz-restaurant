((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9P(d,e,f){return new A.Xk(d,e,null,f.h("Xk<0>"))},
ua:function ua(){},
a3x:function a3x(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bIe:function bIe(d){this.a=d},
bId:function bId(d,e){this.a=d
this.b=e},
bIg:function bIg(d){this.a=d},
bIb:function bIb(d,e,f){this.a=d
this.b=e
this.c=f},
bIf:function bIf(d){this.a=d},
bIc:function bIc(d){this.a=d},
Xk:function Xk(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bWL(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nm:C.ia
t=p.i(d,r) instanceof B.hk?B.lv(y.F.a(p.i(d,r)).gku()):new B.bm(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hk?B.lv(y.F.a(p.i(d,q)).gku()):new B.bm(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dO(e,o,x,w,v,u,t,s,J.dc(p,new A.bau(),y.v).d4(0))},
al8:function al8(d,e){this.a=d
this.b=e},
al6:function al6(d,e){this.a=d
this.b=e},
pF:function pF(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dO:function dO(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
bau:function bau(){},
bav:function bav(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[35]
A.ua.prototype={
U(){return new A.a3x(this.$ti.h("a3x<ua.T,ua.S>"))}}
A.a3x.prototype={
aq(){var x,w=this
w.aw()
x=w.a
x.toString
x=B.c0b(x.$ti.c)
w.e=x
w.CU()},
aN(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a58()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.xX,x.b,x.c,x.d,x.$ti)}w.CU()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.uj(d,x)},
m(){this.a58()
this.ao()},
CU(){var x,w=this
w.d=w.a.c.mj(new A.bIe(w),new A.bIf(w),new A.bIg(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.ET,x.b,x.c,x.d,x.$ti)},
a58(){var x=this.d
if(x!=null){x.aC(0)
this.d=null}}}
A.Xk.prototype={
uj(d,e){return this.e.$2(d,e)}}
A.al8.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.al6.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pF.prototype={
eW(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.hV(1000*w.a+w.b)],y.w,y.b)}}
A.dO.prototype={
eW(){var x,w,v,u=this,t=u.r
t=B.hV(1000*t.a+t.b)
x=u.w
x=B.hV(1000*x.a+x.b)
w=u.x
v=B.U(w).h("G<1,a4<d,@>>")
w=B.R(new B.G(w,new A.bav(),v),v.h("aA.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pF(@)","a4<d,@>(pF)"])
A.bIe.prototype={
$1(d){var x=this.a
x.u(new A.bId(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bId.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EU,this.b,null,null,w.$ti.h("fJ<1>"))},
$S:0}
A.bIg.prototype={
$2(d,e){var x=this.a
x.u(new A.bIb(x,d,e))},
$S:15}
A.bIb.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fJ(C.EU,null,this.b,this.c,w.$ti.h("fJ<1>"))},
$S:0}
A.bIf.prototype={
$0(){var x=this.a
x.u(new A.bIc(x))},
$S:0}
A.bIc.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fJ(D.m0,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bau.prototype={
$1(d){var x,w="createdAt",v=B.fb(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lj:C.wr,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pF(u,t,x,v.i(0,w) instanceof B.hk?B.lv(y.F.a(v.i(0,w)).gku()):new B.bm(Date.now(),0,!1))},
$S:z+0}
A.bav.prototype={
$1(d){return d.eW()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.ua,B.J)
x(A.a3x,B.V)
w(B.i1,[A.bIe,A.bau,A.bav])
w(B.kU,[A.bId,A.bIb,A.bIf,A.bIc])
x(A.bIg,B.ku)
x(A.Xk,A.ua)
w(B.q_,[A.al8,A.al6])
w(B.B,[A.pF,A.dO])})()
B.nz(b.typeUniverse,JSON.parse('{"ua":{"J":[],"c":[]},"a3x":{"V":["ua<1,2>"]},"Xk":{"ua":["1","fJ<1>"],"J":[],"c":[],"ua.T":"1","ua.S":"fJ<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("d"),v:B.a7("pF"),F:B.a7("hk"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.EU=new B.I_(2,"active")
C.GI=new B.ar(58737,"MaterialIcons",null,!0)
C.wr=new A.al6(0,"customer")
C.lj=new A.al6(1,"admin")
C.ia=new A.al8(0,"open")
C.nm=new A.al8(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cDH","OT",()=>B.ti())})()};
(a=>{a["DP/QKhKxZioxgNtHpkKLfSeFt+0="]=a.current})($__dart_deferred_initializers__);