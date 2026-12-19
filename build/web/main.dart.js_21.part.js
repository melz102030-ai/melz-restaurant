((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aMS:function aMS(d,e,f,g,h,i,j,k){var _=this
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
c31(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b4(0,f)
if(e==null)return d.b4(0,1-f)
x=A.bWF(d.a,d.qO(),e.a,e.qO(),f)
w=A.rK(d.d,e.d,f)
w.toString
v=A.an(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rK(d.r,e.r,f)
r=A.an(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.w4(w,v,t,s,r,x.a,x.b,u)},
w4:function w4(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b1I:function b1I(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[31]
D.aMS.prototype={
gX3(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bWw(n.e)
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
if(v){$.aq()
l=new A.C0()
v=$.cc.cH().Shader
u=A.aCq(q,u)
q=A.bRy(w)
s=A.aCM(s)
r=r!=null?A.aCL(r):m
l.a=A.j1(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aD1().lV(n,l,l)
n.z=l}else{$.aq()
v=l.a
l=l.b
p=new A.C0()
o=$.cc.cH().Shader
l=A.aCq(v,l)
u=A.aCq(q,u)
q=A.bRy(w)
s=A.aCM(s)
v=r!=null?A.aCL(r):m
if(v==null)v=m
p.a=A.j1(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aD1().lV(n,p,p)
n.z=p
l=p}}return l}}
D.w4.prototype={
wv(d,e,f){var x,w=this,v=w.d.a2(f).Hs(e),u=e.ghG(),t=w.a,s=w.qO(),r=w.Vw(e,f),q=w.r
q=q==null?null:q.a2(f).Hs(e)
x=e.ghG()
A.bWV(t,s)
r=r!=null?A.xt(r):null
return new D.aMS(v,w.e*u,t,s,w.f,r,q,w.w*x)},
ef(d,e){return this.wv(0,e,null)},
b4(d,e){var x=this,w=x.a,v=A.T(w).h("E<1,J>")
w=A.P(new A.E(w,new D.b1I(e),v),v.h("az.E"))
return new D.w4(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
No(d){var x=this
return new D.w4(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f5(d,e){if(y.a.b(d))return D.c31(d,this,e)
return this.Ra(d,e)},
eW(d,e){if(y.a.b(d))return D.c31(this,d,e)
return this.Rb(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.G(x))return!1
return e instanceof D.w4&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e5(e.a,x.a)&&A.e5(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cr(x.a),v=x.b
v=v==null?null:A.cr(v)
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
D.b1I.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:83};(function inheritance(){var x=a.inherit
x(D.aMS,A.aaX)
x(D.w4,A.S9)
x(D.b1I,A.hR)})()
var y={o:A.aa("J"),h:A.aa("z<c>"),a:A.aa("w4?")};(function constants(){C.Fc=new A.a_(16,0,16,16)
C.a5A=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6x=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6p=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6n=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6W=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5H=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6V=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5T=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6s=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5W=new A.J(1,1,0.43529411764705883,0,B.n)
C.asK=new A.cK([50,C.a5A,100,C.a6x,200,C.a6p,300,C.a6n,400,C.a6W,500,C.a5H,600,C.a6V,700,C.a5T,800,C.a6s,900,C.a5W],A.aa("cK<m,J>"))
C.j8=new A.tv(C.asK,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["u4ZQtQSyqJAUaPtZ7y0ZsRd0CT4="]=a.current})($__dart_deferred_initializers__);