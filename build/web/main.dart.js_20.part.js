((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ciP(d){return new C.yB(d,null)},
yB:function yB(d,e){this.d=d
this.a=e},
AK:function AK(d,e){this.a=d
this.b=e
this.c=!1},
a_J:function a_J(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.f2$=h
_.cq$=i
_.d=$
_.c=_.a=null},
btH:function btH(d,e){this.a=d
this.b=e},
btJ:function btJ(){},
btK:function btK(){},
btG:function btG(d,e){this.a=d
this.b=e},
btI:function btI(d){this.a=d},
btN:function btN(d){this.a=d},
btO:function btO(d,e){this.a=d
this.b=e},
btM:function btM(d){this.a=d},
btL:function btL(d,e){this.a=d
this.b=e},
asi:function asi(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btP:function btP(d,e){this.a=d
this.b=e},
N8:function N8(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bzb:function bzb(d,e){this.a=d
this.b=e},
auv:function auv(d,e){this.c=d
this.a=e},
bzL:function bzL(d){this.a=d},
axh:function axh(d,e,f){this.c=d
this.d=e
this.a=f},
a25:function a25(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
ayg:function ayg(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a4q:function a4q(){}},D,H,I,F,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[44]
H=c[36]
I=c[11]
F=c[33]
G=c[14]
E=c[41]
C.yB.prototype={
W(){var x=B.a([],y.W)
return new C.a_J(A.aa,x,A.xv,A.Z,null,null)}}
C.AK.prototype={}
C.a_J.prototype={
gaaK(){var x=this.gcA().cs(0,$.ex(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.JZ()
x=w.A2(w.gaMz())
x.vn(0)
w.w!==$&&B.bh()
w.w=x},
JZ(){var x=0,w=B.t(y.H),v,u=this,t
var $async$JZ=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jp(),$async$JZ)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.btH(u,t))
case 1:return B.q(v,w)}})
return B.r($async$JZ,w)},
DP(){var x=0,w=B.t(y.H),v=this
var $async$DP=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jp(),$async$DP)
case 3:x=2
return B.i(e.lO("Int",v.gaaK(),v.ax),$async$DP)
case 2:return B.q(null,w)}})
return B.r($async$DP,w)},
aMA(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aIY(0,w)},
aIY(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dN(0.16+o.at*0.006,0.16,0.5),m=A.e.dN(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AK(1.05,0.12+o.Q.akv()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eQ(x,new C.btJ())
w=o.CW
s=w.a
r=w.b
w=Math.min(s,r)
for(v=x.length,w=(w*0.075+w*0.055)*0.8,u=0;u<x.length;x.length===v||(0,B.K)(x),++u){t=x[u]
q=(t.a-0.16)*s
p=(t.b-o.y)*r
if(Math.sqrt(q*q+p*p)<w){o.ch=!0
o.ay=!1
x=o.at
if(x>o.ax){o.ax=x
o.DP()}break}}if(o.c!=null)o.u(new C.btK())},
aF4(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btG(x,d))},
acN(){this.u(new C.btI(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av0()},
B(d){var x=this,w=null,v=x.gcA(),u=$.bZe(),t=v.aH(u.$1(x.a.d),y.x),s=v.aH($.j4(),y.B)
v.rF(u.$1(x.a.d),new C.btN(d))
u=$.h7
return B.dJ(B.eQ(w,!0,A.G,w,w,0,A.l,w,w,B.a9(D.am0,A.k,A.h,A.I,0,w,w)),u,B.r8(!0,B.ae(B.a([new C.auv(B.cS(t),w),A.ak,new C.axh(x.at,x.ax,w),A.ak,B.av(new B.aj(D.a9s,B.f5(B.a3(24),B.tn(new C.btO(x,s)),A.ar),w),1,w)],y.p),A.k,A.h,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.asi.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.am
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.ha(u,A.H,new C.btP(t,v),A.e2,v,v):t.a6c(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6c(d){var x=null,w=B.a([new B.bO(2,A.a8,B.T(153,D.xE.l()>>>16&255,D.xE.l()>>>8&255,D.xE.l()&255),A.p,16)],y.V)
return B.a1(x,B.ab(E.me,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avw,A.aX),x,d,x,x,x,x,x,d)}}
C.N8.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.am
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.ha(s,A.H,new C.bzb(r,v),A.e2,v,v):r.a6d(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6d(d){var x=null,w=B.bF(B.T(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bO(0,A.a8,B.T(A.e.a6(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a1(x,B.ab(D.GD,B.T(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.Ei,x,w,x,v,x,A.aX),x,d,x,x,x,x,x,d)}}
C.auv.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azs
x=s.y
if(x===A.bQ)return B.a1(t,D.a5i,A.j,t,t,new B.a0(B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a3(14),t,t,A.o),t,t,t,A.cL,H.yn,t,t,t)
w=G.JB(x)
x=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a3(16)
s=s.CW
u=s===A.dI?A.iM:A.ki
u=B.a([new B.AO(E.Ge,"\u0627\u0646\u062a\u0638\u0627\u0631",A.jb),new B.AO(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.hW),new B.AO(u,"\u062c\u0627\u0647\u0632",A.dH)],y.K)
if(s===A.ch)u.push(new B.AO(E.pb,"\u062a\u0648\u0635\u064a\u0644",A.fj))
u.push(new B.AO(A.fF,"\u062a\u0633\u0644\u064a\u0645",A.cb))
s=new B.dI(u,y.Q)
return B.a1(t,B.a9(s.ges(s).e4(0,new C.bzL(w),y.e).cX(0),A.k,A.dF,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cL,A.iD,t,t,t)}}
C.axh.prototype={
B(d){var x=null
return new B.aj(A.cL,B.a9(B.a([B.av(new C.a25("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.me,D.Ej,x),1,x),A.bi,B.av(new C.a25("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Gd,F.j8,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a25.prototype={
B(d){var x=this,w=null,v=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a3(14)
return B.a1(w,B.a9(B.a([B.ab(x.e,x.f,w,w,18),A.aA,B.k(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aN,B.av(B.k(x.c,w,A.an,w,w,B.v(w,w,A.aT,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.eW,w,w,w)}}
C.ayg.prototype={
B(d){var x,w,v,u=this,t=null,s=B.T(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.T(51,A.es.l()>>>16&255,A.es.l()>>>8&255,A.es.l()&255)
w=B.bF(A.es,A.w,2)
v=u.d
w=B.a([B.a1(t,B.ab(D.GD,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.aX),t,64,t,t,t,t,t,64),A.da,D.aHY,A.ck,B.k("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aT,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.G(w,B.a([A.b6,B.a9(D.amG,A.k,A.h,A.I,0,t,t)],r))
A.b.G(q,w)}else A.b.G(q,B.a([B.ab(E.me,B.bt(4294929309),t,t,56),A.da,D.aIt,A.ck,D.aGS],r))
q.push(A.BM)
r=B.ab(p?A.Gm:D.ag5,t,t,t,t)
q.push(B.aaK(r,B.k(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hV(t,t,A.l,t,t,t,t,t,t,$.h7,t,t,D.a9W,t,new B.dw(B.a3(14),A.F),t,t,t,t,t)))
return B.bUR(0,B.a1(t,B.cT(B.ae(q,A.k,A.h,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4q.prototype={
m(){var x=this,w=x.cq$
if(w!=null)w.O(0,x.ghN())
x.cq$=null
x.ap()},
dd(){this.dS()
this.dL()
this.hO()}}
var z=a.updateTypes(["~(bw)","~(oZ)","~()","B(AK)","N8(AK)"])
C.btH.prototype={
$0(){var x=this.a,w=B.ft(J.az(this.b.a,x.gaaK()))
return x.ax=w==null?0:w},
$S:0}
C.btJ.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.btK.prototype={
$0(){},
$S:0}
C.btG.prototype={
$0(){var x=this.a
x.y=A.e.dN(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.btI.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.btN.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cS(d)
x=w==null?null:w.y}w=B.cS(e)
if((w==null?null:w.y)===A.dH&&x!==A.dH)this.a.Y(y.q).f.cz(D.azZ)},
$S:1101}
C.btO.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.h7,$.fw,$.xP],y.O)
w=t.z
v=this.b
w=B.P(new B.F(w,new C.btL(t,v),B.S(w).h("F<1,d>")),y.l)
w.push(new C.asi(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.ayg(t.ch,t.at,t.ax,t.gaS5(),u))
return B.d2(A.bC,B.a1(u,new B.dV(A.bp,u,A.bd,A.x,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cl,A.cU,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btM(t),u,u,u,u,u,t.gaF3())},
$S:358}
C.btM.prototype={
$0(){var x=this.a
if(!x.ay)x.acN()},
$S:0}
C.btL.prototype={
$1(d){return new C.N8(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btP.prototype={
$3(d,e,f){return this.a.a6c(this.b)},
$S:60}
C.bzb.prototype={
$3(d,e,f){return this.a.a6d(this.b)},
$S:60}
C.bzL.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JB(t),r=u===G.JB(t)
if(s)x=A.X
else x=r?A.l:B.T(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.T(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bF(x,A.w,r?2:1)
return B.av(B.ae(B.a([B.a1(w,B.ab(s?A.md:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.aX),w,28,w,w,w,w,w,28),A.fW,B.k(v.b,w,A.an,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.I,0,A.m),1,w)},
$S:1102};(function aliases(){var x=C.a4q.prototype
x.av0=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_J.prototype,"gaMz","aMA",0)
x(v,"gaF3","aF4",1)
w(v,"gaS5","acN",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yB,B.v_)
w(C.AK,B.A)
w(C.a4q,B.rX)
w(C.a_J,C.a4q)
v(B.kQ,[C.btH,C.btK,C.btG,C.btI,C.btM])
v(B.hR,[C.btJ,C.btL,C.btP,C.bzb,C.bzL])
v(B.kt,[C.btN,C.btO])
v(B.Z,[C.asi,C.N8,C.auv,C.axh,C.a25,C.ayg])
x(C.a4q,B.hf)})()
B.nu(b.typeUniverse,JSON.parse('{"N8":{"Z":[],"d":[]},"yB":{"N":[],"d":[]},"a_J":{"W":["yB"]},"asi":{"Z":[],"d":[]},"auv":{"Z":[],"d":[]},"axh":{"Z":[],"d":[]},"a25":{"Z":[],"d":[]},"ayg":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.aa
return{x:x("bi<bd?>"),e:x("je"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,hc)>"),p:x("z<d>"),W:x("z<AK>"),Q:x("dI<+icon,label,status(ai,c,hc)>"),B:x("fa"),l:x("d"),q:x("uk"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0j=new B.R(!0,A.aT,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHp=new B.an("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0j,null,null,null,null,null,null,null,null)
D.a5i=new B.ii(A.H,null,null,D.aHp,null)
D.xE=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.Ej=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9s=new B.a_(16,0,16,16)
D.a9W=new B.a_(24,12,24,12)
D.Gd=new B.ai(57900,"MaterialIcons",null,!1)
D.ag5=new B.ai(58571,"MaterialIcons",null,!1)
D.GD=new B.ai(63047,"MaterialIcons",null,!1)
D.ahI=new B.cn(E.me,20,null,null,null,null)
D.aIu=new B.an("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am0=x([D.ahI,A.aA,D.aIu],y.p)
D.ahq=new B.cn(D.Gd,18,F.j8,null,null,null)
D.aDx=new B.R(!0,F.j8,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIw=new B.an("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDx,null,null,null,null,null,null,null,null)
D.amG=x([D.ahq,A.aN,D.aIw],y.p)
D.a6e=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aoc=x([D.Ej,D.a6e],y.O)
D.avw=new I.w4(A.H,0.5,A.af,null,0,D.aoc,null,null)
D.azs=new B.cx(null,64,null,null)
D.aIB=new B.an("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.azZ=new B.f2(D.aIB,A.X,null,null,null,null,null,null,null,null,null,null,null,A.a0,!1,null,null,null,A.x,null)
D.aGS=new B.an("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0j,null,null,null,null,null,null,null,null)
D.aCY=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHY=new B.an("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aCY,null,null,null,null,null,null,null,null)
D.aCF=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIt=new B.an("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCF,null,null,null,null,null,null,null,null)})()};
(a=>{a["5bghUnR8MNziEoEM/Wd8xQ98SeM="]=a.current})($__dart_deferred_initializers__);