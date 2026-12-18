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
c2T(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b3(0,f)
if(e==null)return d.b3(0,1-f)
x=A.bWx(d.a,d.qO(),e.a,e.qO(),f)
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
if(l==null){x=A.bWo(n.e)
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
l=new A.C0()
v=$.cb.cH().Shader
u=A.aCn(q,u)
q=A.bRs(w)
s=A.aCJ(s)
r=r!=null?A.aCI(r):m
l.a=A.j_(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aCZ().lU(n,l,l)
n.z=l}else{$.ap()
v=l.a
l=l.b
p=new A.C0()
o=$.cb.cH().Shader
l=A.aCn(v,l)
u=A.aCn(q,u)
q=A.bRs(w)
s=A.aCJ(s)
v=r!=null?A.aCI(r):m
if(v==null)v=m
p.a=A.j_(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aCZ().lU(n,p,p)
n.z=p
l=p}}return l}}
D.w2.prototype={
wu(d,e,f){var x,w=this,v=w.d.a2(f).Hs(e),u=e.ghG(),t=w.a,s=w.qO(),r=w.Vw(e,f),q=w.r
q=q==null?null:q.a2(f).Hs(e)
x=e.ghG()
A.bWN(t,s)
r=r!=null?A.xr(r):null
return new D.aMO(v,w.e*u,t,s,w.f,r,q,w.w*x)},
ef(d,e){return this.wu(0,e,null)},
b3(d,e){var x=this,w=x.a,v=A.T(w).h("E<1,J>")
w=A.P(new A.E(w,new D.b1F(e),v),v.h("az.E"))
return new D.w2(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
No(d){var x=this
return new D.w2(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f5(d,e){if(y.a.b(d))return D.c2T(d,this,e)
return this.Ra(d,e)},
eW(d,e){if(y.a.b(d))return D.c2T(this,d,e)
return this.Rb(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.G(x))return!1
return e instanceof D.w2&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e5(e.a,x.a)&&A.e5(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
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
x(D.aMO,A.aaT)
x(D.w2,A.S6)
x(D.b1F,A.hR)})()
var y={o:A.aa("J"),h:A.aa("z<c>"),a:A.aa("w2?")};(function constants(){C.Fd=new A.a_(16,0,16,16)
C.a5v=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6s=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6k=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6i=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6R=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5C=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6Q=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5O=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6n=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5R=new A.J(1,1,0.43529411764705883,0,B.n)
C.asA=new A.cK([50,C.a5v,100,C.a6s,200,C.a6k,300,C.a6i,400,C.a6R,500,C.a5C,600,C.a6Q,700,C.a5O,800,C.a6n,900,C.a5R],A.aa("cK<m,J>"))
C.j5=new A.tw(C.asA,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["kZc5tGKRvLXfAa9m3b61HpS6vIg="]=a.current})($__dart_deferred_initializers__);