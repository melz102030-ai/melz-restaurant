((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
cdW(d){return new C.y9(d,null)},
y9:function y9(d,e){this.d=d
this.a=e},
Am:function Am(d,e){this.a=d
this.b=e
this.c=!1},
ZV:function ZV(d,e,f,g,h,i){var _=this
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
bqO:function bqO(d,e){this.a=d
this.b=e},
bqQ:function bqQ(){},
bqR:function bqR(){},
bqN:function bqN(d,e){this.a=d
this.b=e},
bqP:function bqP(d){this.a=d},
bqU:function bqU(d){this.a=d},
bqV:function bqV(d,e){this.a=d
this.b=e},
bqT:function bqT(d){this.a=d},
bqS:function bqS(d,e){this.a=d
this.b=e},
ar1:function ar1(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
bqW:function bqW(d,e){this.a=d
this.b=e},
MA:function MA(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bvy:function bvy(d,e){this.a=d
this.b=e},
atc:function atc(d,e){this.c=d
this.a=e},
bw2:function bw2(d){this.a=d},
avR:function avR(d,e,f){this.c=d
this.d=e
this.a=f},
a19:function a19(d,e,f,g,h){var _=this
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
a3q:function a3q(){}},D,H,F,I,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[42]
H=c[11]
F=c[30]
I=c[33]
G=c[14]
E=c[39]
C.y9.prototype={
Z(){var x=B.a([],y.W)
return new C.ZV(A.a6,x,A.x1,A.T,null,null)}}
C.Am.prototype={}
C.ZV.prototype={
ga90(){var x=this.gcK().cC(0,$.fh(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
au(){var x,w=this
w.aH()
w.IV()
x=w.zq(w.gaJt())
x.uT(0)
w.w!==$&&B.bf()
w.w=x},
IV(){var x=0,w=B.u(y.H),v,u=this,t
var $async$IV=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.k_(),$async$IV)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.bqO(u,t))
case 1:return B.r(v,w)}})
return B.t($async$IV,w)},
D4(){var x=0,w=B.u(y.H),v=this
var $async$D4=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.k_(),$async$D4)
case 3:x=2
return B.i(e.lt("Int",v.ga90(),v.ax),$async$D4)
case 2:return B.r(null,w)}})
return B.t($async$D4,w)},
aJu(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aG4(0,w)},
aG4(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dE(0.16+o.at*0.006,0.16,0.5),m=A.e.dE(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.Am(1.05,0.12+o.Q.aiF()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eB(x,new C.bqQ())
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
o.D4()}break}}if(o.c!=null)o.u(new C.bqR())},
aCv(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.bqN(x,d))},
ab3(){this.u(new C.bqP(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.asQ()},
E(d){var x=this,w=null,v=x.gcK(),u=$.bUE(),t=v.aW(u.$1(x.a.d),y.x),s=v.aW($.jM(),y.B)
v.u9(u.$1(x.a.d),new C.bqU(d))
u=$.fG
return B.dY(B.fk(w,!0,A.H,w,w,0,A.l,w,w,B.ag(D.al3,A.k,A.h,A.M,0,w,w)),u,B.tx(!0,B.ak(B.a([new C.atc(B.di(t),w),A.ak,new C.avR(x.at,x.ax,w),A.ak,B.aB(new B.ap(F.EO,B.eT(B.a4(24),B.vn(new C.bqV(x,s)),A.ax),w),1,w)],y.p),A.k,A.h,A.i,0,A.n),A.ad,!0),w,!1,w)}}
C.ar1.prototype={
E(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.ap
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hO(u,A.G,new C.bqW(t,v),A.ei,v,v):t.a4F(v)
return B.fR(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a4F(d){var x=null,w=B.a([new B.bH(2,A.a3,B.S(153,D.xa.l()>>>16&255,D.xa.l()>>>8&255,D.xa.l()&255),A.o,16)],y.V)
return B.a3(x,B.ac(E.lN,A.l,x,x,d*0.6),A.j,x,x,new B.a1(x,x,x,x,w,D.auB,A.b_),x,d,x,x,x,x,x,d)}}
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
s=s!=null&&s.length!==0?B.hO(s,A.G,new C.bvy(r,v),A.ei,v,v):r.a4G(v)
return B.fR(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a4G(d){var x=null,w=B.bC(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bH(0,A.a3,B.S(A.e.a6(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.o,8)],y.V)
return B.a3(x,B.ac(D.Gb,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a1(A.E0,x,w,x,v,x,A.b_),x,d,x,x,x,x,x,d)}}
C.atc.prototype={
E(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.ayO
x=s.y
if(x===A.d2)return B.a3(t,D.a4r,A.j,t,t,new B.a1(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a4(14),t,t,A.p),t,t,t,A.dp,I.xS,t,t,t)
w=G.J6(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a4(16)
s=s.CW
u=s===A.dQ?A.is:A.ir
u=B.a([new B.Ar(E.FP,"\u0627\u0646\u062a\u0638\u0627\u0631",A.iR),new B.Ar(A.dL,"\u062a\u062d\u0636\u064a\u0631",A.hB),new B.Ar(u,"\u062c\u0627\u0647\u0632",A.dc)],y.K)
if(s===A.ci)u.push(new B.Ar(E.oF,"\u062a\u0648\u0635\u064a\u0644",A.fa))
u.push(new B.Ar(A.eQ,"\u062a\u0633\u0644\u064a\u0645",A.ch))
s=new B.dC(u,y.Q)
return B.a3(t,B.ag(s.ger(s).dO(0,new C.bw2(w),y.e).cN(0),A.k,A.dB,A.i,0,t,t),A.j,t,t,new B.a1(x,t,t,v,t,t,A.p),t,t,t,A.dp,A.fV,t,t,t)}}
C.avR.prototype={
E(d){var x=null
return new B.ap(A.dp,B.ag(B.a([B.aB(new C.a19("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.lN,D.E1,x),1,x),A.bx,B.aB(new C.a19("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.FN,F.iN,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a19.prototype={
E(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a4(14)
return B.a3(w,B.ag(B.a([B.ac(x.e,x.f,w,w,18),A.aw,B.m(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.v,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aH,B.aB(B.m(x.c,w,A.ar,w,w,B.v(w,w,A.aR,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a1(v,w,w,u,w,w,A.p),w,w,w,w,A.fW,w,w,w)}}
C.awQ.prototype={
E(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.ek.l()>>>16&255,A.ek.l()>>>8&255,A.ek.l()&255)
w=B.bC(A.ek,A.w,2)
v=u.d
w=B.a([B.a3(t,B.ac(D.Gb,A.l,t,t,34),A.j,t,t,new B.a1(x,t,w,t,t,t,A.b_),t,64,t,t,t,t,t,64),A.df,D.aGZ,A.c_,B.m("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aR,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.J(w,B.a([A.aZ,B.ag(D.alJ,A.k,A.h,A.M,0,t,t)],r))
A.b.J(q,w)}else A.b.J(q,B.a([B.ac(E.lN,B.bt(4294929309),t,t,56),A.df,D.aHr,A.c_,D.aG2],r))
q.push(A.Bi)
r=B.ac(p?A.FW:D.afc,t,t,t,t)
q.push(B.a9D(r,B.m(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hs(t,t,A.l,t,t,t,t,t,t,$.fG,t,t,D.a93,t,new B.d2(B.a4(14),A.E),t,t,t,t,t)))
return B.bQj(0,B.a3(t,B.cW(B.ak(q,A.k,A.h,A.M,0,A.n),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a3q.prototype={
m(){var x=this,w=x.ci$
if(w!=null)w.O(0,x.ghL())
x.ci$=null
x.ar()},
d_(){this.dM()
this.dw()
this.hM()}}
var z=a.updateTypes(["~(bB)","~(oI)","~()","C(Am)","MA(Am)"])
C.bqO.prototype={
$0(){var x=this.a,w=B.ff(J.aD(this.b.a,x.ga90()))
return x.ax=w==null?0:w},
$S:0}
C.bqQ.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.bqR.prototype={
$0(){},
$S:0}
C.bqN.prototype={
$0(){var x=this.a
x.y=A.e.dE(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.bqP.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.bqU.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.di(d)
x=w==null?null:w.y}w=B.di(e)
if((w==null?null:w.y)===A.dc&&x!==A.dc)this.a.a0(y.q).f.cV(D.azh)},
$S:1073}
C.bqV.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.fG,$.em,$.xo],y.O)
w=t.z
v=this.b
w=B.P(new B.G(w,new C.bqS(t,v),B.T(w).h("G<1,d>")),y.l)
w.push(new C.ar1(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.awQ(t.ch,t.at,t.ax,t.gaOY(),u))
return B.cZ(A.bE,B.a3(u,new B.dR(A.bq,u,A.be,A.z,w,u),A.j,u,u,new B.a1(u,u,u,u,u,new B.cy(A.c6,A.cC,A.aa,x,u,u),A.p),u,u,u,u,u,u,u,u),A.A,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.bqT(t),u,u,u,u,u,t.gaCu())},
$S:349}
C.bqT.prototype={
$0(){var x=this.a
if(!x.ay)x.ab3()},
$S:0}
C.bqS.prototype={
$1(d){return new C.MA(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.bqW.prototype={
$3(d,e,f){return this.a.a4F(this.b)},
$S:61}
C.bvy.prototype={
$3(d,e,f){return this.a.a4G(this.b)},
$S:61}
C.bw2.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.J6(t),r=u===G.J6(t)
if(s)x=A.a1
else x=r?A.l:B.S(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.H
t=B.bC(x,A.w,r?2:1)
return B.aB(B.ak(B.a([B.a3(w,B.ac(s?A.jL:v.a,x,w,w,14),A.j,w,w,new B.a1(u,w,t,w,w,w,A.b_),w,28,w,w,w,w,w,28),A.kN,B.m(v.b,w,A.ar,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.M,0,A.n),1,w)},
$S:1074};(function aliases(){var x=C.a3q.prototype
x.asQ=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.ZV.prototype,"gaJt","aJu",0)
x(v,"gaCu","aCv",1)
w(v,"gaOY","ab3",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.y9,B.uH)
w(C.Am,B.A)
w(C.a3q,B.rK)
w(C.ZV,C.a3q)
v(B.kC,[C.bqO,C.bqR,C.bqN,C.bqP,C.bqT])
v(B.hH,[C.bqQ,C.bqS,C.bqW,C.bvy,C.bw2])
v(B.kg,[C.bqU,C.bqV])
v(B.Y,[C.ar1,C.MA,C.atc,C.avR,C.a19,C.awQ])
x(C.a3q,B.hk)})()
B.nl(b.typeUniverse,JSON.parse('{"MA":{"Y":[],"d":[]},"y9":{"R":[],"d":[]},"ZV":{"X":["y9"]},"ar1":{"Y":[],"d":[]},"atc":{"Y":[],"d":[]},"avR":{"Y":[],"d":[]},"a19":{"Y":[],"d":[]},"awQ":{"Y":[],"d":[]}}'))
var y=(function rtii(){var x=B.a9
return{x:x("bv<bp?>"),e:x("j_"),V:x("z<bH>"),O:x("z<I>"),K:x("z<+icon,label,status(ai,c,eN)>"),p:x("z<d>"),W:x("z<Am>"),Q:x("dC<+icon,label,status(ai,c,eN)>"),B:x("ft"),l:x("d"),q:x("u6"),j:x("d_?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a_z=new B.Q(!0,A.aR,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGw=new B.ar("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a_z,null,null,null,null,null,null,null,null)
D.a4r=new B.iT(A.G,null,null,D.aGw,null)
D.xa=new B.I(1,1,0.26666666666666666,0.5333333333333333,A.m)
D.E1=new B.I(1,1,0.4196078431372549,0.615686274509804,A.m)
D.a93=new B.Z(24,12,24,12)
D.FN=new B.ai(57900,"MaterialIcons",null,!1)
D.afc=new B.ai(58571,"MaterialIcons",null,!1)
D.Gb=new B.ai(63047,"MaterialIcons",null,!1)
D.agJ=new B.cp(E.lN,20,null,null,null,null)
D.aHs=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.al3=x([D.agJ,A.aw,D.aHs],y.p)
D.ags=new B.cp(D.FN,18,F.iN,null,null,null)
D.aCR=new B.Q(!0,F.iN,null,null,null,null,null,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHt=new B.ar("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aCR,null,null,null,null,null,null,null,null)
D.alJ=x([D.ags,A.aH,D.aHt],y.p)
D.a5n=new B.I(1,0.8,0.06666666666666667,0.3333333333333333,A.m)
D.anl=x([D.E1,D.a5n],y.O)
D.auB=new H.vN(A.G,0.5,A.aa,null,0,D.anl,null,null)
D.ayO=new B.cS(null,64,null,null)
D.aHz=new B.ar("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.azh=new B.fc(D.aHz,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.ab,!1,null,null,null,A.z,null)
D.aG2=new B.ar("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a_z,null,null,null,null,null,null,null,null)
D.aCh=new B.Q(!0,A.l,null,null,null,null,22,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGZ=new B.ar("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aCh,null,null,null,null,null,null,null,null)
D.aBZ=new B.Q(!0,A.l,null,null,null,null,20,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHr=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aBZ,null,null,null,null,null,null,null,null)})()};
(a=>{a["nonYcZzSqMxYjctNkXbKrPtq3/M="]=a.current})($__dart_deferred_initializers__);