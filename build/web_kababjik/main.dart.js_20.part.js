((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ciS(d){return new C.yE(d,null)},
yE:function yE(d,e){this.d=d
this.a=e},
AM:function AM(d,e){this.a=d
this.b=e
this.c=!1},
a_H:function a_H(d,e,f,g,h,i){var _=this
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
ash:function ash(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btP:function btP(d,e){this.a=d
this.b=e},
N7:function N7(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bzb:function bzb(d,e){this.a=d
this.b=e},
auu:function auu(d,e){this.c=d
this.a=e},
bzL:function bzL(d){this.a=d},
axg:function axg(d,e,f){this.c=d
this.d=e
this.a=f},
a23:function a23(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
ayf:function ayf(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a4o:function a4o(){}},D,H,I,F,G,E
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
C.yE.prototype={
W(){var x=B.a([],y.W)
return new C.a_H(A.aa,x,A.xv,A.Z,null,null)}}
C.AM.prototype={}
C.a_H.prototype={
gaaL(){var x=this.gcA().cs(0,$.ex(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.JZ()
x=w.A1(w.gaMB())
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
DO(){var x=0,w=B.t(y.H),v=this
var $async$DO=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jp(),$async$DO)
case 3:x=2
return B.i(e.lP("Int",v.gaaL(),v.ax),$async$DO)
case 2:return B.q(null,w)}})
return B.r($async$DO,w)},
aMC(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga5(0))return
x.aJ_(0,w)},
aJ_(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dN(0.16+o.at*0.006,0.16,0.5),m=A.e.dN(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AM(1.05,0.12+o.Q.akx()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eP(x,new C.btJ())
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
o.DO()}break}}if(o.c!=null)o.u(new C.btK())},
aF6(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btG(x,d))},
acO(){this.u(new C.btI(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av2()},
B(d){var x=this,w=null,v=x.gcA(),u=$.bZj(),t=v.aH(u.$1(x.a.d),y.x),s=v.aH($.j5(),y.B)
v.rE(u.$1(x.a.d),new C.btN(d))
u=$.h7
return B.dJ(B.eQ(w,!0,A.G,w,w,0,A.l,w,w,B.aa(D.am4,A.k,A.h,A.I,0,w,w)),u,B.r8(!0,B.af(B.a([new C.auu(B.cS(t),w),A.ak,new C.axg(x.at,x.ax,w),A.ak,B.av(new B.aj(D.a9u,B.f5(B.a2(24),B.tn(new C.btO(x,s)),A.ar),w),1,w)],y.p),A.k,A.h,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.ash.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga5(0))return A.am
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.ha(u,A.H,new C.btP(t,v),A.e2,v,v):t.a6d(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6d(d){var x=null,w=B.a([new B.bO(2,A.a8,B.T(153,D.xE.l()>>>16&255,D.xE.l()>>>8&255,D.xE.l()&255),A.p,16)],y.V)
return B.a1(x,B.ab(E.md,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avA,A.aX),x,d,x,x,x,x,x,d)}}
C.N7.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga5(0))return A.am
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.ha(s,A.H,new C.bzb(r,v),A.e2,v,v):r.a6e(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6e(d){var x=null,w=B.bF(B.T(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bO(0,A.a8,B.T(A.e.a6(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a1(x,B.ab(D.GD,B.T(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.Ei,x,w,x,v,x,A.aX),x,d,x,x,x,x,x,d)}}
C.auu.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azv
x=s.y
if(x===A.bQ)return B.a1(t,D.a5k,A.j,t,t,new B.a0(B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a2(14),t,t,A.o),t,t,t,A.cL,H.yn,t,t,t)
w=G.JC(x)
x=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a2(16)
s=s.CW
u=s===A.dI?A.iM:A.kh
u=B.a([new B.AQ(E.Ge,"\u0627\u0646\u062a\u0638\u0627\u0631",A.ja),new B.AQ(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.hW),new B.AQ(u,"\u062c\u0627\u0647\u0632",A.dH)],y.K)
if(s===A.ch)u.push(new B.AQ(E.pa,"\u062a\u0648\u0635\u064a\u0644",A.fj))
u.push(new B.AQ(A.fF,"\u062a\u0633\u0644\u064a\u0645",A.ca))
s=new B.dI(u,y.Q)
return B.a1(t,B.aa(s.geu(s).e4(0,new C.bzL(w),y.e).cZ(0),A.k,A.dF,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cL,A.iD,t,t,t)}}
C.axg.prototype={
B(d){var x=null
return new B.aj(A.cL,B.aa(B.a([B.av(new C.a23("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.md,D.Ej,x),1,x),A.bi,B.av(new C.a23("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Gd,F.j7,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a23.prototype={
B(d){var x=this,w=null,v=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a2(14)
return B.a1(w,B.aa(B.a([B.ab(x.e,x.f,w,w,18),A.aA,B.k(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aN,B.av(B.k(x.c,w,A.an,w,w,B.v(w,w,A.aT,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.eW,w,w,w)}}
C.ayf.prototype={
B(d){var x,w,v,u=this,t=null,s=B.T(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.T(51,A.es.l()>>>16&255,A.es.l()>>>8&255,A.es.l()&255)
w=B.bF(A.es,A.w,2)
v=u.d
w=B.a([B.a1(t,B.ab(D.GD,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.aX),t,64,t,t,t,t,t,64),A.da,D.aI0,A.ck,B.k("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aT,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.H(w,B.a([A.b6,B.aa(D.amK,A.k,A.h,A.I,0,t,t)],r))
A.b.H(q,w)}else A.b.H(q,B.a([B.ab(E.md,B.bu(4294929309),t,t,56),A.da,D.aIw,A.ck,D.aGW],r))
q.push(A.BM)
r=B.ab(p?A.Gm:D.ag8,t,t,t,t)
q.push(B.aaI(r,B.k(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.i3(t,t,A.l,t,t,t,t,t,t,$.h7,t,t,D.a9Y,t,new B.d8(B.a2(14),A.E),t,t,t,t,t)))
return B.bUV(0,B.a1(t,B.cT(B.af(q,A.k,A.h,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4o.prototype={
m(){var x=this,w=x.cq$
if(w!=null)w.O(0,x.ghN())
x.cq$=null
x.ap()},
dd(){this.dS()
this.dL()
this.hO()}}
var z=a.updateTypes(["~(bx)","~(oY)","~()","B(AM)","N7(AM)"])
C.btH.prototype={
$0(){var x=this.a,w=B.fw(J.az(this.b.a,x.gaaL()))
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
if((w==null?null:w.y)===A.dH&&x!==A.dH)this.a.Y(y.q).f.cz(D.aA1)},
$S:1102}
C.btO.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.h7,$.fz,$.xQ],y.O)
w=t.z
v=this.b
w=B.P(new B.F(w,new C.btL(t,v),B.S(w).h("F<1,d>")),y.l)
w.push(new C.ash(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.ayf(t.ch,t.at,t.ax,t.gaS7(),u))
return B.d2(A.bC,B.a1(u,new B.dU(A.bp,u,A.bd,A.x,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cl,A.cU,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btM(t),u,u,u,u,u,t.gaF5())},
$S:358}
C.btM.prototype={
$0(){var x=this.a
if(!x.ay)x.acO()},
$S:0}
C.btL.prototype={
$1(d){return new C.N7(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btP.prototype={
$3(d,e,f){return this.a.a6d(this.b)},
$S:60}
C.bzb.prototype={
$3(d,e,f){return this.a.a6e(this.b)},
$S:60}
C.bzL.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JC(t),r=u===G.JC(t)
if(s)x=A.X
else x=r?A.l:B.T(A.e.a6(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.T(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bF(x,A.w,r?2:1)
return B.av(B.af(B.a([B.a1(w,B.ab(s?A.mc:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.aX),w,28,w,w,w,w,w,28),A.fW,B.k(v.b,w,A.an,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.I,0,A.m),1,w)},
$S:1103};(function aliases(){var x=C.a4o.prototype
x.av2=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_H.prototype,"gaMB","aMC",0)
x(v,"gaF5","aF6",1)
w(v,"gaS7","acO",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yE,B.v1)
w(C.AM,B.A)
w(C.a4o,B.rX)
w(C.a_H,C.a4o)
v(B.kQ,[C.btH,C.btK,C.btG,C.btI,C.btM])
v(B.i_,[C.btJ,C.btL,C.btP,C.bzb,C.bzL])
v(B.ku,[C.btN,C.btO])
v(B.Z,[C.ash,C.N7,C.auu,C.axg,C.a23,C.ayf])
x(C.a4o,B.hf)})()
B.nu(b.typeUniverse,JSON.parse('{"N7":{"Z":[],"d":[]},"yE":{"N":[],"d":[]},"a_H":{"W":["yE"]},"ash":{"Z":[],"d":[]},"auu":{"Z":[],"d":[]},"axg":{"Z":[],"d":[]},"a23":{"Z":[],"d":[]},"ayf":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.a7
return{x:x("bi<be?>"),e:x("je"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,hc)>"),p:x("z<d>"),W:x("z<AM>"),Q:x("dI<+icon,label,status(ai,c,hc)>"),B:x("fb"),l:x("d"),q:x("um"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0k=new B.R(!0,A.aT,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHs=new B.an("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0k,null,null,null,null,null,null,null,null)
D.a5k=new B.ij(A.H,null,null,D.aHs,null)
D.xE=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.Ej=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9u=new B.a_(16,0,16,16)
D.a9Y=new B.a_(24,12,24,12)
D.Gd=new B.ai(57900,"MaterialIcons",null,!1)
D.ag8=new B.ai(58571,"MaterialIcons",null,!1)
D.GD=new B.ai(63047,"MaterialIcons",null,!1)
D.ahL=new B.cn(E.md,20,null,null,null,null)
D.aIx=new B.an("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am4=x([D.ahL,A.aA,D.aIx],y.p)
D.aht=new B.cn(D.Gd,18,F.j7,null,null,null)
D.aDA=new B.R(!0,F.j7,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIz=new B.an("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDA,null,null,null,null,null,null,null,null)
D.amK=x([D.aht,A.aN,D.aIz],y.p)
D.a6g=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aog=x([D.Ej,D.a6g],y.O)
D.avA=new I.w7(A.H,0.5,A.af,null,0,D.aog,null,null)
D.azv=new B.cx(null,64,null,null)
D.aIE=new B.an("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.aA1=new B.f2(D.aIE,A.X,null,null,null,null,null,null,null,null,null,null,null,A.a0,!1,null,null,null,A.x,null)
D.aGW=new B.an("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0k,null,null,null,null,null,null,null,null)
D.aD0=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aI0=new B.an("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aD0,null,null,null,null,null,null,null,null)
D.aCI=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIw=new B.an("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCI,null,null,null,null,null,null,null,null)})()};
(a=>{a["lMxXYcA4suJuxfa+K2pNvp6XU00="]=a.current})($__dart_deferred_initializers__);