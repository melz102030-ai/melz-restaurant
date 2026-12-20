((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ciX(d){return new C.yC(d,null)},
yC:function yC(d,e){this.d=d
this.a=e},
AK:function AK(d,e){this.a=d
this.b=e
this.c=!1},
a_M:function a_M(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.f2$=h
_.cr$=i
_.d=$
_.c=_.a=null},
btP:function btP(d,e){this.a=d
this.b=e},
btR:function btR(){},
btS:function btS(){},
btO:function btO(d,e){this.a=d
this.b=e},
btQ:function btQ(d){this.a=d},
btV:function btV(d){this.a=d},
btW:function btW(d,e){this.a=d
this.b=e},
btU:function btU(d){this.a=d},
btT:function btT(d,e){this.a=d
this.b=e},
ask:function ask(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
btX:function btX(d,e){this.a=d
this.b=e},
N9:function N9(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bzj:function bzj(d,e){this.a=d
this.b=e},
aux:function aux(d,e){this.c=d
this.a=e},
bzT:function bzT(d){this.a=d},
axj:function axj(d,e,f){this.c=d
this.d=e
this.a=f},
a28:function a28(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
ayi:function ayi(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a4t:function a4t(){}},D,H,I,F,G,E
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
C.yC.prototype={
W(){var x=B.a([],y.W)
return new C.a_M(A.aa,x,A.xw,A.a_,null,null)}}
C.AK.prototype={}
C.a_M.prototype={
gaaL(){var x=this.gcz().cp(0,$.eu(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
ar(){var x,w=this
w.aD()
w.JZ()
x=w.A3(w.gaMC())
x.vp(0)
w.w!==$&&B.bg()
w.w=x},
JZ(){var x=0,w=B.t(y.H),v,u=this,t
var $async$JZ=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jp(),$async$JZ)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.btP(u,t))
case 1:return B.q(v,w)}})
return B.r($async$JZ,w)},
DP(){var x=0,w=B.t(y.H),v=this
var $async$DP=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jp(),$async$DP)
case 3:x=2
return B.i(e.lO("Int",v.gaaL(),v.ax),$async$DP)
case 2:return B.q(null,w)}})
return B.r($async$DP,w)},
aMD(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga6(0))return
x.aJ0(0,w)},
aJ0(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dN(0.16+o.at*0.006,0.16,0.5),m=A.e.dN(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AK(1.05,0.12+o.Q.akw()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eQ(x,new C.btR())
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
o.DP()}break}}if(o.c!=null)o.u(new C.btS())},
aF7(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.btO(x,d))},
acP(){this.u(new C.btQ(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.av3()},
B(d){var x=this,w=null,v=x.gcz(),u=$.bZo(),t=v.aH(u.$1(x.a.d),y.x),s=v.aH($.j5(),y.B)
v.rF(u.$1(x.a.d),new C.btV(d))
u=$.h7
return B.dK(B.eQ(w,!0,A.G,w,w,0,A.l,w,w,B.aa(D.am1,A.k,A.h,A.I,0,w,w)),u,B.r8(!0,B.af(B.a([new C.aux(B.cS(t),w),A.al,new C.axj(x.at,x.ax,w),A.al,B.av(new B.aj(D.a9t,B.f5(B.a4(24),B.to(new C.btW(x,s)),A.ar),w),1,w)],y.p),A.k,A.h,A.i,0,A.m),A.ae,!0),w,!1,w)}}
C.ask.prototype={
B(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga6(0))return A.am
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.ha(u,A.H,new C.btX(t,v),A.e2,v,v):t.a6f(v)
return B.h_(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6f(d){var x=null,w=B.a([new B.bO(2,A.a8,B.T(153,D.xF.l()>>>16&255,D.xF.l()>>>8&255,D.xF.l()&255),A.p,16)],y.V)
return B.a1(x,B.ab(E.me,A.l,x,x,d*0.6),A.j,x,x,new B.a0(x,x,x,x,w,D.avx,A.aW),x,d,x,x,x,x,x,d)}}
C.N9.prototype={
B(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga6(0))return A.am
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.ha(s,A.H,new C.bzj(r,v),A.e2,v,v):r.a6g(v)
return B.h_(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6g(d){var x=null,w=B.bF(B.T(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.x,1.5),v=B.a([new B.bO(0,A.a8,B.T(A.e.a5(76.5),A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),A.p,8)],y.V)
return B.a1(x,B.ab(D.GE,B.T(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.j,x,x,new B.a0(A.Ej,x,w,x,v,x,A.aW),x,d,x,x,x,x,x,d)}}
C.aux.prototype={
B(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.azt
x=s.y
if(x===A.bL)return B.a1(t,D.a5j,A.j,t,t,new B.a0(B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a4(14),t,t,A.o),t,t,t,A.cL,H.yo,t,t,t)
w=G.JB(x)
x=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a4(16)
s=s.CW
u=s===A.dI?A.iM:A.ki
u=B.a([new B.AO(E.Gf,"\u0627\u0646\u062a\u0638\u0627\u0631",A.jb),new B.AO(A.dS,"\u062a\u062d\u0636\u064a\u0631",A.hW),new B.AO(u,"\u062c\u0627\u0647\u0632",A.dH)],y.K)
if(s===A.ch)u.push(new B.AO(E.pb,"\u062a\u0648\u0635\u064a\u0644",A.fj))
u.push(new B.AO(A.fF,"\u062a\u0633\u0644\u064a\u0645",A.cb))
s=new B.dJ(u,y.Q)
return B.a1(t,B.aa(s.ges(s).e4(0,new C.bzT(w),y.e).cX(0),A.k,A.dF,A.i,0,t,t),A.j,t,t,new B.a0(x,t,t,v,t,t,A.o),t,t,t,A.cL,A.iD,t,t,t)}}
C.axj.prototype={
B(d){var x=null
return new B.aj(A.cL,B.aa(B.a([B.av(new C.a28("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.me,D.Ek,x),1,x),A.bj,B.av(new C.a28("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Ge,F.j8,x),1,x)],y.p),A.k,A.h,A.i,0,x,x),x)}}
C.a28.prototype={
B(d){var x=this,w=null,v=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a4(14)
return B.a1(w,B.aa(B.a([B.ab(x.e,x.f,w,w,18),A.aA,B.k(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aN,B.av(B.k(x.c,w,A.an,w,w,B.v(w,w,A.aS,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.k,A.h,A.i,0,w,w),A.j,w,w,new B.a0(v,w,w,u,w,w,A.o),w,w,w,w,A.eW,w,w,w)}}
C.ayi.prototype={
B(d){var x,w,v,u=this,t=null,s=B.T(140,A.q.l()>>>16&255,A.q.l()>>>8&255,A.q.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.T(51,A.er.l()>>>16&255,A.er.l()>>>8&255,A.er.l()&255)
w=B.bF(A.er,A.x,2)
v=u.d
w=B.a([B.a1(t,B.ab(D.GE,A.l,t,t,34),A.j,t,t,new B.a0(x,t,w,t,t,t,A.aW),t,64,t,t,t,t,t,64),A.dc,D.aHZ,A.ck,B.k("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aS,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.G(w,B.a([A.b6,B.aa(D.amH,A.k,A.h,A.I,0,t,t)],r))
A.b.G(q,w)}else A.b.G(q,B.a([B.ab(E.me,B.bu(4294929309),t,t,56),A.dc,D.aIv,A.ck,D.aGU],r))
q.push(A.BN)
r=B.ab(p?A.Gn:D.ag6,t,t,t,t)
q.push(B.aaN(r,B.k(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.hW(t,t,A.l,t,t,t,t,t,t,$.h7,t,t,D.a9X,t,new B.dw(B.a4(14),A.F),t,t,t,t,t)))
return B.bV0(0,B.a1(t,B.cT(B.af(q,A.k,A.h,A.I,0,A.m),t,t),A.j,s,t,t,t,t,t,t,t,t,t,t))}}
C.a4t.prototype={
m(){var x=this,w=x.cr$
if(w!=null)w.O(0,x.ghO())
x.cr$=null
x.ap()},
dd(){this.dS()
this.dL()
this.hP()}}
var z=a.updateTypes(["~(bw)","~(p_)","~()","B(AK)","N9(AK)"])
C.btP.prototype={
$0(){var x=this.a,w=B.ft(J.az(this.b.a,x.gaaL()))
return x.ax=w==null?0:w},
$S:0}
C.btR.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.btS.prototype={
$0(){},
$S:0}
C.btO.prototype={
$0(){var x=this.a
x.y=A.e.dN(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.btQ.prototype={
$0(){var x=this.a
A.b.V(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.btV.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cS(d)
x=w==null?null:w.y}w=B.cS(e)
if((w==null?null:w.y)===A.dH&&x!==A.dH)this.a.Y(y.q).f.cA(D.azZ)},
$S:1102}
C.btW.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.a([$.h7,$.fw,$.xQ],y.O)
w=t.z
v=this.b
w=B.P(new B.F(w,new C.btT(t,v),B.S(w).h("F<1,d>")),y.l)
w.push(new C.ask(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.ayi(t.ch,t.at,t.ax,t.gaS8(),u))
return B.d2(A.bC,B.a1(u,new B.dW(A.bp,u,A.bd,A.w,w,u),A.j,u,u,new B.a0(u,u,u,u,u,new B.cL(A.cm,A.cV,A.af,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.btU(t),u,u,u,u,u,t.gaF6())},
$S:358}
C.btU.prototype={
$0(){var x=this.a
if(!x.ay)x.acP()},
$S:0}
C.btT.prototype={
$1(d){return new C.N9(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.btX.prototype={
$3(d,e,f){return this.a.a6f(this.b)},
$S:64}
C.bzj.prototype={
$3(d,e,f){return this.a.a6g(this.b)},
$S:64}
C.bzT.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JB(t),r=u===G.JB(t)
if(s)x=A.Y
else x=r?A.l:B.T(A.e.a5(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.T(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bF(x,A.x,r?2:1)
return B.av(B.af(B.a([B.a1(w,B.ab(s?A.md:v.a,x,w,w,14),A.j,w,w,new B.a0(u,w,t,w,w,w,A.aW),w,28,w,w,w,w,w,28),A.fW,B.k(v.b,w,A.an,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.k,A.h,A.I,0,A.m),1,w)},
$S:1103};(function aliases(){var x=C.a4t.prototype
x.av3=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a_M.prototype,"gaMC","aMD",0)
x(v,"gaF6","aF7",1)
w(v,"gaS8","acP",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yC,B.v1)
w(C.AK,B.A)
w(C.a4t,B.rX)
w(C.a_M,C.a4t)
v(B.kQ,[C.btP,C.btS,C.btO,C.btQ,C.btU])
v(B.hS,[C.btR,C.btT,C.btX,C.bzj,C.bzT])
v(B.kt,[C.btV,C.btW])
v(B.Z,[C.ask,C.N9,C.aux,C.axj,C.a28,C.ayi])
x(C.a4t,B.hf)})()
B.nv(b.typeUniverse,JSON.parse('{"N9":{"Z":[],"d":[]},"yC":{"N":[],"d":[]},"a_M":{"W":["yC"]},"ask":{"Z":[],"d":[]},"aux":{"Z":[],"d":[]},"axj":{"Z":[],"d":[]},"a28":{"Z":[],"d":[]},"ayi":{"Z":[],"d":[]}}'))
var y=(function rtii(){var x=B.a7
return{x:x("bi<bd?>"),e:x("je"),V:x("z<bO>"),O:x("z<J>"),K:x("z<+icon,label,status(ai,c,hc)>"),p:x("z<d>"),W:x("z<AK>"),Q:x("dJ<+icon,label,status(ai,c,hc)>"),B:x("fa"),l:x("d"),q:x("um"),j:x("d1?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0j=new B.R(!0,A.aS,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHr=new B.am("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0j,null,null,null,null,null,null,null,null)
D.a5j=new B.ii(A.H,null,null,D.aHr,null)
D.xF=new B.J(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.Ek=new B.J(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9t=new B.a_(16,0,16,16)
D.a9X=new B.a_(24,12,24,12)
D.Ge=new B.ai(57900,"MaterialIcons",null,!1)
D.ag6=new B.ai(58571,"MaterialIcons",null,!1)
D.GE=new B.ai(63047,"MaterialIcons",null,!1)
D.ahJ=new B.cn(E.me,20,null,null,null,null)
D.aIw=new B.am("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.am1=x([D.ahJ,A.aA,D.aIw],y.p)
D.ahr=new B.cn(D.Ge,18,F.j8,null,null,null)
D.aDy=new B.R(!0,F.j8,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIy=new B.am("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aDy,null,null,null,null,null,null,null,null)
D.amH=x([D.ahr,A.aN,D.aIy],y.p)
D.a6f=new B.J(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aod=x([D.Ek,D.a6f],y.O)
D.avx=new I.w5(A.H,0.5,A.af,null,0,D.aod,null,null)
D.azt=new B.cx(null,64,null,null)
D.aID=new B.am("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.azZ=new B.f2(D.aID,A.Y,null,null,null,null,null,null,null,null,null,null,null,A.a0,!1,null,null,null,A.w,null)
D.aGU=new B.am("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0j,null,null,null,null,null,null,null,null)
D.aCZ=new B.R(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aHZ=new B.am("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aCZ,null,null,null,null,null,null,null,null)
D.aCG=new B.R(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIv=new B.am("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aCG,null,null,null,null,null,null,null,null)})()};
(a=>{a["LxQthIgqi8Qxp6uZlzLpd6Hmrek="]=a.current})($__dart_deferred_initializers__);