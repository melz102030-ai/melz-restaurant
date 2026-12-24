((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9P(d,e,f){return new A.Xi(d,e,null,f.h("Xi<0>"))},
ua:function ua(){},
a3v:function a3v(d){var _=this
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
Xi:function Xi(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bWQ(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nl:C.ia
t=p.i(d,r) instanceof B.hk?B.lv(y.F.a(p.i(d,r)).gkt()):new B.bm(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hk?B.lv(y.F.a(p.i(d,q)).gkt()):new B.bm(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dO(e,o,x,w,v,u,t,s,J.dd(p,new A.bau(),y.v).d6(0))},
al7:function al7(d,e){this.a=d
this.b=e},
al5:function al5(d,e){this.a=d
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
U(){return new A.a3v(this.$ti.h("a3v<ua.T,ua.S>"))}}
A.a3v.prototype={
aq(){var x,w=this
w.aw()
x=w.a
x.toString
x=B.c0f(x.$ti.c)
w.e=x
w.CS()},
aN(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a59()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xX,x.b,x.c,x.d,x.$ti)}w.CS()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.uj(d,x)},
m(){this.a59()
this.ao()},
CS(){var x,w=this
w.d=w.a.c.mj(new A.bIe(w),new A.bIf(w),new A.bIg(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.ET,x.b,x.c,x.d,x.$ti)},
a59(){var x=this.d
if(x!=null){x.aC(0)
this.d=null}}}
A.Xi.prototype={
uj(d,e){return this.e.$2(d,e)}}
A.al7.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.al5.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pF.prototype={
eW(){var x=this,w=x.d
return B.ae(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.i2(1000*w.a+w.b)],y.w,y.b)}}
A.dO.prototype={
eW(){var x,w,v,u=this,t=u.r
t=B.i2(1000*t.a+t.b)
x=u.w
x=B.i2(1000*x.a+x.b)
w=u.x
v=B.U(w).h("G<1,a4<d,@>>")
w=B.R(new B.G(w,new A.bav(),v),v.h("aA.E"))
return B.ae(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pF(@)","a4<d,@>(pF)"])
A.bIe.prototype={
$1(d){var x=this.a
x.u(new A.bId(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bId.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EU,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bIg.prototype={
$2(d,e){var x=this.a
x.u(new A.bIb(x,d,e))},
$S:15}
A.bIb.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EU,null,this.b,this.c,w.$ti.h("fK<1>"))},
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
w.e=new B.fK(D.m_,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bau.prototype={
$1(d){var x,w="createdAt",v=B.fb(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.li:C.wr,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pF(u,t,x,v.i(0,w) instanceof B.hk?B.lv(y.F.a(v.i(0,w)).gkt()):new B.bm(Date.now(),0,!1))},
$S:z+0}
A.bav.prototype={
$1(d){return d.eW()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.ua,B.L)
x(A.a3v,B.V)
w(B.i9,[A.bIe,A.bau,A.bav])
w(B.kU,[A.bId,A.bIb,A.bIf,A.bIc])
x(A.bIg,B.kv)
x(A.Xi,A.ua)
w(B.q_,[A.al7,A.al5])
w(B.B,[A.pF,A.dO])})()
B.nz(b.typeUniverse,JSON.parse('{"ua":{"L":[],"c":[]},"a3v":{"V":["ua<1,2>"]},"Xi":{"ua":["1","fK<1>"],"L":[],"c":[],"ua.T":"1","ua.S":"fK<1>"}}'))
var y={B:B.a6("a4<@,@>"),w:B.a6("d"),v:B.a6("pF"),F:B.a6("hk"),b:B.a6("@"),d:B.a6("n<@>?")};(function constants(){C.EU=new B.I1(2,"active")
C.GI=new B.ar(58737,"MaterialIcons",null,!0)
C.wr=new A.al5(0,"customer")
C.li=new A.al5(1,"admin")
C.ia=new A.al7(0,"open")
C.nl=new A.al7(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cDK","OS",()=>B.ti())})()};
(a=>{a["QIUjWQ7Gu3YzqbC/2xZeOOV+vbo="]=a.current})($__dart_deferred_initializers__);