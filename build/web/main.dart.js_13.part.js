((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,D,A={
b9Y(d,e,f){return new A.Xv(d,e,null,f.h("Xv<0>"))},
uj:function uj(){},
a3I:function a3I(d){var _=this
_.d=null
_.e=$
_.c=_.a=null
_.$ti=d},
bII:function bII(d){this.a=d},
bIH:function bIH(d,e){this.a=d
this.b=e},
bIK:function bIK(d){this.a=d},
bIF:function bIF(d,e,f){this.a=d
this.b=e
this.c=f},
bIJ:function bIJ(d){this.a=d},
bIG:function bIG(d){this.a=d},
Xv:function Xv(d,e,f,g){var _=this
_.e=d
_.c=e
_.a=f
_.$ti=g},
bXx(d,e){var x,w,v,u,t,s,r="createdAt",q="updatedAt",p=J.aa(d),o=p.i(d,"customerId")
if(o==null)o=""
x=p.i(d,"customerName")
if(x==null)x=""
w=p.i(d,"customerPhone")
if(w==null)w=""
v=p.i(d,"category")
if(v==null)v="\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0627\u0645"
u=J.f(p.i(d,"status"),"closed")?C.nk:C.i9
t=p.i(d,r) instanceof B.hj?B.ly(y.F.a(p.i(d,r)).gku()):new B.bi(Date.now(),0,!1)
s=p.i(d,q) instanceof B.hj?B.ly(y.F.a(p.i(d,q)).gku()):new B.bi(Date.now(),0,!1)
p=y.d.a(p.i(d,"messages"))
if(p==null)p=[]
return new A.dP(e,o,x,w,v,u,t,s,J.d7(p,new A.baL(),y.v).da(0))},
alf:function alf(d,e){this.a=d
this.b=e},
ald:function ald(d,e){this.a=d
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
baL:function baL(){},
baM:function baM(){}},C
J=c[1]
B=c[0]
D=c[2]
A=a.updateHolder(c[19],A)
C=c[34]
A.uj.prototype={
U(){return new A.a3I(this.$ti.h("a3I<uj.T,uj.S>"))}}
A.a3I.prototype={
aq(){var x,w=this
w.az()
x=w.a
x.toString
x=B.c0T(x.$ti.c)
w.e=x
w.CT()},
aO(d){var x,w=this
w.bz(d)
if(d.c!==w.a.c){if(w.d!=null){w.a5e()
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.xT,x.b,x.c,x.d,x.$ti)}w.CT()}},
A(d){var x,w=this.a
w.toString
x=this.e
x===$&&B.b()
return w.uj(d,x)},
l(){this.a5e()
this.am()},
CT(){var x,w=this
w.d=w.a.c.lB(new A.bII(w),new A.bIJ(w),new A.bIK(w))
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.ET,x.b,x.c,x.d,x.$ti)},
a5e(){var x=this.d
if(x!=null){x.av(0)
this.d=null}}}
A.Xv.prototype={
uj(d,e){return this.e.$2(d,e)}}
A.alf.prototype={
L(){return"SupportTicketStatus."+this.b}}
A.ald.prototype={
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
v=B.T(w).h("H<1,a2<c,@>>")
w=B.Q(new B.H(w,new A.baM(),v),v.h("aA.E"))
return B.ab(["customerId",u.b,"customerName",u.c,"customerPhone",u.d,"category",u.e,"status",u.f.b,"createdAt",t,"updatedAt",x,"messages",w],y.w,y.b)}}
var z=a.updateTypes(["pJ(@)","a2<c,@>(pJ)"])
A.bII.prototype={
$1(d){var x=this.a
x.u(new A.bIH(x,d))},
$S(){return this.a.$ti.h("~(1)")}}
A.bIH.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EU,this.b,null,null,w.$ti.h("fK<1>"))},
$S:0}
A.bIK.prototype={
$2(d,e){var x=this.a
x.u(new A.bIF(x,d,e))},
$S:16}
A.bIF.prototype={
$0(){var x=this.a,w=x.a
w.toString
x.e===$&&B.b()
x.e=new B.fK(C.EU,null,this.b,this.c,w.$ti.h("fK<1>"))},
$S:0}
A.bIJ.prototype={
$0(){var x=this.a
x.u(new A.bIG(x))},
$S:0}
A.bIG.prototype={
$0(){var x,w=this.a
w.a.toString
x=w.e
x===$&&B.b()
w.e=new B.fK(D.lX,x.b,x.c,x.d,x.$ti)},
$S:0}
A.baL.prototype={
$1(d){var x,w="createdAt",v=B.fg(y.B.a(d),y.w,y.b),u=J.f(v.i(0,"senderRole"),"admin")?C.lf:C.wn,t=v.i(0,"senderName")
if(t==null)t=""
x=v.i(0,"text")
if(x==null)x=""
return new A.pJ(u,t,x,v.i(0,w) instanceof B.hj?B.ly(y.F.a(v.i(0,w)).gku()):new B.bi(Date.now(),0,!1))},
$S:z+0}
A.baM.prototype={
$1(d){return d.eW()},
$S:z+1};(function inheritance(){var x=a.inherit,w=a.inheritMany
x(A.uj,B.M)
x(A.a3I,B.U)
w(B.iR,[A.bII,A.baL,A.baM])
w(B.kY,[A.bIH,A.bIF,A.bIJ,A.bIG])
x(A.bIK,B.kZ)
x(A.Xv,A.uj)
w(B.q4,[A.alf,A.ald])
w(B.B,[A.pJ,A.dP])})()
B.nD(b.typeUniverse,JSON.parse('{"uj":{"M":[],"d":[]},"a3I":{"U":["uj<1,2>"]},"Xv":{"uj":["1","fK<1>"],"M":[],"d":[],"uj.T":"1","uj.S":"fK<1>"}}'))
var y={B:B.a9("a2<@,@>"),w:B.a9("c"),v:B.a9("pJ"),F:B.a9("hj"),b:B.a9("@"),d:B.a9("n<@>?")};(function constants(){C.EU=new B.Ia(2,"active")
C.GG=new B.as(58737,"MaterialIcons",null,!0)
C.wn=new A.ald(0,"customer")
C.lf=new A.ald(1,"admin")
C.i9=new A.alf(0,"open")
C.nk=new A.alf(1,"closed")})();(function lazyInitializers(){var x=a.lazyFinal
x($,"cEB","P3",()=>B.tr())})()};
(a=>{a["wDke0PHO1rRpurxJE/mZQGG4o7w="]=a.current})($__dart_deferred_initializers__);