((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
cdr(d){return new C.y3(d,null)},
y3:function y3(d,e){this.d=d
this.a=e},
Ag:function Ag(d,e){this.a=d
this.b=e
this.c=!1},
ZM:function ZM(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.eX$=h
_.cg$=i
_.d=$
_.c=_.a=null},
bqw:function bqw(d,e){this.a=d
this.b=e},
bqy:function bqy(){},
bqz:function bqz(){},
bqv:function bqv(d,e){this.a=d
this.b=e},
bqx:function bqx(d){this.a=d},
bqC:function bqC(d){this.a=d},
bqD:function bqD(d,e){this.a=d
this.b=e},
bqB:function bqB(d){this.a=d},
bqA:function bqA(d,e){this.a=d
this.b=e},
aqO:function aqO(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
bqE:function bqE(d,e){this.a=d
this.b=e},
Mz:function Mz(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bvg:function bvg(d,e){this.a=d
this.b=e},
asX:function asX(d,e){this.c=d
this.a=e},
bvL:function bvL(d){this.a=d},
avB:function avB(d,e,f){this.c=d
this.d=e
this.a=f},
a10:function a10(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
awA:function awA(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a3f:function a3f(){}},D,H,F,I,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[43]
H=c[11]
F=c[30]
I=c[33]
G=c[14]
E=c[39]
C.y3.prototype={
Z(){var x=B.b([],y.W)
return new C.ZM(A.a5,x,A.wW,A.T,null,null)}}
C.Ag.prototype={}
C.ZM.prototype={
ga8V(){var x=this.gcJ().cC(0,$.ff(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
au(){var x,w=this
w.aH()
w.IR()
x=w.zn(w.gaJk())
x.uT(0)
w.w!==$&&B.bg()
w.w=x},
IR(){var x=0,w=B.u(y.H),v,u=this,t
var $async$IR=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.kU(),$async$IR)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.bqw(u,t))
case 1:return B.r(v,w)}})
return B.t($async$IR,w)},
CX(){var x=0,w=B.u(y.H),v=this
var $async$CX=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.kU(),$async$CX)
case 3:x=2
return B.i(e.m2("Int",v.ga8V(),v.ax),$async$CX)
case 2:return B.r(null,w)}})
return B.t($async$CX,w)},
aJl(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aFX(0,w)},
aFX(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dM(0.16+o.at*0.006,0.16,0.5),m=A.e.dM(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.Ag(1.05,0.12+o.Q.aiz()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eB(x,new C.bqy())
w=o.CW
s=w.a
r=w.b
w=Math.min(s,r)
for(v=x.length,w=(w*0.075+w*0.055)*0.8,u=0;u<x.length;x.length===v||(0,B.L)(x),++u){t=x[u]
q=(t.a-0.16)*s
p=(t.b-o.y)*r
if(Math.sqrt(q*q+p*p)<w){o.ch=!0
o.ay=!1
x=o.at
if(x>o.ax){o.ax=x
o.CX()}break}}if(o.c!=null)o.u(new C.bqz())},
aCn(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.bqv(x,d))},
aaY(){this.u(new C.bqx(this))},
m(){var x=this.w
x===$&&B.a()
x.m()
this.asI()},
E(d){var x=this,w=null,v=x.gcJ(),u=$.bU6(),t=v.aX(u.$1(x.a.d),y.x),s=v.aX($.jK(),y.B)
v.u7(u.$1(x.a.d),new C.bqC(d))
u=$.fr
return B.dZ(B.fg(w,!0,A.G,w,w,0,A.l,w,w,B.ai(D.akQ,A.k,A.h,A.N,0,w)),u,B.vQ(!0,B.al(B.b([new C.asX(B.de(t),w),A.al,new C.avB(x.at,x.ax,w),A.al,B.aC(new B.ap(F.EH,B.f5(B.a7(24),B.vh(new C.bqD(x,s)),A.aB),w),1,w)],y.p),A.k,A.h,A.i,0,A.n),A.ai,!0),w,!1,w)}}
C.aqO.prototype={
E(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.au
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hL(u,A.F,new C.bqE(t,v),A.eh,v,v):t.a4z(v)
return B.h0(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a4z(d){var x=null,w=B.b([new B.bL(2,A.a4,B.S(153,D.x4.l()>>>16&255,D.x4.l()>>>8&255,D.x4.l()&255),A.o,16)],y.V)
return B.a4(x,B.ac(E.lN,A.l,x,x,d*0.6),A.j,x,x,new B.a8(x,x,x,x,w,D.auo,A.be),x,d,x,x,x,x,x,d)}}
C.Mz.prototype={
E(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.au
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hL(s,A.F,new C.bvg(r,v),A.eh,v,v):r.a4A(v)
return B.h0(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a4A(d){var x=null,w=B.bH(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.x,1.5),v=B.b([new B.bL(0,A.a4,B.S(A.e.a7(76.5),A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),A.o,8)],y.V)
return B.a4(x,B.ac(D.G2,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a8(A.DV,x,w,x,v,x,A.be),x,d,x,x,x,x,x,d)}}
C.asX.prototype={
E(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.ayC
x=s.y
if(x===A.d2)return B.a4(t,D.a4i,A.j,t,t,new B.a8(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a7(14),t,t,A.q),t,t,t,A.dp,I.xM,t,t,t)
w=G.J1(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a7(16)
s=s.CW
u=s===A.ew?A.iq:A.ip
u=B.b([new B.Al(E.FG,"\u0627\u0646\u062a\u0638\u0627\u0631",A.iQ),new B.Al(A.dL,"\u062a\u062d\u0636\u064a\u0631",A.hy),new B.Al(u,"\u062c\u0627\u0647\u0632",A.dc)],y.K)
if(s===A.cJ)u.push(new B.Al(E.oA,"\u062a\u0648\u0635\u064a\u0644",A.f7))
u.push(new B.Al(A.em,"\u062a\u0633\u0644\u064a\u0645",A.ch))
s=new B.dC(u,y.Q)
return B.a4(t,B.ai(s.geu(s).dO(0,new C.bvL(w),y.e).cM(0),A.k,A.dB,A.i,0,t),A.j,t,t,new B.a8(x,t,t,v,t,t,A.q),t,t,t,A.dp,A.fR,t,t,t)}}
C.avB.prototype={
E(d){var x=null
return new B.ap(A.dp,B.ai(B.b([B.aC(new C.a10("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.lN,D.DW,x),1,x),A.bx,B.aC(new C.a10("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.FE,F.iL,x),1,x)],y.p),A.k,A.h,A.i,0,x),x)}}
C.a10.prototype={
E(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a7(14)
return B.a4(w,B.ai(B.b([B.ac(x.e,x.f,w,w,18),A.aw,B.m(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.v,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aI,B.aC(B.m(x.c,w,A.aq,w,w,B.v(w,w,A.aK,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w),A.j,w,w,new B.a8(v,w,w,u,w,w,A.q),w,w,w,w,A.fS,w,w,w)}}
C.awA.prototype={
E(d){var x,w,v,u=this,t=null,s=B.S(140,A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),r=y.p,q=B.b([],r),p=u.c
if(p){x=B.S(51,A.e_.l()>>>16&255,A.e_.l()>>>8&255,A.e_.l()&255)
w=B.bH(A.e_,A.x,2)
v=u.d
w=B.b([B.a4(t,B.ac(D.G2,A.l,t,t,34),A.j,t,t,new B.a8(x,t,w,t,t,t,A.be),t,64,t,t,t,t,t,64),A.df,D.aGO,A.c_,B.m("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aK,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.K(w,B.b([A.b1,B.ai(D.alv,A.k,A.h,A.N,0,t)],r))
A.b.K(q,w)}else A.b.K(q,B.b([B.ac(E.lN,B.bu(4294929309),t,t,56),A.df,D.aHg,A.c_,D.aFS],r))
q.push(A.Bd)
r=B.ac(p?A.FO:D.aeX,t,t,t,t)
q.push(B.a9r(r,B.m(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hJ(t,t,A.l,t,t,t,t,t,t,$.fr,t,t,D.a8R,t,new B.ds(B.a7(14),A.H),t,t,t,t,t)))
return B.bPO(0,B.a4(t,B.cX(B.al(q,A.k,A.h,A.N,0,A.n),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a3f.prototype={
m(){var x=this,w=x.cg$
if(w!=null)w.O(0,x.ghJ())
x.cg$=null
x.ar()},
d_(){this.dL()
this.dw()
this.hK()}}
var z=a.updateTypes(["~(bC)","~(oE)","~()","C(Ag)","Mz(Ag)"])
C.bqw.prototype={
$0(){var x=this.a,w=B.fd(J.aE(this.b.a,x.ga8V()))
return x.ax=w==null?0:w},
$S:0}
C.bqy.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.bqz.prototype={
$0(){},
$S:0}
C.bqv.prototype={
$0(){var x=this.a
x.y=A.e.dM(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.bqx.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.bqC.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.de(d)
x=w==null?null:w.y}w=B.de(e)
if((w==null?null:w.y)===A.dc&&x!==A.dc)this.a.a0(y.q).f.cV(D.az6)},
$S:1077}
C.bqD.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.b([$.fr,$.eE,$.ui],y.O)
w=t.z
v=this.b
w=B.P(new B.H(w,new C.bqA(t,v),B.T(w).h("H<1,d>")),y.l)
w.push(new C.aqO(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.awA(t.ch,t.at,t.ax,t.gaOP(),u))
return B.d8(A.bD,B.a4(u,new B.e_(A.bt,u,A.bj,A.z,w,u),A.j,u,u,new B.a8(u,u,u,u,u,new B.co(A.c2,A.cm,A.a6,x,u,u),A.q),u,u,u,u,u,u,u,u),A.A,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.bqB(t),u,u,u,u,u,t.gaCm())},
$S:249}
C.bqB.prototype={
$0(){var x=this.a
if(!x.ay)x.aaY()},
$S:0}
C.bqA.prototype={
$1(d){return new C.Mz(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.bqE.prototype={
$3(d,e,f){return this.a.a4z(this.b)},
$S:55}
C.bvg.prototype={
$3(d,e,f){return this.a.a4A(this.b)},
$S:55}
C.bvL.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.J1(t),r=u===G.J1(t)
if(s)x=A.a1
else x=r?A.l:B.S(A.e.a7(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bH(x,A.x,r?2:1)
return B.aC(B.al(B.b([B.a4(w,B.ac(s?A.jL:v.a,x,w,w,14),A.j,w,w,new B.a8(u,w,t,w,w,w,A.be),w,28,w,w,w,w,w,28),A.kM,B.m(v.b,w,A.aq,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.N,0,A.n),1,w)},
$S:1078};(function aliases(){var x=C.a3f.prototype
x.asI=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.ZM.prototype,"gaJk","aJl",0)
x(v,"gaCm","aCn",1)
w(v,"gaOP","aaY",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.y3,B.uD)
w(C.Ag,B.A)
w(C.a3f,B.rG)
w(C.ZM,C.a3f)
v(B.ky,[C.bqw,C.bqz,C.bqv,C.bqx,C.bqB])
v(B.hF,[C.bqy,C.bqA,C.bqE,C.bvg,C.bvL])
v(B.kc,[C.bqC,C.bqD])
v(B.a_,[C.aqO,C.Mz,C.asX,C.avB,C.a10,C.awA])
x(C.a3f,B.hj)})()
B.ni(b.typeUniverse,JSON.parse('{"Mz":{"a_":[],"d":[]},"y3":{"R":[],"d":[]},"ZM":{"X":["y3"]},"aqO":{"a_":[],"d":[]},"asX":{"a_":[],"d":[]},"avB":{"a_":[],"d":[]},"a10":{"a_":[],"d":[]},"awA":{"a_":[],"d":[]}}'))
var y=(function rtii(){var x=B.a9
return{x:x("bw<bq?>"),e:x("iU"),V:x("z<bL>"),O:x("z<J>"),K:x("z<+icon,label,status(ah,c,eM)>"),p:x("z<d>"),W:x("z<Ag>"),Q:x("dC<+icon,label,status(ah,c,eM)>"),B:x("fo"),l:x("d"),q:x("u1"),j:x("cZ?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a_p=new B.Q(!0,A.aK,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGl=new B.ar("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a_p,null,null,null,null,null,null,null,null)
D.a4i=new B.iO(A.F,null,null,D.aGl,null)
D.x4=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.m)
D.DW=new B.J(1,1,0.4196078431372549,0.615686274509804,A.m)
D.a8R=new B.a1(24,12,24,12)
D.FE=new B.ah(57900,"MaterialIcons",null,!1)
D.aeX=new B.ah(58571,"MaterialIcons",null,!1)
D.G2=new B.ah(63047,"MaterialIcons",null,!1)
D.agt=new B.cu(E.lN,20,null,null,null,null)
D.aHh=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.akQ=x([D.agt,A.aw,D.aHh],y.p)
D.agc=new B.cu(D.FE,18,F.iL,null,null,null)
D.aCH=new B.Q(!0,F.iL,null,null,null,null,null,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHi=new B.ar("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aCH,null,null,null,null,null,null,null,null)
D.alv=x([D.agc,A.aI,D.aHi],y.p)
D.a5f=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.m)
D.an7=x([D.DW,D.a5f],y.O)
D.auo=new H.vH(A.F,0.5,A.a6,null,0,D.an7,null,null)
D.ayC=new B.cQ(null,64,null,null)
D.aHo=new B.ar("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.az6=new B.fa(D.aHo,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.ac,!1,null,null,null,A.z,null)
D.aFS=new B.ar("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a_p,null,null,null,null,null,null,null,null)
D.aC7=new B.Q(!0,A.l,null,null,null,null,22,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGO=new B.ar("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aC7,null,null,null,null,null,null,null,null)
D.aBP=new B.Q(!0,A.l,null,null,null,null,20,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHg=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aBP,null,null,null,null,null,null,null,null)})()};
(a=>{a["bJ6QhjRCp9dvcMXX4NGN9d6KCIA="]=a.current})($__dart_deferred_initializers__);