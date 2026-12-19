((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ciQ(d){return new C.yB(d,null)},
yB:function yB(d,e){this.d=d
this.a=e},
AK:function AK(d,e){this.a=d
this.b=e
this.c=!1},
a_K:function a_K(d,e,f,g,h,i){var _=this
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
btL:function btL(d,e){this.a=d
this.b=e},
btN:function btN(){},
btO:function btO(){},
btK:function btK(d,e){this.a=d
this.b=e},
btM:function btM(d){this.a=d},
btR:function btR(d){this.a=d},
btS:function btS(d,e){this.a=d
this.b=e},
btQ:function btQ(d){this.a=d},
btP:function btP(d,e){this.a=d
this.b=e},
asi:function asi(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btT:function btT(d,e){this.a=d
this.b=e},
Na:function Na(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bzc:function bzc(d,e){this.a=d
this.b=e},
auv:function auv(d,e){this.c=d
this.a=e},
bzK:function bzK(d){this.a=d},
axg:function axg(d,e,f){this.c=d
this.d=e
this.a=f},
a26:function a26(d,e,f,g,h){var _=this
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
a4r:function a4r(){}},D,H,F,I,G,E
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
return new C.a_K(A.aa,x,A.xu,A.X,null,null)}}
C.AK.prototype={}
C.a_K.prototype={
gaaM(){var x=this.gcA().cs(0,$.ey(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.K0()
x=w.A3(w.gaMC())
x.vo(0)
w.w!==$&&B.bh()
w.w=x},
K0(){var x=0,w=B.u(y.H),v,u=this,t
var $async$K0=B.o(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jq(),$async$K0)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.btL(u,t))
case 1:return B.r(v,w)}})
return B.t($async$K0,w)},
DR(){var x=0,w=B.u(y.H),v=this
var $async$DR=B.o(function(d,e){if(d===1)return B.q(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jq(),$async$DR)
case 3:x=2
return B.i(e.lP("Int",v.gaaM(),v.ax),$async$DR)
case 2:return B.r(null,w)}})
return B.t($async$DR,w)},
aMD(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga6(0))return
x.aJ1(0,w)},
aJ1(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dS(0.16+o.at*0.006,0.16,0.5),m=A.e.dS(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AK(1.05,0.12+o.Q.akz()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eP(x,new C.btN())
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
o.DR()}break}}if(o.c!=null)o.u(new C.btO())},
aF8(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btK(x,d))},
acP(){this.u(new C.btM(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av4()},
B(d){var x=this,w=null,v=x.gcA(),u=$.bZf(),t=v.aH(u.$1(x.a.d),y.x),s=v.aH($.j7(),y.B)
v.rG(u.$1(x.a.d),new C.btR(d))
u=$.h8
return B.dJ(B.eR(w,!0,A.G,w,w,0,A.l,w,w,B.ab(D.am6,A.k,A.f,A.I,0,w,w)),u,B.r7(!0,B.ac(B.a([new C.auv(B.cR(t),w),A.am,new C.axg(x.at,x.ax,w),A.am,B.av(new B.ai(F.Fc,B.eU(B.a3(24),B.to(new C.btS(x,s)),A.aq),w),1,w)],y.p),A.k,A.f,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.asi.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga6(0))return A.al
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hb(u,A.H,new C.btT(t,v),A.ep,v,v):t.a6e(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6e(d){var x=null,w=B.a([new B.bO(2,A.a7,B.S(153,D.xD.l()>>>16&255,D.xD.l()>>>8&255,D.xD.l()&255),A.p,16)],y.V)
return B.a1(x,B.a8(E.mc,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avC,A.b_),x,d,x,x,x,x,x,d)}}
C.Na.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga6(0))return A.al
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hb(s,A.H,new C.bzc(r,v),A.ep,v,v):r.a6f(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6f(d){var x=null,w=B.bF(B.S(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bO(0,A.a7,B.S(A.e.a3(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a1(x,B.a8(D.GE,B.S(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.El,x,w,x,v,x,A.b_),x,d,x,x,x,x,x,d)}}
C.auv.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azF
x=s.y
if(x===A.c4)return B.a1(t,D.a5i,A.j,t,t,new B.a0(B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a3(14),t,t,A.o),t,t,t,A.cK,I.ym,t,t,t)
w=G.JD(x)
x=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a3(16)
s=s.CW
u=s===A.dX?A.iM:A.iL
u=B.a([new B.AP(E.Gf,"\u0627\u0646\u062a\u0638\u0627\u0631",A.hV),new B.AP(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.fQ),new B.AP(u,"\u062c\u0627\u0647\u0632",A.di)],y.K)
if(s===A.cj)u.push(new B.AP(E.pa,"\u062a\u0648\u0635\u064a\u0644",A.eE))
u.push(new B.AP(A.f_,"\u062a\u0633\u0644\u064a\u0645",A.ci))
s=new B.dI(u,y.Q)
return B.a1(t,B.ab(s.ges(s).e4(0,new C.bzK(w),y.e).cX(0),A.k,A.dh,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cK,A.hc,t,t,t)}}
C.axg.prototype={
B(d){var x=null
return new B.ai(A.cK,B.ab(B.a([B.av(new C.a26("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.mc,D.Em,x),1,x),A.bp,B.av(new C.a26("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Gd,F.j8,x),1,x)],y.p),A.k,A.f,A.i,0,x,x),x)}}
C.a26.prototype={
B(d){var x=this,w=null,v=B.S(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a3(14)
return B.a1(w,B.ab(B.a([B.a8(x.e,x.f,w,w,18),A.av,B.j(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aN,B.av(B.j(x.c,w,A.an,w,w,B.v(w,w,A.aU,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.f,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.fD,w,w,w)}}
C.ayf.prototype={
B(d){var x,w,v,u=this,t=null,s=B.S(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.S(51,A.er.l()>>>16&255,A.er.l()>>>8&255,A.er.l()&255)
w=B.bF(A.er,A.w,2)
v=u.d
w=B.a([B.a1(t,B.a8(D.GE,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.b_),t,64,t,t,t,t,t,64),A.cO,D.aI6,A.c5,B.j("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aU,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.G(w,B.a([A.aX,B.ab(D.amM,A.k,A.f,A.I,0,t,t)],r))
A.b.G(q,w)}else A.b.G(q,B.a([B.a8(E.mc,B.bu(4294929309),t,t,56),A.cO,D.aIB,A.c5,D.aH0],r))
q.push(A.BL)
r=B.a8(p?A.Gn:D.aga,t,t,t,t)
q.push(B.aaL(r,B.j(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hV(t,t,A.l,t,t,t,t,t,t,$.h8,t,t,D.a9Y,t,new B.dw(B.a3(14),A.F),t,t,t,t,t)))
return B.bUS(0,B.a1(t,B.cT(B.ac(q,A.k,A.f,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4r.prototype={
m(){var x=this,w=x.cq$
if(w!=null)w.O(0,x.ghN())
x.cq$=null
x.ap()},
dd(){this.dR()
this.dL()
this.hO()}}
var z=a.updateTypes(["~(bw)","~(oW)","~()","B(AK)","Na(AK)"])
C.btL.prototype={
$0(){var x=this.a,w=B.fw(J.aC(this.b.a,x.gaaM()))
return x.ax=w==null?0:w},
$S:0}
C.btN.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.btO.prototype={
$0(){},
$S:0}
C.btK.prototype={
$0(){var x=this.a
x.y=A.e.dS(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.btM.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.btR.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cR(d)
x=w==null?null:w.y}w=B.cR(e)
if((w==null?null:w.y)===A.di&&x!==A.di)this.a.Y(y.q).f.cB(D.aAb)},
$S:1101}
C.btS.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.a([$.h8,$.eG,$.xQ],y.O)
w=t.z
v=this.b
w=B.P(new B.E(w,new C.btP(t,v),B.T(w).h("E<1,d>")),y.l)
w.push(new C.asi(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.ayf(t.ch,t.at,t.ax,t.gaS9(),u))
return B.d2(A.bw,B.a1(u,new B.dV(A.bn,u,A.bc,A.x,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cl,A.cV,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btQ(t),u,u,u,u,u,t.gaF7())},
$S:358}
C.btQ.prototype={
$0(){var x=this.a
if(!x.ay)x.acP()},
$S:0}
C.btP.prototype={
$1(d){return new C.Na(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btT.prototype={
$3(d,e,f){return this.a.a6e(this.b)},
$S:59}
C.bzc.prototype={
$3(d,e,f){return this.a.a6f(this.b)},
$S:59}
C.bzK.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JD(t),r=u===G.JD(t)
if(s)x=A.Z
else x=r?A.l:B.S(A.e.a3(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.S(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bF(x,A.w,r?2:1)
return B.av(B.ac(B.a([B.a1(w,B.a8(s?A.mb:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.b_),w,28,w,w,w,w,w,28),A.lc,B.j(v.b,w,A.an,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.f,A.I,0,A.m),1,w)},
$S:1102};(function aliases(){var x=C.a4r.prototype
x.av4=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_K.prototype,"gaMC","aMD",0)
x(v,"gaF7","aF8",1)
w(v,"gaS9","acP",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yB,B.uZ)
w(C.AK,B.A)
w(C.a4r,B.rY)
w(C.a_K,C.a4r)
v(B.kQ,[C.btL,C.btO,C.btK,C.btM,C.btQ])
v(B.hR,[C.btN,C.btP,C.btT,C.bzc,C.bzK])
v(B.kt,[C.btR,C.btS])
v(B.Z,[C.asi,C.Na,C.auv,C.axg,C.a26,C.ayf])
x(C.a4r,B.hf)})()
B.nv(b.typeUniverse,JSON.parse('{"Na":{"Z":[],"d":[]},"yB":{"N":[],"d":[]},"a_K":{"W":["yB"]},"asi":{"Z":[],"d":[]},"auv":{"Z":[],"d":[]},"axg":{"Z":[],"d":[]},"a26":{"Z":[],"d":[]},"ayf":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.aa
return{x:x("bi<bd?>"),e:x("jH"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ae,c,f2)>"),p:x("z<d>"),W:x("z<AK>"),Q:x("dI<+icon,label,status(ae,c,f2)>"),B:x("fc"),l:x("d"),q:x("ul"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0i=new B.R(!0,A.aU,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHy=new B.ap("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0i,null,null,null,null,null,null,null,null)
D.a5i=new B.ii(A.H,null,null,D.aHy,null)
D.xD=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.Em=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9Y=new B.a_(24,12,24,12)
D.Gd=new B.ae(57900,"MaterialIcons",null,!1)
D.aga=new B.ae(58571,"MaterialIcons",null,!1)
D.GE=new B.ae(63047,"MaterialIcons",null,!1)
D.ahO=new B.cn(E.mc,20,null,null,null,null)
D.aIC=new B.ap("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am6=x([D.ahO,A.av,D.aIC],y.p)
D.ahw=new B.cn(D.Gd,18,F.j8,null,null,null)
D.aDK=new B.R(!0,F.j8,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIE=new B.ap("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDK,null,null,null,null,null,null,null,null)
D.amM=x([D.ahw,A.aN,D.aIE],y.p)
D.a6e=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aoj=x([D.Em,D.a6e],y.O)
D.avC=new H.w3(A.H,0.5,A.af,null,0,D.aoj,null,null)
D.azF=new B.cB(null,64,null,null)
D.aIJ=new B.ap("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.aAb=new B.ff(D.aIJ,A.Z,null,null,null,null,null,null,null,null,null,null,null,A.a1,!1,null,null,null,A.x,null)
D.aH0=new B.ap("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0i,null,null,null,null,null,null,null,null)
D.aDa=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aI6=new B.ap("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aDa,null,null,null,null,null,null,null,null)
D.aCS=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIB=new B.ap("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCS,null,null,null,null,null,null,null,null)})()};
(a=>{a["lqi17zKfd/8E7PhxPw8nLvRLYwg="]=a.current})($__dart_deferred_initializers__);