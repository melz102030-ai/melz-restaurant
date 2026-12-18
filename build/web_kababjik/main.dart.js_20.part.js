((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ciB(d){return new C.yC(d,null)},
yC:function yC(d,e){this.d=d
this.a=e},
AL:function AL(d,e){this.a=d
this.b=e
this.c=!1},
a_G:function a_G(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.f1$=h
_.cq$=i
_.d=$
_.c=_.a=null},
btG:function btG(d,e){this.a=d
this.b=e},
btI:function btI(){},
btJ:function btJ(){},
btF:function btF(d,e){this.a=d
this.b=e},
btH:function btH(d){this.a=d},
btM:function btM(d){this.a=d},
btN:function btN(d,e){this.a=d
this.b=e},
btL:function btL(d){this.a=d},
btK:function btK(d,e){this.a=d
this.b=e},
asf:function asf(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btO:function btO(d,e){this.a=d
this.b=e},
N5:function N5(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bz2:function bz2(d,e){this.a=d
this.b=e},
aus:function aus(d,e){this.c=d
this.a=e},
bzA:function bzA(d){this.a=d},
axd:function axd(d,e,f){this.c=d
this.d=e
this.a=f},
a21:function a21(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
ayc:function ayc(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a4m:function a4m(){}},D,H,F,I,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[44]
H=c[11]
F=c[31]
I=c[35]
G=c[14]
E=c[41]
C.yC.prototype={
W(){var x=B.a([],y.W)
return new C.a_G(A.a8,x,A.xs,A.Y,null,null)}}
C.AL.prototype={}
C.a_G.prototype={
gaaM(){var x=this.gcE().cu(0,$.eO(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.K0()
x=w.A_(w.gaMB())
x.vo(0)
w.w!==$&&B.bh()
w.w=x},
K0(){var x=0,w=B.u(y.H),v,u=this,t
var $async$K0=B.o(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jo(),$async$K0)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.btG(u,t))
case 1:return B.r(v,w)}})
return B.t($async$K0,w)},
DQ(){var x=0,w=B.u(y.H),v=this
var $async$DQ=B.o(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jo(),$async$DQ)
case 3:x=2
return B.i(e.lP("Int",v.gaaM(),v.ax),$async$DQ)
case 2:return B.r(null,w)}})
return B.t($async$DQ,w)},
aMC(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga6(0))return
x.aJ2(0,w)},
aJ2(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dS(0.16+o.at*0.006,0.16,0.5),m=A.e.dS(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AL(1.05,0.12+o.Q.akA()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eP(x,new C.btI())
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
o.DQ()}break}}if(o.c!=null)o.u(new C.btJ())},
aF9(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btF(x,d))},
acP(){this.u(new C.btH(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av5()},
B(d){var x=this,w=null,v=x.gcE(),u=$.bZ7(),t=v.aI(u.$1(x.a.d),y.x),s=v.aI($.j6(),y.B)
v.rF(u.$1(x.a.d),new C.btM(d))
u=$.h8
return B.dS(B.f7(w,!0,A.G,w,w,0,A.l,w,w,B.ab(D.am_,A.k,A.f,A.I,0,w,w)),u,B.r7(!0,B.ac(B.a([new C.aus(B.cQ(t),w),A.am,new C.axd(x.at,x.ax,w),A.am,B.av(new B.aj(F.Fd,B.eS(B.a1(24),B.tp(new C.btN(x,s)),A.ar),w),1,w)],y.p),A.k,A.f,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.asf.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga6(0))return A.al
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hb(u,A.H,new C.btO(t,v),A.ep,v,v):t.a6f(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6f(d){var x=null,w=B.a([new B.bO(2,A.a6,B.S(153,D.xB.l()>>>16&255,D.xB.l()>>>8&255,D.xB.l()&255),A.p,16)],y.V)
return B.a2(x,B.aa(E.mc,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avw,A.b_),x,d,x,x,x,x,x,d)}}
C.N5.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga6(0))return A.al
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hb(s,A.H,new C.bz2(r,v),A.ep,v,v):r.a6g(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6g(d){var x=null,w=B.bF(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bO(0,A.a6,B.S(A.e.a3(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a2(x,B.aa(D.GE,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.Em,x,w,x,v,x,A.b_),x,d,x,x,x,x,x,d)}}
C.aus.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azy
x=s.y
if(x===A.c3)return B.a2(t,D.a5f,A.j,t,t,new B.a0(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a1(14),t,t,A.o),t,t,t,A.cK,I.yk,t,t,t)
w=G.JA(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a1(16)
s=s.CW
u=s===A.dX?A.iL:A.iK
u=B.a([new B.AQ(E.Gg,"\u0627\u0646\u062a\u0638\u0627\u0631",A.hU),new B.AQ(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.fQ),new B.AQ(u,"\u062c\u0627\u0647\u0632",A.di)],y.K)
if(s===A.cj)u.push(new B.AQ(E.p7,"\u062a\u0648\u0635\u064a\u0644",A.eE))
u.push(new B.AQ(A.f_,"\u062a\u0633\u0644\u064a\u0645",A.ci))
s=new B.dJ(u,y.Q)
return B.a2(t,B.ab(s.geC(s).e4(0,new C.bzA(w),y.e).cZ(0),A.k,A.dh,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cK,A.hb,t,t,t)}}
C.axd.prototype={
B(d){var x=null
return new B.aj(A.cK,B.ab(B.a([B.av(new C.a21("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.mc,D.En,x),1,x),A.bp,B.av(new C.a21("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Ge,F.j6,x),1,x)],y.p),A.k,A.f,A.i,0,x,x),x)}}
C.a21.prototype={
B(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a1(14)
return B.a2(w,B.ab(B.a([B.aa(x.e,x.f,w,w,18),A.av,B.j(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aN,B.av(B.j(x.c,w,A.ao,w,w,B.v(w,w,A.aU,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.f,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.fD,w,w,w)}}
C.ayc.prototype={
B(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.er.l()>>>16&255,A.er.l()>>>8&255,A.er.l()&255)
w=B.bF(A.er,A.w,2)
v=u.d
w=B.a([B.a2(t,B.aa(D.GE,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.b_),t,64,t,t,t,t,t,64),A.cO,D.aHX,A.c4,B.j("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aU,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.H(w,B.a([A.aX,B.ab(D.amF,A.k,A.f,A.I,0,t,t)],r))
A.b.H(q,w)}else A.b.H(q,B.a([B.aa(E.mc,B.bv(4294929309),t,t,56),A.cO,D.aIp,A.c4,D.aGT],r))
q.push(A.BL)
r=B.aa(p?A.Gn:D.ag5,t,t,t,t)
q.push(B.aaG(r,B.j(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.i3(t,t,A.l,t,t,t,t,t,t,$.h8,t,t,D.a9S,t,new B.da(B.a1(14),A.E),t,t,t,t,t)))
return B.bUI(0,B.a2(t,B.cR(B.ac(q,A.k,A.f,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4m.prototype={
m(){var x=this,w=x.cq$
if(w!=null)w.O(0,x.ghN())
x.cq$=null
x.aq()},
dd(){this.dR()
this.dL()
this.hO()}}
var z=a.updateTypes(["~(bx)","~(oW)","~()","B(AL)","N5(AL)"])
C.btG.prototype={
$0(){var x=this.a,w=B.fy(J.aC(this.b.a,x.gaaM()))
return x.ax=w==null?0:w},
$S:0}
C.btI.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.btJ.prototype={
$0(){},
$S:0}
C.btF.prototype={
$0(){var x=this.a
x.y=A.e.dS(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.btH.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.btM.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cQ(d)
x=w==null?null:w.y}w=B.cQ(e)
if((w==null?null:w.y)===A.di&&x!==A.di)this.a.Y(y.q).f.cG(D.aA3)},
$S:1101}
C.btN.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.a([$.h8,$.eF,$.xP],y.O)
w=t.z
v=this.b
w=B.P(new B.F(w,new C.btK(t,v),B.T(w).h("F<1,d>")),y.l)
w.push(new C.asf(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.ayc(t.ch,t.at,t.ax,t.gaS8(),u))
return B.d2(A.bw,B.a2(u,new B.dW(A.bn,u,A.bc,A.x,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cl,A.cU,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btL(t),u,u,u,u,u,t.gaF8())},
$S:358}
C.btL.prototype={
$0(){var x=this.a
if(!x.ay)x.acP()},
$S:0}
C.btK.prototype={
$1(d){return new C.N5(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btO.prototype={
$3(d,e,f){return this.a.a6f(this.b)},
$S:61}
C.bz2.prototype={
$3(d,e,f){return this.a.a6g(this.b)},
$S:61}
C.bzA.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JA(t),r=u===G.JA(t)
if(s)x=A.a0
else x=r?A.l:B.S(A.e.a3(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bF(x,A.w,r?2:1)
return B.av(B.ac(B.a([B.a2(w,B.aa(s?A.mb:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.b_),w,28,w,w,w,w,w,28),A.lc,B.j(v.b,w,A.ao,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.f,A.I,0,A.m),1,w)},
$S:1102};(function aliases(){var x=C.a4m.prototype
x.av5=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_G.prototype,"gaMB","aMC",0)
x(v,"gaF8","aF9",1)
w(v,"gaS8","acP",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yC,B.v0)
w(C.AL,B.A)
w(C.a4m,B.rZ)
w(C.a_G,C.a4m)
v(B.kQ,[C.btG,C.btJ,C.btF,C.btH,C.btL])
v(B.i_,[C.btI,C.btK,C.btO,C.bz2,C.bzA])
v(B.ks,[C.btM,C.btN])
v(B.Z,[C.asf,C.N5,C.aus,C.axd,C.a21,C.ayc])
x(C.a4m,B.hf)})()
B.nv(b.typeUniverse,JSON.parse('{"N5":{"Z":[],"d":[]},"yC":{"O":[],"d":[]},"a_G":{"X":["yC"]},"asf":{"Z":[],"d":[]},"aus":{"Z":[],"d":[]},"axd":{"Z":[],"d":[]},"a21":{"Z":[],"d":[]},"ayc":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.a8
return{x:x("bi<be?>"),e:x("jH"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,f1)>"),p:x("z<d>"),W:x("z<AL>"),Q:x("dJ<+icon,label,status(ai,c,f1)>"),B:x("fd"),l:x("d"),q:x("uo"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0g=new B.R(!0,A.aU,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHp=new B.aq("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0g,null,null,null,null,null,null,null,null)
D.a5f=new B.iI(A.H,null,null,D.aHp,null)
D.xB=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.En=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9S=new B.a_(24,12,24,12)
D.Ge=new B.ai(57900,"MaterialIcons",null,!1)
D.ag5=new B.ai(58571,"MaterialIcons",null,!1)
D.GE=new B.ai(63047,"MaterialIcons",null,!1)
D.ahI=new B.cn(E.mc,20,null,null,null,null)
D.aIq=new B.aq("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am_=x([D.ahI,A.av,D.aIq],y.p)
D.ahq=new B.cn(D.Ge,18,F.j6,null,null,null)
D.aDC=new B.R(!0,F.j6,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIs=new B.aq("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDC,null,null,null,null,null,null,null,null)
D.amF=x([D.ahq,A.aN,D.aIs],y.p)
D.a6b=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aoc=x([D.En,D.a6b],y.O)
D.avw=new H.w5(A.H,0.5,A.af,null,0,D.aoc,null,null)
D.azy=new B.cB(null,64,null,null)
D.aIx=new B.aq("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.aA3=new B.fv(D.aIx,A.a0,null,null,null,null,null,null,null,null,null,null,null,A.a2,!1,null,null,null,A.x,null)
D.aGT=new B.aq("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0g,null,null,null,null,null,null,null,null)
D.aD2=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHX=new B.aq("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aD2,null,null,null,null,null,null,null,null)
D.aCK=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIp=new B.aq("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCK,null,null,null,null,null,null,null,null)})()};
(a=>{a["pL2M13TKM5h6zDJ1bu+/+DKQiGo="]=a.current})($__dart_deferred_initializers__);