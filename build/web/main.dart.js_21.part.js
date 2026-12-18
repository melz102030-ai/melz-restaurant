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
c2S(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b3(0,f)
if(e==null)return d.b3(0,1-f)
x=A.bWw(d.a,d.qN(),e.a,e.qN(),f)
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
return new D.w2(w,v,t,s,r,x.a,x.b,u)},
w2:function w2(d,e,f,g,h,i,j,k){var _=this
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
if(l==null){x=A.bWn(n.e)
w=new Float32Array(A.iB(n.f))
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
l=new A.C_()
v=$.cb.cH().Shader
u=A.aCm(q,u)
q=A.bRr(w)
s=A.aCI(s)
r=r!=null?A.aCH(r):m
l.a=A.j_(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aCY().lU(n,l,l)
n.z=l}else{$.ap()
v=l.a
l=l.b
p=new A.C_()
o=$.cb.cH().Shader
l=A.aCm(v,l)
u=A.aCm(q,u)
q=A.bRr(w)
s=A.aCI(s)
v=r!=null?A.aCH(r):m
if(v==null)v=m
p.a=A.j_(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aCY().lU(n,p,p)
n.z=p
l=p}}return l}}
D.w2.prototype={
wt(d,e,f){var x,w=this,v=w.d.a2(f).Hs(e),u=e.ghG(),t=w.a,s=w.qN(),r=w.Vw(e,f),q=w.r
q=q==null?null:q.a2(f).Hs(e)
x=e.ghG()
A.bWM(t,s)
r=r!=null?A.xr(r):null
return new D.aMO(v,w.e*u,t,s,w.f,r,q,w.w*x)},
ef(d,e){return this.wt(0,e,null)},
b3(d,e){var x=this,w=x.a,v=A.T(w).h("E<1,J>")
w=A.P(new A.E(w,new D.b1F(e),v),v.h("az.E"))
return new D.w2(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
No(d){var x=this
return new D.w2(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f5(d,e){if(y.a.b(d))return D.c2S(d,this,e)
return this.Ra(d,e)},
eV(d,e){if(y.a.b(d))return D.c2S(this,d,e)
return this.Rb(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.G(x))return!1
return e instanceof D.w2&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e4(e.a,x.a)&&A.e4(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cs(x.a),v=x.b
v=v==null?null:A.cs(v)
return A.a2(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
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
x(D.w2,A.S5)
x(D.b1F,A.hR)})()
var y={o:A.aa("J"),h:A.aa("z<c>"),a:A.aa("w2?")};(function constants(){C.Fc=new A.a_(16,0,16,16)
C.a5u=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6r=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6j=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6h=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6Q=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5B=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6P=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5N=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6m=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5Q=new A.J(1,1,0.43529411764705883,0,B.n)
C.asz=new A.cK([50,C.a5u,100,C.a6r,200,C.a6j,300,C.a6h,400,C.a6Q,500,C.a5B,600,C.a6P,700,C.a5N,800,C.a6m,900,C.a5Q],A.aa("cK<m,J>"))
C.j5=new A.tw(C.asz,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["mj82Es1+5C6VYSRTIvCdQNDrEBI="]=a.current})($__dart_deferred_initializers__);