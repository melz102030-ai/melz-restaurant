((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aMO:function aMO(d,e,f,g,h,i,j,k){var _=this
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
c2W(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b4(0,f)
if(e==null)return d.b4(0,1-f)
x=A.bWC(d.a,d.qP(),e.a,e.qP(),f)
w=A.rL(d.d,e.d,f)
w.toString
v=A.an(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rL(d.r,e.r,f)
r=A.an(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.w5(w,v,t,s,r,x.a,x.b,u)},
w5:function w5(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b1F:function b1F(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[31]
D.aMO.prototype={
gX3(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bWt(n.e)
w=new Float32Array(A.iC(n.f))
l=n.x
if(l!=null)v=l.k(0,n.c)&&n.y===0
else v=!0
u=n.c
t=n.d
s=n.r
r=n.w
q=u.a
u=u.b
if(v){$.ap()
l=new A.C1()
v=$.cb.cH().Shader
u=A.aCm(q,u)
q=A.bRu(w)
s=A.aCI(s)
r=r!=null?A.aCH(r):m
l.a=A.j0(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aCY().lU(n,l,l)
n.z=l}else{$.ap()
v=l.a
l=l.b
p=new A.C1()
o=$.cb.cH().Shader
l=A.aCm(v,l)
u=A.aCm(q,u)
q=A.bRu(w)
s=A.aCI(s)
v=r!=null?A.aCH(r):m
if(v==null)v=m
p.a=A.j0(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aCY().lU(n,p,p)
n.z=p
l=p}}return l}}
D.w5.prototype={
wu(d,e,f){var x,w=this,v=w.d.a2(f).Hs(e),u=e.ghG(),t=w.a,s=w.qP(),r=w.Vw(e,f),q=w.r
q=q==null?null:q.a2(f).Hs(e)
x=e.ghG()
A.bWS(t,s)
r=r!=null?A.xs(r):null
return new D.aMO(v,w.e*u,t,s,w.f,r,q,w.w*x)},
eg(d,e){return this.wu(0,e,null)},
b4(d,e){var x=this,w=x.a,v=A.T(w).h("F<1,J>")
w=A.P(new A.F(w,new D.b1F(e),v),v.h("az.E"))
return new D.w5(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
No(d){var x=this
return new D.w5(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f5(d,e){if(y.a.b(d))return D.c2W(d,this,e)
return this.Ra(d,e)},
eV(d,e){if(y.a.b(d))return D.c2W(this,d,e)
return this.Rb(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.G(x))return!1
return e instanceof D.w5&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e4(e.a,x.a)&&A.e4(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cs(x.a),v=x.b
v=v==null?null:A.cs(v)
return A.a3(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.lh(x.e),"colors: "+A.p(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.p(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.lh(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aP(w,", ")+")"}}
var z=a.updateTypes([])
D.b1F.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:96};(function inheritance(){var x=a.inherit
x(D.aMO,A.aaR)
x(D.w5,A.S5)
x(D.b1F,A.i_)})()
var y={o:A.a8("J"),h:A.a8("z<c>"),a:A.a8("w5?")};(function constants(){C.Fd=new A.a_(16,0,16,16)
C.a5x=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6u=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6m=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6k=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6T=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5E=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6S=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5Q=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6p=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5T=new A.J(1,1,0.43529411764705883,0,B.n)
C.asE=new A.cK([50,C.a5x,100,C.a6u,200,C.a6m,300,C.a6k,400,C.a6T,500,C.a5E,600,C.a6S,700,C.a5Q,800,C.a6p,900,C.a5T],A.a8("cK<m,J>"))
C.j6=new A.tw(C.asE,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["hft9Odu/CIP/vDa84Jf1lfatghk="]=a.current})($__dart_deferred_initializers__);