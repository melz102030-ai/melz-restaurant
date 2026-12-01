((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
cdY(d){return new C.ya(d,null)},
ya:function ya(d,e){this.d=d
this.a=e},
An:function An(d,e){this.a=d
this.b=e
this.c=!1},
ZU:function ZU(d,e,f,g,h,i){var _=this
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
bqQ:function bqQ(d,e){this.a=d
this.b=e},
bqS:function bqS(){},
bqT:function bqT(){},
bqP:function bqP(d,e){this.a=d
this.b=e},
bqR:function bqR(d){this.a=d},
bqW:function bqW(d){this.a=d},
bqX:function bqX(d,e){this.a=d
this.b=e},
bqV:function bqV(d){this.a=d},
bqU:function bqU(d,e){this.a=d
this.b=e},
ar3:function ar3(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
bqY:function bqY(d,e){this.a=d
this.b=e},
MA:function MA(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bvA:function bvA(d,e){this.a=d
this.b=e},
atc:function atc(d,e){this.c=d
this.a=e},
bw4:function bw4(d){this.a=d},
avR:function avR(d,e,f){this.c=d
this.d=e
this.a=f},
a18:function a18(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
awQ:function awQ(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a3p:function a3p(){}},D,H,F,I,G,E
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
C.ya.prototype={
Z(){var x=B.a([],y.W)
return new C.ZU(A.a5,x,A.wY,A.S,null,null)}}
C.An.prototype={}
C.ZU.prototype={
ga90(){var x=this.gcK().cC(0,$.fh(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
au(){var x,w=this
w.aH()
w.IW()
x=w.zs(w.gaJu())
x.uU(0)
w.w!==$&&B.bg()
w.w=x},
IW(){var x=0,w=B.u(y.H),v,u=this,t
var $async$IW=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jZ(),$async$IW)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.bqQ(u,t))
case 1:return B.r(v,w)}})
return B.t($async$IW,w)},
D6(){var x=0,w=B.u(y.H),v=this
var $async$D6=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jZ(),$async$D6)
case 3:x=2
return B.i(e.lt("Int",v.ga90(),v.ax),$async$D6)
case 2:return B.r(null,w)}})
return B.t($async$D6,w)},
aJv(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aG6(0,w)},
aG6(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dE(0.16+o.at*0.006,0.16,0.5),m=A.e.dE(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.An(1.05,0.12+o.Q.aiG()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eB(x,new C.bqS())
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
o.D6()}break}}if(o.c!=null)o.u(new C.bqT())},
aCx(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.bqP(x,d))},
ab3(){this.u(new C.bqR(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.asR()},
E(d){var x=this,w=null,v=x.gcK(),u=$.bUG(),t=v.aW(u.$1(x.a.d),y.x),s=v.aW($.jL(),y.B)
v.u9(u.$1(x.a.d),new C.bqW(d))
u=$.fG
return B.dY(B.fk(w,!0,A.H,w,w,0,A.l,w,w,B.ah(D.al_,A.k,A.h,A.L,0,w,w)),u,B.ty(!0,B.al(B.a([new C.atc(B.dj(t),w),A.ak,new C.avR(x.at,x.ax,w),A.ak,B.aB(new B.ap(F.EN,B.eT(B.a3(24),B.vo(new C.bqX(x,s)),A.ax),w),1,w)],y.p),A.k,A.h,A.i,0,A.n),A.ai,!0),w,!1,w)}}
C.ar3.prototype={
E(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.ap
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hN(u,A.G,new C.bqY(t,v),A.eh,v,v):t.a4F(v)
return B.h2(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a4F(d){var x=null,w=B.a([new B.bK(2,A.a4,B.S(153,D.x6.l()>>>16&255,D.x6.l()>>>8&255,D.x6.l()&255),A.o,16)],y.V)
return B.a0(x,B.ad(E.lO,A.l,x,x,d*0.6),A.j,x,x,new B.a4(x,x,x,x,w,D.auy,A.bb),x,d,x,x,x,x,x,d)}}
C.MA.prototype={
E(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.ap
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hN(s,A.G,new C.bvA(r,v),A.eh,v,v):r.a4G(v)
return B.h2(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a4G(d){var x=null,w=B.bn(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.t,1.5),v=B.a([new B.bK(0,A.a4,B.S(A.e.a6(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.o,8)],y.V)
return B.a0(x,B.ad(D.Gb,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a4(A.E_,x,w,x,v,x,A.bb),x,d,x,x,x,x,x,d)}}
C.atc.prototype={
E(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.ayM
x=s.y
if(x===A.d2)return B.a0(t,D.a4q,A.j,t,t,new B.a4(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a3(14),t,t,A.p),t,t,t,A.dp,I.xO,t,t,t)
w=G.J6(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a3(16)
s=s.CW
u=s===A.dQ?A.iu:A.it
u=B.a([new B.As(E.FP,"\u0627\u0646\u062a\u0638\u0627\u0631",A.iT),new B.As(A.dL,"\u062a\u062d\u0636\u064a\u0631",A.hB),new B.As(u,"\u062c\u0627\u0647\u0632",A.dc)],y.K)
if(s===A.ci)u.push(new B.As(E.oF,"\u062a\u0648\u0635\u064a\u0644",A.f8))
u.push(new B.As(A.eP,"\u062a\u0633\u0644\u064a\u0645",A.ch))
s=new B.dD(u,y.Q)
return B.a0(t,B.ah(s.ges(s).dO(0,new C.bw4(w),y.e).cN(0),A.k,A.dB,A.i,0,t,t),A.j,t,t,new B.a4(x,t,t,v,t,t,A.p),t,t,t,A.dp,A.fU,t,t,t)}}
C.avR.prototype={
E(d){var x=null
return new B.ap(A.dp,B.ah(B.a([B.aB(new C.a18("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.lO,D.E0,x),1,x),A.bs,B.aB(new C.a18("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.FN,F.iP,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a18.prototype={
E(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a3(14)
return B.a0(w,B.ah(B.a([B.ad(x.e,x.f,w,w,18),A.aw,B.m(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aH,B.aB(B.m(x.c,w,A.ar,w,w,B.v(w,w,A.aR,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a4(v,w,w,u,w,w,A.p),w,w,w,w,A.fV,w,w,w)}}
C.awQ.prototype={
E(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.ej.l()>>>16&255,A.ej.l()>>>8&255,A.ej.l()&255)
w=B.bn(A.ej,A.t,2)
v=u.d
w=B.a([B.a0(t,B.ad(D.Gb,A.l,t,t,34),A.j,t,t,new B.a4(x,t,w,t,t,t,A.bb),t,64,t,t,t,t,t,64),A.df,D.aGW,A.bX,B.m("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aR,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.I(w,B.a([A.b_,B.ah(D.alF,A.k,A.h,A.L,0,t,t)],r))
A.b.I(q,w)}else A.b.I(q,B.a([B.ad(E.lO,B.bv(4294929309),t,t,56),A.df,D.aHo,A.bX,D.aG_],r))
q.push(A.Bg)
r=B.ad(p?A.FW:D.af9,t,t,t,t)
q.push(B.a9C(r,B.m(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hs(t,t,A.l,t,t,t,t,t,t,$.fG,t,t,D.a94,t,new B.d_(B.a3(14),A.E),t,t,t,t,t)))
return B.bQl(0,B.a0(t,B.cW(B.al(q,A.k,A.h,A.L,0,A.n),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a3p.prototype={
m(){var x=this,w=x.ci$
if(w!=null)w.O(0,x.ghK())
x.ci$=null
x.ar()},
d_(){this.dM()
this.dw()
this.hL()}}
var z=a.updateTypes(["~(bC)","~(oH)","~()","C(An)","MA(An)"])
C.bqQ.prototype={
$0(){var x=this.a,w=B.ff(J.aD(this.b.a,x.ga90()))
return x.ax=w==null?0:w},
$S:0}
C.bqS.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.bqT.prototype={
$0(){},
$S:0}
C.bqP.prototype={
$0(){var x=this.a
x.y=A.e.dE(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.bqR.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.bqW.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.dj(d)
x=w==null?null:w.y}w=B.dj(e)
if((w==null?null:w.y)===A.dc&&x!==A.dc)this.a.a0(y.q).f.cV(D.azf)},
$S:1073}
C.bqX.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.fG,$.d6,$.xp],y.O)
w=t.z
v=this.b
w=B.P(new B.G(w,new C.bqU(t,v),B.T(w).h("G<1,d>")),y.l)
w.push(new C.ar3(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.awQ(t.ch,t.at,t.ax,t.gaOZ(),u))
return B.cZ(A.bD,B.a0(u,new B.dZ(A.bu,u,A.bj,A.z,w,u),A.j,u,u,new B.a4(u,u,u,u,u,new B.cz(A.c6,A.cC,A.aa,x,u,u),A.p),u,u,u,u,u,u,u,u),A.A,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.bqV(t),u,u,u,u,u,t.gaCw())},
$S:349}
C.bqV.prototype={
$0(){var x=this.a
if(!x.ay)x.ab3()},
$S:0}
C.bqU.prototype={
$1(d){return new C.MA(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.bqY.prototype={
$3(d,e,f){return this.a.a4F(this.b)},
$S:61}
C.bvA.prototype={
$3(d,e,f){return this.a.a4G(this.b)},
$S:61}
C.bw4.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.J6(t),r=u===G.J6(t)
if(s)x=A.a1
else x=r?A.l:B.S(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.H
t=B.bn(x,A.t,r?2:1)
return B.aB(B.al(B.a([B.a0(w,B.ad(s?A.jN:v.a,x,w,w,14),A.j,w,w,new B.a4(u,w,t,w,w,w,A.bb),w,28,w,w,w,w,w,28),A.hI,B.m(v.b,w,A.ar,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.L,0,A.n),1,w)},
$S:1074};(function aliases(){var x=C.a3p.prototype
x.asR=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.ZU.prototype,"gaJu","aJv",0)
x(v,"gaCw","aCx",1)
w(v,"gaOZ","ab3",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.ya,B.uI)
w(C.An,B.A)
w(C.a3p,B.rL)
w(C.ZU,C.a3p)
v(B.kC,[C.bqQ,C.bqT,C.bqP,C.bqR,C.bqV])
v(B.hG,[C.bqS,C.bqU,C.bqY,C.bvA,C.bw4])
v(B.kf,[C.bqW,C.bqX])
v(B.Y,[C.ar3,C.MA,C.atc,C.avR,C.a18,C.awQ])
x(C.a3p,B.hk)})()
B.nl(b.typeUniverse,JSON.parse('{"MA":{"Y":[],"d":[]},"ya":{"R":[],"d":[]},"ZU":{"X":["ya"]},"ar3":{"Y":[],"d":[]},"atc":{"Y":[],"d":[]},"avR":{"Y":[],"d":[]},"a18":{"Y":[],"d":[]},"awQ":{"Y":[],"d":[]}}'))
var y=(function rtii(){var x=B.a9
return{x:x("bw<bq?>"),e:x("iZ"),V:x("z<bK>"),O:x("z<I>"),K:x("z<+icon,label,status(ai,c,eN)>"),p:x("z<d>"),W:x("z<An>"),Q:x("dD<+icon,label,status(ai,c,eN)>"),B:x("ft"),l:x("d"),q:x("u7"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a_y=new B.Q(!0,A.aR,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGt=new B.ar("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a_y,null,null,null,null,null,null,null,null)
D.a4q=new B.iS(A.G,null,null,D.aGt,null)
D.x6=new B.I(1,1,0.26666666666666666,0.5333333333333333,A.m)
D.E0=new B.I(1,1,0.4196078431372549,0.615686274509804,A.m)
D.a94=new B.a_(24,12,24,12)
D.FN=new B.ai(57900,"MaterialIcons",null,!1)
D.af9=new B.ai(58571,"MaterialIcons",null,!1)
D.Gb=new B.ai(63047,"MaterialIcons",null,!1)
D.agF=new B.cs(E.lO,20,null,null,null,null)
D.aHp=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.al_=x([D.agF,A.aw,D.aHp],y.p)
D.ago=new B.cs(D.FN,18,F.iP,null,null,null)
D.aCP=new B.Q(!0,F.iP,null,null,null,null,null,A.w,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHq=new B.ar("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aCP,null,null,null,null,null,null,null,null)
D.alF=x([D.ago,A.aH,D.aHq],y.p)
D.a5m=new B.I(1,0.8,0.06666666666666667,0.3333333333333333,A.m)
D.anh=x([D.E0,D.a5m],y.O)
D.auy=new H.vO(A.G,0.5,A.aa,null,0,D.anh,null,null)
D.ayM=new B.cT(null,64,null,null)
D.aHw=new B.ar("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.azf=new B.fc(D.aHw,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.ab,!1,null,null,null,A.z,null)
D.aG_=new B.ar("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a_y,null,null,null,null,null,null,null,null)
D.aCf=new B.Q(!0,A.l,null,null,null,null,22,A.w,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGW=new B.ar("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aCf,null,null,null,null,null,null,null,null)
D.aBX=new B.Q(!0,A.l,null,null,null,null,20,A.w,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHo=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aBX,null,null,null,null,null,null,null,null)})()};
(a=>{a["Sz5zYEaUayXmXiT5eUY8XFPDXGw="]=a.current})($__dart_deferred_initializers__);