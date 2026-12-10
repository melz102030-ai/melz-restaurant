((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aLu:function aLu(d,e,f,g,h,i,j,k){var _=this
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
bZA(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.bo(0,f)
if(e==null)return d.bo(0,1-f)
x=A.bSn(d.a,d.qs(),e.a,e.qs(),f)
w=A.ru(d.d,e.d,f)
w.toString
v=A.am(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.ru(d.r,e.r,f)
r=A.am(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.vN(w,v,t,s,r,x.a,x.b,u)},
vN:function vN(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b03:function b03(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[30]
D.aLu.prototype={
gVD(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bSe(n.e)
w=new Float32Array(A.ir(n.f))
l=n.x
if(l!=null)v=l.k(0,n.c)&&n.y===0
else v=!0
u=n.c
t=n.d
s=n.r
r=n.w
q=u.a
u=u.b
if(v){$.ao()
l=new A.BD()
v=$.c2.cp().Shader
u=A.aB0(q,u)
q=A.bNi(w)
s=A.aBn(s)
r=r!=null?A.aBm(r):m
l.a=A.iM(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aBE().lz(n,l,l)
n.z=l}else{$.ao()
v=l.a
l=l.b
p=new A.BD()
o=$.c2.cp().Shader
l=A.aB0(v,l)
u=A.aB0(q,u)
q=A.bNi(w)
s=A.aBn(s)
v=r!=null?A.aBm(r):m
if(v==null)v=m
p.a=A.iM(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aBE().lz(n,p,p)
n.z=p
l=p}}return l}}
D.vN.prototype={
vY(d,e,f){var x,w=this,v=w.d.a3(f).Gz(e),u=e.gho(),t=w.a,s=w.qs(),r=w.U7(e,f),q=w.r
q=q==null?null:q.a3(f).Gz(e)
x=e.gho()
A.bSD(t,s)
r=r!=null?A.x2(r):null
return new D.aLu(v,w.e*u,t,s,w.f,r,q,w.w*x)},
e3(d,e){return this.vY(0,e,null)},
bo(d,e){var x=this,w=x.a,v=A.T(w).h("G<1,J>")
w=A.P(new A.G(w,new D.b03(e),v),v.h("ay.E"))
return new D.vN(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
Mh(d){var x=this
return new D.vN(x.d,x.e,x.f,x.r,x.w,A.bK(x.a.length,d,!1,y.o),x.b,x.c)},
eO(d,e){if(y.a.b(d))return D.bZA(d,this,e)
return this.PR(d,e)},
eG(d,e){if(y.a.b(d))return D.bZA(this,d,e)
return this.PS(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.at(e)!==A.F(x))return!1
return e instanceof D.vN&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.dS(e.a,x.a)&&A.dS(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gD(d){var x=this,w=A.cm(x.a),v=x.b
v=v==null?null:A.cm(v)
return A.a_(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.a(["center: "+x.d.j(0),"radius: "+A.l5(x.e),"colors: "+A.o(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.o(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.l5(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aN(w,", ")+")"}}
var z=a.updateTypes([])
D.b03.prototype={
$1(d){var x=A.V(null,d,this.a)
x.toString
return x},
$S:82};(function inheritance(){var x=a.inherit
x(D.aLu,A.a9P)
x(D.vN,A.RB)
x(D.b03,A.hJ)})()
var y={o:A.a9("J"),h:A.a9("z<c>"),a:A.a9("vN?")};(function constants(){C.EQ=new A.Z(16,0,16,16)
C.a4K=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.m)
C.a5H=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.m)
C.a5z=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.m)
C.a5x=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.m)
C.a65=new A.J(1,1,0.792156862745098,0.1568627450980392,B.m)
C.a4R=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.m)
C.a64=new A.J(1,1,0.7019607843137254,0,B.m)
C.a52=new A.J(1,1,0.6274509803921569,0,B.m)
C.a5C=new A.J(1,1,0.5607843137254902,0,B.m)
C.a55=new A.J(1,1,0.43529411764705883,0,B.m)
C.arM=new A.cP([50,C.a4K,100,C.a5H,200,C.a5z,300,C.a5x,400,C.a65,500,C.a4R,600,C.a64,700,C.a52,800,C.a5C,900,C.a55],A.a9("cP<l,J>"))
C.iO=new A.tg(C.arM,1,1,0.7568627450980392,0.027450980392156862,B.m)})()};
(a=>{a["3G/gNI8tjJwyBp8nBBDD8A+TU4w="]=a.current})($__dart_deferred_initializers__);