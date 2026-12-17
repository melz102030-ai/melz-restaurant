((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aML:function aML(d,e,f,g,h,i,j,k){var _=this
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
c2K(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b4(0,f)
if(e==null)return d.b4(0,1-f)
x=A.bWr(d.a,d.qP(),e.a,e.qP(),f)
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
return new D.w6(w,v,t,s,r,x.a,x.b,u)},
w6:function w6(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b1C:function b1C(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[31]
D.aML.prototype={
gX1(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bWi(n.e)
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
v=$.ca.cG().Shader
u=A.aCk(q,u)
q=A.bRj(w)
s=A.aCG(s)
r=r!=null?A.aCF(r):m
l.a=A.j0(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aCW().lT(n,l,l)
n.z=l}else{$.ap()
v=l.a
l=l.b
p=new A.C1()
o=$.ca.cG().Shader
l=A.aCk(v,l)
u=A.aCk(q,u)
q=A.bRj(w)
s=A.aCG(s)
v=r!=null?A.aCF(r):m
if(v==null)v=m
p.a=A.j0(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aCW().lT(n,p,p)
n.z=p
l=p}}return l}}
D.w6.prototype={
wt(d,e,f){var x,w=this,v=w.d.a2(f).Hq(e),u=e.ghG(),t=w.a,s=w.qP(),r=w.Vu(e,f),q=w.r
q=q==null?null:q.a2(f).Hq(e)
x=e.ghG()
A.bWH(t,s)
r=r!=null?A.xq(r):null
return new D.aML(v,w.e*u,t,s,w.f,r,q,w.w*x)},
eg(d,e){return this.wt(0,e,null)},
b4(d,e){var x=this,w=x.a,v=A.T(w).h("F<1,J>")
w=A.P(new A.F(w,new D.b1C(e),v),v.h("az.E"))
return new D.w6(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
Nm(d){var x=this
return new D.w6(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f4(d,e){if(y.a.b(d))return D.c2K(d,this,e)
return this.R7(d,e)},
eV(d,e){if(y.a.b(d))return D.c2K(this,d,e)
return this.R9(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.at(e)!==A.G(x))return!1
return e instanceof D.w6&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e3(e.a,x.a)&&A.e3(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cs(x.a),v=x.b
v=v==null?null:A.cs(v)
return A.a3(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.lh(x.e),"colors: "+A.o(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.o(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.lh(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aP(w,", ")+")"}}
var z=a.updateTypes([])
D.b1C.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:98};(function inheritance(){var x=a.inherit
x(D.aML,A.aaP)
x(D.w6,A.S3)
x(D.b1C,A.i0)})()
var y={o:A.a8("J"),h:A.a8("z<c>"),a:A.a8("w6?")};(function constants(){C.Fd=new A.a_(16,0,16,16)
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
C.j6=new A.tx(C.asE,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["HkYEabaZeOuEFy1ahjYQEyLqeVI="]=a.current})($__dart_deferred_initializers__);