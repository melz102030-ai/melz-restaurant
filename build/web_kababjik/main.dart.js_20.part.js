((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
cip(d){return new C.yB(d,null)},
yB:function yB(d,e){this.d=d
this.a=e},
AK:function AK(d,e){this.a=d
this.b=e
this.c=!1},
a_E:function a_E(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.f0$=h
_.cr$=i
_.d=$
_.c=_.a=null},
btv:function btv(d,e){this.a=d
this.b=e},
btx:function btx(){},
bty:function bty(){},
btu:function btu(d,e){this.a=d
this.b=e},
btw:function btw(d){this.a=d},
btB:function btB(d){this.a=d},
btC:function btC(d,e){this.a=d
this.b=e},
btA:function btA(d){this.a=d},
btz:function btz(d,e){this.a=d
this.b=e},
asd:function asd(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btD:function btD(d,e){this.a=d
this.b=e},
N4:function N4(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
byS:function byS(d,e){this.a=d
this.b=e},
auq:function auq(d,e){this.c=d
this.a=e},
bzp:function bzp(d){this.a=d},
axb:function axb(d,e,f){this.c=d
this.d=e
this.a=f},
a2_:function a2_(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
aya:function aya(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a4k:function a4k(){}},D,H,F,I,G,E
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
C.yB.prototype={
W(){var x=B.a([],y.W)
return new C.a_E(A.a8,x,A.xr,A.X,null,null)}}
C.AK.prototype={}
C.a_E.prototype={
gaaK(){var x=this.gcE().cu(0,$.eO(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.JZ()
x=w.A_(w.gaMy())
x.vn(0)
w.w!==$&&B.bh()
w.w=x},
JZ(){var x=0,w=B.u(y.H),v,u=this,t
var $async$JZ=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jT(),$async$JZ)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.btv(u,t))
case 1:return B.r(v,w)}})
return B.t($async$JZ,w)},
DQ(){var x=0,w=B.u(y.H),v=this
var $async$DQ=B.p(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jT(),$async$DQ)
case 3:x=2
return B.i(e.mn("Int",v.gaaK(),v.ax),$async$DQ)
case 2:return B.r(null,w)}})
return B.t($async$DQ,w)},
aMz(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga6(0))return
x.aJ_(0,w)},
aJ_(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dS(0.16+o.at*0.006,0.16,0.5),m=A.e.dS(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AK(1.05,0.12+o.Q.aky()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eP(x,new C.btx())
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
o.DQ()}break}}if(o.c!=null)o.u(new C.bty())},
aF6(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btu(x,d))},
acN(){this.u(new C.btw(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av2()},
B(d){var x=this,w=null,v=x.gcE(),u=$.bYX(),t=v.aI(u.$1(x.a.d),y.x),s=v.aI($.j6(),y.B)
v.rE(u.$1(x.a.d),new C.btB(d))
u=$.h7
return B.dQ(B.f7(w,!0,A.G,w,w,0,A.l,w,w,B.ab(D.am_,A.k,A.f,A.I,0,w,w)),u,B.r4(!0,B.ac(B.a([new C.auq(B.cQ(t),w),A.am,new C.axb(x.at,x.ax,w),A.am,B.av(new B.aj(F.Fd,B.eS(B.a1(24),B.tq(new C.btC(x,s)),A.ar),w),1,w)],y.p),A.k,A.f,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.asd.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga6(0))return A.al
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.ha(u,A.H,new C.btD(t,v),A.ep,v,v):t.a6d(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6d(d){var x=null,w=B.a([new B.bO(2,A.a6,B.S(153,D.xA.l()>>>16&255,D.xA.l()>>>8&255,D.xA.l()&255),A.p,16)],y.V)
return B.a2(x,B.a9(E.mc,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avw,A.b_),x,d,x,x,x,x,x,d)}}
C.N4.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga6(0))return A.al
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.ha(s,A.H,new C.byS(r,v),A.ep,v,v):r.a6e(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6e(d){var x=null,w=B.bE(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bO(0,A.a6,B.S(A.e.a3(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a2(x,B.a9(D.GE,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.Em,x,w,x,v,x,A.b_),x,d,x,x,x,x,x,d)}}
C.auq.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azy
x=s.y
if(x===A.c3)return B.a2(t,D.a5f,A.j,t,t,new B.a0(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a1(14),t,t,A.o),t,t,t,A.cK,I.yj,t,t,t)
w=G.Jz(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a1(16)
s=s.CW
u=s===A.dX?A.iL:A.iK
u=B.a([new B.AP(E.Gg,"\u0627\u0646\u062a\u0638\u0627\u0631",A.hU),new B.AP(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.fQ),new B.AP(u,"\u062c\u0627\u0647\u0632",A.di)],y.K)
if(s===A.ci)u.push(new B.AP(E.p7,"\u062a\u0648\u0635\u064a\u0644",A.eE))
u.push(new B.AP(A.f_,"\u062a\u0633\u0644\u064a\u0645",A.ch))
s=new B.dI(u,y.Q)
return B.a2(t,B.ab(s.geC(s).e4(0,new C.bzp(w),y.e).cY(0),A.k,A.dh,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cK,A.hb,t,t,t)}}
C.axb.prototype={
B(d){var x=null
return new B.aj(A.cK,B.ab(B.a([B.av(new C.a2_("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.mc,D.En,x),1,x),A.bp,B.av(new C.a2_("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Ge,F.j6,x),1,x)],y.p),A.k,A.f,A.i,0,x,x),x)}}
C.a2_.prototype={
B(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a1(14)
return B.a2(w,B.ab(B.a([B.a9(x.e,x.f,w,w,18),A.au,B.j(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aM,B.av(B.j(x.c,w,A.an,w,w,B.v(w,w,A.aU,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.f,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.fD,w,w,w)}}
C.aya.prototype={
B(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.er.l()>>>16&255,A.er.l()>>>8&255,A.er.l()&255)
w=B.bE(A.er,A.w,2)
v=u.d
w=B.a([B.a2(t,B.a9(D.GE,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.b_),t,64,t,t,t,t,t,64),A.cO,D.aHW,A.c4,B.j("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aU,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.H(w,B.a([A.aX,B.ab(D.amF,A.k,A.f,A.I,0,t,t)],r))
A.b.H(q,w)}else A.b.H(q,B.a([B.a9(E.mc,B.bv(4294929309),t,t,56),A.cO,D.aIo,A.c4,D.aGS],r))
q.push(A.BK)
r=B.a9(p?A.Gn:D.ag5,t,t,t,t)
q.push(B.aaE(r,B.j(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.i4(t,t,A.l,t,t,t,t,t,t,$.h7,t,t,D.a9S,t,new B.d9(B.a1(14),A.E),t,t,t,t,t)))
return B.bUx(0,B.a2(t,B.cR(B.ac(q,A.k,A.f,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4k.prototype={
m(){var x=this,w=x.cr$
if(w!=null)w.O(0,x.ghM())
x.cr$=null
x.aq()},
dd(){this.dR()
this.dK()
this.hN()}}
var z=a.updateTypes(["~(bz)","~(oW)","~()","B(AK)","N4(AK)"])
C.btv.prototype={
$0(){var x=this.a,w=B.fy(J.aC(this.b.a,x.gaaK()))
return x.ax=w==null?0:w},
$S:0}
C.btx.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.bty.prototype={
$0(){},
$S:0}
C.btu.prototype={
$0(){var x=this.a
x.y=A.e.dS(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.btw.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.btB.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cQ(d)
x=w==null?null:w.y}w=B.cQ(e)
if((w==null?null:w.y)===A.di&&x!==A.di)this.a.Y(y.q).f.cI(D.aA3)},
$S:1099}
C.btC.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.H(e.b,e.d)
x=B.a([$.h7,$.eF,$.xO],y.O)
w=t.z
v=this.b
w=B.P(new B.F(w,new C.btz(t,v),B.T(w).h("F<1,d>")),y.l)
w.push(new C.asd(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.aya(t.ch,t.at,t.ax,t.gaS4(),u))
return B.d2(A.bw,B.a2(u,new B.dW(A.bn,u,A.bc,A.x,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cl,A.cU,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btA(t),u,u,u,u,u,t.gaF5())},
$S:358}
C.btA.prototype={
$0(){var x=this.a
if(!x.ay)x.acN()},
$S:0}
C.btz.prototype={
$1(d){return new C.N4(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btD.prototype={
$3(d,e,f){return this.a.a6d(this.b)},
$S:66}
C.byS.prototype={
$3(d,e,f){return this.a.a6e(this.b)},
$S:66}
C.bzp.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.Jz(t),r=u===G.Jz(t)
if(s)x=A.a0
else x=r?A.l:B.S(A.e.a3(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bE(x,A.w,r?2:1)
return B.av(B.ac(B.a([B.a2(w,B.a9(s?A.mb:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.b_),w,28,w,w,w,w,w,28),A.lc,B.j(v.b,w,A.an,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.f,A.I,0,A.m),1,w)},
$S:1100};(function aliases(){var x=C.a4k.prototype
x.av2=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_E.prototype,"gaMy","aMz",0)
x(v,"gaF5","aF6",1)
w(v,"gaS4","acN",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yB,B.v1)
w(C.AK,B.A)
w(C.a4k,B.rZ)
w(C.a_E,C.a4k)
v(B.kQ,[C.btv,C.bty,C.btu,C.btw,C.btA])
v(B.i0,[C.btx,C.btz,C.btD,C.byS,C.bzp])
v(B.ks,[C.btB,C.btC])
v(B.Z,[C.asd,C.N4,C.auq,C.axb,C.a2_,C.aya])
x(C.a4k,B.he)})()
B.nv(b.typeUniverse,JSON.parse('{"N4":{"Z":[],"d":[]},"yB":{"O":[],"d":[]},"a_E":{"X":["yB"]},"asd":{"Z":[],"d":[]},"auq":{"Z":[],"d":[]},"axb":{"Z":[],"d":[]},"a2_":{"Z":[],"d":[]},"aya":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.a8
return{x:x("bi<be?>"),e:x("jG"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,f1)>"),p:x("z<d>"),W:x("z<AK>"),Q:x("dI<+icon,label,status(ai,c,f1)>"),B:x("fd"),l:x("d"),q:x("up"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0g=new B.R(!0,A.aU,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHo=new B.aq("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0g,null,null,null,null,null,null,null,null)
D.a5f=new B.iI(A.H,null,null,D.aHo,null)
D.xA=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.En=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9S=new B.a_(24,12,24,12)
D.Ge=new B.ai(57900,"MaterialIcons",null,!1)
D.ag5=new B.ai(58571,"MaterialIcons",null,!1)
D.GE=new B.ai(63047,"MaterialIcons",null,!1)
D.ahI=new B.cn(E.mc,20,null,null,null,null)
D.aIp=new B.aq("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am_=x([D.ahI,A.au,D.aIp],y.p)
D.ahq=new B.cn(D.Ge,18,F.j6,null,null,null)
D.aDC=new B.R(!0,F.j6,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIr=new B.aq("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDC,null,null,null,null,null,null,null,null)
D.amF=x([D.ahq,A.aM,D.aIr],y.p)
D.a6b=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aoc=x([D.En,D.a6b],y.O)
D.avw=new H.w6(A.H,0.5,A.af,null,0,D.aoc,null,null)
D.azy=new B.cB(null,64,null,null)
D.aIw=new B.aq("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.aA3=new B.fv(D.aIw,A.a0,null,null,null,null,null,null,null,null,null,null,null,A.a2,!1,null,null,null,A.x,null)
D.aGS=new B.aq("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0g,null,null,null,null,null,null,null,null)
D.aD2=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHW=new B.aq("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aD2,null,null,null,null,null,null,null,null)
D.aCK=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIo=new B.aq("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCK,null,null,null,null,null,null,null,null)})()};
(a=>{a["u87zk+rOoF9ZbFyogmFYtVh+Vqc="]=a.current})($__dart_deferred_initializers__);