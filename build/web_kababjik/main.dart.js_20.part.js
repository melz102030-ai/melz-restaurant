((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ce3(d){return new C.y9(d,null)},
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
ar2:function ar2(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
bqY:function bqY(d,e){this.a=d
this.b=e},
MC:function MC(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bvE:function bvE(d,e){this.a=d
this.b=e},
atd:function atd(d,e){this.c=d
this.a=e},
bwa:function bwa(d){this.a=d},
avS:function avS(d,e,f){this.c=d
this.d=e
this.a=f},
a1a:function a1a(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
awR:function awR(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a3r:function a3r(){}},D,H,F,I,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[43]
H=c[11]
F=c[30]
I=c[33]
G=c[14]
E=c[40]
C.y9.prototype={
Z(){var x=B.a([],y.W)
return new C.ZV(A.a6,x,A.x2,A.T,null,null)}}
C.Am.prototype={}
C.ZV.prototype={
ga91(){var x=this.gcK().cC(0,$.fh(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
au(){var x,w=this
w.aH()
w.IW()
x=w.zr(w.gaJx())
x.uT(0)
w.w!==$&&B.bf()
w.w=x},
IW(){var x=0,w=B.u(y.H),v,u=this,t
var $async$IW=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.k_(),$async$IW)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.bqQ(u,t))
case 1:return B.r(v,w)}})
return B.t($async$IW,w)},
D5(){var x=0,w=B.u(y.H),v=this
var $async$D5=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.k_(),$async$D5)
case 3:x=2
return B.i(e.lu("Int",v.ga91(),v.ax),$async$D5)
case 2:return B.r(null,w)}})
return B.t($async$D5,w)},
aJy(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aG6(0,w)},
aG6(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dE(0.16+o.at*0.006,0.16,0.5),m=A.e.dE(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.Am(1.05,0.12+o.Q.aiG()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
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
o.D5()}break}}if(o.c!=null)o.u(new C.bqT())},
aCx(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.bqP(x,d))},
ab4(){this.u(new C.bqR(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.asS()},
E(d){var x=this,w=null,v=x.gcK(),u=$.bUL(),t=v.aW(u.$1(x.a.d),y.x),s=v.aW($.jM(),y.B)
v.u9(u.$1(x.a.d),new C.bqW(d))
u=$.fH
return B.dY(B.fk(w,!0,A.H,w,w,0,A.l,w,w,B.af(D.al4,A.k,A.h,A.L,0,w,w)),u,B.ty(!0,B.ak(B.a([new C.atd(B.di(t),w),A.ak,new C.avS(x.at,x.ax,w),A.ak,B.aB(new B.ap(F.EQ,B.eH(B.a4(24),B.vn(new C.bqX(x,s)),A.aq),w),1,w)],y.p),A.k,A.h,A.i,0,A.n),A.ad,!0),w,!1,w)}}
C.ar2.prototype={
E(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.ao
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.h1(u,A.G,new C.bqY(t,v),A.ei,v,v):t.a4G(v)
return B.fR(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a4G(d){var x=null,w=B.a([new B.bI(2,A.a3,B.S(153,D.xa.l()>>>16&255,D.xa.l()>>>8&255,D.xa.l()&255),A.o,16)],y.V)
return B.a2(x,B.ac(E.lN,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.auC,A.b0),x,d,x,x,x,x,x,d)}}
C.MC.prototype={
E(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.ao
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.h1(s,A.G,new C.bvE(r,v),A.ei,v,v):r.a4H(v)
return B.fR(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a4H(d){var x=null,w=B.bC(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bI(0,A.a3,B.S(A.e.a6(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.o,8)],y.V)
return B.a2(x,B.ac(D.Gd,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.E2,x,w,x,v,x,A.b0),x,d,x,x,x,x,x,d)}}
C.atd.prototype={
E(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.ayR
x=s.y
if(x===A.d2)return B.a2(t,D.a4s,A.j,t,t,new B.a0(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a4(14),t,t,A.p),t,t,t,A.dp,I.xS,t,t,t)
w=G.J8(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a4(16)
s=s.CW
u=s===A.dR?A.it:A.is
u=B.a([new B.Ar(E.FR,"\u0627\u0646\u062a\u0638\u0627\u0631",A.hD),new B.Ar(A.dM,"\u062a\u062d\u0636\u064a\u0631",A.fD),new B.Ar(u,"\u062c\u0627\u0647\u0632",A.dd)],y.K)
if(s===A.cj)u.push(new B.Ar(E.oH,"\u062a\u0648\u0635\u064a\u0644",A.fa))
u.push(new B.Ar(A.eQ,"\u062a\u0633\u0644\u064a\u0645",A.ci))
s=new B.dC(u,y.Q)
return B.a2(t,B.af(s.ger(s).dO(0,new C.bwa(w),y.e).cN(0),A.k,A.dB,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.p),t,t,t,A.dp,A.fW,t,t,t)}}
C.avS.prototype={
E(d){var x=null
return new B.ap(A.dp,B.af(B.a([B.aB(new C.a1a("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.lN,D.E3,x),1,x),A.bx,B.aB(new C.a1a("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.FP,F.iO,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a1a.prototype={
E(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a4(14)
return B.a2(w,B.af(B.a([B.ac(x.e,x.f,w,w,18),A.aw,B.m(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.v,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aH,B.aB(B.m(x.c,w,A.as,w,w,B.v(w,w,A.aR,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.p),w,w,w,w,A.fX,w,w,w)}}
C.awR.prototype={
E(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.ek.l()>>>16&255,A.ek.l()>>>8&255,A.ek.l()&255)
w=B.bC(A.ek,A.w,2)
v=u.d
w=B.a([B.a2(t,B.ac(D.Gd,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.b0),t,64,t,t,t,t,t,64),A.d5,D.aH2,A.c0,B.m("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aR,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.I(w,B.a([A.b_,B.af(D.alK,A.k,A.h,A.L,0,t,t)],r))
A.b.I(q,w)}else A.b.I(q,B.a([B.ac(E.lN,B.bu(4294929309),t,t,56),A.d5,D.aHv,A.c0,D.aG6],r))
q.push(A.Bj)
r=B.ac(p?A.FY:D.afc,t,t,t,t)
q.push(B.a9E(r,B.m(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.ht(t,t,A.l,t,t,t,t,t,t,$.fH,t,t,D.a93,t,new B.d2(B.a4(14),A.E),t,t,t,t,t)))
return B.bQq(0,B.a2(t,B.cW(B.ak(q,A.k,A.h,A.L,0,A.n),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a3r.prototype={
m(){var x=this,w=x.ci$
if(w!=null)w.O(0,x.ghL())
x.ci$=null
x.ar()},
d_(){this.dM()
this.dw()
this.hM()}}
var z=a.updateTypes(["~(bB)","~(oJ)","~()","C(Am)","MC(Am)"])
C.bqQ.prototype={
$0(){var x=this.a,w=B.ff(J.aD(this.b.a,x.ga91()))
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
else{w=B.di(d)
x=w==null?null:w.y}w=B.di(e)
if((w==null?null:w.y)===A.dd&&x!==A.dd)this.a.a0(y.q).f.cS(D.azm)},
$S:1074}
C.bqX.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.fH,$.em,$.xn],y.O)
w=t.z
v=this.b
w=B.P(new B.G(w,new C.bqU(t,v),B.T(w).h("G<1,d>")),y.l)
w.push(new C.ar2(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.awR(t.ch,t.at,t.ax,t.gaP2(),u))
return B.cX(A.bF,B.a2(u,new B.dR(A.bq,u,A.be,A.z,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cy(A.c6,A.cC,A.ab,x,u,u),A.p),u,u,u,u,u,u,u,u),A.A,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.bqV(t),u,u,u,u,u,t.gaCw())},
$S:350}
C.bqV.prototype={
$0(){var x=this.a
if(!x.ay)x.ab4()},
$S:0}
C.bqU.prototype={
$1(d){return new C.MC(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.bqY.prototype={
$3(d,e,f){return this.a.a4G(this.b)},
$S:61}
C.bvE.prototype={
$3(d,e,f){return this.a.a4H(this.b)},
$S:61}
C.bwa.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.J8(t),r=u===G.J8(t)
if(s)x=A.a1
else x=r?A.l:B.S(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.H
t=B.bC(x,A.w,r?2:1)
return B.aB(B.ak(B.a([B.a2(w,B.ac(s?A.jL:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.b0),w,28,w,w,w,w,w,28),A.kN,B.m(v.b,w,A.as,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.L,0,A.n),1,w)},
$S:1075};(function aliases(){var x=C.a3r.prototype
x.asS=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.ZV.prototype,"gaJx","aJy",0)
x(v,"gaCw","aCx",1)
w(v,"gaP2","ab4",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.y9,B.uI)
w(C.Am,B.A)
w(C.a3r,B.rK)
w(C.ZV,C.a3r)
v(B.kC,[C.bqQ,C.bqT,C.bqP,C.bqR,C.bqV])
v(B.hJ,[C.bqS,C.bqU,C.bqY,C.bvE,C.bwa])
v(B.kg,[C.bqW,C.bqX])
v(B.Y,[C.ar2,C.MC,C.atd,C.avS,C.a1a,C.awR])
x(C.a3r,B.hl)})()
B.nl(b.typeUniverse,JSON.parse('{"MC":{"Y":[],"d":[]},"y9":{"R":[],"d":[]},"ZV":{"X":["y9"]},"ar2":{"Y":[],"d":[]},"atd":{"Y":[],"d":[]},"avS":{"Y":[],"d":[]},"a1a":{"Y":[],"d":[]},"awR":{"Y":[],"d":[]}}'))
var y=(function rtii(){var x=B.a9
return{x:x("bv<bp?>"),e:x("j_"),V:x("z<bI>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,eA)>"),p:x("z<d>"),W:x("z<Am>"),Q:x("dC<+icon,label,status(ai,c,eA)>"),B:x("ft"),l:x("d"),q:x("u7"),j:x("d_?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a_B=new B.Q(!0,A.aR,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aGA=new B.ar("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a_B,null,null,null,null,null,null,null,null)
D.a4s=new B.iT(A.G,null,null,D.aGA,null)
D.xa=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.m)
D.E3=new B.J(1,1,0.4196078431372549,0.615686274509804,A.m)
D.a93=new B.Z(24,12,24,12)
D.FP=new B.ai(57900,"MaterialIcons",null,!1)
D.afc=new B.ai(58571,"MaterialIcons",null,!1)
D.Gd=new B.ai(63047,"MaterialIcons",null,!1)
D.agK=new B.cq(E.lN,20,null,null,null,null)
D.aHw=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.al4=x([D.agK,A.aw,D.aHw],y.p)
D.agt=new B.cq(D.FP,18,F.iO,null,null,null)
D.aCU=new B.Q(!0,F.iO,null,null,null,null,null,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHx=new B.ar("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aCU,null,null,null,null,null,null,null,null)
D.alK=x([D.agt,A.aH,D.aHx],y.p)
D.a5o=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.m)
D.anm=x([D.E3,D.a5o],y.O)
D.auC=new H.vN(A.G,0.5,A.ab,null,0,D.anm,null,null)
D.ayR=new B.cC(null,64,null,null)
D.aHC=new B.ar("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.azm=new B.fc(D.aHC,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.aa,!1,null,null,null,A.z,null)
D.aG6=new B.ar("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a_B,null,null,null,null,null,null,null,null)
D.aCk=new B.Q(!0,A.l,null,null,null,null,22,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aH2=new B.ar("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aCk,null,null,null,null,null,null,null,null)
D.aC1=new B.Q(!0,A.l,null,null,null,null,20,A.v,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHv=new B.ar("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aC1,null,null,null,null,null,null,null,null)})()};
(a=>{a["0jfYvf6xsszp01v/zT6OwluPNzU="]=a.current})($__dart_deferred_initializers__);