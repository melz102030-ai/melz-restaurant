((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aMX:function aMX(d,e,f,g,h,i,j,k){var _=this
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
c2f(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b3(0,f)
if(e==null)return d.b3(0,1-f)
x=A.bW1(d.a,d.qP(),e.a,e.qP(),f)
w=A.rC(d.d,e.d,f)
w.toString
v=A.an(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rC(d.r,e.r,f)
r=A.an(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.w1(w,v,t,s,r,x.a,x.b,u)},
w1:function w1(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b1V:function b1V(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[34]
D.aMX.prototype={
gWX(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bVT(n.e)
w=new Float32Array(A.iD(n.f))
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
l=new A.BZ()
v=$.ca.cG().Shader
u=A.aCw(q,u)
q=A.bQV(w)
s=A.aCS(s)
r=r!=null?A.aCR(r):m
l.a=A.j_(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aD9().lT(n,l,l)
n.z=l}else{$.aq()
v=l.a
l=l.b
p=new A.BZ()
o=$.ca.cG().Shader
l=A.aCw(v,l)
u=A.aCw(q,u)
q=A.bQV(w)
s=A.aCS(s)
v=r!=null?A.aCR(r):m
if(v==null)v=m
p.a=A.j_(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aD9().lT(n,p,p)
n.z=p
l=p}}return l}}
D.w1.prototype={
wt(d,e,f){var x,w=this,v=w.d.a2(f).Hp(e),u=e.ghI(),t=w.a,s=w.qP(),r=w.Vo(e,f),q=w.r
q=q==null?null:q.a2(f).Hp(e)
x=e.ghI()
A.bWh(t,s)
r=r!=null?A.xm(r):null
return new D.aMX(v,w.e*u,t,s,w.f,r,q,w.w*x)},
ee(d,e){return this.wt(0,e,null)},
b3(d,e){var x=this,w=x.a,v=A.T(w).h("G<1,J>")
w=A.Q(new A.G(w,new D.b1V(e),v),v.h("ay.E"))
return new D.w1(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
Ng(d){var x=this
return new D.w1(x.d,x.e,x.f,x.r,x.w,A.bK(x.a.length,d,!1,y.o),x.b,x.c)},
f6(d,e){if(y.a.b(d))return D.c2f(d,this,e)
return this.R1(d,e)},
eX(d,e){if(y.a.b(d))return D.c2f(this,d,e)
return this.R2(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.H(x))return!1
return e instanceof D.w1&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e3(e.a,x.a)&&A.e3(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cq(x.a),v=x.b
v=v==null?null:A.cq(v)
return A.a0(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.li(x.e),"colors: "+A.u(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.u(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.li(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aQ(w,", ")+")"}}
var z=a.updateTypes([])
D.b1V.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:85};(function inheritance(){var x=a.inherit
x(D.aMX,A.aaX)
x(D.w1,A.S6)
x(D.b1V,A.hS)})()
var y={o:A.a7("J"),h:A.a7("z<d>"),a:A.a7("w1?")};(function constants(){C.a5z=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6v=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6n=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6l=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6U=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5G=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6T=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5S=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6q=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5U=new A.J(1,1,0.43529411764705883,0,B.n)
C.asC=new A.cJ([50,C.a5z,100,C.a6v,200,C.a6n,300,C.a6l,400,C.a6U,500,C.a5G,600,C.a6T,700,C.a5S,800,C.a6q,900,C.a5U],A.a7("cJ<m,J>"))
C.j5=new A.tq(C.asC,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["CHvYWMbRqNvpRvThWH9onJX3Ubw="]=a.current})($__dart_deferred_initializers__);