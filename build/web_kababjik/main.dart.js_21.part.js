((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,D={aLj:function aLj(d,e,f,g,h,i,j,k){var _=this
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
bZ5(d,e,f){var x,w,v,u,t,s,r
if(d==e)return d
if(d==null)return e.bo(0,f)
if(e==null)return d.bo(0,1-f)
x=A.bRQ(d.a,d.qq(),e.a,e.qq(),f)
w=A.rq(d.d,e.d,f)
w.toString
v=A.ak(d.e,e.e,f)
v.toString
v=Math.max(0,v)
u=f<0.5
t=u?d.f:e.f
s=A.rq(d.r,e.r,f)
r=A.ak(d.w,e.w,f)
r.toString
r=Math.max(0,r)
u=u?d.c:e.c
return new D.vI(w,v,t,s,r,x.a,x.b,u)},
vI:function vI(d,e,f,g,h,i,j,k){var _=this
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.a=i
_.b=j
_.c=k},
b_T:function b_T(d){this.a=d}},C
J=c[1]
A=c[0]
B=c[2]
D=a.updateHolder(c[11],D)
C=c[30]
D.aLj.prototype={
gVz(){var x,w,v,u,t,s,r,q,p,o,n=this,m=null,l=n.z
if(l==null){x=A.bRH(n.e)
w=new Float32Array(A.io(n.f))
l=n.x
if(l!=null)v=l.k(0,n.c)&&n.y===0
else v=!0
u=n.c
t=n.d
s=n.r
r=n.w
q=u.a
u=u.b
if(v){$.an()
l=new A.Bw()
v=$.c5.cq().Shader
u=A.aAP(q,u)
q=A.bMQ(w)
s=A.aBb(s)
r=r!=null?A.aBa(r):m
l.a=A.iJ(v,"MakeRadialGradient",[u,t,x,q,s,r==null?m:r,0])
$.aBs().ly(n,l,l)
n.z=l}else{$.an()
v=l.a
l=l.b
p=new A.Bw()
o=$.c5.cq().Shader
l=A.aAP(v,l)
u=A.aAP(q,u)
q=A.bMQ(w)
s=A.aBb(s)
v=r!=null?A.aBa(r):m
if(v==null)v=m
p.a=A.iJ(o,"MakeTwoPointConicalGradient",[l,n.y,u,t,x,q,s,v,0])
$.aBs().ly(n,p,p)
n.z=p
l=p}}return l}}
D.vI.prototype={
vZ(d,e,f){var x,w=this,v=w.d.a3(f).Gw(e),u=e.gho(),t=w.a,s=w.qq(),r=w.U3(e,f),q=w.r
q=q==null?null:q.a3(f).Gw(e)
x=e.gho()
A.bS5(t,s)
r=r!=null?A.x0(r):null
return new D.aLj(v,w.e*u,t,s,w.f,r,q,w.w*x)},
e1(d,e){return this.vZ(0,e,null)},
bo(d,e){var x=this,w=x.a,v=A.T(w).h("H<1,J>")
w=A.P(new A.H(w,new D.b_T(e),v),v.h("ay.E"))
return new D.vI(x.d,x.e,x.f,x.r,x.w,w,x.b,x.c)},
Md(d){var x=this
return new D.vI(x.d,x.e,x.f,x.r,x.w,A.bJ(x.a.length,d,!1,y.o),x.b,x.c)},
eQ(d,e){if(y.a.b(d))return D.bZ5(d,this,e)
return this.PM(d,e)},
eH(d,e){if(y.a.b(d))return D.bZ5(this,d,e)
return this.PN(d,e)},
k(d,e){var x=this
if(e==null)return!1
if(x===e)return!0
if(J.at(e)!==A.F(x))return!1
return e instanceof D.vI&&e.d.k(0,x.d)&&e.e===x.e&&e.f===x.f&&J.f(e.c,x.c)&&A.dS(e.a,x.a)&&A.dS(e.b,x.b)&&J.f(e.r,x.r)&&e.w===x.w},
gD(d){var x=this,w=A.cm(x.a),v=x.b
v=v==null?null:A.cm(v)
return A.Y(x.d,x.e,x.f,x.c,w,v,x.r,x.w,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a,B.a)},
j(d){var x=this,w=A.b(["center: "+x.d.j(0),"radius: "+A.l2(x.e),"colors: "+A.o(x.a)],y.h),v=x.b
if(v!=null)w.push("stops: "+A.o(v))
w.push("tileMode: "+x.f.j(0))
v=x.r
if(v!=null)w.push("focal: "+v.j(0))
w.push("focalRadius: "+A.l2(x.w))
v=x.c
if(v!=null)w.push("transform: "+v.j(0))
return"RadialGradient("+B.b.aN(w,", ")+")"}}
var z=a.updateTypes([])
D.b_T.prototype={
$1(d){var x=A.W(null,d,this.a)
x.toString
return x},
$S:79};(function inheritance(){var x=a.inherit
x(D.aLj,A.a9J)
x(D.vI,A.Rw)
x(D.b_T,A.hF)})()
var y={o:A.a9("J"),h:A.a9("z<c>"),a:A.a9("vI?")};(function constants(){C.EH=new A.a1(16,0,16,16)
C.a4A=new A.J(1,1,0.9725490196078431,0.8823529411764706,B.m)
C.a5y=new A.J(1,1,0.9254901960784314,0.7019607843137254,B.m)
C.a5q=new A.J(1,1,0.8784313725490196,0.5098039215686274,B.m)
C.a5o=new A.J(1,1,0.8352941176470589,0.30980392156862746,B.m)
C.a5X=new A.J(1,1,0.792156862745098,0.1568627450980392,B.m)
C.a4H=new A.J(1,1,0.7568627450980392,0.027450980392156862,B.m)
C.a5W=new A.J(1,1,0.7019607843137254,0,B.m)
C.a4T=new A.J(1,1,0.6274509803921569,0,B.m)
C.a5t=new A.J(1,1,0.5607843137254902,0,B.m)
C.a4X=new A.J(1,1,0.43529411764705883,0,B.m)
C.arx=new A.cN([50,C.a4A,100,C.a5y,200,C.a5q,300,C.a5o,400,C.a5X,500,C.a4H,600,C.a5W,700,C.a4T,800,C.a5t,900,C.a4X],A.a9("cN<l,J>"))
C.iL=new A.tc(C.arx,1,1,0.7568627450980392,0.027450980392156862,B.m)})()};
(a=>{a["I90knsZRffAtXXtqJRx1qyG/TXo="]=a.current})($__dart_deferred_initializers__);