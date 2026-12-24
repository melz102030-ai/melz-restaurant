((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={
ckw(d){return new C.yL(d,null)},
yL:function yL(d,e){this.d=d
this.a=e},
AY:function AY(d,e){this.a=d
this.b=e
this.c=!1},
a0k:function a0k(d,e,f,g,h,i){var _=this
_.w=$
_.x=d
_.y=0.5
_.z=e
_.Q=f
_.ax=_.at=_.as=0
_.ch=_.ay=!1
_.CW=g
_.f_$=h
_.cn$=i
_.d=$
_.c=_.a=null},
buM:function buM(d,e){this.a=d
this.b=e},
buO:function buO(){},
buP:function buP(){},
buL:function buL(d,e){this.a=d
this.b=e},
buN:function buN(d){this.a=d},
buS:function buS(d){this.a=d},
buT:function buT(d,e){this.a=d
this.b=e},
buR:function buR(d){this.a=d},
buQ:function buQ(d,e){this.a=d
this.b=e},
atc:function atc(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
buU:function buU(d,e){this.a=d
this.b=e},
Nq:function Nq(d,e,f,g){var _=this
_.c=d
_.d=e
_.e=f
_.a=g},
bzZ:function bzZ(d,e){this.a=d
this.b=e},
avo:function avo(d,e){this.c=d
this.a=e},
bAy:function bAy(d){this.a=d},
aya:function aya(d,e,f){this.c=d
this.d=e
this.a=f},
a2N:function a2N(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
az9:function az9(d,e,f,g,h){var _=this
_.c=d
_.d=e
_.e=f
_.f=g
_.a=h},
a5b:function a5b(){}},D,H,I,F,G,E
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[6],C)
D=c[44]
H=c[37]
I=c[11]
F=c[34]
G=c[14]
E=c[41]
C.yL.prototype={
U(){var x=B.a([],y.W)
return new C.a0k(A.aa,x,A.xy,A.W,null,null)}}
C.AY.prototype={}
C.a0k.prototype={
gabB(){var x=this.gcE().cz(0,$.ep(),y.j)
x=x==null?null:x.a
return"heart_game_best_"+(x==null?"guest":x)},
aq(){var x,w=this
w.aw()
w.Kq()
x=w.Al(w.gaNN())
x.vE(0)
w.w!==$&&B.bh()
w.w=x},
Kq(){var x=0,w=B.t(y.H),v,u=this,t
var $async$Kq=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jq(),$async$Kq)
case 3:t=e
if(u.c==null){x=1
break}u.u(new C.buM(u,t))
case 1:return B.q(v,w)}})
return B.r($async$Kq,w)},
E8(){var x=0,w=B.t(y.H),v=this
var $async$E8=B.o(function(d,e){if(d===1)return B.p(e,w)
for(;;)switch(x){case 0:x=3
return B.i(B.jq(),$async$E8)
case 3:x=2
return B.i(e.lY("Int",v.gabB(),v.ax),$async$E8)
case 2:return B.q(null,w)}})
return B.r($async$E8,w)},
aNO(d){var x=this,w=(d.a-x.x.a)/1e6
x.x=d
if(!x.ay||x.ch)return
if(w<=0||w>0.25||x.CW.ga7(0))return
x.aK9(0,w)},
aK9(d,e){var x,w,v,u,t,s,r,q,p,o=this,n=A.e.dX(0.16+o.at*0.006,0.16,0.5),m=A.e.dX(1.25-o.at*0.02,0.55,1.25)
if((o.as+=e)>=m){o.as=0
o.z.push(new C.AY(1.05,0.12+o.Q.aln()*0.76))}for(x=o.z,w=x.length,v=n*e,u=0;u<w;++u){t=x[u]
t.a-=v}for(u=0;u<w;++u){t=x[u]
if(!t.c&&t.a<0.16){t.c=!0;++o.at}}A.b.eV(x,new C.buO())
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
o.E8()}break}}if(o.c!=null)o.u(new C.buP())},
aGd(d){var x=this
if(!x.ay||x.CW.b===0)return
x.u(new C.buL(x,d))},
adG(){this.u(new C.buN(this))},
m(){var x=this.w
x===$&&B.b()
x.m()
this.avT()},
v(d){var x=this,w=null,v=x.gcE(),u=$.c_E(),t=v.aE(u.$1(x.a.d),y.x),s=v.aE($.hF(),y.B)
v.rU(u.$1(x.a.d),new C.buS(d))
u=$.hc
return B.dk(B.ei(w,w,!0,A.G,w,w,0,A.l,w,w,w,w,B.a6(D.amr,A.j,A.f,A.I,0,w,w)),u,B.px(!0,B.ae(B.a([new C.avo(B.cT(t),w),A.aw,new C.aya(x.at,x.ax,w),A.aw,B.aw(new B.ac(D.a9X,B.f7(B.a0(24),B.pc(new C.buT(x,s)),A.am),w),1,w)],y.p),A.j,A.f,A.i,0,A.m),!0,A.ab,!0,!0),w,!1,w)}}
C.atc.prototype={
v(d){var x,w,v,u,t=this,s=null,r=t.e
if(r.ga7(0))return A.an
x=r.a
r=r.b
w=Math.min(x,r)*0.075
v=w*2
u=t.f
u=u!=null&&u.length!==0?B.hf(u,A.F,new C.buU(t,v),A.e8,v,v):t.a6W(v)
return B.h3(s,u,s,s,t.d*x-w,s,t.c*r-w,s)},
a6W(d){var x=null,w=B.a([new B.bS(2,A.a8,B.T(153,D.xJ.l()>>>16&255,D.xJ.l()>>>8&255,D.xJ.l()&255),A.q,16)],y.V)
return B.a2(x,B.ab(E.mi,A.l,x,x,d*0.6),A.k,x,x,new B.a1(x,x,x,x,w,D.aw6,A.aZ),x,d,x,x,x,x,x,d)}}
C.Nq.prototype={
v(d){var x,w,v,u,t,s,r=this,q=null,p=r.d
if(p.ga7(0))return A.an
x=p.a
p=p.b
w=Math.min(x,p)*0.055
v=w*2
u=r.c
t=u.a
s=r.e
s=s!=null&&s.length!==0?B.hf(s,A.F,new C.bzZ(r,v),A.e8,v,v):r.a6X(v)
return B.h3(q,s,q,q,t*x-w,q,u.b*p-w,q)},
a6X(d){var x=null,w=B.bK(B.T(64,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),A.w,1.5),v=B.a([new B.bS(0,A.a8,B.T(A.e.a5(76.5),A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),A.q,8)],y.V)
return B.a2(x,B.ab(D.GZ,B.T(217,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),x,x,d*0.55),A.k,x,x,new B.a1(A.EG,x,w,x,v,x,A.aZ),x,d,x,x,x,x,x,d)}}
C.avo.prototype={
v(d){var x,w,v,u,t=null,s=this.c
if(s==null)return D.aAq
x=s.y
if(x===A.bH)return B.a2(t,D.a5K,A.k,t,t,new B.a1(B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),t,t,B.a0(14),t,t,A.o),t,t,t,A.cv,H.oB,t,t,t)
w=G.JS(x)
x=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
v=B.a0(16)
s=s.CW
u=s===A.dM?A.ko:A.p5
u=B.a([new B.B1(E.Gz,"\u0627\u0646\u062a\u0638\u0627\u0631",A.kY),new B.B1(A.eg,"\u062a\u062d\u0636\u064a\u0631",A.jh),new B.B1(u,"\u062c\u0627\u0647\u0632",A.e0)],y.K)
if(s===A.cl)u.push(new B.B1(E.pc,"\u062a\u0648\u0635\u064a\u0644",A.fU))
u.push(new B.B1(A.fL,"\u062a\u0633\u0644\u064a\u0645",A.cc))
s=new B.eH(u,y.Q)
return B.a2(t,B.a6(s.geY(s).er(0,new C.bAy(w),y.e).d4(0),A.j,A.dK,A.i,0,t,t),A.k,t,t,new B.a1(x,t,t,v,t,t,A.o),t,t,t,A.cv,A.k4,t,t,t)}}
C.aya.prototype={
v(d){var x=null
return new B.ac(A.cv,B.a6(B.a([B.aw(new C.a2N("\u0627\u0644\u0646\u0642\u0627\u0637",this.c,E.mi,D.EH,x),1,x),A.b3,B.aw(new C.a2N("\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629",this.d,D.Gy,F.je,x),1,x)],y.p),A.j,A.f,A.i,0,x,x),x)}}
C.a2N.prototype={
v(d){var x=this,w=null,v=B.T(20,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255),u=B.a0(14)
return B.a2(w,B.a6(B.a([B.ab(x.e,x.f,w,w,18),A.as,B.k(""+x.d,w,w,w,w,B.v(w,w,A.l,w,w,w,w,w,w,w,w,16,w,w,A.u,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),A.aI,B.aw(B.k(x.c,w,A.ad,w,w,B.v(w,w,A.aU,w,w,w,w,w,w,w,w,11,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w),1,w)],y.p),A.j,A.f,A.i,0,w,w),A.k,w,w,new B.a1(v,w,w,u,w,w,A.o),w,w,w,w,A.ez,w,w,w)}}
C.az9.prototype={
v(d){var x,w,v,u=this,t=null,s=B.T(140,A.p.l()>>>16&255,A.p.l()>>>8&255,A.p.l()&255),r=y.p,q=B.a([],r),p=u.c
if(p){x=B.T(51,A.ex.l()>>>16&255,A.ex.l()>>>8&255,A.ex.l()&255)
w=B.bK(A.ex,A.w,2)
v=u.d
w=B.a([B.a2(t,B.ab(D.GZ,A.l,t,t,34),A.k,t,t,new B.a1(x,t,w,t,t,t,A.aZ),t,64,t,t,t,t,t,64),A.da,D.aJ1,A.cn,B.k("\u0646\u0642\u0627\u0637\u0643: "+v,t,t,t,t,B.v(t,t,A.aU,t,t,t,t,t,t,t,t,15,t,t,t,t,t,!0,t,t,t,t,t,t,t,t),t,t,t)],r)
if(v>0&&v>=u.e)A.b.G(w,B.a([A.b5,B.a6(D.an7,A.j,A.f,A.I,0,t,t)],r))
A.b.G(q,w)}else A.b.G(q,B.a([B.ab(E.mi,B.by(4294929309),t,t,56),A.da,D.aJC,A.cn,D.aHO],r))
q.push(A.BV)
r=B.ab(p?A.GH:D.agC,t,t,t,t)
q.push(B.abw(r,B.k(p?"\u0627\u0644\u0639\u0628 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649":"\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628",t,t,t,t,t,t,t,t),u.f,B.ix(t,t,A.l,t,t,t,t,t,t,$.hc,t,t,D.aat,t,new B.db(B.a0(14),A.E),t,t,t,t,t)))
return B.bWl(0,B.a2(t,B.cW(B.ae(q,A.j,A.f,A.I,0,A.m),t,t),A.k,s,t,t,t,t,t,t,t,t,t,t))}}
C.a5b.prototype={
m(){var x=this,w=x.cn$
if(w!=null)w.O(0,x.ghF())
x.cn$=null
x.ao()},
dh(){this.dW()
this.dS()
this.hG()}}
var z=a.updateTypes(["~(bA)","~(p2)","~()","A(AY)","Nq(AY)"])
C.buM.prototype={
$0(){var x=this.a,w=B.fu(J.aB(this.b.a,x.gabB()))
return x.ax=w==null?0:w},
$S:0}
C.buO.prototype={
$1(d){return d.a<-0.08},
$S:z+3}
C.buP.prototype={
$0(){},
$S:0}
C.buL.prototype={
$0(){var x=this.a
x.y=A.e.dX(x.y+this.b.d.b/x.CW.b,0.05,0.95)},
$S:0}
C.buN.prototype={
$0(){var x=this.a
A.b.T(x.z)
x.as=x.at=0
x.y=0.5
x.ch=!1
x.ay=!0},
$S:0}
C.buS.prototype={
$2(d,e){var x,w
if(d==null)x=null
else{w=B.cT(d)
x=w==null?null:w.y}w=B.cT(e)
if((w==null?null:w.y)===A.e0&&x!==A.e0)this.a.X(y.q).f.cR(D.aAS)},
$S:1111}
C.buT.prototype={
$2(d,e){var x,w,v,u=null,t=this.a
t.CW=new B.I(e.b,e.d)
x=B.a([$.hc,$.fw,$.y_],y.O)
w=t.z
v=this.b
w=B.R(new B.G(w,new C.buQ(t,v),B.U(w).h("G<1,c>")),y.l)
w.push(new C.atc(t.y,0.16,t.CW,v.dx,u))
if(!t.ay)w.push(new C.az9(t.ch,t.at,t.ax,t.gaTn(),u))
return B.d8(A.bE,B.a2(u,new B.dZ(A.bq,u,A.be,A.y,w,u),A.k,u,u,new B.a1(u,u,u,u,u,new B.cP(A.co,A.cT,A.ag,x,u,u),A.o),u,u,u,u,u,u,u,u),A.z,!1,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,u,new C.buR(t),u,u,u,u,u,t.gaGc())},
$S:362}
C.buR.prototype={
$0(){var x=this.a
if(!x.ay)x.adG()},
$S:0}
C.buQ.prototype={
$1(d){return new C.Nq(d,this.a.CW,this.b.dy,null)},
$S:z+4}
C.buU.prototype={
$3(d,e,f){return this.a.a6W(this.b)},
$S:57}
C.bzZ.prototype={
$3(d,e,f){return this.a.a6X(this.b)},
$S:57}
C.bAy.prototype={
$1(d){var x,w=null,v=d.b,u=this.a,t=v.c,s=u>G.JS(t),r=u===G.JS(t)
if(s)x=A.a1
else x=r?A.l:B.T(A.e.a5(76.5),A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255)
u=r?B.T(38,A.l.l()>>>16&255,A.l.l()>>>8&255,A.l.l()&255):A.G
t=B.bK(x,A.w,r?2:1)
return B.aw(B.ae(B.a([B.a2(w,B.ab(s?A.kl:v.a,x,w,w,14),A.k,w,w,new B.a1(u,w,t,w,w,w,A.aZ),w,28,w,w,w,w,w,28),A.fY,B.k(v.b,w,A.ad,w,w,B.v(w,w,x,w,w,w,w,w,w,w,w,9,w,w,w,w,w,!0,w,w,w,w,w,w,w,w),w,w,w)],y.p),A.j,A.f,A.I,0,A.m),1,w)},
$S:1112};(function aliases(){var x=C.a5b.prototype
x.avT=x.m})();(function installTearOffs(){var x=a._instance_1u,w=a._instance_0u
var v
x(v=C.a0k.prototype,"gaNN","aNO",0)
x(v,"gaGc","aGd",1)
w(v,"gaTn","adG",2)})();(function inheritance(){var x=a.mixinHard,w=a.inherit,v=a.inheritMany
w(C.yL,B.vc)
w(C.AY,B.B)
w(C.a5b,B.t5)
w(C.a0k,C.a5b)
v(B.kU,[C.buM,C.buP,C.buL,C.buN,C.buR])
v(B.i1,[C.buO,C.buQ,C.buU,C.bzZ,C.bAy])
v(B.ku,[C.buS,C.buT])
v(B.W,[C.atc,C.Nq,C.avo,C.aya,C.a2N,C.az9])
x(C.a5b,B.h7)})()
B.nz(b.typeUniverse,JSON.parse('{"Nq":{"W":[],"c":[]},"yL":{"J":[],"c":[]},"a0k":{"V":["yL"]},"atc":{"W":[],"c":[]},"avo":{"W":[],"c":[]},"aya":{"W":[],"c":[]},"a2N":{"W":[],"c":[]},"az9":{"W":[],"c":[]}}'))
var y=(function rtii(){var x=B.a7
return{x:x("be<bc?>"),e:x("hH"),V:x("z<bS>"),O:x("z<L>"),K:x("z<+icon,label,status(ar,d,hz)>"),p:x("z<c>"),W:x("z<AY>"),Q:x("eH<+icon,label,status(ar,d,hz)>"),B:x("fe"),l:x("c"),q:x("uB"),j:x("d2?"),H:x("~")}})();(function constants(){var x=a.makeConstList
D.a0L=new B.P(!0,A.aU,null,null,null,null,13,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aIp=new B.al("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628",null,D.a0L,null,null,null,null,null,null,null,null)
D.a5K=new B.i0(A.F,null,null,D.aIp,null)
D.xJ=new B.L(1,1,0.26666666666666666,0.5333333333333333,A.n)
D.EH=new B.L(1,1,0.4196078431372549,0.615686274509804,A.n)
D.a9X=new B.a_(16,0,16,16)
D.aat=new B.a_(24,12,24,12)
D.Gy=new B.ar(57900,"MaterialIcons",null,!1)
D.agC=new B.ar(58571,"MaterialIcons",null,!1)
D.GZ=new B.ar(63047,"MaterialIcons",null,!1)
D.ai6=new B.cs(E.mi,20,null,null,null,null)
D.aJE=new B.al("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628",null,null,null,null,null,null,null,null,null,null)
D.amr=x([D.ai6,A.as,D.aJE],y.p)
D.ahR=new B.cs(D.Gy,18,F.je,null,null,null)
D.aEx=new B.P(!0,F.je,null,null,null,null,null,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aJG=new B.al("\u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!",null,D.aEx,null,null,null,null,null,null,null,null)
D.an7=x([D.ahR,A.aI,D.aJG],y.p)
D.a6E=new B.L(1,0.8,0.06666666666666667,0.3333333333333333,A.n)
D.aoI=x([D.EH,D.a6E],y.O)
D.aw6=new I.wg(A.F,0.5,A.ag,null,0,D.aoI,null,null)
D.aAq=new B.cz(null,64,null,null)
D.aJL=new B.al("\u0637\u0644\u0628\u0643 \u062c\u0627\u0647\u0632 \u0644\u0644\u0627\u0633\u062a\u0644\u0627\u0645!",null,null,null,null,null,null,null,null,null,null)
D.aAS=new B.fG(D.aJL,A.a1,null,null,null,null,null,null,null,null,null,null,null,A.a6,!1,null,null,null,A.y,null)
D.aHO=new B.al("\u0627\u0633\u062d\u0628 \u0644\u0623\u0639\u0644\u0649 \u0648\u0623\u0633\u0641\u0644 \u0644\u062a\u0641\u0627\u062f\u064a \u0627\u0644\u0639\u0642\u0628\u0627\u062a",null,D.a0L,null,null,null,null,null,null,null,null)
D.aDY=new B.P(!0,A.l,null,null,null,null,22,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aJ1=new B.al("\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629!",null,D.aDY,null,null,null,null,null,null,null,null)
D.aDF=new B.P(!0,A.l,null,null,null,null,20,A.u,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
D.aJC=new B.al("\u0627\u062d\u0645\u0650 \u0627\u0644\u0642\u0644\u0628 \u0645\u0646 \u0627\u0644\u0627\u0635\u0637\u062f\u0627\u0645",null,D.aDF,null,null,null,null,null,null,null,null)})()};
(a=>{a["T528S2BQPxtAzwW7VfcaJ3batv8="]=a.current})($__dart_deferred_initializers__);