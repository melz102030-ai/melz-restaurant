((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aMV:function aMV(d,e,f,g,h,i,j,k){var _=this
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
c3e(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.b4(0,f)
if(e==null)return d.b4(0,1-f)
x=A.bWY(d.a,d.qO(),e.a,e.qO(),f)
w=A.rK(d.d,e.d,f)
w.toString
v=A.ap(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rK(d.r,e.r,f)
r=A.ap(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.w8(w,v,t,s,r,x.a,x.b,u)},
w8:function w8(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b1L:function b1L(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[33]
D.aMV.prototype={
gX2(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bWP(n.e)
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
l=new A.C0()
v=$.ce.cH().Shader
u=A.aCr(q,u)
q=A.bRO(w)
s=A.aCN(s)
r=r!=null?A.aCM(r):m
l.a=A.j1(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aD3().lU(n,l,l)
n.z=l}else{$.aq()
v=l.a
l=l.b
p=new A.C0()
o=$.ce.cH().Shader
l=A.aCr(v,l)
u=A.aCr(q,u)
q=A.bRO(w)
s=A.aCN(s)
v=r!=null?A.aCM(r):m
if(v==null)v=m
p.a=A.j1(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aD3().lU(n,p,p)
n.z=p
l=p}}return l}}
D.w8.prototype={
ww(d,e,f){var x,w=this,v=w.d.a2(f).Hq(e),u=e.ghH(),t=w.a,s=w.qO(),r=w.Vv(e,f),q=w.r
q=q==null?null:q.a2(f).Hq(e)
x=e.ghH()
A.bXd(t,s)
r=r!=null?A.xu(r):null
return new D.aMV(v,w.e*u,t,s,w.f,r,q,w.w*x)},
eh(d,e){return this.ww(0,e,null)},
b4(d,e){var x=this,w=x.a,v=A.S(w).h("F<1,J>")
w=A.P(new A.F(w,new D.b1L(e),v),v.h("ay.E"))
return new D.w8(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
Nl(d){var x=this
return new D.w8(x.d,x.e,x.f,x.r,x.w,A.bL(x.a.length,d,!1,y.o),x.b,x.c)},
f6(d,e){if(y.a.b(d))return D.c3e(d,this,e)
return this.R9(d,e)},
eX(d,e){if(y.a.b(d))return D.c3e(this,d,e)
return this.Ra(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.au(e)!==A.G(x))return!1
return e instanceof D.w8&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.e6(e.a,x.a)&&A.e6(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gE(d){var x=this,w=A.cs(x.a),v=x.b
v=v==null?null:A.cs(v)
return A.a3(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.lh(x.e),"colors: "+A.u(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.u(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.lh(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aP(w,", ")+")"}}
var z=a.updateTypes([])
D.b1L.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:92};(function inheritance(){var x=a.inherit
x(D.aMV,A.aaW)
x(D.w8,A.S8)
x(D.b1L,A.i_)})()
var y={o:A.a7("J"),h:A.a7("z<c>"),a:A.a7("w8?")};(function constants(){C.a5D=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.n)
C.a6A=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.n)
C.a6s=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.n)
C.a6q=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.n)
C.a6Z=new A.J(1,1,0.792156862745098,0.1568627450980392,B.n)
C.a5K=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.n)
C.a6Y=new A.J(1,1,0.7019607843137254,0,B.n)
C.a5W=new A.J(1,1,0.6274509803921569,0,B.n)
C.a6v=new A.J(1,1,0.5607843137254902,0,B.n)
C.a5Z=new A.J(1,1,0.43529411764705883,0,B.n)
C.asI=new A.cK([50,C.a5D,100,C.a6A,200,C.a6s,300,C.a6q,400,C.a6Z,500,C.a5K,600,C.a6Y,700,C.a5W,800,C.a6v,900,C.a5Z],A.a7("cK<l,J>"))
C.j7=new A.tv(C.asI,1,1,0.7568627450980392,0.027450980392156862,B.n)})()};
(a=>{a["e30IG6Ar0bJom1dkP09DbEfFCfs="]=a.current})($__dart_deferred_initializers__);