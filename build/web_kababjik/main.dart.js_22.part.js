((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aNN:function aNN(d,e,f,g,h,i,j,k){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.r=h
_.w=i
_.x=j
_.y=k
_.z=null
_.a=!1},
c4x(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b3(0,f)
if(e==null)return d.b3(0,1-f)
x=A.bYj(d.a,d.r3(),e.a,e.r3(),f)
w=A.rS(d.d,e.d,f)
w.toString
v=A.ap(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rS(d.r,e.r,f)
r=A.ap(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.wj(w,v,t,s,r,x.a,x.b,u)},
wj:function wj(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b2P:function b2P(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[34]
D.aNN.prototype={
gXp(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bYa(n.e)
w=new Float32Array(A.iJ(n.f))
l=n.x
if(l!=null)v=l.k(0,n.c)&&n.y===0
else v=!0
u=n.c
t=n.d
s=n.r
r=n.w
q=u.a
u=u.b
if(v){$.as()
l=new A.Cj()
v=$.ce.cP().Shader
u=A.aDm(q,u)
q=A.bTa(w)
s=A.aDH(s)
r=r!=null?A.aDG(r):m
l.a=A.j5(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aDZ().m4(n,l,l)
n.z=l}else{$.as()
v=l.a
l=l.b
p=new A.Cj()
o=$.ce.cP().Shader
l=A.aDm(v,l)
u=A.aDm(q,u)
q=A.bTa(w)
s=A.aDH(s)
v=r!=null?A.aDG(r):m
if(v==null)v=m
p.a=A.j5(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aDZ().m4(n,p,p)
n.z=p
l=p}}return l}}
D.wj.prototype={
wK(d,e,f){var x,w=this,v=w.d.a2(f).HM(e),u=e.ghT(),t=w.a,s=w.r3(),r=w.VR(e,f),q=w.r
q=q==null?null:q.a2(f).HM(e)
x=e.ghT()
A.bYz(t,s)
r=r!=null?A.xE(r):null
return new D.aNN(v,w.e*u,t,s,w.f,r,q,w.w*x)},
eo(d,e){return this.wK(0,e,null)},
b3(d,e){var x=this,w=x.a,v=A.U(w).h("G<1,J>")
w=A.R(new A.G(w,new D.b2P(e),v),v.h("aA.E"))
return new D.wj(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
NQ(d){var x=this
return new D.wj(x.d,x.e,x.f,x.r,x.w,A.bQ(x.a.length,d,!1,y.o),x.b,x.c)},
fd(d,e){if(y.a.b(d))return D.c4x(d,this,e)
return this.Rt(d,e)},
f2(d,e){if(y.a.b(d))return D.c4x(this,d,e)
return this.Ru(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.av(e)!==A.H(x))return!1
return e instanceof D.wj&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.eb(e.a,x.a)&&A.eb(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cv(x.a),v=x.b
v=v==null?null:A.cv(v)
return A.a3(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.ln(x.e),"colors: "+A.u(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.u(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.ln(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aS(w,", ")+")"}}
var z=a.updateTypes([])
D.b2P.prototype={
$1(d){var x=A.Y(null,d,this.a)
x.toString
return x},
$S:88};(function inheritance(){var x=a.inherit
x(D.aNN,A.abF)
x(D.wj,A.Sv)
x(D.b2P,A.i9)})()
var y={o:A.a6("J"),h:A.a6("z<d>"),a:A.a6("wj?")};(function constants(){C.a62=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6Z=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6R=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6P=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a7n=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a69=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a7m=new A.J(1,1,0.7019607843137254,0,B.n)
C.a6l=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6U=new A.J(1,1,0.5607843137254902,0,B.n)
C.a6n=new A.J(1,1,0.43529411764705883,0,B.n)
C.atb=new A.cJ([50,C.a62,100,C.a6Z,200,C.a6R,300,C.a6P,400,C.a7n,500,C.a69,600,C.a7m,700,C.a6l,800,C.a6U,900,C.a6n],A.a6("cJ<m,J>"))
C.je=new A.tH(C.atb,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["KYeRu34CvYreFnY5WGXxgbuaBRw="]=a.current})($__dart_deferred_initializers__);