((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
cdG(d){return new C.y4(d,null)},
y4:function y4(d,e){this.d=d
this.a=e},
Ag:function Ag(d,e){this.a=d
this.b=e
this.c=!1},
ZT:function ZT(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.eW$=h
_.ci$=i
_.d=$
_.c=_.a=null},
bqI:function bqI(d,e){this.a=d
this.b=e},
bqK:function bqK(){},
bqL:function bqL(){},
bqH:function bqH(d,e){this.a=d
this.b=e},
bqJ:function bqJ(d){this.a=d},
bqO:function bqO(d){this.a=d},
bqP:function bqP(d,e){this.a=d
this.b=e},
bqN:function bqN(d){this.a=d},
bqM:function bqM(d,e){this.a=d
this.b=e},
aqW:function aqW(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
bqQ:function bqQ(d,e){this.a=d
this.b=e},
MD:function MD(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bvs:function bvs(d,e){this.a=d
this.b=e},
at4:function at4(d,e){this.c=d
this.a=e},
bvX:function bvX(d){this.a=d},
avJ:function avJ(d,e,f){this.c=d
this.d=e
this.a=f},
a17:function a17(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
awI:function awI(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a3n:function a3n(){}},D,H,F,I,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[43]
H=c[11]
F=c[31]
I=c[34]
G=c[14]
E=c[40]
C.y4.prototype={
Z(){var x=B.b([],y.W)
return new C.ZT(A.a4,x,A.wW,A.S,null,null)}}
C.Ag.prototype={}
C.ZT.prototype={
ga8W(){var x=this.gcJ().cC(0,$.ff(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
au(){var x,w=this
w.aH()
w.IT()
x=w.zp(w.gaJm())
x.uS(0)
w.w!==$&&B.bf()
w.w=x},
IT(){var x=0,w=B.u(y.H),v,u=this,t
var $async$IT=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jY(),$async$IT)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.bqI(u,t))
case 1:return B.r(v,w)}})
return B.t($async$IT,w)},
CY(){var x=0,w=B.u(y.H),v=this
var $async$CY=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jY(),$async$CY)
case 3:x=2
return B.i(e.ls("Int",v.ga8W(),v.ax),$async$CY)
case 2:return B.r(null,w)}})
return B.t($async$CY,w)},
aJn(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aFZ(0,w)},
aFZ(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dM(0.16+o.at*0.006,0.16,0.5),m=A.e.dM(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.Ag(1.05,0.12+o.Q.aiz()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eB(x,new C.bqK())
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
o.CY()}break}}if(o.c!=null)o.u(new C.bqL())},
aCp(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.bqH(x,d))},
aaZ(){this.u(new C.bqJ(this))},
m(){var x=this.w
x===$&&B.a()
x.m()
this.asK()},
E(d){var x=this,w=null,v=x.gcJ(),u=$.bUl(),t=v.aW(u.$1(x.a.d),y.x),s=v.aW($.jK(),y.B)
v.u6(u.$1(x.a.d),new C.bqO(d))
u=$.fE
return B.dY(B.fg(w,!0,A.G,w,w,0,A.l,w,w,B.ah(D.akK,A.k,A.h,A.N,0,w,w)),u,B.vR(!0,B.al(B.b([new C.at4(B.df(t),w),A.ak,new C.avJ(x.at,x.ax,w),A.ak,B.aC(new B.ap(F.EI,B.f5(B.a8(24),B.vi(new C.bqP(x,s)),A.aB),w),1,w)],y.p),A.k,A.h,A.i,0,A.n),A.aj,!0),w,!1,w)}}
C.aqW.prototype={
E(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.au
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hM(u,A.F,new C.bqQ(t,v),A.eg,v,v):t.a4A(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a4A(d){var x=null,w=B.b([new B.bL(2,A.a5,B.S(153,D.x4.l()>>>16&255,D.x4.l()>>>8&255,D.x4.l()&255),A.o,16)],y.V)
return B.a3(x,B.ad(E.lM,A.l,x,x,d*0.6),A.j,x,x,new B.a7(x,x,x,x,w,D.aui,A.bb),x,d,x,x,x,x,x,d)}}
C.MD.prototype={
E(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.au
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hM(s,A.F,new C.bvs(r,v),A.eg,v,v):r.a4B(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a4B(d){var x=null,w=B.bE(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.x,1.5),v=B.b([new B.bL(0,A.a5,B.S(A.e.a6(76.5),A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),A.o,8)],y.V)
return B.a3(x,B.ad(D.G4,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a7(A.DW,x,w,x,v,x,A.bb),x,d,x,x,x,x,x,d)}}
C.at4.prototype={
E(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.ayw
x=s.y
if(x===A.d2)return B.a3(t,D.a4j,A.j,t,t,new B.a7(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a8(14),t,t,A.q),t,t,t,A.dp,I.xM,t,t,t)
w=G.J5(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a8(16)
s=s.CW
u=s===A.ev?A.iq:A.ip
u=B.b([new B.Al(E.FI,"\u0627\u0646\u062a\u0638\u0627\u0631",A.iP),new B.Al(A.dL,"\u062a\u062d\u0636\u064a\u0631",A.hA),new B.Al(u,"\u062c\u0627\u0647\u0632",A.dc)],y.K)
if(s===A.cJ)u.push(new B.Al(E.oB,"\u062a\u0648\u0635\u064a\u0644",A.f7))
u.push(new B.Al(A.eO,"\u062a\u0633\u0644\u064a\u0645",A.ch))
s=new B.dC(u,y.Q)
return B.a3(t,B.ah(s.ges(s).dO(0,new C.bvX(w),y.e).cM(0),A.k,A.dB,A.i,0,t,t),A.j,t,t,new B.a7(x,t,t,v,t,t,A.q),t,t,t,A.dp,A.fT,t,t,t)}}
C.avJ.prototype={
E(d){var x=null
return new B.ap(A.dp,B.ah(B.b([B.aC(new C.a17("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.lM,D.DX,x),1,x),A.bx,B.aC(new C.a17("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.FG,F.iL,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a17.prototype={
E(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a8(14)
return B.a3(w,B.ah(B.b([B.ad(x.e,x.f,w,w,18),A.aw,B.m(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.v,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aI,B.aC(B.m(x.c,w,A.aq,w,w,B.v(w,w,A.aR,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a7(v,w,w,u,w,w,A.q),w,w,w,w,A.fU,w,w,w)}}
C.awI.prototype={
E(d){var x,w,v,u=this,t=null,s=B.S(140,A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),r=y.p,q=B.b([],r),p=u.c
if(p){x=B.S(51,A.ei.l()>>>16&255,A.ei.l()>>>8&255,A.ei.l()&255)
w=B.bE(A.ei,A.x,2)
v=u.d
w=B.b([B.a3(t,B.ad(D.G4,A.l,t,t,34),A.j,t,t,new B.a7(x,t,w,t,t,t,A.bb),t,64,t,t,t,t,t,64),A.df,D.aGI,A.c_,B.m("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aR,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.K(w,B.b([A.b3,B.ah(D.alp,A.k,A.h,A.N,0,t,t)],r))
A.b.K(q,w)}else A.b.K(q,B.b([B.ad(E.lM,B.bs(4294929309),t,t,56),A.df,D.aHa,A.c_,D.aFL],r))
q.push(A.Be)
r=B.ad(p?A.FQ:D.aeV,t,t,t,t)
q.push(B.a9B(r,B.m(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hI(t,t,A.l,t,t,t,t,t,t,$.fE,t,t,D.a8Q,t,new B.dt(B.a8(14),A.H),t,t,t,t,t)))
return B.bQ1(0,B.a3(t,B.cV(B.al(q,A.k,A.h,A.N,0,A.n),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a3n.prototype={
m(){var x=this,w=x.ci$
if(w!=null)w.O(0,x.ghK())
x.ci$=null
x.ar()},
d_(){this.dL()
this.dw()
this.hL()}}
var z=a.updateTypes(["~(bA)","~(oE)","~()","C(Ag)","MD(Ag)"])
C.bqI.prototype={
$0(){var x=this.a,w=B.fd(J.aD(this.b.a,x.ga8W()))
return x.ax=w==null?0:w},
$S:0}
C.bqK.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.bqL.prototype={
$0(){},
$S:0}
C.bqH.prototype={
$0(){var x=this.a
x.y=A.e.dM(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.bqJ.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.bqO.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.df(d)
x=w==null?null:w.y}w=B.df(e)
if((w==null?null:w.y)===A.dc&&x!==A.dc)this.a.a0(y.q).f.cV(D.az0)},
$S:1077}
C.bqP.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.b([$.fE,$.f2,$.xl],y.O)
w=t.z
v=this.b
w=B.P(new B.H(w,new C.bqM(t,v),B.T(w).h("H<1,d>")),y.l)
w.push(new C.aqW(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.awI(t.ch,t.at,t.ax,t.gaOR(),u))
return B.d8(A.bD,B.a3(u,new B.dZ(A.bt,u,A.bj,A.z,w,u),A.j,u,u,new B.a7(u,u,u,u,u,new B.cy(A.c6,A.cB,A.aa,x,u,u),A.q),u,u,u,u,u,u,u,u),A.A,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.bqN(t),u,u,u,u,u,t.gaCo())},
$S:249}
C.bqN.prototype={
$0(){var x=this.a
if(!x.ay)x.aaZ()},
$S:0}
C.bqM.prototype={
$1(d){return new C.MD(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.bqQ.prototype={
$3(d,e,f){return this.a.a4A(this.b)},
$S:55}
C.bvs.prototype={
$3(d,e,f){return this.a.a4B(this.b)},
$S:55}
C.bvX.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.J5(t),r=u===G.J5(t)
if(s)x=A.a1
else x=r?A.l:B.S(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bE(x,A.x,r?2:1)
return B.aC(B.al(B.b([B.a3(w,B.ad(s?A.jK:v.a,x,w,w,14),A.j,w,w,new B.a7(u,w,t,w,w,w,A.bb),w,28,w,w,w,w,w,28),A.kL,B.m(v.b,w,A.aq,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.N,0,A.n),1,w)},
$S:1078};(function aliases(){var x=C.a3n.prototype
x.asK=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.ZT.prototype,"gaJm","aJn",0)
x(v,"gaCo","aCp",1)
w(v,"gaOR","aaZ",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.y4,B.uD)
w(C.Ag,B.A)
w(C.a3n,B.rG)
w(C.ZT,C.a3n)
v(B.kz,[C.bqI,C.bqL,C.bqH,C.bqJ,C.bqN])
v(B.hE,[C.bqK,C.bqM,C.bqQ,C.bvs,C.bvX])
v(B.kd,[C.bqO,C.bqP])
v(B.Z,[C.aqW,C.MD,C.at4,C.avJ,C.a17,C.awI])
x(C.a3n,B.hj)})()
B.ni(b.typeUniverse,JSON.parse('{"MD":{"Z":[],"d":[]},"y4":{"R":[],"d":[]},"ZT":{"X":["y4"]},"aqW":{"Z":[],"d":[]},"at4":{"Z":[],"d":[]},"avJ":{"Z":[],"d":[]},"a17":{"Z":[],"d":[]},"awI":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.a9
return{x:x("bu<bp?>"),e:x("iX"),V:x("z<bL>"),O:x("z<J>"),K:x("z<+icon,label,status(aj,c,eL)>"),p:x("z<d>"),W:x("z<Ag>"),Q:x("dC<+icon,label,status(aj,c,eL)>"),B:x("fo"),l:x("d"),q:x("u2"),j:x("cZ?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a_q=new B.Q(!0,A.aR,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGf=new B.ar("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a_q,null,null,null,null,null,null,null,null)
D.a4j=new B.iQ(A.F,null,null,D.aGf,null)
D.x4=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.m)
D.DX=new B.J(1,1,0.4196078431372549,0.615686274509804,A.m)
D.a8Q=new B.a1(24,12,24,12)
D.FG=new B.aj(57900,"MaterialIcons",null,!1)
D.aeV=new B.aj(58571,"MaterialIcons",null,!1)
D.G4=new B.aj(63047,"MaterialIcons",null,!1)
D.agq=new B.cs(E.lM,20,null,null,null,null)
D.aHb=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.akK=x([D.agq,A.aw,D.aHb],y.p)
D.ag9=new B.cs(D.FG,18,F.iL,null,null,null)
D.aCB=new B.Q(!0,F.iL,null,null,null,null,null,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHc=new B.ar("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aCB,null,null,null,null,null,null,null,null)
D.alp=x([D.ag9,A.aI,D.aHc],y.p)
D.a5f=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.m)
D.an1=x([D.DX,D.a5f],y.O)
D.aui=new H.vI(A.F,0.5,A.aa,null,0,D.an1,null,null)
D.ayw=new B.cS(null,64,null,null)
D.aHi=new B.ar("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.az0=new B.fa(D.aHi,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.ab,!1,null,null,null,A.z,null)
D.aFL=new B.ar("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a_q,null,null,null,null,null,null,null,null)
D.aC1=new B.Q(!0,A.l,null,null,null,null,22,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGI=new B.ar("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aC1,null,null,null,null,null,null,null,null)
D.aBJ=new B.Q(!0,A.l,null,null,null,null,20,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHa=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aBJ,null,null,null,null,null,null,null,null)})()};
(a=>{a["jBTG1VRqdn8z34m/AFxizezx0Vs="]=a.current})($__dart_deferred_initializers__);