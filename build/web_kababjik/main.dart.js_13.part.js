((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8H(d,e,f){return new A.WN(d,e,null,f.h("WN<0>"))},
tV:function tV(){},
a2M:function a2M(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bHh:function bHh(d){this.a=d},
bHg:function bHg(d,e){this.a=d
this.b=e},
bHj:function bHj(d){this.a=d},
bHe:function bHe(d,e,f){this.a=d
this.b=e
this.c=f},
bHi:function bHi(d){this.a=d},
bHf:function bHf(d){this.a=d},
WN:function WN(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bVa(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a7(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nj:C.i2
t=p.i(d,r) instanceof B.hx?B.m7(y.F.a(p.i(d,r)).gl1()):new B.bQ(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hx?B.m7(y.F.a(p.i(d,q)).gl1()):new B.bQ(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dL(e,o,x,w,v,u,t,s,J.dd(p,new A.b9m(),y.v).cZ(0))},
aki:function aki(d,e){this.a=d
this.b=e},
akg:function akg(d,e){this.a=d
this.b=e},
px:function px(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dL:function dL(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b9m:function b9m(){},
b9n:function b9n(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[33]
A.tV.prototype={
W(){return new A.a2M(this.$ti.h("a2M<tV.T,tV.S>"))}}
A.a2M.prototype={
ar(){var x,w=this
w.aD()
x=w.a
x.toString
x=B.bZF(x.$ti.c)
w.e=x
w.CA()},
aO(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4w()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xQ,x.b,x.c,x.d,x.$ti)}w.CA()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zF(d,x)},
m(){this.a4w()
this.aq()},
CA(){var x,w=this
w.d=w.a.c.m7(new A.bHh(w),new A.bHi(w),new A.bHj(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.Ez,x.b,x.c,x.d,x.$ti)},
a4w(){var x=this.d
if(x!=null){x.aC(0)
this.d=null}}}
A.WN.prototype={
zF(d,e){return this.e.$2(d,e)}}
A.aki.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akg.prototype={
L(){return"SupportSenderRole."+this.b}}
A.px.prototype={
eQ(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.ix(1000*w.a+w.b)],y.w,y.b)}}
A.dL.prototype={
eQ(){var x,w,v,u=this,t=u.r
t=B.ix(1000*t.a+t.b)
x=u.w
x=B.ix(1000*x.a+x.b)
w=u.x
v=B.T(w).h("F<1,a4<c,@>>")
w=B.P(new B.F(w,new A.b9n(),v),v.h("az.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["px(@)","a4<c,@>(px)"])
A.bHh.prototype={
$1(d){var x=this.a
x.u(new A.bHg(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bHg.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EA,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bHj.prototype={
$2(d,e){var x=this.a
x.u(new A.bHe(x,d,e))},
$S:16}
A.bHe.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EA,null,this.b,this.c,w.$ti.h("fK<1>"))},
$S:0}
A.bHi.prototype={
$0(){var x=this.a
x.u(new A.bHf(x))},
$S:0}
A.bHf.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.lY,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9m.prototype={
$1(d){var x,w="createdAt",v=B.eZ(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lg:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.px(u,t,x,v.i(0,w) instanceof B.hx?B.m7(y.F.a(v.i(0,w)).gl1()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9n.prototype={
$1(d){return d.eQ()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tV,B.O)
x(A.a2M,B.X)
w(B.i_,[A.bHh,A.b9m,A.b9n])
w(B.kQ,[A.bHg,A.bHe,A.bHi,A.bHf])
x(A.bHj,B.ks)
x(A.WN,A.tV)
w(B.rv,[A.aki,A.akg])
w(B.A,[A.px,A.dL])})()
B.nv(b.typeUniverse,JSON.parse('{"tV":{"O":[],"d":[]},"a2M":{"X":["tV<1,2>"]},"WN":{"tV":["1","fK<1>"],"O":[],"d":[],"tV.T":"1","tV.S":"fK<1>"}}'))
var y={B:B.a8("a4<@,@>"),w:B.a8("c"),v:B.a8("px"),F:B.a8("hx"),b:B.a8("@"),d:B.a8("n<@>?")};(function constants(){C.EA=new B.HI(2,"active")
C.Gp=new B.ai(58737,"MaterialIcons",null,!0)
C.wl=new A.akg(0,"customer")
C.lg=new A.akg(1,"admin")
C.i2=new A.aki(0,"open")
C.nj=new A.aki(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cBG","Ov",()=>B.qx())})()};
(a=>{a["/bcV1Kx6qUvYF5MdvwYt1FRHmc0="]=a.current})($__dart_deferred_initializers__);