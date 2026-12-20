((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b8W(d,e,f){return new A.WP(d,e,null,f.h("WP<0>"))},
tU:function tU(){},
a2M:function a2M(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bGm:function bGm(d){this.a=d},
bGl:function bGl(d,e){this.a=d
this.b=e},
bGo:function bGo(d){this.a=d},
bGj:function bGj(d,e,f){this.a=d
this.b=e
this.c=f},
bGn:function bGn(d){this.a=d},
bGk:function bGk(d){this.a=d},
WP:function WP(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bUE(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.a9(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nh:C.i3
t=p.i(d,r) instanceof B.hi?B.lq(y.F.a(p.i(d,r)).gkm()):new B.bQ(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hi?B.lq(y.F.a(p.i(d,q)).gkm()):new B.bQ(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dK(e,o,x,w,v,u,t,s,J.dc(p,new A.b9B(),y.v).d1(0))},
akp:function akp(d,e){this.a=d
this.b=e},
akn:function akn(d,e){this.a=d
this.b=e},
pu:function pu(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
dK:function dK(d,e,f,g,h,i,j,k,l){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i
_.r=j
_.w=k
_.x=l},
b9B:function b9B(){},
b9C:function b9C(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[20],A)
C=c[35]
A.tU.prototype={
W(){return new A.a2M(this.$ti.h("a2M<tU.T,tU.S>"))}}
A.a2M.prototype={
ar(){var x,w=this
w.aC()
x=w.a
x.toString
x=B.bZ0(x.$ti.c)
w.e=x
w.Cx()},
aN(d){var x,w=this
w.by(d)
if(d.c!==w.a.c){if(w.d!=null){w.a4s()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.xQ,x.b,x.c,x.d,x.$ti)}w.Cx()}},
B(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.zG(d,x)},
m(){this.a4s()
this.ap()},
Cx(){var x,w=this
w.d=w.a.c.m4(new A.bGm(w),new A.bGn(w),new A.bGo(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.Et,x.b,x.c,x.d,x.$ti)},
a4s(){var x=this.d
if(x!=null){x.az(0)
this.d=null}}}
A.WP.prototype={
zG(d,e){return this.e.$2(d,e)}}
A.akp.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.akn.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pu.prototype={
eP(){var x=this,w=x.d
return B.ab(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.iz(1000*w.a+w.b)],y.w,y.b)}}
A.dK.prototype={
eP(){var x,w,v,u=this,t=u.r
t=B.iz(1000*t.a+t.b)
x=u.w
x=B.iz(1000*x.a+x.b)
w=u.x
v=B.T(w).h("G<1,a4<d,@>>")
w=B.Q(new B.G(w,new A.b9C(),v),v.h("ay.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pu(@)","a4<d,@>(pu)"])
A.bGm.prototype={
$1(d){var x=this.a
x.u(new A.bGl(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bGl.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fI(C.Eu,this.b,null,null,w.$ti.h("fI<1>"))},
$S:0}
A.bGo.prototype={
$2(d,e){var x=this.a
x.u(new A.bGj(x,d,e))},
$S:16}
A.bGj.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fI(C.Eu,null,this.b,this.c,w.$ti.h("fI<1>"))},
$S:0}
A.bGn.prototype={
$0(){var x=this.a
x.u(new A.bGk(x))},
$S:0}
A.bGk.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fI(D.lW,x.b,x.c,x.d,x.$ti)},
$S:0}
A.b9B.prototype={
$1(d){var x,w="createdAt",v=B.f9(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lb:C.wl,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pu(u,t,x,v.i(0,w) instanceof B.hi?B.lq(y.F.a(v.i(0,w)).gkm()):new B.bQ(Date.now(),0,!1))},
$S:z+0}
A.b9C.prototype={
$1(d){return d.eP()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.tU,B.M)
x(A.a2M,B.X)
w(B.i_,[A.bGm,A.b9B,A.b9C])
w(B.kP,[A.bGl,A.bGj,A.bGn,A.bGk])
x(A.bGo,B.kr)
x(A.WP,A.tU)
w(B.pP,[A.akp,A.akn])
w(B.A,[A.pu,A.dK])})()
B.ns(b.typeUniverse,JSON.parse('{"tU":{"M":[],"c":[]},"a2M":{"X":["tU<1,2>"]},"WP":{"tU":["1","fI<1>"],"M":[],"c":[],"tU.T":"1","tU.S":"fI<1>"}}'))
var y={B:B.a7("a4<@,@>"),w:B.a7("d"),v:B.a7("pu"),F:B.a7("hi"),b:B.a7("@"),d:B.a7("n<@>?")};(function constants(){C.Eu=new B.HI(2,"active")
C.Gk=new B.ap(58737,"MaterialIcons",null,!0)
C.wl=new A.akn(0,"customer")
C.lb=new A.akn(1,"admin")
C.i3=new A.akp(0,"open")
C.nh=new A.akp(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cB9","Ow",()=>B.t1())})()};
(a=>{a["GQWVxQnyQ+/Fq+K9GVM23WeCfgw="]=a.current})($__dart_deferred_initializers__);