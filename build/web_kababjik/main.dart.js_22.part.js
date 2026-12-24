((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aNj:function aNj(d,e,f,g,h,i,j,k){var _=this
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
c3h(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b5(0,f)
if(e==null)return d.b5(0,1-f)
x=A.bX6(d.a,d.qS(),e.a,e.qS(),f)
w=A.rJ(d.d,e.d,f)
w.toString
v=A.ao(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rJ(d.r,e.r,f)
r=A.ao(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.wa(w,v,t,s,r,x.a,x.b,u)},
wa:function wa(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b2k:function b2k(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[34]
D.aNj.prototype={
gX3(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bWY(n.e)
w=new Float32Array(A.iH(n.f))
l=n.x
if(l!=null)v=l.k(0,n.c)&&n.y===0
else v=!0
u=n.c
t=n.d
s=n.r
r=n.w
q=u.a
u=u.b
if(v){$.ar()
l=new A.C9()
v=$.cb.cH().Shader
u=A.aCR(q,u)
q=A.bRY(w)
s=A.aDc(s)
r=r!=null?A.aDb(r):m
l.a=A.j5(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aDu().lT(n,l,l)
n.z=l}else{$.ar()
v=l.a
l=l.b
p=new A.C9()
o=$.cb.cH().Shader
l=A.aCR(v,l)
u=A.aCR(q,u)
q=A.bRY(w)
s=A.aDc(s)
v=r!=null?A.aDb(r):m
if(v==null)v=m
p.a=A.j5(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aDu().lT(n,p,p)
n.z=p
l=p}}return l}}
D.wa.prototype={
wz(d,e,f){var x,w=this,v=w.d.a2(f).Hs(e),u=e.ghK(),t=w.a,s=w.qS(),r=w.Vu(e,f),q=w.r
q=q==null?null:q.a2(f).Hs(e)
x=e.ghK()
A.bXm(t,s)
r=r!=null?A.xw(r):null
return new D.aNj(v,w.e*u,t,s,w.f,r,q,w.w*x)},
ei(d,e){return this.wz(0,e,null)},
b5(d,e){var x=this,w=x.a,v=A.T(w).i("G<1,J>")
w=A.R(new A.G(w,new D.b2k(e),v),v.i("aB.E"))
return new D.wa(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
No(d){var x=this
return new D.wa(x.d,x.e,x.f,x.r,x.w,A.bM(x.a.length,d,!1,y.o),x.b,x.c)},
f6(d,e){if(y.a.b(d))return D.c3h(d,this,e)
return this.Ra(d,e)},
eX(d,e){if(y.a.b(d))return D.c3h(this,d,e)
return this.Rb(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.H(x))return!1
return e instanceof D.wa&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e7(e.a,x.a)&&A.e7(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cr(x.a),v=x.b
v=v==null?null:A.cr(v)
return A.a3(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.ll(x.e),"colors: "+A.u(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.u(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.ll(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aS(w,", ")+")"}}
var z=a.updateTypes([])
D.b2k.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:88};(function inheritance(){var x=a.inherit
x(D.aNj,A.abb)
x(D.wa,A.Sd)
x(D.b2k,A.i3)})()
var y={o:A.a6("J"),h:A.a6("z<d>"),a:A.a6("wa?")};(function constants(){C.a5I=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6E=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6w=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6u=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a72=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5P=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a71=new A.J(1,1,0.7019607843137254,0,B.n)
C.a60=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6z=new A.J(1,1,0.5607843137254902,0,B.n)
C.a62=new A.J(1,1,0.43529411764705883,0,B.n)
C.asR=new A.cH([50,C.a5I,100,C.a6E,200,C.a6w,300,C.a6u,400,C.a72,500,C.a5P,600,C.a71,700,C.a60,800,C.a6z,900,C.a62],A.a6("cH<m,J>"))
C.j6=new A.tx(C.asR,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["ZzK2GVxiTWYGIFVXuZ74sCHROXw="]=a.current})($__dart_deferred_initializers__);