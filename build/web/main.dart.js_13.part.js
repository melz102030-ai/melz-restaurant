((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
baL(d,e,f){return new A.XK(d,e,null,f.h("XK<0>"))},
uq:function uq(){},
a3X:function a3X(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bK7:function bK7(d){this.a=d},
bK6:function bK6(d,e){this.a=d
this.b=e},
bK9:function bK9(d){this.a=d},
bK4:function bK4(d,e,f){this.a=d
this.b=e
this.c=f},
bK8:function bK8(d){this.a=d},
bK5:function bK5(d){this.a=d},
XK:function XK(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bZ4(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nr:C.ie
t=p.i(d,r) instanceof B.hl?B.lz(y.F.a(p.i(d,r)).gkw()):new B.bj(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hl?B.lz(y.F.a(p.i(d,q)).gkw()):new B.bj(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dR(e,o,x,w,v,u,t,s,J.cS(p,new A.bby(),y.v).cZ(0))},
aly:function aly(d,e){this.a=d
this.b=e},
alw:function alw(d,e){this.a=d
this.b=e},
pM:function pM(d,e,f,g){var _=this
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
bby:function bby(){},
bbz:function bbz(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[34]
A.uq.prototype={
S(){return new A.a3X(this.$ti.h("a3X<uq.T,uq.S>"))}}
A.a3X.prototype={
ap(){var x,w=this
w.aw()
x=w.a
x.toString
x=B.c2s(x.$ti.c)
w.e=x
w.D0()},
aP(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5s()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fr(D.y3,x.b,x.c,x.d,x.$ti)}w.D0()}},
v(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.ul(d,x)},
l(){this.a5s()
this.ai()},
D0(){var x,w=this
w.d=w.a.c.lC(new A.bK7(w),new A.bK8(w),new A.bK9(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fr(D.F2,x.b,x.c,x.d,x.$ti)},
a5s(){var x=this.d
if(x!=null){x.av(0)
this.d=null}}}
A.XK.prototype={
ul(d,e){return this.e.$2(d,e)}}
A.aly.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.alw.prototype={
L(){return"SupportSenderRole."+this.b}}
A.pM.prototype={
eX(){var x=this,w=x.d
return B.ad(["senderRole",x.a.b,"senderName",x.b,"text",x.c,"createdAt",B.i5(1000*w.a+w.b)],y.w,y.b)}}
A.dR.prototype={
eX(){var x,w,v,u=this,t=u.r
t=B.i5(1000*t.a+t.b)
x=u.w
x=B.i5(1000*x.a+x.b)
w=u.x
v=B.S(w).h("H<1,a1<c,@>>")
w=B.Q(new B.H(w,new A.bbz(),v),v.h("aB.E"))
return B.ad(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pM(@)","a1<c,@>(pM)"])
A.bK7.prototype={
$1(d){var x=this.a
x.u(new A.bK6(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bK6.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fr(C.F3,this.b,null,null,w.$ti.h("fr<1>"))},
$S:0}
A.bK9.prototype={
$2(d,e){var x=this.a
x.u(new A.bK4(x,d,e))},
$S:16}
A.bK4.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fr(C.F3,null,this.b,this.c,w.$ti.h("fr<1>"))},
$S:0}
A.bK8.prototype={
$0(){var x=this.a
x.u(new A.bK5(x))},
$S:0}
A.bK5.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fr(D.k8,x.b,x.c,x.d,x.$ti)},
$S:0}
A.bby.prototype={
$1(d){var x,w="createdAt",v=B.fg(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.ln:C.wx,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pM(u,t,x,v.i(0,w) instanceof B.hl?B.lz(y.F.a(v.i(0,w)).gkw()):new B.bj(Date.now(),0,!1))},
$S:z+0}
A.bbz.prototype={
$1(d){return d.eX()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.uq,B.K)
x(A.a3X,B.U)
w(B.iU,[A.bK7,A.bby,A.bbz])
w(B.kZ,[A.bK6,A.bK4,A.bK8,A.bK5])
x(A.bK9,B.l_)
x(A.XK,A.uq)
w(B.q7,[A.aly,A.alw])
w(B.B,[A.pM,A.dR])})()
B.nF(b.typeUniverse,JSON.parse('{"uq":{"K":[],"d":[]},"a3X":{"U":["uq<1,2>"]},"XK":{"uq":["1","fr<1>"],"K":[],"d":[],"uq.T":"1","uq.S":"fr<1>"}}'))
var y={B:B.a9("a1<@,@>"),w:B.a9("c"),v:B.a9("pM"),F:B.a9("hl"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.F3=new B.Ii(2,"active")
C.GP=new B.as(58737,"MaterialIcons",null,!0)
C.wx=new A.alw(0,"customer")
C.ln=new A.alw(1,"admin")
C.ie=new A.aly(0,"open")
C.nr=new A.aly(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cGi","Pi",()=>B.tx())})()};
(a=>{a["AOB0YVJKKyw+B2nXnPlVpdm3hho="]=a.current})($__dart_deferred_initializers__);